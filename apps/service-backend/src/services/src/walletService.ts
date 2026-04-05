import { Types } from "mongoose";
import Stripe from "stripe";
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

// Initialize Stripe client (lazy loaded)
let stripeClient: any = null;

function getStripeClient(): any {
  if (!stripeClient) {
    if (!STRIPE_SECRET_KEY) {
      throw new Exception("Stripe secret key not configured", Exception.Type.InternalError);
    }
    stripeClient = new (Stripe as any)(STRIPE_SECRET_KEY, {
      apiVersion: "2025-03-31.basil",
    });
  }
  return stripeClient;
}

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
 * Create or get Stripe Connect Express account for user
 * This allows us to send payouts to the user's bank account
 */
export async function createStripeConnectAccount(
  models: Models,
  userId: string,
  email: string
): Promise<{ accountId: string; onboardingUrl?: string }> {
  const stripe = getStripeClient();
  
  // Check if user already has a Stripe account
  const wallet = await getOrCreateWallet(models, userId) as any;
  
  if (wallet.stripeConnectedAccountId) {
    // Return existing account
    return { accountId: wallet.stripeConnectedAccountId };
  }

  try {
    // Create Express account for easier onboarding
    const account = await stripe.accounts.create({
      type: "express",
      country: "US",
      email: email,
      capabilities: {
        transfers: { requested: true },
      },
      metadata: {
        userId: userId,
        walletId: wallet._id.toString(),
      },
    });

    // Save to wallet
    await models.wallet.findByIdAndUpdate(wallet._id, {
      $set: { stripeConnectedAccountId: account.id },
    });

    // Create onboarding link
    const accountLink = await stripe.accountLinks.create({
      account: account.id,
      refresh_url: `${process.env.CLIENT_URL}/wallet/stripe-refresh`,
      return_url: `${process.env.CLIENT_URL}/wallet/stripe-complete`,
      type: "account_onboarding",
    });

    logger.info("[wallet] Created Stripe Connect account", {
      userId,
      accountId: account.id,
    });

    return {
      accountId: account.id,
      onboardingUrl: accountLink.url,
    };
  } catch (error) {
    logger.error("[wallet] Failed to create Stripe Connect account", {
      userId,
      error: error instanceof Error ? error.message : "Unknown error",
    });
    throw new Exception("Failed to create payment account", Exception.Type.InternalError);
  }
}

/**
 * Get Stripe Connect account status
 */
export async function getStripeAccountStatus(
  models: Models,
  userId: string
): Promise<{
  hasAccount: boolean;
  accountId?: string;
  isVerified: boolean;
  payoutsEnabled: boolean;
  requiresAction: boolean;
  onboardingUrl?: string;
}> {
  const wallet = await getOrCreateWallet(models, userId) as any;
  
  if (!wallet.stripeConnectedAccountId) {
    return {
      hasAccount: false,
      isVerified: false,
      payoutsEnabled: false,
      requiresAction: true,
    };
  }

  try {
    const stripe = getStripeClient();
    const account = await stripe.accounts.retrieve(wallet.stripeConnectedAccountId);

    const requiresAction = !account.details_submitted || !account.payouts_enabled;
    
    let onboardingUrl: string | undefined;
    if (requiresAction) {
      const accountLink = await stripe.accountLinks.create({
        account: wallet.stripeConnectedAccountId,
        refresh_url: `${process.env.CLIENT_URL}/wallet/stripe-refresh`,
        return_url: `${process.env.CLIENT_URL}/wallet/stripe-complete`,
        type: "account_onboarding",
      });
      onboardingUrl = accountLink.url;
    }

    return {
      hasAccount: true,
      accountId: wallet.stripeConnectedAccountId,
      isVerified: account.details_submitted || false,
      payoutsEnabled: account.payouts_enabled || false,
      requiresAction,
      onboardingUrl,
    };
  } catch (error) {
    logger.error("[wallet] Failed to get Stripe account status", {
      userId,
      error: error instanceof Error ? error.message : "Unknown error",
    });
    return {
      hasAccount: true,
      accountId: wallet.stripeConnectedAccountId,
      isVerified: false,
      payoutsEnabled: false,
      requiresAction: true,
    };
  }
}

