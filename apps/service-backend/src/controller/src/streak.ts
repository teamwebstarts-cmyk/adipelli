import express, { Request } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { UserRole } from "@adipeli/shared-types/src/user";
import { upload } from "../../config/storage";
import { uploadToGCS } from "../../config/storage";
import { processScanReceipt, confirmReward, getOwnerCompletions } from "../../services/src/streakService";
import logger from "../../utils/src/logger";

const router = express.Router();

// ===== Customer Endpoints =====

/**
 * GET /streak/status — Get current streak status for the authenticated user
 */
const getStatus = async (req: Request) => {
  const StreakRecord = (req as any).models.streakRecord;
  const Store = (req as any).models.store;
  const user = (req as any).user;

  if (user.role !== UserRole.CUSTOMER) {
    throw new Exception("Only customers can access streak status", Exception.Type.AuthFailed);
  }

  // Find all streak records for this user
  const records = await StreakRecord.find({ userId: user._id })
    .populate('storeId', 'name location photos')
    .sort({ updatedAt: -1 })
    .lean();

  // Also get partner stores near the user for discovery
  const partnerStores = await Store.find({ isStreakPartner: true, 'streakConfig.isActive': true })
    .select('name location photos')
    .lean();

  return { records, partnerStores };
};

/**
 * POST /streak/scan — Scan a receipt image (multipart/form-data)
 */
const scanReceipt = async (req: Request) => {
  const user = (req as any).user;
  const userId = user._id.toString();

  if (user.role !== UserRole.CUSTOMER) {
    throw new Exception("Only customers can scan receipts", Exception.Type.AuthFailed);
  }

  const file = (req as any).file;
  if (!file) {
    throw new Exception("Receipt image is required", Exception.Type.InvalidParam);
  }

  logger.info(`[StreakCtrl] scanReceipt — userId=${userId}, fileSize=${Math.round(file.size / 1024)}KB, mimeType=${file.mimetype}`);

  // Upload image to GCS for audit trail
  let imageUrl: string;
  try {
    imageUrl = await uploadToGCS(file, 'streak-receipts');
    logger.info(`[StreakCtrl] GCS upload complete — userId=${userId}, url=${imageUrl.substring(0, 80)}...`);
  } catch (err: any) {
    logger.error(`[StreakCtrl] GCS upload failed — userId=${userId}: ${err.message}`);
    throw new Exception("Failed to upload receipt image. Please try again.", Exception.Type.InternalError);
  }

  const timezone = req.body.timezone || user.timezone || 'UTC';
  const deviceInfo = {
    platform: req.body.platform || 'unknown',
    appVersion: req.body.appVersion || 'unknown',
  };

  const startMs = Date.now();
  const result = await processScanReceipt(
    {
      userId,
      imageBuffer: file.buffer,
      mimeType: file.mimetype,
      imageUrl,
      timezone,
      deviceInfo,
    },
    {
      streakRecord: (req as any).models.streakRecord,
      receiptScan: (req as any).models.receiptScan,
      store: (req as any).models.store,
      coupon: (req as any).models.coupon,
      user: (req as any).models.user,
      notification: (req as any).models.notification,
    }
  );
  const elapsed = Date.now() - startMs;

  if (!result.success) {
    logger.warn(`[StreakCtrl] Scan rejected — userId=${userId}, reason=${result.rejectionReason}, elapsed=${elapsed}ms`);
    return result;
  }

  logger.info(`[StreakCtrl] Scan success — userId=${userId}, day=${result.streakDay}/${result.totalDays}, completed=${result.streakCompleted}, elapsed=${elapsed}ms`);
  return result;
};

/**
 * GET /streak/history — Get scan history for the authenticated user
 */
const getHistory = async (req: Request) => {
  const ReceiptScan = (req as any).models.receiptScan;
  const user = (req as any).user;

  if (user.role !== UserRole.CUSTOMER) {
    throw new Exception("Only customers can access streak history", Exception.Type.AuthFailed);
  }

  const scans = await ReceiptScan.find({ userId: user._id })
    .populate('storeId', 'name')
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  return scans;
};

