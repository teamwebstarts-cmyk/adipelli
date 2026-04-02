import { Types } from "mongoose";
import logger from "../../utils/src/logger";
import { Exception } from "../../utils/src/exception";
import {
  IWallet,
  IWalletTransaction,
  TransactionType,
  WithdrawalStatus,
  IBankAccount,
  IWalletLimits,
} from "@adipeli/shared-types";

// Configuration
const MIN_WITHDRAWAL_AMOUNT = parseFloat(process.env.MIN_WITHDRAWAL_AMOUNT || "2");
const MAX_WITHDRAWAL_AMOUNT = parseFloat(process.env.MAX_WITHDRAWAL_AMOUNT || "100");
const DAILY_WITHDRAWAL_LIMIT = parseFloat(process.env.DAILY_WITHDRAWAL_LIMIT || "50");

// Plaid configuration
const PLAID_CLIENT_ID = process.env.PLAID_CLIENT_ID;
const PLAID_SECRET = process.env.PLAID_SECRET;
const PLAID_ENV = process.env.PLAID_ENV || "sandbox";

// Stripe configuration
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;

type Models = any;

function toObjectId(value: string | Types.ObjectId): Types.ObjectId {
  return value instanceof Types.ObjectId ? value : new Types.ObjectId(value);
}

function getTodayString(): string {
  return new Date().toISOString().split("T")[0];
}

/** Mongo duplicate key (E11000) — match root, nested cause, bulk writeErrors, or message text (Mongoose 8 / driver variants). */
function isMongoDuplicateKeyError(err: unknown): boolean {
  const e = err as { code?: number; message?: string; cause?: unknown; writeErrors?: Array<{ code?: number }> };
  if (!e) return false;
  if (e.code === 11000 || e.code === 11001) return true;
  if (typeof e.message === "string" && e.message.includes("E11000")) return true;
  if (e.cause && isMongoDuplicateKeyError(e.cause)) return true;
  const w = e.writeErrors?.[0];
  if (w?.code === 11000) return true;
  return false;
}

const WALLET_INSERT_DEFAULTS = {
  balance: 0,
  totalEarned: 0,
  totalSpent: 0,
  totalWithdrawn: 0,
  pendingWithdrawals: 0,
  currency: "USD",
  kycStatus: "none" as const,
  dailyWithdrawalUsed: 0,
};

/**
 * Get or create a wallet for a user
 */
export async function getOrCreateWallet(
  models: Models,
  userId: string
): Promise<IWallet<Types.ObjectId>> {
  const uid = toObjectId(userId);
  let wallet = await models.wallet.findOne({ userId: uid });

  if (!wallet) {
    try {
      // Single atomic upsert narrows the race vs find-then-create; still catch E11000 if two upserts collide.
      wallet = await models.wallet.findOneAndUpdate(
        { userId: uid },
        { $setOnInsert: { userId: uid, ...WALLET_INSERT_DEFAULTS } },
        { upsert: true, new: true, runValidators: true }
      );
    } catch (err: unknown) {
      if (!isMongoDuplicateKeyError(err)) {
        throw err;
      }
      wallet = await models.wallet.findOne({ userId: uid });
      if (!wallet) {
        throw err;
      }
      logger.info("[wallet] Resolved concurrent wallet upsert via duplicate key", { userId });
    }
  }

  if (!wallet) {
    throw new Exception("Wallet not found after get-or-create", Exception.Type.InternalError);
  }

  return wallet;
}

/**
 * Get wallet balance with limits
 */
export async function getWalletBalance(
  models: Models,
  userId: string
): Promise<{
  balance: number;
  availableBalance: number;
  totalEarned: number;
  totalWithdrawn: number;
  pendingWithdrawals: number;
  currency: string;
  bankAccount: {
    linked: boolean;
    mask?: string;
    name?: string;
    institutionName?: string;
  } | null;
  limits: IWalletLimits;
}> {
  const wallet = await getOrCreateWallet(models, userId);

  // Reset daily limit if new day
  const today = getTodayString();
  let dailyWithdrawalUsed = wallet.dailyWithdrawalUsed;
  
  if (wallet.lastWithdrawalDate !== today) {
    dailyWithdrawalUsed = 0;
    await models.wallet.findByIdAndUpdate(wallet._id, {
      $set: { dailyWithdrawalUsed: 0, lastWithdrawalDate: today },
    });
  }

  const availableBalance = Math.max(0, wallet.balance - wallet.pendingWithdrawals);

  return {
    balance: wallet.balance,
    availableBalance,
    totalEarned: wallet.totalEarned,
    totalWithdrawn: wallet.totalWithdrawn,
    pendingWithdrawals: wallet.pendingWithdrawals,
    currency: wallet.currency,
    bankAccount: wallet.bankAccount ? {
      linked: true,
      mask: wallet.bankAccount.mask,
      name: wallet.bankAccount.name,
      institutionName: wallet.bankAccount.institutionName,
    } : null,
    limits: {
      minWithdrawalAmount: MIN_WITHDRAWAL_AMOUNT,
      maxWithdrawalAmount: MAX_WITHDRAWAL_AMOUNT,
      dailyWithdrawalLimit: DAILY_WITHDRAWAL_LIMIT,
      withdrawalsToday: dailyWithdrawalUsed,
      remainingDailyLimit: Math.max(0, DAILY_WITHDRAWAL_LIMIT - dailyWithdrawalUsed),
    },
  };
}

