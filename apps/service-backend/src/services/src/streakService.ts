import Fuse from 'fuse.js';
import { Model, Types } from 'mongoose';
import logger from '../../utils/src/logger';
import { analyzeReceipt, normalizeTransactionId, AIReceiptResponse } from './receiptAIService';

// ---- Types ----
export interface ScanReceiptInput {
  userId: string;
  imageBuffer: Buffer;
  mimeType: string;
  imageUrl: string;
  timezone: string;
  deviceInfo: { platform: string; appVersion: string };
}

export type ScanRejectionReason =
  | 'ALREADY_SCANNED_TODAY'
  | 'DATE_MISMATCH'
  | 'STORE_NOT_PARTNER'
  | 'DUPLICATE_RECEIPT'
  | 'COFFEE_NOT_FOUND'
  | 'AI_FAILED'
  | 'LOW_IMAGE_QUALITY';

export interface ScanResult {
  success: boolean;
  rejectionReason?: ScanRejectionReason;
  message: string;
  streakDay?: number;
  totalDays?: number;
  streakCompleted?: boolean;
  flaggedForReview?: boolean;
  receiptScanId?: string;
}

interface ModelsParam {
  streakRecord: Model<any>;
  receiptScan: Model<any>;
  store: Model<any>;
  coupon: Model<any>;
  user: Model<any>;
  notification: Model<any>;
}

// ---- Helpers ----
function getTodayInTimezone(tz: string): string {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' });
    return formatter.format(new Date()); // "YYYY-MM-DD"
  } catch {
    // Fallback to UTC
    return new Date().toISOString().slice(0, 10);
  }
}

function getYesterdayInTimezone(tz: string): string {
  const yesterday = new Date(Date.now() - 86400000);
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' });
    return formatter.format(yesterday);
  } catch {
    return yesterday.toISOString().slice(0, 10);
  }
}

function buildSoftKey(aiResult: AIReceiptResponse, storeId: string): string | null {
  const parts = [
    aiResult.storeName || '',
    aiResult.receiptDate || '',
    aiResult.totalAmount?.toString() || '',
    aiResult.items?.length?.toString() || '0',
  ].filter(Boolean);
  if (parts.length < 2) return null;
  return `${storeId}:${parts.join(':').toUpperCase().replace(/\s+/g, '')}`;
}

