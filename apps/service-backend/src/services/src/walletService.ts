import { Types } from "mongoose";
import logger from "../../utils/src/logger";
import { Exception } from "../../utils/src/exception";
import {
  IWallet,
  IWalletTransaction,
  TransactionType,
  WithdrawalStatus,
  IWalletLimits,
} from "@adipeli/shared-types";
import { createPayPalPayout, isPayPalConfigured } from "./paypalPayoutService";
import {
  coinsToUsd,
  formatCoinRateLabel,
  getCoinsPerUsd,
  usdToCoins,
} from "./coinConversion";
import { resolveUserCoinBalances } from "./userDisplayCoins";

// Configuration
const MIN_WITHDRAWAL_AMOUNT = parseFloat(process.env.MIN_WITHDRAWAL_AMOUNT || "20");
const MAX_WITHDRAWAL_AMOUNT = parseFloat(process.env.MAX_WITHDRAWAL_AMOUNT || "50");
const DAILY_WITHDRAWAL_LIMIT = parseFloat(process.env.DAILY_WITHDRAWAL_LIMIT || "50");

function maskPayPalEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain) return "***";
  const vis = local.slice(0, 2) || "*";
  return `${vis}***@${domain}`;
}

export function normalizePayPalEmail(email: string): string {
  return email.trim().toLowerCase();
}