/**
 * Handle Stripe webhook events for payout status updates
 */
export async function handleStripeWebhook(
  models: Models,
  event: any // Stripe.Event - using any for compatibility
): Promise<{ handled: boolean; message: string }> {
  logger.info("[wallet] Processing Stripe webhook", {
    type: event.type,
    id: event.id,
  });

  switch (event.type) {
    case "transfer.created":
    case "transfer.reversed":
    case "transfer.updated": {
      const transfer = event.data.object as any; // Stripe.Transfer
      const withdrawalId = transfer.metadata?.withdrawalId;
      
      if (!withdrawalId) {
        logger.warn("[wallet] Transfer webhook missing withdrawalId", { transferId: transfer.id });
        return { handled: false, message: "Missing withdrawal reference" };
      }

      const status = event.type === "transfer.reversed" ? "failed" : "completed";
      
      await models.withdrawal.findByIdAndUpdate(withdrawalId, {
        $set: {
          status,
          stripeTransferId: transfer.id,
          ...(status === "completed" ? { processedAt: new Date() } : {}),
          ...(status === "failed" ? { failureReason: "Transfer reversed" } : {}),
        },
      });

      logger.info("[wallet] Updated withdrawal from webhook", {
        withdrawalId,
        status,
        transferId: transfer.id,
      });

      return { handled: true, message: `Withdrawal ${status}` };
    }

    case "payout.paid":
    case "payout.failed": {
      const payout = event.data.object as any; // Stripe.Payout
      const withdrawalId = payout.metadata?.withdrawalId;
      
      if (!withdrawalId) {
        return { handled: false, message: "Missing withdrawal reference" };
      }

      const status = event.type === "payout.paid" ? "completed" : "failed";
      
      await models.withdrawal.findByIdAndUpdate(withdrawalId, {
        $set: {
          status,
          stripePayoutId: payout.id,
          ...(status === "completed" ? { processedAt: new Date() } : {}),
          ...(status === "failed" ? { failureReason: payout.failure_message || "Payout failed" } : {}),
        },
      });

      // If failed, release pending amount
      if (status === "failed") {
        const withdrawal = await models.withdrawal.findById(withdrawalId);
        if (withdrawal) {
          await models.wallet.findByIdAndUpdate(withdrawal.walletId, {
            $inc: { pendingWithdrawals: -withdrawal.amount },
          });
          
          await models.walletTransaction.findOneAndUpdate(
            { referenceId: withdrawalId, referenceType: "withdrawal" },
            { $set: { status: "failed" } }
          );
        }
      }

      logger.info("[wallet] Processed payout webhook", {
        withdrawalId,
        status,
        payoutId: payout.id,
      });

      return { handled: true, message: `Payout ${status}` };
    }

    case "account.updated": {
      const account = event.data.object as any; // Stripe.Account
      
      // Update wallet with account status
      await models.wallet.findOneAndUpdate(
        { stripeConnectedAccountId: account.id },
        {
          $set: {
            kycStatus: account.details_submitted ? "verified" : "pending",
            ...(account.details_submitted ? { kycVerifiedAt: new Date() } : {}),
          },
        }
      );

      logger.info("[wallet] Updated account status from webhook", {
        accountId: account.id,
        detailsSubmitted: account.details_submitted,
        payoutsEnabled: account.payouts_enabled,
      });

      return { handled: true, message: "Account updated" };
    }

    default:
      return { handled: false, message: `Unhandled event type: ${event.type}` };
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

  // Require either Stripe Connect or a Plaid bank account
  const stripeAccountId = wallet.stripeConnectedAccountId;
  const hasPlaidAccount = wallet.bankAccount && wallet.bankAccount.plaidAccountId;

  if (!stripeAccountId && !hasPlaidAccount) {
    throw new Exception(
      "Please set up your payout account (Stripe) before withdrawing",
      Exception.Type.InvalidParam
    );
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
    const estimatedArrival = new Date();
    estimatedArrival.setDate(estimatedArrival.getDate() + 3);

    // Use Stripe account name when no Plaid bank account is linked
    const bankAccountMask = hasPlaidAccount ? wallet.bankAccount!.mask : "stripe";
    const bankAccountName = hasPlaidAccount ? wallet.bankAccount!.name : "Stripe Connect";
    const institutionName = hasPlaidAccount ? wallet.bankAccount!.institutionName : "Stripe";

    const withdrawal = await models.withdrawal.create({
      walletId: wallet._id,
      userId: toObjectId(userId),
      amount,
      status: "pending",
      bankAccountMask,
      bankAccountName,
      institutionName,
      estimatedArrival,
    });

    // Reserve balance for pending withdrawal
    await models.wallet.findByIdAndUpdate(wallet._id, {
      $inc: {
        pendingWithdrawals: amount,
        dailyWithdrawalUsed: amount,
      },
      $set: {
        lastWithdrawalDate: today,
      },
    });

    // Create pending transaction record
    await models.walletTransaction.create({
      walletId: wallet._id,
      userId: toObjectId(userId),
      type: "withdrawal",
      amount: -amount,
      balanceAfter: wallet.balance,
      description: `Withdrawal to ${institutionName} (****${bankAccountMask})`,
      status: "pending",
      referenceId: withdrawal._id.toString(),
      referenceType: "withdrawal",
    });

    logger.info("[wallet] Withdrawal requested", {
      userId,
      amount,
      withdrawalId: withdrawal._id,
      method: stripeAccountId ? "stripe" : "plaid",
    });

    // Process via Stripe Connect immediately when connected
    if (stripeAccountId) {
      try {
        const stripeResult = await processStripeWithdrawal(models, withdrawal._id.toString());
        return {
          success: true,
          message: stripeResult.message || "Withdrawal initiated via Stripe",
          withdrawalId: withdrawal._id.toString(),
          estimatedArrival,
        };
      } catch (stripeError) {
        logger.error("[wallet] Stripe withdrawal processing failed after record creation", {
          userId,
          withdrawalId: withdrawal._id.toString(),
          error: stripeError instanceof Error ? stripeError.message : "Unknown error",
        });
        if (stripeError instanceof Exception) throw stripeError;
        throw new Exception("Failed to process Stripe payout", Exception.Type.InternalError);
      }
    }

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
 * Process a Stripe payout for withdrawal
 * Uses Stripe Connect to transfer funds to user's connected account
 */
export async function processStripeWithdrawal(
  models: Models,
  withdrawalId: string
): Promise<{ success: boolean; message: string; stripePayoutId?: string }> {
  const withdrawal = await models.withdrawal.findById(withdrawalId);
  
  if (!withdrawal) {
    throw new Exception("Withdrawal not found", Exception.Type.NotFound);
  }

  if (withdrawal.status !== "pending") {
    return { success: false, message: "Withdrawal already processed" };
  }

  // Get wallet with bank account details
  const wallet = await models.wallet.findById(withdrawal.walletId).select("+bankAccount.stripeExternalAccountId");
  
  if (!wallet) {
    throw new Exception("Wallet not found", Exception.Type.NotFound);
  }

  try {
    // Update status to processing
    await models.withdrawal.findByIdAndUpdate(withdrawalId, {
      $set: { status: "processing" },
    });

    const stripe = getStripeClient();
    
    // Convert amount to cents (Stripe uses smallest currency unit)
    const amountInCents = Math.round(withdrawal.amount * 100);
    
    let stripePayoutId: string;
    let estimatedArrival: Date;

    // Check if user has a Stripe connected account
    if (wallet.stripeConnectedAccountId) {
      // Transfer to connected account, then payout
      const transfer = await stripe.transfers.create({
        amount: amountInCents,
        currency: "usd",
        destination: wallet.stripeConnectedAccountId,
        metadata: {
          withdrawalId: withdrawalId,
          userId: wallet.userId.toString(),
          walletId: wallet._id.toString(),
        },
      });

      logger.info("[wallet] Stripe transfer created", {
        withdrawalId,
        transferId: transfer.id,
        amount: withdrawal.amount,
      });

      stripePayoutId = transfer.id;
      // Estimate 2-3 business days for payout
      estimatedArrival = new Date();
      estimatedArrival.setDate(estimatedArrival.getDate() + 3);
    } else {
      // For users without connected accounts, we'll create a pending record
      // Admin will need to process manually or user needs to set up Stripe Connect
      logger.warn("[wallet] No Stripe connected account for user", {
        withdrawalId,
        walletId: wallet._id.toString(),
      });

      // In test mode, simulate the payout
      if (STRIPE_SECRET_KEY?.startsWith("sk_test_")) {
        logger.info("[wallet] TEST MODE: Simulating Stripe payout", { withdrawalId });
        stripePayoutId = `sim_payout_${withdrawalId}`;
        estimatedArrival = new Date();
        estimatedArrival.setDate(estimatedArrival.getDate() + 3);
      } else {
        throw new Exception(
          "Bank account not connected to Stripe. Please link your bank account.",
          Exception.Type.InvalidParam
        );
      }
    }

    // Mark as completed (in production, this would be done via webhook)
    await models.withdrawal.findByIdAndUpdate(withdrawalId, {
      $set: {
        status: "completed",
        processedAt: new Date(),
        stripePayoutId: stripePayoutId,
        estimatedArrival: estimatedArrival,
      },
    });

    // Update wallet balances
    const newBalance = Math.max(0, wallet.balance - withdrawal.amount);
    await models.wallet.findByIdAndUpdate(withdrawal.walletId, {
      $set: { balance: newBalance },
      $inc: {
        pendingWithdrawals: -withdrawal.amount,
        totalWithdrawn: withdrawal.amount,
      },
    });

    // Update transaction status
    await models.walletTransaction.findOneAndUpdate(
      { referenceId: withdrawalId, referenceType: "withdrawal" },
      { $set: { status: "completed", balanceAfter: newBalance } }
    );

    logger.info("[wallet] Withdrawal completed via Stripe", {
      withdrawalId,
      stripePayoutId,
      amount: withdrawal.amount,
      estimatedArrival,
    });

    return { 
      success: true, 
      message: "Withdrawal processed successfully",
      stripePayoutId,
    };
  } catch (error) {
    logger.error("[wallet] Failed to process Stripe withdrawal", {
      withdrawalId,
      error: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : undefined,
    });

    // Mark as failed
    await models.withdrawal.findByIdAndUpdate(withdrawalId, {
      $set: {
        status: "failed",
        failureReason: error instanceof Error ? error.message : "Unknown error",
      },
    });

    // Release pending amount and daily limit back (transfer never completed)
    await models.wallet.findByIdAndUpdate(withdrawal.walletId, {
      $inc: {
        pendingWithdrawals: -withdrawal.amount,
        dailyWithdrawalUsed: -withdrawal.amount,
      },
    });

    // Update transaction status
    await models.walletTransaction.findOneAndUpdate(
      { referenceId: withdrawalId, referenceType: "withdrawal" },
      { $set: { status: "failed" } }
    );

    const errMsg = error instanceof Error ? error.message : String(error);
    const stripeErr = error as { type?: string; code?: string; message?: string };
    const isStripe =
      typeof stripeErr?.type === "string" && String(stripeErr.type).includes("Stripe");

    // Insufficient *platform* balance — app wallet balance is separate from Stripe's ledger
    const insufficientPlatform =
      stripeErr?.code === "balance_insufficient" || errMsg.includes("insufficient available funds");

    if (isStripe && insufficientPlatform) {
      throw new Exception(
        "Your app wallet balance is separate from your Stripe platform balance. " +
          "Transfers are paid from the platform Stripe account. In test mode, add funds: " +
          "Stripe Dashboard → Test mode → Balance, or charge a test payment with card " +
          "4000000000000077 to increase available balance. See stripe.com/docs/testing#available-balance",
        Exception.Type.InvalidParam
      );
    }

    if (isStripe) {
      throw new Exception(
        `Stripe could not complete the payout: ${errMsg}`,
        Exception.Type.InvalidParam
      );
    }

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