// ---- Main Service ----
export async function processScanReceipt(
  input: ScanReceiptInput,
  models: ModelsParam
): Promise<ScanResult> {
  const { userId, imageBuffer, mimeType, imageUrl, timezone, deviceInfo } = input;
  const today = getTodayInTimezone(timezone);
  const yesterday = getYesterdayInTimezone(timezone);
  const maxDays = parseInt(process.env.STREAK_MAX_DAYS || '7', 10);
  const confidenceThreshold = parseFloat(process.env.STREAK_AI_CONFIDENCE_THRESHOLD || '0.60');

  logger.info(`[Streak] processScanReceipt — userId=${userId}, timezone=${timezone}, platform=${deviceInfo.platform}`);

  // ---- Step 1: Call AI Vision ----
  const aiResult = await analyzeReceipt(imageBuffer, mimeType);
  if (!aiResult.success || !aiResult.parsed) {
    logger.error(`[Streak] AI analysis failed for userId=${userId}: ${aiResult.error}`);
    return { success: false, rejectionReason: 'AI_FAILED', message: 'Could not analyze your receipt. Please try again with a clearer photo.' };
  }
  const ai = aiResult.parsed;
  logger.info(`[Streak] AI extracted — store="${ai.storeName}", coffee="${ai.coffeeDetected}", txnId="${ai.transactionId}", date="${ai.receiptDate}", confidence=${ai.confidence}`);

  // ---- Step 2: Match store (fuzzy) ----
  const partnerStores = await models.store.find({ isStreakPartner: true, 'streakConfig.isActive': true }).lean();
  if (partnerStores.length === 0) {
    return { success: false, rejectionReason: 'STORE_NOT_PARTNER', message: 'No partner stores available for the streak program.' };
  }

  const matchedStore = matchStore(ai.storeName, partnerStores);
  if (!matchedStore) {
    logger.warn(`[Streak] Store not matched — receipt store="${ai.storeName}", userId=${userId}, ${partnerStores.length} partners available`);
    return { success: false, rejectionReason: 'STORE_NOT_PARTNER', message: "This store isn't in the program yet." };
  }
  const storeId = matchedStore._id.toString();
  logger.info(`[Streak] Store matched — "${ai.storeName}" => "${matchedStore.name}" (${storeId})`);

  // ---- Step 3: Get or create StreakRecord for this user+store ----
  let streakRecord = await models.streakRecord.findOne({ userId, storeId });
  if (!streakRecord) {
    streakRecord = new models.streakRecord({
      userId: new Types.ObjectId(userId),
      storeId: new Types.ObjectId(storeId),
      currentStreak: 0,
      longestStreak: 0,
      totalCompletedCycles: 0,
      status: 'active',
      lastScanDate: null,
      streakStartDate: null,
    });
    await streakRecord.save();
  }

  // ---- Step 4: Already scanned today? (atomic check) ----
  if (streakRecord.lastScanDate === today) {
    return { success: false, rejectionReason: 'ALREADY_SCANNED_TODAY', message: "You already scanned a receipt today. Come back tomorrow to keep your streak!" };
  }

  // ---- Step 5: Streak still active? Check if streak was broken (missed day) ----
  if (streakRecord.currentStreak > 0 && streakRecord.lastScanDate && streakRecord.lastScanDate !== yesterday) {
    // Missed a day — reset streak
    streakRecord.currentStreak = 0;
    streakRecord.streakStartDate = null;
    streakRecord.status = 'active';
    await streakRecord.save();
    logger.info(`[Streak] User ${userId} missed a day, streak reset at store ${storeId}`);
  }

  // ---- Step 6: If streak already completed, don't allow new scans until reward claimed ----
  if (streakRecord.status === 'completed' || streakRecord.status === 'redeemed') {
    return { success: false, rejectionReason: 'ALREADY_SCANNED_TODAY', message: "Your streak is complete! Claim your free coffee first." };
  }

  // ---- Step 7: Receipt date check ----
  if (ai.receiptDate && ai.receiptDate !== today) {
    return { success: false, rejectionReason: 'DATE_MISMATCH', message: "This receipt is from a different day. Only today's receipts count." };
  }

  // ---- Step 8: Coffee detected? ----
  if (!ai.coffeeDetected) {
    return { success: false, rejectionReason: 'COFFEE_NOT_FOUND', message: "We couldn't find a coffee item here. Make sure your coffee is on the receipt." };
  }

  // ---- Step 9: Deduplication (normalizedTxnId + storeId + receiptDate) ----
  const normalizedTxnId = normalizeTransactionId(ai.transactionId);
  if (normalizedTxnId) {
    const duplicate = await models.receiptScan.findOne({
      normalizedTxnId,
      storeId: new Types.ObjectId(storeId),
      'receiptData.receiptDate': today,
    });
    if (duplicate) {
      return { success: false, rejectionReason: 'DUPLICATE_RECEIPT', message: "This receipt has already been used. Each receipt can only be scanned once." };
    }
  }

  // ---- Step 10: Soft key dedup (when no txnId) ----
  const softKey = normalizedTxnId ? null : buildSoftKey(ai, storeId);
  if (softKey) {
    const softDup = await models.receiptScan.findOne({ softKey });
    if (softDup) {
      return { success: false, rejectionReason: 'DUPLICATE_RECEIPT', message: "This receipt has already been used. Each receipt can only be scanned once." };
    }
  }

  // ---- Step 11: Flag low confidence for manual review ----
  const flaggedForReview = ai.confidence < confidenceThreshold;

  // ---- Step 12: Increment streak (atomic) ----
  const newDay = streakRecord.currentStreak + 1;
  const streakCompleted = newDay >= maxDays;

  const updateResult = await models.streakRecord.findOneAndUpdate(
    {
      _id: streakRecord._id,
      lastScanDate: { $ne: today }, // Atomic guard against double-tap
    },
    {
      $set: {
        currentStreak: newDay,
        lastScanDate: today,
        status: streakCompleted ? 'completed' : 'active',
        streakStartDate: newDay === 1 ? new Date() : streakRecord.streakStartDate,
        longestStreak: Math.max(streakRecord.longestStreak, newDay),
        ...(streakCompleted ? { rewardIssuedAt: new Date() } : {}),
      },
    },
    { new: true }
  );

  if (!updateResult) {
    logger.warn(`[Streak] Atomic guard triggered — double-tap detected for userId=${userId}, storeId=${storeId}`);
    return { success: false, rejectionReason: 'ALREADY_SCANNED_TODAY', message: "You already scanned a receipt today. Come back tomorrow to keep your streak!" };
  }

  logger.info(`[Streak] Streak incremented — userId=${userId}, storeId=${storeId}, day=${newDay}/${maxDays}, completed=${streakCompleted}, flagged=${flaggedForReview}`);

  // ---- Step 13: Create ReceiptScan record ----
  const receiptScan = new models.receiptScan({
    userId: new Types.ObjectId(userId),
    streakRecordId: streakRecord._id,
    storeId: new Types.ObjectId(storeId),
    normalizedTxnId,
    rawTxnId: ai.transactionId,
    txnIdConfidence: normalizedTxnId ? (ai.confidence >= 0.8 ? 'HIGH' : ai.confidence >= 0.5 ? 'MEDIUM' : 'LOW') : 'NONE',
    softKey,
    receiptData: {
      merchantName: ai.storeName || '',
      receiptDate: today,
      receiptTime: ai.receiptTime,
      items: ai.items || [],
      totalAmount: ai.totalAmount,
      coffeeDetected: ai.coffeeDetected,
      aiConfidenceScore: ai.confidence,
    },
    imageUrl,
    validationStatus: flaggedForReview ? 'pending_review' : 'valid',
    rejectionReason: null,
    streakDayAwarded: newDay,
    flaggedForReview,
    scanMethod: 'ai_image',
    deviceInfo,
  });
  await receiptScan.save();

  // ---- Step 14: Update user streakStats ----
  await models.user.findByIdAndUpdate(userId, {
    $set: {
      'streakStats.currentStreak': newDay,
      'streakStats.lastStreakActivity': new Date(),
      timezone,
    },
  });

  // ---- Step 15: If streak completed, send push ----
  if (streakCompleted) {
    try {
      const customer = await models.user.findById(userId).select('pushToken name').lean() as any;
      if (customer?.pushToken) {
        const { sendPushNotification } = await import('../../controller/src/helper/pushNotification');
        await sendPushNotification(customer.pushToken, {
          userId,
          title: 'You earned a FREE coffee!',
          body: `Your 7-day streak at ${matchedStore.name} is complete! Visit the store to claim your free coffee.`,
          data: { type: 'streak_completed', storeId, storeName: matchedStore.name },
        });
      }
    } catch (err: any) {
      logger.warn('[Streak] Failed to send completion push:', err.message);
    }
  }

  const message = streakCompleted
    ? `Congratulations! You completed your 7-day streak at ${matchedStore.name}! Visit the store to claim your free coffee.`
    : `Day ${newDay} of ${maxDays} — ${flaggedForReview ? 'Your receipt is under review. We\'ll notify you in a few hours.' : 'keep going!'}`;

  return {
    success: true,
    message,
    streakDay: newDay,
    totalDays: maxDays,
    streakCompleted,
    flaggedForReview,
    receiptScanId: receiptScan._id.toString(),
  };
}

