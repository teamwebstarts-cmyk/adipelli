import { randomBytes } from "crypto";
import { Types } from "mongoose";
import { UserRole } from "@adipeli/shared-types/src/user";
import logger from "../../utils/src/logger";
import { Exception } from "../../utils/src/exception";
import {
  getStoreNotificationRecipients,
  sendNotificationToUser,
} from "../../controller/src/helper/pushNotification";
import {
  AIReceiptResult,
  normalizeTransactionId,
  receiptHasCoffeeOrTea,
} from "./receiptAIService";
import { clearUserPurchaseProfile } from "./userProfileBuilder";

/** Calendar “cycle” length for UI (days 1–(n−1) = scans, last day = claim). */
export const STREAK_CYCLE_DAYS = parseInt(
  process.env.STREAK_CYCLE_DAYS || process.env.STREAK_MAX_DAYS || "7",
  10
);
/** Consecutive valid scan days before a reward code is issued; last cycle day is claim-only. */
const _req = parseInt(process.env.STREAK_REQUIRED_SCANS || "6", 10);
export const STREAK_REQUIRED_SCANS = Math.min(
  Math.max(Number.isFinite(_req) && _req > 0 ? _req : 6, 1),
  STREAK_CYCLE_DAYS
);
const REFERRAL_REFERRER_MAX_EARNINGS = parseFloat(
  process.env.REFERRAL_REFERRER_MAX_EARNINGS || "50"
);
const AI_CONFIDENCE_THRESHOLD = parseFloat(
  process.env.STREAK_AI_CONFIDENCE_THRESHOLD || "0.60"
);

type Models = any;

// Generates a unique 12-character reward code using only unambiguous uppercase chars.
// Uses crypto-quality randomness. Example: "A3K8M2N7P4Q1"
const REWARD_CODE_CHARS = "ABCDEFGHJKMNPQRSTVWXYZ23456789";
function generateRewardCode(): string {
  const bytes = randomBytes(12);
  return Array.from(bytes)
    .map((b) => REWARD_CODE_CHARS[b % REWARD_CODE_CHARS.length])
    .join("");
}

function toObjectId(value: string | Types.ObjectId) {
  return value instanceof Types.ObjectId ? value : new Types.ObjectId(value);
}

function isObjectIdEqual(a: any, b: any) {
  if (!a || !b) return false;
  return a.toString() === b.toString();
}

function getTxnConfidence(
  transactionId: string | null,
  confidence: number
): "HIGH" | "MEDIUM" | "LOW" | "NONE" {
  if (!transactionId) return "NONE";
  if (confidence >= 0.85) return "HIGH";
  if (confidence >= 0.65) return "MEDIUM";
  return "LOW";
}

function isAiFailure(aiResult: AIReceiptResult) {
  return (
    !aiResult.storeName &&
    !aiResult.transactionId &&
    !aiResult.receiptDate &&
    !aiResult.receiptTime &&
    aiResult.items.length === 0 &&
    !aiResult.coffeeDetected &&
    aiResult.confidence <= 0
  );
}

function isDuplicateKeyError(error: any) {
  return error?.code === 11000;
}

/** Persist a reward-claim row so History tab shows "Free coffee claimed". */
export async function ensureRewardClaimHistoryRow(
  models: Models,
  userId: Types.ObjectId | string,
  storeId: Types.ObjectId | string,
  storeName: string,
  claimAt: Date,
  timezone?: string
) {
  const receiptDate = timezone
    ? claimAt.toLocaleDateString("en-CA", { timeZone: timezone })
    : claimAt.toISOString().split("T")[0];
  const normalizedUserId = toObjectId(userId);
  const normalizedStoreId = toObjectId(storeId);
  const exists = await models.receiptScan.exists({
    userId: normalizedUserId,
    storeId: normalizedStoreId,
    validationStatus: "reward_claimed",
    receiptDate,
  });
  if (exists) return;

  await models.receiptScan.create({
    userId: normalizedUserId,
    storeId: normalizedStoreId,
    merchantName: storeName,
    receiptDate,
    validationStatus: "reward_claimed",
    totalAmount: 0,
    coffeeDetected: true,
    flaggedForReview: false,
  });
}