function isValidPayPalEmailFormat(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

type Models = any;

function toObjectId(value: string | Types.ObjectId): Types.ObjectId {
  return value instanceof Types.ObjectId ? value : new Types.ObjectId(value);
}

function getTodayString(): string {
  return new Date().toISOString().split("T")[0];
}

async function reserveCoinsForWithdrawal(
  models: Models,
  userId: string,
  coinsDebited: number
): Promise<void> {
  if (coinsDebited <= 0) {
    throw new Exception("Invalid coin redemption amount", Exception.Type.InvalidParam);
  }
  const uid = toObjectId(userId);
  const user = await models.user.findById(uid).lean();
  const { withdrawableCoins } = resolveUserCoinBalances(user);
  if (coinsDebited > withdrawableCoins) {
    throw new Exception("Insufficient coin balance", Exception.Type.InvalidParam);
  }
  await models.user.findByIdAndUpdate(uid, {
    $inc: { coinsRedemptionPending: coinsDebited },
  });
}

async function releaseCoinReservation(
  models: Models,
  userId: string,
  coinsDebited: number
): Promise<void> {
  if (coinsDebited <= 0) return;
  await models.user.findByIdAndUpdate(toObjectId(userId), {
    $inc: { coinsRedemptionPending: -coinsDebited },
  });
}

async function finalizeCoinRedemption(
  models: Models,
  userId: string,
  coinsDebited: number
): Promise<void> {
  if (coinsDebited <= 0) return;
  await models.user.findByIdAndUpdate(toObjectId(userId), {
    $inc: {
      coinsRedemptionPending: -coinsDebited,
      coinsRedeemed: coinsDebited,
    },
  });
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
  displayCoins: number;
  withdrawableCoins: number;
  coinsPerUsd: number;
  coinRateLabel: string;
  paypal: {
    linked: boolean;
    emailMasked?: string;
    payoutsEnabled: boolean;
  };
  limits: IWalletLimits;
}> {
  const wallet = await getOrCreateWallet(models, userId) as any;
  const user = await models.user
    .findById(toObjectId(userId))
    .select("rewardsCashbackByTier promoCoins referralCoins coinsRedeemed coinsRedemptionPending")
    .lean();
  const coinBalances = resolveUserCoinBalances(user);
  const coinsPerUsd = getCoinsPerUsd();
  const availableBalance = coinsToUsd(coinBalances.withdrawableCoins, coinsPerUsd);

  // Reset daily limit if new day
  const today = getTodayString();
  let dailyWithdrawalUsed = wallet.dailyWithdrawalUsed;

  if (wallet.lastWithdrawalDate !== today) {
    dailyWithdrawalUsed = 0;
    await models.wallet.findByIdAndUpdate(wallet._id, {
      $set: { dailyWithdrawalUsed: 0, lastWithdrawalDate: today },
    });
  }

  const paypalEmail = wallet.paypalEmail as string | undefined;
  const linked = Boolean(paypalEmail);
  const payoutsReady = linked && isPayPalConfigured();

  return {
    balance: wallet.balance,
    availableBalance,
    totalEarned: wallet.totalEarned,
    totalWithdrawn: wallet.totalWithdrawn,
    pendingWithdrawals: wallet.pendingWithdrawals,
    currency: wallet.currency,
    displayCoins: coinBalances.displayCoins,
    withdrawableCoins: coinBalances.withdrawableCoins,
    coinsPerUsd,
    coinRateLabel: formatCoinRateLabel(coinsPerUsd),
    paypal: linked
      ? {
        linked: true,
        emailMasked: maskPayPalEmail(paypalEmail as string),
        payoutsEnabled: payoutsReady,
      }
      : { linked: false, payoutsEnabled: false },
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
 * Save the PayPal email that will receive Payouts (must match a PayPal account).
 */
export async function linkPayPalEmail(
  models: Models,
  userId: string,
  email: string
): Promise<{ success: boolean; emailMasked: string }> {
  const normalized = normalizePayPalEmail(email);
  if (!isValidPayPalEmailFormat(normalized)) {
    throw new Exception("Enter a valid PayPal email address", Exception.Type.InvalidParam);
  }

  const wallet = await getOrCreateWallet(models, userId);
  await models.wallet.findByIdAndUpdate(wallet._id, {
    $set: { paypalEmail: normalized },
  });

  logger.info("[wallet] PayPal email linked", { userId, emailMasked: maskPayPalEmail(normalized) });

  return { success: true, emailMasked: maskPayPalEmail(normalized) };
}

/**
 * Remove saved PayPal email so the user can link a different one (one email per user).
 */
export async function unlinkPayPalEmail(
  models: Models,
  userId: string
): Promise<{ success: boolean; message: string }> {
  const wallet = await getOrCreateWallet(models, userId);
  await models.wallet.findByIdAndUpdate(wallet._id, {
    $set: { paypalEmail: null },
  });
  logger.info("[wallet] PayPal email disconnected", { userId });
  return { success: true, message: "PayPal account disconnected" };
}

/**
 * Status for the Find app — whether the user can withdraw via PayPal.
 */
export async function getPayPalAccountStatus(
  models: Models,
  userId: string
): Promise<{
  linked: boolean;
  payoutsEnabled: boolean;
  emailMasked?: string;
}> {
  const wallet = await getOrCreateWallet(models, userId) as any;
  const paypalEmail = wallet.paypalEmail as string | undefined;
  if (!paypalEmail) {
    return { linked: false, payoutsEnabled: false };
  }
  return {
    linked: true,
    payoutsEnabled: isPayPalConfigured(),
    emailMasked: maskPayPalEmail(paypalEmail),
  };
}

/**
 * PayPal webhook (notifications) — log and reconcile payout item failures when possible.
 * Configure the same URL in the PayPal Developer Dashboard for your REST app.
 */
export async function handlePayPalWebhook(
  models: Models,
  body: Record<string, unknown>
): Promise<{ handled: boolean; message: string }> {
  const eventType = String(body.event_type || "");
  logger.info("[wallet] PayPal webhook", { eventType, id: body.id });

  const resource = body.resource as Record<string, unknown> | undefined;
  const payoutItem = resource?.payout_item as Record<string, unknown> | undefined;
  const senderItemId =
    (resource?.sender_item_id as string) ||
    (payoutItem?.sender_item_id as string) ||
    "";

  if (
    senderItemId &&
    Types.ObjectId.isValid(senderItemId) &&
    (eventType === "PAYMENT.PAYOUTS-ITEM.DENIED" || eventType === "PAYMENT.PAYOUTS-ITEM.FAILED")
  ) {
    const withdrawal = await models.withdrawal.findById(senderItemId);
    if (withdrawal && withdrawal.status === "completed") {
      logger.error("[wallet] PayPal reported failure after optimistic completion — manual review", {
        withdrawalId: senderItemId,
        eventType,
      });
    }
    return { handled: true, message: "Recorded" };
  }

  return { handled: false, message: eventType ? `Ignored: ${eventType}` : "Ignored" };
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

  // Get wallet and check coin-backed balance
  const wallet = await getOrCreateWallet(models, userId) as any;
  const user = await models.user
    .findById(toObjectId(userId))
    .select("rewardsCashbackByTier promoCoins referralCoins coinsRedeemed coinsRedemptionPending")
    .lean();
  const { withdrawableCoins } = resolveUserCoinBalances(user);
  const coinsPerUsd = getCoinsPerUsd();
  const coinsDebited = usdToCoins(amount, coinsPerUsd);
  const availableUsd = coinsToUsd(withdrawableCoins, coinsPerUsd);

  if (coinsDebited <= 0) {
    throw new Exception("Withdrawal amount is too small", Exception.Type.InvalidParam);
  }

  if (amount > availableUsd + 0.001) {
    throw new Exception("Insufficient available balance", Exception.Type.InvalidParam);
  }

  if (coinsDebited > withdrawableCoins) {
    throw new Exception("Insufficient coin balance", Exception.Type.InvalidParam);
  }

  const paypalEmail = wallet.paypalEmail as string | undefined;
  if (!paypalEmail) {
    throw new Exception(
      "Add your PayPal email in the wallet before withdrawing",
      Exception.Type.InvalidParam
    );
  }

  if (!isPayPalConfigured()) {
    throw new Exception(
      "PayPal payouts are not configured on the server",
      Exception.Type.InternalError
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

    const maskLocal = (paypalEmail.split("@")[0] || "paypal").slice(-4) || "****";
    const bankAccountMask = maskLocal;
    const bankAccountName = "PayPal";
    const institutionName = "PayPal";

    const withdrawal = await models.withdrawal.create({
      walletId: wallet._id,
      userId: toObjectId(userId),
      amount,
      coinsDebited,
      status: "pending",
      bankAccountMask,
      bankAccountName,
      institutionName,
      paypalRecipientEmail: paypalEmail,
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

    try {
      await reserveCoinsForWithdrawal(models, userId, coinsDebited);
    } catch (coinErr) {
      await models.wallet.findByIdAndUpdate(wallet._id, {
        $inc: { pendingWithdrawals: -amount, dailyWithdrawalUsed: -amount },
      });
      await models.withdrawal.findByIdAndUpdate(withdrawal._id, {
        $set: { status: "failed", failureReason: "Insufficient coin balance" },
      });
      throw coinErr;
    }

    // Create pending transaction record
    await models.walletTransaction.create({
      walletId: wallet._id,
      userId: toObjectId(userId),
      type: "withdrawal",
      amount: -amount,
      balanceAfter: wallet.balance,
      description: `Withdrawal to PayPal (${maskPayPalEmail(paypalEmail)})`,
      status: "pending",
      referenceId: withdrawal._id.toString(),
      referenceType: "withdrawal",
    });

    logger.info("[wallet] Withdrawal requested", {
      userId,
      amount,
      coinsDebited,
      withdrawalId: withdrawal._id,
      method: "paypal",
    });

    try {
      const paypalResult = await processPayPalWithdrawal(models, withdrawal._id.toString());
      return {
        success: true,
        message: paypalResult.message || "Withdrawal sent via PayPal",
        withdrawalId: withdrawal._id.toString(),
        estimatedArrival,
      };
    } catch (paypalError) {
      logger.error("[wallet] PayPal withdrawal processing failed after record creation", {
        userId,
        withdrawalId: withdrawal._id.toString(),
        error: paypalError instanceof Error ? paypalError.message : "Unknown error",
      });
      if (paypalError instanceof Exception) throw paypalError;
      throw new Exception("Failed to process PayPal payout", Exception.Type.InternalError);
    }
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
 * Process a PayPal Payouts API transfer for a pending withdrawal.
 */
export async function processPayPalWithdrawal(
  models: Models,
  withdrawalId: string
): Promise<{ success: boolean; message: string; paypalPayoutBatchId?: string }> {
  const withdrawal = await models.withdrawal.findById(withdrawalId);

  if (!withdrawal) {
    throw new Exception("Withdrawal not found", Exception.Type.NotFound);
  }

  if (withdrawal.status !== "pending") {
    return { success: false, message: "Withdrawal already processed" };
  }

  const wallet = await models.wallet.findById(withdrawal.walletId);

  if (!wallet) {
    throw new Exception("Wallet not found", Exception.Type.NotFound);
  }

  const w = wallet as any;
  const paypalEmail = (withdrawal as any).paypalRecipientEmail || w.paypalEmail;

  if (!paypalEmail || typeof paypalEmail !== "string") {
    throw new Exception("PayPal email missing on wallet", Exception.Type.InvalidParam);
  }

  try {
    await models.withdrawal.findByIdAndUpdate(withdrawalId, {
      $set: { status: "processing" },
    });

    const { payoutBatchId, batchStatus } = await createPayPalPayout({
      amount: withdrawal.amount,
      currency: w.currency || "USD",
      receiverEmail: normalizePayPalEmail(paypalEmail),
      senderItemId: withdrawalId,
      withdrawalId,
    });

    const estimatedArrival = new Date();
    estimatedArrival.setDate(estimatedArrival.getDate() + 1);

    await models.withdrawal.findByIdAndUpdate(withdrawalId, {
      $set: {
        status: "completed",
        processedAt: new Date(),
        paypalPayoutBatchId: payoutBatchId,
        paypalBatchStatus: batchStatus,
        estimatedArrival,
      },
    });

    const newBalance = Math.max(0, w.balance - withdrawal.amount);
    await models.wallet.findByIdAndUpdate(withdrawal.walletId, {
      $set: { balance: newBalance },
      $inc: {
        pendingWithdrawals: -withdrawal.amount,
        totalWithdrawn: withdrawal.amount,
      },
    });

    await models.walletTransaction.findOneAndUpdate(
      { referenceId: withdrawalId, referenceType: "withdrawal" },
      { $set: { status: "completed", balanceAfter: newBalance } }
    );

    await finalizeCoinRedemption(
      models,
      withdrawal.userId.toString(),
      Number((withdrawal as any).coinsDebited) || usdToCoins(withdrawal.amount)
    );

    logger.info("[wallet] Withdrawal completed via PayPal", {
      withdrawalId,
      payoutBatchId,
      batchStatus,
      amount: withdrawal.amount,
    });

    return {
      success: true,
      message: "Withdrawal processed successfully",
      paypalPayoutBatchId: payoutBatchId,
    };
  } catch (error) {
    logger.error("[wallet] Failed to process PayPal withdrawal", {
      withdrawalId,
      error: error instanceof Error ? error.message : "Unknown error",
    });

    await models.withdrawal.findByIdAndUpdate(withdrawalId, {
      $set: {
        status: "failed",
        failureReason: error instanceof Error ? error.message : "Unknown error",
      },
    });

    await models.wallet.findByIdAndUpdate(withdrawal.walletId, {
      $inc: {
        pendingWithdrawals: -withdrawal.amount,
        dailyWithdrawalUsed: -withdrawal.amount,
      },
    });

    await releaseCoinReservation(
      models,
      withdrawal.userId.toString(),
      Number((withdrawal as any).coinsDebited) || usdToCoins(withdrawal.amount)
    );

    await models.walletTransaction.findOneAndUpdate(
      { referenceId: withdrawalId, referenceType: "withdrawal" },
      { $set: { status: "failed" } }
    );

    const errMsg = error instanceof Error ? error.message : String(error);
    throw new Exception(errMsg, Exception.Type.InvalidParam);
  }
}

/**
 * Cancel a pending withdrawal. Only the owner of a pending withdrawal can
 * cancel; reverses the pending-balance hold and marks the linked transaction
 * as cancelled.
 */
export async function cancelWithdrawal(
  models: Models,
  userId: string,
  withdrawalId: string
): Promise<{ success: boolean; message: string; status: WithdrawalStatus }> {
  if (!Types.ObjectId.isValid(withdrawalId)) {
    throw new Exception("Invalid withdrawal id", Exception.Type.InvalidParam);
  }
  const uid = toObjectId(userId);
  const withdrawal = await models.withdrawal.findOne({ _id: withdrawalId, userId: uid });
  if (!withdrawal) {
    throw new Exception("Withdrawal not found", Exception.Type.NotFound);
  }
  if (withdrawal.status !== "pending") {
    throw new Exception(`Withdrawal cannot be cancelled (status: ${withdrawal.status})`, Exception.Type.InvalidParam);
  }

  // Reverse the pending-balance hold so funds return to available balance.
  await models.wallet.findByIdAndUpdate(withdrawal.walletId, {
    $inc: {
      pendingWithdrawals: -withdrawal.amount,
      dailyWithdrawalUsed: -withdrawal.amount,
    },
  });

  await releaseCoinReservation(
    models,
    userId,
    Number((withdrawal as any).coinsDebited) || usdToCoins(withdrawal.amount)
  );

  await models.withdrawal.findByIdAndUpdate(withdrawalId, {
    $set: {
      status: "cancelled",
      processedAt: new Date(),
      failureReason: "Cancelled by user",
    },
  });

  await models.walletTransaction.findOneAndUpdate(
    { referenceId: withdrawalId, referenceType: "withdrawal" },
    { $set: { status: "cancelled" } }
  );

  logger.info("[wallet] Withdrawal cancelled by user", { userId, withdrawalId });

  return { success: true, message: "Withdrawal cancelled", status: "cancelled" as WithdrawalStatus };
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
    coinsDebited?: number;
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
      coinsDebited: w.coinsDebited,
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