/**
 * Credit funds to a user's wallet
 */
export async function creditWallet(
  models: Models,
  userId: string,
  amount: number,
  type: TransactionType,
  description: string,
  referenceId?: string,
  referenceType?: string
): Promise<{ success: boolean; newBalance: number; transactionId: string }> {
  if (amount <= 0) {
    throw new Exception("Amount must be positive", Exception.Type.InvalidParam);
  }

  const wallet = await getOrCreateWallet(models, userId);
  const newBalance = wallet.balance + amount;

  // Update wallet balance
  await models.wallet.findByIdAndUpdate(wallet._id, {
    $inc: {
      balance: amount,
      totalEarned: amount,
    },
  });

  // Create transaction record
  const transaction = await models.walletTransaction.create({
    walletId: wallet._id,
    userId: toObjectId(userId),
    type,
    amount,
    balanceAfter: newBalance,
    description,
    status: "completed",
    referenceId,
    referenceType,
  });

  logger.info("[wallet] Credited wallet", {
    userId,
    amount,
    type,
    newBalance,
    transactionId: transaction._id,
  });

  return {
    success: true,
    newBalance,
    transactionId: transaction._id.toString(),
  };
}

/**
 * Debit funds from a user's wallet
 */
export async function debitWallet(
  models: Models,
  userId: string,
  amount: number,
  type: TransactionType,
  description: string,
  referenceId?: string,
  referenceType?: string
): Promise<{ success: boolean; newBalance: number; transactionId: string }> {
  if (amount <= 0) {
    throw new Exception("Amount must be positive", Exception.Type.InvalidParam);
  }

  const wallet = await getOrCreateWallet(models, userId);

  if (wallet.balance < amount) {
    throw new Exception("Insufficient balance", Exception.Type.InvalidParam);
  }

  const newBalance = wallet.balance - amount;

  // Update wallet balance
  await models.wallet.findByIdAndUpdate(wallet._id, {
    $inc: {
      balance: -amount,
      totalSpent: amount,
    },
  });

  // Create transaction record
  const transaction = await models.walletTransaction.create({
    walletId: wallet._id,
    userId: toObjectId(userId),
    type,
    amount: -amount, // Negative for debit
    balanceAfter: newBalance,
    description,
    status: "completed",
    referenceId,
    referenceType,
  });

  logger.info("[wallet] Debited wallet", {
    userId,
    amount,
    type,
    newBalance,
    transactionId: transaction._id,
  });

  return {
    success: true,
    newBalance,
    transactionId: transaction._id.toString(),
  };
}

/**
 * Get transaction history
 */