// ---- Store matching with fuse.js ----
function matchStore(merchantName: string | null, stores: any[]): any | null {
  if (!merchantName) return null;

  // Build searchable list: store name + all aliases
  const searchItems: Array<{ store: any; name: string }> = [];
  for (const store of stores) {
    searchItems.push({ store, name: store.name });
    if (store.streakConfig?.aliases) {
      for (const alias of store.streakConfig.aliases) {
        searchItems.push({ store, name: alias });
      }
    }
  }

  const fuse = new Fuse(searchItems, {
    keys: ['name'],
    threshold: 0.4,
    includeScore: true,
  });

  const results = fuse.search(merchantName);
  if (results.length > 0 && results[0].score !== undefined && results[0].score <= 0.4) {
    return results[0].item.store;
  }

  return null;
}

// ---- Owner: Confirm reward (coffee given) ----
export async function confirmReward(
  streakRecordId: string,
  ownerUserId: string,
  models: ModelsParam
): Promise<{ success: boolean; message: string }> {
  logger.info(`[Streak] confirmReward — streakRecordId=${streakRecordId}, ownerUserId=${ownerUserId}`);

  const record = await models.streakRecord.findById(streakRecordId).populate('storeId', 'ownerId name');
  if (!record) {
    logger.warn(`[Streak] confirmReward failed — record not found: ${streakRecordId}`);
    return { success: false, message: 'Streak record not found.' };
  }

  // Verify the owner owns the store
  const store = record.storeId;
  if (!store || store.ownerId.toString() !== ownerUserId) {
    return { success: false, message: 'You are not authorized for this store.' };
  }

  if (record.status !== 'completed') {
    return { success: false, message: 'This streak has not been completed or was already redeemed.' };
  }

  // Mark as redeemed and reset streak
  record.status = 'redeemed';
  record.currentStreak = 0;
  record.streakStartDate = null;
  record.rewardIssuedAt = null;
  record.totalCompletedCycles += 1;
  await record.save();

  // Update user stats
  await models.user.findByIdAndUpdate(record.userId, {
    $inc: { 'streakStats.totalCyclesCompleted': 1 },
    $set: { 'streakStats.currentStreak': 0 },
  });

  // Send push to customer
  try {
    const customer = await models.user.findById(record.userId).select('pushToken').lean() as any;
    if (customer?.pushToken) {
      const { sendPushNotification } = await import('../../controller/src/helper/pushNotification');
      await sendPushNotification(customer.pushToken, {
        userId: record.userId.toString(),
        title: 'Your free coffee has been confirmed!',
        body: `Enjoy your coffee at ${(store as any).name}! Start a new streak anytime.`,
        data: { type: 'streak_reward_confirmed', storeId: (store as any)._id.toString() },
      });
    }
  } catch (err: any) {
    logger.warn('[Streak] Failed to send reward confirmed push:', err.message);
  }

  logger.info(`[Streak] Reward confirmed — streakRecordId=${streakRecordId}, customerId=${record.userId}, storeId=${(store as any)._id}`);
  return { success: true, message: 'Free coffee confirmed! Customer streak has been reset.' };
}