/**
 * GET /streak/reward/status — Check reward claim status
 */
const getRewardStatus = async (req: Request) => {
  const StreakRecord = (req as any).models.streakRecord;
  const user = (req as any).user;

  if (user.role !== UserRole.CUSTOMER) {
    throw new Exception("Only customers can check reward status", Exception.Type.AuthFailed);
  }

  const completed = await StreakRecord.find({ userId: user._id, status: 'completed' })
    .populate('storeId', 'name location')
    .lean();

  return { pendingRewards: completed };
};

// ===== Store Owner Endpoints =====

/**
 * GET /streak/owner/completions — List customers who completed streak at owner's store
 */
const ownerCompletions = async (req: Request) => {
  const user = (req as any).user;

  if (user.role !== UserRole.OWNER && user.role !== UserRole.STORE_MANAGER) {
    throw new Exception("Only store owners can access completions", Exception.Type.AuthFailed);
  }

  const completions = await getOwnerCompletions(user._id.toString(), {
    streakRecord: (req as any).models.streakRecord,
    receiptScan: (req as any).models.receiptScan,
    store: (req as any).models.store,
    coupon: (req as any).models.coupon,
    user: (req as any).models.user,
    notification: (req as any).models.notification,
  });

  return completions;
};

/**
 * POST /streak/owner/confirm-reward — Owner confirms free coffee was given
 */
const ownerConfirmReward = async (req: Request) => {
  const user = (req as any).user;

  if (user.role !== UserRole.OWNER && user.role !== UserRole.STORE_MANAGER) {
    throw new Exception("Only store owners can confirm rewards", Exception.Type.AuthFailed);
  }

  const { streakRecordId } = req.body;
  if (!streakRecordId) {
    throw new Exception("streakRecordId is required", Exception.Type.InvalidParam);
  }

  logger.info(`[StreakCtrl] ownerConfirmReward — ownerId=${user._id}, streakRecordId=${streakRecordId}`);

  const result = await confirmReward(streakRecordId, user._id.toString(), {
    streakRecord: (req as any).models.streakRecord,
    receiptScan: (req as any).models.receiptScan,
    store: (req as any).models.store,
    coupon: (req as any).models.coupon,
    user: (req as any).models.user,
    notification: (req as any).models.notification,
  });

  if (!result.success) {
    throw new Exception(result.message, Exception.Type.InvalidParam);
  }

  return result;
};

/**
 * GET /streak/owner/activity — Get streak activity stats for owner's store
 */
const ownerActivity = async (req: Request) => {
  const user = (req as any).user;
  const Store = (req as any).models.store;
  const ReceiptScan = (req as any).models.receiptScan;
  const StreakRecord = (req as any).models.streakRecord;

  if (user.role !== UserRole.OWNER && user.role !== UserRole.STORE_MANAGER) {
    throw new Exception("Only store owners can access activity", Exception.Type.AuthFailed);
  }

  const stores = await Store.find({ ownerId: user._id, isStreakPartner: true }).select('_id name').lean();
  if (stores.length === 0) return { stores: [], stats: {} };

  const storeIds = stores.map((s: any) => s._id);
  const today = new Date().toISOString().slice(0, 10);

  const [scansToday, completedRewards, activeStreaks] = await Promise.all([
    ReceiptScan.countDocuments({ storeId: { $in: storeIds }, 'receiptData.receiptDate': today }),
    StreakRecord.countDocuments({ storeId: { $in: storeIds }, status: 'redeemed' }),
    StreakRecord.countDocuments({ storeId: { $in: storeIds }, status: 'active', currentStreak: { $gt: 0 } }),
  ]);

  return {
    stores,
    stats: { scansToday, completedRewards, activeStreaks },
  };
};

// ===== Admin Endpoints =====

/**
 * GET /streak/admin/analytics — Streak analytics for admin dashboard
 */