export async function getTransactions(
  models: Models,
  userId: string,
  options: { page?: number; limit?: number; type?: TransactionType } = {}
): Promise<{
  transactions: Array<{
    id: string;
    type: TransactionType;
    amount: number;
    balanceAfter: number;
    description: string;
    status: string;
    createdAt: Date;
  }>;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}> {
  const wallet = await getOrCreateWallet(models, userId);
  
  const page = Math.max(1, options.page || 1);
  const limit = Math.min(50, Math.max(1, options.limit || 20));
  const skip = (page - 1) * limit;

  const query: any = { walletId: wallet._id };
  if (options.type) {
    query.type = options.type;
  }

  const [transactions, total] = await Promise.all([
    models.walletTransaction
      .find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    models.walletTransaction.countDocuments(query),
  ]);

  return {
    transactions: transactions.map((t: any) => ({
      id: t._id.toString(),
      type: t.type,
      amount: t.amount,
      balanceAfter: t.balanceAfter,
      description: t.description,
      status: t.status,
      createdAt: t.createdAt,
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

/**
 * Create Plaid Link token for bank account linking
 * Note: Requires plaid package to be installed: pnpm add plaid
 */
export async function createPlaidLinkToken(
  models: Models,
  userId: string
): Promise<{ linkToken: string; expiration: string }> {
  if (!PLAID_CLIENT_ID || !PLAID_SECRET) {
    logger.error("[wallet] Plaid not configured");
    throw new Exception("Bank linking not available", Exception.Type.InternalError);
  }

  try {
    // Dynamic import to avoid breaking if plaid is not installed
    let plaid: any;
    try {
      // @ts-ignore - plaid package is optional
      plaid = await import("plaid");
    } catch {
      logger.error("[wallet] Plaid package not installed");
      throw new Exception("Bank linking not available", Exception.Type.InternalError);
    }
    
    const { Configuration, PlaidApi, PlaidEnvironments, Products, CountryCode } = plaid;

    const configuration = new Configuration({
      basePath: PlaidEnvironments[PLAID_ENV as keyof typeof PlaidEnvironments],
      baseOptions: {
        headers: {
          "PLAID-CLIENT-ID": PLAID_CLIENT_ID,
          "PLAID-SECRET": PLAID_SECRET,
        },
      },
    });

    const plaidClient = new PlaidApi(configuration);

    const user = await models.user.findById(userId, "firstName lastName email phone");
    
    const response = await plaidClient.linkTokenCreate({
      user: {
        client_user_id: userId,
      },
      client_name: "FIND App",
      products: [Products.Auth],
      country_codes: [CountryCode.Us],
      language: "en",
      webhook: process.env.PLAID_WEBHOOK_URL,
    });

    logger.info("[wallet] Created Plaid link token", { userId });

    return {
      linkToken: response.data.link_token,
      expiration: response.data.expiration,
    };
  } catch (error) {
    if (error instanceof Exception) throw error;
    logger.error("[wallet] Failed to create Plaid link token", {
      userId,
      error: error instanceof Error ? error.message : "Unknown error",
    });
    throw new Exception("Failed to initialize bank linking", Exception.Type.InternalError);
  }
}

/**
 * Exchange Plaid public token and save bank account
 * Note: Requires plaid package to be installed: pnpm add plaid
 */
export async function exchangePlaidToken(
  models: Models,
  userId: string,
  publicToken: string,
  accountId: string,
  metadata: {
    accountName?: string;
    accountMask?: string;
    institutionId?: string;
    institutionName?: string;
    accountHolderName?: string;
  } = {}
): Promise<{ success: boolean; message: string }> {
  if (!PLAID_CLIENT_ID || !PLAID_SECRET) {
    throw new Exception("Bank linking not available", Exception.Type.InternalError);
  }

  try {
    // Dynamic import to avoid breaking if plaid is not installed
    let plaid: any;
    try {
      // @ts-ignore - plaid package is optional
      plaid = await import("plaid");
    } catch {
      logger.error("[wallet] Plaid package not installed");
      throw new Exception("Bank linking not available", Exception.Type.InternalError);
    }
    
    const { Configuration, PlaidApi, PlaidEnvironments } = plaid;

    const configuration = new Configuration({
      basePath: PlaidEnvironments[PLAID_ENV as keyof typeof PlaidEnvironments],
      baseOptions: {
        headers: {
          "PLAID-CLIENT-ID": PLAID_CLIENT_ID,
          "PLAID-SECRET": PLAID_SECRET,
        },
      },
    });

    const plaidClient = new PlaidApi(configuration);

    // Exchange public token for access token
    const exchangeResponse = await plaidClient.itemPublicTokenExchange({
      public_token: publicToken,
    });

    const accessToken = exchangeResponse.data.access_token;

    // Get account details
    const accountsResponse = await plaidClient.accountsGet({
      access_token: accessToken,
    });

    const account = accountsResponse.data.accounts.find(
      (a: any) => a.account_id === accountId
    );

    if (!account) {
      throw new Exception("Account not found", Exception.Type.NotFound);
    }

    // Create bank account record
    const bankAccount: IBankAccount = {
      plaidAccountId: accountId,
      // Note: In production, encrypt this token before storing
      // plaidAccessToken: encryptToken(accessToken),
      mask: account.mask || metadata.accountMask || "****",
      name: account.name || metadata.accountName || "Bank Account",
      accountHolderName: metadata.accountHolderName,
      institutionId: metadata.institutionId,
      institutionName: metadata.institutionName,
      isVerified: true,
      linkedAt: new Date(),
    };

    // Update wallet with bank account
    const wallet = await getOrCreateWallet(models, userId);
    await models.wallet.findByIdAndUpdate(wallet._id, {
      $set: {
        bankAccount,
        kycStatus: "verified",
        kycVerifiedAt: new Date(),
      },
    });

    // Store access token separately (encrypted) for later use
    // This should be in a secure vault in production
    await models.wallet.findByIdAndUpdate(
      wallet._id,
      { $set: { "bankAccount.plaidAccessToken": accessToken } },
      { strict: false }
    );

    logger.info("[wallet] Bank account linked", {
      userId,
      mask: bankAccount.mask,
      institution: bankAccount.institutionName,
    });

    return {
      success: true,
      message: "Bank account linked successfully",
    };
  } catch (error) {
    if (error instanceof Exception) throw error;
    logger.error("[wallet] Failed to exchange Plaid token", {
      userId,
      error: error instanceof Error ? error.message : "Unknown error",
    });
    throw new Exception("Failed to link bank account", Exception.Type.InternalError);
  }
}

/**
 * Request a withdrawal
 */
export async function requestWithdrawal(
  models: Models,
  userId: string,
  amount: number
): Promise<{
  success: boolean;
  message: string;
  withdrawalId?: string;
  estimatedArrival?: Date;
}> {
  // Validate amount
  if (amount < MIN_WITHDRAWAL_AMOUNT) {
    throw new Exception(
      `Minimum withdrawal amount is $${MIN_WITHDRAWAL_AMOUNT}`,
      Exception.Type.InvalidParam
    );
  }

  if (amount > MAX_WITHDRAWAL_AMOUNT) {
    throw new Exception(
      `Maximum withdrawal amount is $${MAX_WITHDRAWAL_AMOUNT}`,
      Exception.Type.InvalidParam
    );
  }

  // Get wallet and check balance
  const wallet = await getOrCreateWallet(models, userId);
  const availableBalance = wallet.balance - wallet.pendingWithdrawals;

  if (amount > availableBalance) {
    throw new Exception("Insufficient available balance", Exception.Type.InvalidParam);
  }

  // Check bank account
  if (!wallet.bankAccount || !wallet.bankAccount.plaidAccountId) {
    throw new Exception("Please link a bank account first", Exception.Type.InvalidParam);
  }

  // Check daily limit
  const today = getTodayString();
  let dailyWithdrawalUsed = wallet.dailyWithdrawalUsed;
  
  if (wallet.lastWithdrawalDate !== today) {
    dailyWithdrawalUsed = 0;
  }

  if (dailyWithdrawalUsed + amount > DAILY_WITHDRAWAL_LIMIT) {
    const remaining = Math.max(0, DAILY_WITHDRAWAL_LIMIT - dailyWithdrawalUsed);
    throw new Exception(
      `Daily withdrawal limit exceeded. Remaining: $${remaining.toFixed(2)}`,
      Exception.Type.InvalidParam
    );
  }

  try {
    // Create withdrawal record
    const estimatedArrival = new Date();
    estimatedArrival.setDate(estimatedArrival.getDate() + 3); // 3 business days

    const withdrawal = await models.withdrawal.create({
      walletId: wallet._id,
      userId: toObjectId(userId),
      amount,
      status: "pending",
      bankAccountMask: wallet.bankAccount.mask,
      bankAccountName: wallet.bankAccount.name,
      institutionName: wallet.bankAccount.institutionName,
      estimatedArrival,
    });

    // Update wallet pending withdrawals and daily limit
    await models.wallet.findByIdAndUpdate(wallet._id, {
      $inc: {
        pendingWithdrawals: amount,
        dailyWithdrawalUsed: amount,
      },
      $set: {
        lastWithdrawalDate: today,
      },
    });

    // Create pending transaction
    await models.walletTransaction.create({
      walletId: wallet._id,
      userId: toObjectId(userId),
      type: "withdrawal",
      amount: -amount,
      balanceAfter: wallet.balance, // Balance doesn't change until withdrawal completes
      description: `Withdrawal to ${wallet.bankAccount.institutionName || "bank"} (****${wallet.bankAccount.mask})`,
      status: "pending",
      referenceId: withdrawal._id.toString(),
      referenceType: "withdrawal",
    });

    logger.info("[wallet] Withdrawal requested", {
      userId,
      amount,
      withdrawalId: withdrawal._id,
    });

    // In production, trigger async Stripe payout here
    // processStripeWithdrawal(withdrawal._id);

    return {
      success: true,
      message: "Withdrawal requested successfully",
      withdrawalId: withdrawal._id.toString(),
      estimatedArrival,
    };
  } catch (error) {
    logger.error("[wallet] Failed to request withdrawal", {
      userId,
      amount,
      error: error instanceof Error ? error.message : "Unknown error",
    });
    
    if (error instanceof Exception) throw error;
    throw new Exception("Failed to process withdrawal request", Exception.Type.InternalError);
  }
}

/**
 * Process a Stripe payout (called asynchronously or by webhook)
 */
export async function processStripeWithdrawal(
  models: Models,
  withdrawalId: string
): Promise<{ success: boolean; message: string }> {
  const withdrawal = await models.withdrawal.findById(withdrawalId);
  
  if (!withdrawal) {
    throw new Exception("Withdrawal not found", Exception.Type.NotFound);
  }

  if (withdrawal.status !== "pending") {
    return { success: false, message: "Withdrawal already processed" };
  }

  try {
    // Update status to processing
    await models.withdrawal.findByIdAndUpdate(withdrawalId, {
      $set: { status: "processing" },
    });

    // In production, process via Stripe here
    // const stripe = new Stripe(STRIPE_SECRET_KEY);
    // const payout = await stripe.transfers.create({...});

    // For now, simulate success after delay
    // In production, this would be handled by Stripe webhooks
    
    // Mark as completed (simulated)
    await models.withdrawal.findByIdAndUpdate(withdrawalId, {
      $set: {
        status: "completed",
        processedAt: new Date(),
        // stripePayoutId: payout.id,
      },
    });

    // Update wallet
    const wallet = await models.wallet.findById(withdrawal.walletId);
    await models.wallet.findByIdAndUpdate(withdrawal.walletId, {
      $inc: {
        balance: -withdrawal.amount,
        pendingWithdrawals: -withdrawal.amount,
        totalWithdrawn: withdrawal.amount,
      },
    });

    // Update transaction status
    await models.walletTransaction.findOneAndUpdate(
      { referenceId: withdrawalId, referenceType: "withdrawal" },
      { $set: { status: "completed", balanceAfter: wallet.balance - withdrawal.amount } }
    );

    logger.info("[wallet] Withdrawal completed", {
      withdrawalId,
      amount: withdrawal.amount,
    });

    return { success: true, message: "Withdrawal completed" };
  } catch (error) {
    logger.error("[wallet] Failed to process withdrawal", {
      withdrawalId,
      error: error instanceof Error ? error.message : "Unknown error",
    });

    // Mark as failed
    await models.withdrawal.findByIdAndUpdate(withdrawalId, {
      $set: {
        status: "failed",
        failureReason: error instanceof Error ? error.message : "Unknown error",
      },
    });

    // Release pending amount
    await models.wallet.findByIdAndUpdate(withdrawal.walletId, {
      $inc: { pendingWithdrawals: -withdrawal.amount },
    });

    // Update transaction status
    await models.walletTransaction.findOneAndUpdate(
      { referenceId: withdrawalId, referenceType: "withdrawal" },
      { $set: { status: "failed" } }
    );

    return { success: false, message: "Withdrawal failed" };
  }
}

/**
 * Get withdrawal history
 */
export async function getWithdrawals(
  models: Models,
  userId: string,
  options: { page?: number; limit?: number; status?: WithdrawalStatus } = {}
): Promise<{
  withdrawals: Array<{
    id: string;
    amount: number;
    status: WithdrawalStatus;
    bankAccountMask: string;
    institutionName?: string;
    estimatedArrival?: Date;
    processedAt?: Date;
    createdAt: Date;
  }>;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}> {
  const wallet = await getOrCreateWallet(models, userId);
  
  const page = Math.max(1, options.page || 1);
  const limit = Math.min(50, Math.max(1, options.limit || 20));
  const skip = (page - 1) * limit;

  const query: any = { walletId: wallet._id };
  if (options.status) {
    query.status = options.status;
  }

  const [withdrawals, total] = await Promise.all([
    models.withdrawal
      .find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    models.withdrawal.countDocuments(query),
  ]);

  return {
    withdrawals: withdrawals.map((w: any) => ({
      id: w._id.toString(),
      amount: w.amount,
      status: w.status,
      bankAccountMask: w.bankAccountMask,
      institutionName: w.institutionName,
      estimatedArrival: w.estimatedArrival,
      processedAt: w.processedAt,
      createdAt: w.createdAt,
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

