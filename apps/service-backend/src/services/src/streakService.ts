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
} from "./receiptAIService";

const STREAK_MAX_DAYS = parseInt(process.env.STREAK_MAX_DAYS || "7", 10);
const AI_CONFIDENCE_THRESHOLD = parseFloat(
  process.env.STREAK_AI_CONFIDENCE_THRESHOLD || "0.60"
);

type Models = any;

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
    },
  };

  const unset: Record<string, 1> = {
    ...(previous.lastScanDate == null ? { lastScanDate: 1 } : {}),
    ...(previous.streakStartDate == null ? { streakStartDate: 1 } : {}),
    ...(previous.rewardIssuedAt == null ? { rewardIssuedAt: 1 } : {}),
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
  }

  return false;
}

async function saveRejectedScan(
  models: Models,
  userId: string,
  storeId: string,
  imageUrl: string,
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
    await models.receiptScan.create({
      userId: toObjectId(userId),
      storeId: toObjectId(storeId),
      imageUrl,
      merchantName: aiResult.storeName,
      receiptDate: aiResult.receiptDate || fallbackReceiptDate,
      receiptTime: aiResult.receiptTime,
      items: aiResult.items,
      totalAmount: aiResult.totalAmount,
      coffeeDetected: aiResult.coffeeDetected,
      transactionId: aiResult.transactionId,
      normalizedTxnId: normalizeTransactionId(aiResult.transactionId),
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
  imageUrl: string,
  userTimezone?: string
) {
  const today = getTodayInTimezone(userTimezone);
  const normalizedStoreId = toObjectId(storeId);
  const normalizedUserId = toObjectId(userId);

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
      rejectionReason: "ALREADY_SCANNED_TODAY",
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
  if (!aiResult.coffeeDetected) {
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

  const streakCompleted = newStreak >= STREAK_MAX_DAYS;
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
      imageUrl,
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

  if (streakCompleted) {
    const customer = await models.user.findById(normalizedUserId).select("name").lean();
    await notifyStoreRecipients(models, store, {
      title: "Coffee Streak Completed",
      body: `${customer?.name || "A customer"} completed their ${STREAK_MAX_DAYS}-day coffee streak at ${store.name}.`,
      data: {
        type: "streak_completed",
        storeId: normalizedStoreId.toString(),
        streakRecordId: updatedRecord._id.toString(),
      },
    });
  }

  return {
    success: true,
    dayNumber: newStreak,
    streakCompleted,
    message: streakCompleted
      ? `You completed your ${STREAK_MAX_DAYS}-day Coffee Streak. Show this at the store to claim your free coffee.`
      : `Day ${newStreak} of ${STREAK_MAX_DAYS} complete.`,
  };
}

export async function confirmReward(
  models: Models,
  streakRecordId: string,
  actorUser: any
) {
  if (!actorUser?._id) {
    throw new Exception("Authentication required", Exception.Type.AuthFailed);
  }

  const streakRecord = await models.streakRecord.findById(streakRecordId);
  if (!streakRecord) {
    throw new Exception("Streak record not found", Exception.Type.NotFound);
  }

  if (streakRecord.status !== "completed") {
    throw new Exception(
      "This streak is not waiting for reward confirmation",
      Exception.Type.InvalidParam
    );
  }

  const store = await models.store.findById(streakRecord.storeId);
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
      "You are not allowed to confirm rewards for this store",
      Exception.Type.AuthFailed
    );
  }

  streakRecord.status = "redeemed";
  streakRecord.currentStreak = 0;
  streakRecord.rewardIssuedAt = streakRecord.rewardIssuedAt || new Date();
  await streakRecord.save();

  const customer = await models.user.findById(streakRecord.userId).lean();
  if (customer) {
    await sendNotificationToUser(
      models.notification,
      customer._id.toString(),
      customer.pushToken,
      {
        title: "Free Coffee Confirmed",
        body: `Your free coffee at ${store.name} has been confirmed. Your next streak can start tomorrow.`,
        data: {
          type: "streak_redeemed",
          storeId: store._id.toString(),
          streakRecordId: streakRecord._id.toString(),
        },
      }
    );
  }

  return streakRecord;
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