const adminAnalytics = async (req: Request) => {
  const user = (req as any).user;
  const StreakRecord = (req as any).models.streakRecord;
  const ReceiptScan = (req as any).models.receiptScan;

  if (user.role !== UserRole.ADMIN) {
    throw new Exception("Only admins can access analytics", Exception.Type.AuthFailed);
  }

  const [activeStreaks, completionsToday, totalRedeemed, flaggedReceipts] = await Promise.all([
    StreakRecord.countDocuments({ status: 'active', currentStreak: { $gt: 0 } }),
    StreakRecord.countDocuments({ status: 'completed' }),
    StreakRecord.countDocuments({ status: 'redeemed' }),
    ReceiptScan.countDocuments({ flaggedForReview: true, validationStatus: 'pending_review' }),
  ]);

  return { activeStreaks, completionsToday, totalRedeemed, flaggedReceipts };
};

/**
 * GET /streak/admin/flagged — Get flagged receipts for review
 */
const adminFlaggedReceipts = async (req: Request) => {
  const user = (req as any).user;
  const ReceiptScan = (req as any).models.receiptScan;

  if (user.role !== UserRole.ADMIN) {
    throw new Exception("Only admins can review flagged receipts", Exception.Type.AuthFailed);
  }

  const { status } = req.query;
  const filter: any = { flaggedForReview: true };
  if (status && status !== 'all') {
    filter.validationStatus = status;
  }

  const receipts = await ReceiptScan.find(filter)
    .populate('userId', 'name email')
    .populate('storeId', 'name')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  return receipts;
};

/**
 * PUT /streak/admin/receipts/:id/review — Approve or reject a flagged receipt
 */
const adminReviewReceipt = async (req: Request) => {
  const user = (req as any).user;
  const ReceiptScan = (req as any).models.receiptScan;
  const StreakRecord = (req as any).models.streakRecord;

  if (user.role !== UserRole.ADMIN) {
    throw new Exception("Only admins can review receipts", Exception.Type.AuthFailed);
  }

  const { id } = req.params;
  const { approved, reason } = req.body;

  logger.info(`[StreakCtrl] adminReviewReceipt — adminId=${user._id}, receiptId=${id}, approved=${approved}`);

  const scan = await ReceiptScan.findById(id);
  if (!scan) {
    throw new Exception("Receipt scan not found", Exception.Type.NotFound);
  }

  if (approved) {
    scan.validationStatus = 'valid';
    scan.scanMethod = 'manual_review_override';
    await scan.save();
    logger.info(`[StreakCtrl] Receipt approved — receiptId=${id}, userId=${scan.userId}, day=${scan.streakDayAwarded}`);
    return { message: 'Receipt approved. Streak day awarded.' };
  } else {
    scan.validationStatus = 'rejected';
    scan.rejectionReason = reason || 'MANUAL_REJECTION';
    await scan.save();

    // Revert the streak day
    if (scan.streakDayAwarded) {
      const record = await StreakRecord.findById(scan.streakRecordId);
      if (record && record.currentStreak > 0) {
        record.currentStreak -= 1;
        if (record.status === 'completed') {
          record.status = 'active';
          record.rewardIssuedAt = null;
        }
        await record.save();
        logger.info(`[StreakCtrl] Streak day reverted — receiptId=${id}, userId=${scan.userId}, newStreak=${record.currentStreak}`);
      }
    }

    logger.info(`[StreakCtrl] Receipt rejected — receiptId=${id}, reason=${reason || 'MANUAL_REJECTION'}`);
    return { message: 'Receipt rejected. Streak day reverted.' };
  }
};

// ===== Routes =====

// Customer routes
router.get("/status", json(getStatus));
router.post("/scan", upload.single('receipt'), json(scanReceipt));
router.get("/history", json(getHistory));
router.get("/reward/status", json(getRewardStatus));

// Owner routes
router.get("/owner/completions", json(ownerCompletions));
router.post("/owner/confirm-reward", json(ownerConfirmReward));
router.get("/owner/activity", json(ownerActivity));

// Admin routes
router.get("/admin/analytics", json(adminAnalytics));
router.get("/admin/flagged", json(adminFlaggedReceipts));
router.put("/admin/receipts/:id/review", json(adminReviewReceipt));

export { router };