function buildRestoreUpdate(previous: any) {
  const update: any = {
    $set: {
      currentStreak: previous.currentStreak || 0,
      longestStreak: previous.longestStreak || 0,
      totalCompletedCycles: previous.totalCompletedCycles || 0,
      status: previous.status || "active",
      ...(previous.lastScanDate != null ? { lastScanDate: previous.lastScanDate } : {}),
      ...(previous.streakStartDate != null ? { streakStartDate: previous.streakStartDate } : {}),
      ...(previous.rewardIssuedAt != null ? { rewardIssuedAt: previous.rewardIssuedAt } : {}),
      ...(previous.rewardCode != null ? { rewardCode: previous.rewardCode } : {}),
    },
  };

  const unset: Record<string, 1> = {
    ...(previous.lastScanDate == null ? { lastScanDate: 1 } : {}),
    ...(previous.streakStartDate == null ? { streakStartDate: 1 } : {}),
    ...(previous.rewardIssuedAt == null ? { rewardIssuedAt: 1 } : {}),
    ...(previous.rewardCode == null ? { rewardCode: 1 } : {}),
  };

  if (Object.keys(unset).length > 0) {
    update.$unset = unset;
  }

  return update;
}

async function restoreStreakRecord(models: Models, previous: any) {
  await models.streakRecord.findByIdAndUpdate(
    previous._id,
    buildRestoreUpdate(previous),
    { new: false }
  );
}

async function findOrCreateStreakRecord(
  models: Models,
  userId: Types.ObjectId,
  storeId: Types.ObjectId
) {
  const existing = await models.streakRecord.findOne({ userId, storeId });
  if (existing) {
    return existing;
  }

  try {
    return await models.streakRecord.create({
      userId,
      storeId,
      currentStreak: 0,
      longestStreak: 0,
      totalCompletedCycles: 0,
      status: "active",
    });
  } catch (error) {
    if (!isDuplicateKeyError(error)) {
      throw error;
    }

    return models.streakRecord.findOne({ userId, storeId });
  }
}

export function getTodayInTimezone(timezone?: string) {
  try {
    const now = new Date();
    if (timezone) {
      return now.toLocaleDateString("en-CA", { timeZone: timezone });
    }
    return now.toISOString().split("T")[0];
  } catch {
    return new Date().toISOString().split("T")[0];
  }
}

export function isConsecutiveDay(lastDate: string, today: string) {
  const last = new Date(`${lastDate}T00:00:00Z`);
  const current = new Date(`${today}T00:00:00Z`);
  const diffMs = current.getTime() - last.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);
  return diffDays === 1;
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = i - 1;
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const next = Math.min(row[j] + 1, row[j - 1] + 1, prev + cost);
      prev = row[j];
      row[j] = next;
    }
  }
  return row[b.length];
}

export function matchStoreName(
  receiptStoreName: string,
  partnerStoreName: string,
  aliases: string[] = []
) {
  if (!receiptStoreName) return false;

  const normalize = (value: string) =>
    value
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "")
      .trim();

  const receiptNorm = normalize(receiptStoreName);
  const candidates = [partnerStoreName, ...aliases]
    .filter(Boolean)
    .map((candidate) => normalize(candidate));

  for (const candidate of candidates) {
    if (!candidate) continue;
    if (receiptNorm === candidate) return true;
    if (receiptNorm.includes(candidate) || candidate.includes(receiptNorm)) {
      return true;
    }
    // ponytail: OCR often swaps one letter (e.g. Adipelly vs Adipelli).
    const minLen = Math.min(receiptNorm.length, candidate.length);
    if (minLen >= 5 && levenshtein(receiptNorm, candidate) <= 1) {
      return true;
    }
  }

  return false;
}