// ---- Owner: Get completed streaks for their store ----
export async function getOwnerCompletions(
  ownerUserId: string,
  models: ModelsParam
): Promise<any[]> {
  // Find stores owned by this user
  const stores = await models.store.find({
    ownerId: new Types.ObjectId(ownerUserId),
    isStreakPartner: true,
  }).select('_id name').lean();

  if (stores.length === 0) return [];

  const storeIds = stores.map((s: any) => s._id);

  const completions = await models.streakRecord
    .find({ storeId: { $in: storeIds }, status: 'completed' })
    .populate('userId', 'name email phone')
    .populate('storeId', 'name')
    .sort({ rewardIssuedAt: -1 })
    .lean();

  return completions;
}

// ---- Handle store turning off streak plan ----
export async function handleStoreStreakOff(
  storeId: string,
  models: ModelsParam
): Promise<void> {
  // Find all completed (unclaimed) rewards for this store
  const pendingRewards = await models.streakRecord.find({
    storeId: new Types.ObjectId(storeId),
    status: 'completed',
  }).populate('userId', 'pushToken').lean() as any[];

  const store = await models.store.findById(storeId).select('name').lean() as any;
  const storeName = store?.name || 'the store';

  for (const record of pendingRewards) {
    await models.streakRecord.findByIdAndUpdate(record._id, { status: 'expired' });

    // Notify customer
    try {
      if (record.userId?.pushToken) {
        const { sendPushNotification } = await import('../../controller/src/helper/pushNotification');
        await sendPushNotification(record.userId.pushToken, {
          userId: record.userId._id.toString(),
          title: 'Streak program ended',
          body: `The streak program at ${storeName} has ended. Your unclaimed reward has expired.`,
          data: { type: 'streak_expired', storeId },
        });
      }
    } catch (err: any) {
      logger.warn('[Streak] Failed to send expiry push:', err.message);
    }
  }

  logger.info(`[Streak] Store ${storeId} turned off streak. ${pendingRewards.length} pending rewards expired.`);
}