async function saveRejectedScan(
  models: Models,
  userId: string,
  storeId: string,
  imageUrl: string | undefined,
  aiResult: AIReceiptResult,
  reason:
    | "DUPLICATE_RECEIPT"
    | "ALREADY_SCANNED_TODAY"
    | "STORE_NOT_PARTNER"
    | "STORE_MISMATCH"
    | "DATE_MISMATCH"
    | "DATE_NOT_FOUND"
    | "COFFEE_NOT_FOUND"
    | "LOW_IMAGE_QUALITY"
    | "AI_FAILED",
  fallbackReceiptDate?: string
) {
  try {
    // Avoid E11000 on legacy/unique indexes when txn id + date are missing (multiple AI failures).
    const normalizedTxn =
      normalizeTransactionId(aiResult.transactionId) ||
      `rej-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    await models.receiptScan.create({
      userId: toObjectId(userId),
      storeId: toObjectId(storeId),
      ...(imageUrl ? { imageUrl } : {}),
      merchantName: aiResult.storeName,
      receiptDate: aiResult.receiptDate || fallbackReceiptDate,
      receiptTime: aiResult.receiptTime,
      items: aiResult.items,
      totalAmount: aiResult.totalAmount,
      coffeeDetected: aiResult.coffeeDetected,
      transactionId: aiResult.transactionId,
      normalizedTxnId: normalizedTxn,
      aiConfidenceScore: aiResult.confidence,
      txnIdConfidence: getTxnConfidence(aiResult.transactionId, aiResult.confidence),
      validationStatus: "rejected",
      rejectionReason: reason,
      flaggedForReview: aiResult.confidence < AI_CONFIDENCE_THRESHOLD,
    });
  } catch (error) {
    logger.error("[StreakService] Failed to save rejected scan", error);
  }
}

async function notifyStoreRecipients(
  models: Models,
  store: any,
  notification: { title: string; body: string; data?: Record<string, string> }
) {
  const recipients = await getStoreNotificationRecipients(models.store, models.user, store);
  await Promise.all(
    recipients.map((recipient) =>
      sendNotificationToUser(
        models.notification,
        recipient.userId,
        recipient.pushToken,
        notification
      )
    )
  );
}

export async function processReceiptScan(
  models: Models,
  userId: string,
  storeId: string,
  aiResult: AIReceiptResult,
  imageUrl?: string,
  userTimezone?: string,
  onPromoEarnings?: (earnings: { coinsCredited: number; claimsCompleted: number; promoProductIds: string[]; perPromo: any[] }) => void
): Promise<{
  success: boolean;
  dayNumber?: number;
  streakCompleted?: boolean;
  message: string;
  rejectionReason?: string;
}> {
  const today = getTodayInTimezone(userTimezone);
  const normalizedStoreId = toObjectId(storeId);
  const normalizedUserId = toObjectId(userId);

  logger.info("[Streak:Flow] process:start", {
    userId: userId?.toString(),
    storeId: storeId?.toString(),
    today,
    aiStore: aiResult.storeName,
    aiDate: aiResult.receiptDate,
    coffeeDetected: aiResult.coffeeDetected,
    confidence: aiResult.confidence,
  });

  if (isAiFailure(aiResult)) {
    await saveRejectedScan(models, userId, storeId, imageUrl, aiResult, "AI_FAILED", today);
    return {
      success: false,
      message: "We couldn't read that receipt clearly. Please try again.",
      rejectionReason: "AI_FAILED",
    };
  }

  const store = await models.store.findById(normalizedStoreId).lean();
  if (!store || !store.isStreakPartner) {
    await saveRejectedScan(
      models,
      userId,
      storeId,
      imageUrl,
      aiResult,
      "STORE_NOT_PARTNER",
      today
    );
    return {
      success: false,
      message: "This store is not currently part of Coffee Streak.",
      rejectionReason: "STORE_NOT_PARTNER",
    };
  }

  const streakRecord = await models.streakRecord.findOne({
    userId: normalizedUserId,
    storeId: normalizedStoreId,
  });

  if (streakRecord?.status === "completed") {
    return {
      success: false,
      message:
        "Your free coffee is waiting for store confirmation. Ask the store to confirm before starting a new streak.",
      rejectionReason: "PENDING_REDEMPTION",
    };
  }

  const existingValidScanToday = await models.receiptScan.findOne({
    userId: normalizedUserId,
    storeId: normalizedStoreId,
    receiptDate: today,
    validationStatus: "valid",
  });
  if (existingValidScanToday) {
    return {
      success: false,
      message: "You already scanned a valid receipt for this store today.",
      rejectionReason: "ALREADY_SCANNED_TODAY",
    };
  }

  // Priority 1: Check if receipt is readable (date must be present)
  if (!aiResult.receiptDate) {
    await saveRejectedScan(
      models,
      userId,
      storeId,
      imageUrl,
      aiResult,
      "DATE_NOT_FOUND",
      today
    );
    return {
      success: false,
      message: "We couldn't find the date on this receipt. Make sure the full receipt including the date is visible in the photo.",
      rejectionReason: "DATE_NOT_FOUND",
    };
  }

  // Priority 2: Check confidence threshold
  if (aiResult.confidence < AI_CONFIDENCE_THRESHOLD) {
    await saveRejectedScan(
      models,
      userId,
      storeId,
      imageUrl,
      aiResult,
      "LOW_IMAGE_QUALITY",
      today
    );
    return {
      success: false,
      message: "We couldn't verify this receipt clearly enough. Please retake the photo in better lighting.",
      rejectionReason: "LOW_IMAGE_QUALITY",
    };
  }

  // Priority 3: Check store name match (most important user-actionable error)
  const aliases = Array.isArray(store.streakConfig?.aliases)
    ? store.streakConfig.aliases
    : [];
  if (!aiResult.storeName || !matchStoreName(aiResult.storeName, store.name, aliases)) {
    await saveRejectedScan(
      models,
      userId,
      storeId,
      imageUrl,
      aiResult,
      "STORE_MISMATCH",
      today
    );
    return {
      success: false,
      message: `This receipt is from "${aiResult.storeName || "an unknown store"}", not ${store.name}.`,
      rejectionReason: "STORE_MISMATCH",
    };
  }

  // Priority 4: Check date match
  if (aiResult.receiptDate !== today) {
    await saveRejectedScan(
      models,
      userId,
      storeId,
      imageUrl,
      aiResult,
      "DATE_MISMATCH",
      today
    );
    return {
      success: false,
      message: `This receipt is from ${aiResult.receiptDate}, but only today's receipts (${today}) count toward your streak.`,
      rejectionReason: "DATE_MISMATCH",
    };
  }

  // Priority 5: Check for coffee item
  if (!receiptHasCoffeeOrTea(aiResult.coffeeDetected, aiResult.items)) {
    await saveRejectedScan(
      models,
      userId,
      storeId,
      imageUrl,
      aiResult,
      "COFFEE_NOT_FOUND",
      today
    );
    return {
      success: false,
      message: "No coffee or tea item was detected on that receipt.",
      rejectionReason: "COFFEE_NOT_FOUND",
    };
  }

  const normalizedTxnId = normalizeTransactionId(aiResult.transactionId);
  if (normalizedTxnId) {
    const duplicateTxn = await models.receiptScan.findOne({
      normalizedTxnId,
      storeId: normalizedStoreId,
      receiptDate: aiResult.receiptDate,
      validationStatus: "valid",
    });
    if (duplicateTxn) {
      await saveRejectedScan(
        models,
        userId,
        storeId,
        imageUrl,
        aiResult,
        "DUPLICATE_RECEIPT",
        today
      );
      return {
        success: false,
        message: "That receipt has already been used for Coffee Streak.",
        rejectionReason: "DUPLICATE_RECEIPT",
      };
    }
  }

  const record =
    streakRecord ||
    (await findOrCreateStreakRecord(models, normalizedUserId, normalizedStoreId));

  if (!record) {
    throw new Exception(
      "Unable to initialize a streak record for this store",
      Exception.Type.InternalError
    );
  }

  let newStreak = 1;
  if (record.status === "active" && record.lastScanDate) {
    if (record.lastScanDate === today) {
      return {
        success: false,
        message: "You already scanned a valid receipt for this store today.",
        rejectionReason: "ALREADY_SCANNED_TODAY",
      };
    }

    if (isConsecutiveDay(record.lastScanDate, today)) {
      newStreak = (record.currentStreak || 0) + 1;
    }
  }

  const streakCompleted = newStreak >= STREAK_REQUIRED_SCANS;
  logger.info("[Streak:Flow] process:streak-calc", {
    userId: userId?.toString(),
    storeId: storeId?.toString(),
    previousStreak: record.currentStreak || 0,
    newStreak,
    streakCompleted,
    requiredScans: STREAK_REQUIRED_SCANS,
    cycleDays: STREAK_CYCLE_DAYS,
  });
  const updatePayload: any = {
    currentStreak: newStreak,
    longestStreak: Math.max(record.longestStreak || 0, newStreak),
    lastScanDate: today,
    status: streakCompleted ? "completed" : "active",
    ...(newStreak === 1 ? { streakStartDate: new Date() } : {}),
    ...(streakCompleted
      ? {
        rewardIssuedAt: new Date(),
        totalCompletedCycles: (record.totalCompletedCycles || 0) + 1,
        rewardCode: generateRewardCode(),
      }
      : {}),
  };

  const updatedRecord = await models.streakRecord.findOneAndUpdate(
    {
      _id: record._id,
      status: record.status,
      currentStreak: record.currentStreak || 0,
      totalCompletedCycles: record.totalCompletedCycles || 0,
      lastScanDate: record.lastScanDate ?? null,
    },
    { $set: updatePayload },
    { new: true }
  );

  if (!updatedRecord) {
    return {
      success: false,
      message: "Today's receipt was already processed for this store.",
      rejectionReason: "ALREADY_SCANNED_TODAY",
    };
  }

  try {
    await models.receiptScan.create({
      userId: normalizedUserId,
      storeId: normalizedStoreId,
      streakRecordId: updatedRecord._id,
      ...(imageUrl ? { imageUrl } : {}),
      merchantName: aiResult.storeName,
      receiptDate: aiResult.receiptDate || today,
      receiptTime: aiResult.receiptTime,
      items: aiResult.items,
      totalAmount: aiResult.totalAmount,
      coffeeDetected: aiResult.coffeeDetected,
      transactionId: aiResult.transactionId,
      normalizedTxnId,
      aiConfidenceScore: aiResult.confidence,
      txnIdConfidence: getTxnConfidence(aiResult.transactionId, aiResult.confidence),
      validationStatus: "valid",
      flaggedForReview: false,
      dayNumber: newStreak,
    });
  } catch (error: any) {
    await restoreStreakRecord(models, record);

    if (isDuplicateKeyError(error)) {
      const duplicateReason = error?.keyPattern?.normalizedTxnId
        ? "DUPLICATE_RECEIPT"
        : "ALREADY_SCANNED_TODAY";
      return {
        success: false,
        message:
          duplicateReason === "DUPLICATE_RECEIPT"
            ? "That receipt has already been used for Coffee Streak."
            : "You already scanned a valid receipt for this store today.",
        rejectionReason: duplicateReason,
      };
    }

    logger.error("[StreakService] Failed to create valid receipt scan", error);
    throw error;
  }

  clearUserPurchaseProfile(String(userId));

  // ----------------------------------------------------------------
  // Promotional Products hook — evaluates the receipt against every
  // active promo and credits `User.promoCoins` when a claim completes.
  // Wrapped in try/catch so a failure of the promo engine NEVER breaks
  // the existing streak flow.
  // ----------------------------------------------------------------
  try {
    const { evaluatePromosForReceipt } = await import("./promoMatchService");
    const purchaseId =
      normalizedTxnId ||
      `scan-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const earnings = await evaluatePromosForReceipt(
      { models },
      {
        userId,
        storeId,
        purchaseId,
        totalSpend: Number(aiResult.totalAmount) || 0,
        items: Array.isArray(aiResult.items)
          ? aiResult.items.map((it: any) => ({
            rawName: it?.name,
            normalizedName: it?.name,
            productId: it?.productId,
            quantity: Number(it?.quantity) || 1,
            price: Number(it?.price) || 0,
          }))
          : [],
      },
    );
    if (onPromoEarnings) {
      try {
        onPromoEarnings(earnings);
      } catch (cbErr) {
        logger.warn("[StreakService] onPromoEarnings callback failed (ignored)", cbErr);
      }
    }
  } catch (promoErr) {
    // Never break the scan because the promo engine failed.
    logger.warn("[StreakService] promoMatchService failed (ignored)", promoErr);
  }

  // Check for referral completion (first scan ever)
  if (newStreak === 1) {
    try {
      const { completeReferral } = await import("./referralService");
      const referralResult = await completeReferral(models, userId);
      if (referralResult.success) {
        logger.info("[StreakService] Referral rewards credited on first scan", {
          userId,
          referrerReward: referralResult.referrerReward,
          referredReward: referralResult.referredReward,
        });
        if (
          referralResult.referrerHitReferralEarningsCap &&
          referralResult.referrerId
        ) {
          try {
            const refUser = await models.user
              .findById(referralResult.referrerId)
              .select("pushToken name")
              .lean();
            if (refUser) {
              const maxLabel =
                REFERRAL_REFERRER_MAX_EARNINGS % 1 === 0
                  ? REFERRAL_REFERRER_MAX_EARNINGS.toFixed(0)
                  : REFERRAL_REFERRER_MAX_EARNINGS.toFixed(2);
              await sendNotificationToUser(
                models.notification,
                referralResult.referrerId,
                (refUser as { pushToken?: string }).pushToken,
                {
                  title: "Referral reward limit",
                  body: `You can only earn up to $${maxLabel} from referral rewards. No bonus was added to your wallet for this invite; your friend still received their welcome reward.`,
                  data: { type: "referral_referrer_cap" },
                }
              );
            }
          } catch (notifyErr) {
            logger.warn("[StreakService] Referrer cap notification failed", {
              referrerId: referralResult.referrerId,
              error:
                notifyErr instanceof Error ? notifyErr.message : String(notifyErr),
            });
          }
        }
      }
    } catch (referralError) {
      // Don't fail the streak if referral processing fails
      logger.error("[StreakService] Failed to process referral completion", {
        userId,
        error: referralError instanceof Error ? referralError.message : "Unknown error",
      });
    }
  }

  if (streakCompleted) {
    const customer = await models.user
      .findById(normalizedUserId)
      .select("name pushToken")
      .lean();

    await Promise.all([
      notifyStoreRecipients(models, store, {
        title: "Coffee Streak Completed",
        body: `${(customer as any)?.name || "A customer"} completed their ${STREAK_REQUIRED_SCANS}-day coffee streak at ${store.name}.`,
        data: {
          type: "streak_completed",
          storeId: normalizedStoreId.toString(),
          streakRecordId: updatedRecord._id.toString(),
        },
      }),
      customer
        ? sendNotificationToUser(
          models.notification,
          (customer as any)._id.toString(),
          (customer as any).pushToken,
          {
            title: "Reward Unlocked! ☕",
            body: `You completed your ${STREAK_REQUIRED_SCANS}-day Coffee Streak at ${store.name}. Claim your free coffee on day ${STREAK_CYCLE_DAYS} — open the app for your barcode.`,
            data: {
              type: "streak_completed",
              storeId: normalizedStoreId.toString(),
              streakRecordId: updatedRecord._id.toString(),
            },
          }
        )
        : Promise.resolve(),
    ]);
  }

  logger.info("[Streak:Flow] process:success", {
    userId: userId?.toString(),
    storeId: storeId?.toString(),
    dayNumber: newStreak,
    streakCompleted,
    rewardCode: streakCompleted ? updatedRecord.rewardCode : undefined,
  });

  return {
    success: true,
    dayNumber: newStreak,
    streakCompleted,
    message: streakCompleted
      ? `You unlocked your free coffee. Show the barcode at ${store.name} on day ${STREAK_CYCLE_DAYS} of your week (or any time until it is scanned).`
      : `Day ${newStreak} of ${STREAK_REQUIRED_SCANS} scans complete.`,
  };
}


export async function redeemByBarcode(
  models: Models,
  rewardCode: string,
  actorUser: any
): Promise<{ success: boolean; message: string; customerName?: string }> {
  if (!actorUser?._id) {
    throw new Exception("Authentication required", Exception.Type.AuthFailed);
  }

  if (!rewardCode || typeof rewardCode !== "string" || rewardCode.trim() === "") {
    throw new Exception("Reward code is required", Exception.Type.InvalidParam);
  }

  const normalizedCode = rewardCode.trim().toUpperCase();

  // First do a read-only lookup to return specific error messages by status.
  const existing = await models.streakRecord
    .findOne({ rewardCode: normalizedCode })
    .lean();

  if (!existing) {
    throw new Exception(
      "Invalid barcode. This reward code does not exist.",
      Exception.Type.NotFound
    );
  }

  if (existing.status === "redeemed") {
    throw new Exception(
      "This reward has already been claimed.",
      Exception.Type.AlreadyExists
    );
  }

  if (existing.status === "expired") {
    throw new Exception(
      "This reward has expired and is no longer valid.",
      Exception.Type.InvalidParam
    );
  }

  if (existing.status !== "completed") {
    throw new Exception(
      "This customer has not completed their streak yet.",
      Exception.Type.InvalidParam
    );
  }

  const store = await models.store.findById(existing.storeId);
  if (!store) {
    throw new Exception("Store not found", Exception.Type.NotFound);
  }

  const actorUserId = actorUser._id.toString();
  const isAuthorized =
    actorUser.role === UserRole.ADMIN ||
    isObjectIdEqual(store.ownerId, actorUserId) ||
    (Array.isArray(store.storeManagers) &&
      store.storeManagers.some((managerId: any) =>
        isObjectIdEqual(managerId, actorUserId)
      ));

  if (!isAuthorized) {
    throw new Exception(
      "You are not authorised to redeem rewards for this store.",
      Exception.Type.AuthFailed
    );
  }

  const customer = await models.user
    .findById(existing.userId)
    .select("name pushToken timezone")
    .lean();

  const todayCustomer = getTodayInTimezone((customer as any)?.timezone);
  const supersedeResult = await models.receiptScan.updateMany(
    {
      userId: toObjectId(existing.userId),
      storeId: toObjectId(existing.storeId),
      receiptDate: todayCustomer,
      validationStatus: "valid",
    },
    { $set: { validationStatus: "superseded" } }
  );
  logger.info("[Streak:Flow] redeem:supersede", {
    userId: String(existing.userId),
    storeId: String(existing.storeId),
    receiptDate: todayCustomer,
    modifiedCount: supersedeResult.modifiedCount,
  });

  // Atomic update: the condition `{ rewardCode, status: "completed" }` ensures only one
  // concurrent request wins. If another request already redeemed it between the read above
  // and this write, `findOneAndUpdate` returns null and we throw a clear error.
  const redeemed = await models.streakRecord.findOneAndUpdate(
    { rewardCode: normalizedCode, status: "completed" },
    {
      $set: {
        status: "redeemed",
        currentStreak: 0,
        rewardIssuedAt: existing.rewardIssuedAt || new Date(),
        lastRedeemedAt: new Date(),
        streakStartDate: new Date(),
      },
      $unset: { rewardCode: 1, lastScanDate: 1 },
    },
    { new: false }
  );

  if (!redeemed) {
    throw new Exception(
      "This reward has already been claimed.",
      Exception.Type.AlreadyExists
    );
  }

  logger.info("[Streak:Flow] redeem:success", {
    userId: String(existing.userId),
    storeId: String(existing.storeId),
    customerName: (customer as any)?.name || "Customer",
  });

  try {
    await ensureRewardClaimHistoryRow(
      models,
      existing.userId,
      existing.storeId,
      store.name,
      new Date(),
      (customer as any)?.timezone
    );
  } catch (claimHistErr) {
    logger.warn("[StreakService] reward claim history row failed (ignored)", {
      userId: String(existing.userId),
      error: claimHistErr instanceof Error ? claimHistErr.message : String(claimHistErr),
    });
  }

  if (customer) {
    await sendNotificationToUser(
      models.notification,
      (customer as any)._id.toString(),
      (customer as any).pushToken,
      {
        title: "Free Coffee Confirmed! ☕",
        body: `Your free coffee at ${store.name} has been confirmed. You can start a new streak today with a new receipt.`,
        data: {
          type: "streak_redeemed",
          storeId: store._id.toString(),
          streakRecordId: existing._id.toString(),
        },
      }
    );
  }

  const customerName: string = (customer as any)?.name || "Customer";
  logger.info(
    `[StreakService] Reward redeemed via barcode for ${customerName} at store ${store.name}`
  );

  return {
    success: true,
    message: `Reward confirmed! ${customerName} has been given their free coffee.`,
    customerName,
  };
}

export async function handleStoreStreakOff(
  models: Models,
  storeId: string,
  storeName: string
) {
  const affectedRecords = await models.streakRecord.find({
    storeId: toObjectId(storeId),
    status: { $in: ["active", "completed"] },
  });

  if (affectedRecords.length === 0) {
    return 0;
  }

  await models.streakRecord.updateMany(
    {
      storeId: toObjectId(storeId),
      status: { $in: ["active", "completed"] },
    },
    {
      $set: {
        status: "expired",
        currentStreak: 0,
      },
    }
  );

  await Promise.all(
    affectedRecords.map(async (record: any) => {
      const user = await models.user.findById(record.userId).lean();
      if (!user) return;
      await sendNotificationToUser(
        models.notification,
        user._id.toString(),
        user.pushToken,
        {
          title: "Coffee Streak Ended",
          body: `The Coffee Streak program at ${storeName} has ended, so your current progress there has been reset.`,
          data: {
            type: "streak_expired",
            storeId,
          },
        }
      );
    })
  );

  logger.info("[StreakService] Expired store streaks", {
    storeId,
    affectedRecords: affectedRecords.length,
  });
  return affectedRecords.length;
}

export async function getOwnerAccessibleStores(models: Models, user: any) {
  if (!user?._id) {
    throw new Exception("Authentication required", Exception.Type.AuthFailed);
  }

  if (![UserRole.OWNER, UserRole.STORE_MANAGER, UserRole.ADMIN].includes(user.role)) {
    throw new Exception("Owner access required", Exception.Type.AuthFailed);
  }

  if (user.role === UserRole.ADMIN) {
    return models.store.find({}).lean();
  }

  return models.store
    .find({
      $or: [{ ownerId: user._id }, { storeManagers: user._id }],
    })
    .lean();
}
