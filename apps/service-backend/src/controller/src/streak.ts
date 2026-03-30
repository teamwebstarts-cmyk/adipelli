import express, { Request, Response } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { upload, uploadToGCS } from "../../config/storage";
import {
  analyzeReceipt,
  fileBufferToDataUrl,
} from "../../services/src/receiptAIService";
import {
  confirmReward,
  getOwnerAccessibleStores,
  getTodayInTimezone,
  handleStoreStreakOff,
  processReceiptScan,
} from "../../services/src/streakService";
import { streakScanLimiter } from "../../middleware/src/rateLimiter";

const router = express.Router({ mergeParams: true });

const STREAK_MAX_DAYS = parseInt(process.env.STREAK_MAX_DAYS || "7", 10);
const STREAK_IMAGE_MAX_SIZE_MB = parseInt(
  process.env.STREAK_IMAGE_MAX_SIZE_MB || "5",
  10
);

function getStatusCode(type: Exception.Type) {
  switch (type) {
    case Exception.Type.InvalidParam:
      return 400;
    case Exception.Type.AlreadyExists:
      return 409;
    case Exception.Type.NotFound:
      return 404;
    case Exception.Type.AuthFailed:
      return 403;
    case Exception.Type.InvalidData:
      return 401;
    case Exception.Type.SessionConflict:
      return 409;
    case Exception.Type.InternalError:
    default:
      return 500;
  }
}

function sendError(res: Response, error: any) {
  if (error instanceof Exception) {
    return res.status(getStatusCode(error.type)).json({ message: error.message });
  }
  return res
    .status(500)
    .json({ message: error?.message || "Something went wrong" });
}

function getStoreIdParam(req: Request) {
  const storeId = req.params.storeId;

  if (Array.isArray(storeId)) {
    if (!storeId[0]) {
      throw new Exception("storeId is required", Exception.Type.InvalidParam);
    }

    return storeId[0];
  }

  if (!storeId) {
    throw new Exception("storeId is required", Exception.Type.InvalidParam);
  }

  return storeId;
}

async function buildStatusPayload(
  req: Request,
  storeId: string,
  timezoneOverride?: string
) {
  const models = (req as any).models;
  const user = (req as any).user;
  const timezone =
    timezoneOverride || req.query.timezone?.toString() || user?.timezone;
  const today = getTodayInTimezone(timezone);

  const store = await models.store
    .findById(storeId)
    .select("name photos location isStreakPartner streakConfig")
    .lean();

  if (!store) {
    throw new Exception("Store not found", Exception.Type.NotFound);
  }

  const streakRecord = await models.streakRecord.findOne({
    userId: user._id,
    storeId,
  });

  const scannedToday = await models.receiptScan.exists({
    userId: user._id,
    storeId,
    receiptDate: today,
    validationStatus: "valid",
  });

  return {
    store: {
      _id: store._id,
      name: store.name,
      photos: store.photos || [],
      location: store.location,
      isStreakPartner: !!store.isStreakPartner,
    },
    streak: {
      currentStreak: streakRecord?.currentStreak || 0,
      longestStreak: streakRecord?.longestStreak || 0,
      totalCompletedCycles: streakRecord?.totalCompletedCycles || 0,
      status: streakRecord?.status || "active",
      lastScanDate: streakRecord?.lastScanDate || null,
      rewardIssuedAt: streakRecord?.rewardIssuedAt || null,
      canScanToday:
        !!store.isStreakPartner &&
        !scannedToday &&
        streakRecord?.status !== "completed",
      daysRemaining: Math.max(
        0,
        STREAK_MAX_DAYS - (streakRecord?.currentStreak || 0)
      ),
      maxDays: STREAK_MAX_DAYS,
      completedDays: Array.from(
        { length: Math.min(streakRecord?.currentStreak || 0, STREAK_MAX_DAYS) },
        (_, index) => index + 1
      ),
      today,
    },
  };
}

const getStatus = async (req: Request) => {
  return buildStatusPayload(req, getStoreIdParam(req));
};

const getHistory = async (req: Request) => {
  const models = (req as any).models;
  const user = (req as any).user;
  const storeId = getStoreIdParam(req);

  const store = await models.store.findById(storeId).select("_id").lean();
  if (!store) {
    throw new Exception("Store not found", Exception.Type.NotFound);
  }

  const history = await models.receiptScan
    .find({ userId: user._id, storeId })
    .sort({ createdAt: -1 })
    .limit(4)
    .select(
      "merchantName receiptDate receiptTime totalAmount validationStatus rejectionReason dayNumber createdAt imageUrl flaggedForReview"
    )
    .lean();

  return { history };
};

const getPartnerStores = async (req: Request) => {
  const models = (req as any).models;
  const stores = await models.store
    .find({ isStreakPartner: true, verified: true, status: "active" })
    .select("name photos location category categories isStreakPartner")
    .lean();

  return { stores };
};

const getOwnerDashboard = async (req: Request) => {
  const models = (req as any).models;
  const user = (req as any).user;
  const stores = await getOwnerAccessibleStores(models, user);
  const storeIds = stores.map((store: any) => store._id);

  if (storeIds.length === 0) {
    return {
      stats: { active: 0, today: 0, redeemed: 0, pending: 0 },
      stores: [],
      pendingRewards: [],
    };
  }

  const ownerToday = getTodayInTimezone(user?.timezone);
  const [active, today, redeemed, pending, pendingRewards] = await Promise.all([
    models.streakRecord.countDocuments({
      storeId: { $in: storeIds },
      status: "active",
    }),
    models.receiptScan.countDocuments({
      storeId: { $in: storeIds },
      validationStatus: "valid",
      receiptDate: ownerToday,
    }),
    models.streakRecord.countDocuments({
      storeId: { $in: storeIds },
      status: "redeemed",
    }),
    models.streakRecord.countDocuments({
      storeId: { $in: storeIds },
      status: "completed",
    }),
    models.streakRecord
      .find({
        storeId: { $in: storeIds },
        status: "completed",
      })
      .sort({ rewardIssuedAt: -1, updatedAt: -1 })
      .populate("userId", "name email phone")
      .populate("storeId", "name")
      .lean(),
  ]);

  return {
    stats: { active, today, redeemed, pending },
    stores: stores.map((store: any) => ({
      _id: store._id,
      name: store.name,
      isStreakPartner: !!store.isStreakPartner,
      streakConfig: store.streakConfig || {},
      location: store.location,
    })),
    pendingRewards: pendingRewards.map((record: any) => ({
      _id: record._id,
      currentStreak: record.currentStreak,
      totalCompletedCycles: record.totalCompletedCycles,
      rewardIssuedAt: record.rewardIssuedAt,
      lastScanDate: record.lastScanDate,
      user: record.userId,
      store: record.storeId,
    })),
  };
};

const toggleStoreProgram = async (req: Request) => {
  const models = (req as any).models;
  const user = (req as any).user;
  const { storeId, enabled, aliases, maxRedemptionValue } = req.body || {};

  if (!storeId) {
    throw new Exception("storeId is required", Exception.Type.InvalidParam);
  }

  const stores = await getOwnerAccessibleStores(models, user);
  const store = stores.find((candidate: any) => candidate._id.toString() === storeId);

  if (!store) {
    throw new Exception("Store not found", Exception.Type.NotFound);
  }

  const updatedStore = await models.store.findByIdAndUpdate(
    storeId,
    {
      $set: {
        isStreakPartner: !!enabled,
        streakConfig: {
          aliases: Array.isArray(aliases)
            ? aliases.filter((value) => typeof value === "string" && value.trim())
            : store.streakConfig?.aliases || [],
          ...(maxRedemptionValue != null
            ? { maxRedemptionValue: Number(maxRedemptionValue) }
            : store.streakConfig?.maxRedemptionValue != null
              ? { maxRedemptionValue: store.streakConfig.maxRedemptionValue }
              : {}),
        },
      },
    },
    { new: true }
  ).lean();

  if (!enabled) {
    await handleStoreStreakOff(models, storeId, store.name);
  }

  return {
    store: updatedStore,
    message: enabled
      ? "Coffee Streak has been enabled for this store."
      : "Coffee Streak has been turned off for this store.",
  };
};

const confirmRewardRoute = async (req: Request) => {
  const models = (req as any).models;
  const user = (req as any).user;
  const { streakRecordId } = req.body || {};

  if (!streakRecordId) {
    throw new Exception("streakRecordId is required", Exception.Type.InvalidParam);
  }

  const streakRecord = await confirmReward(models, streakRecordId, user);
  return { streakRecord, message: "Free coffee confirmed successfully." };
};

router.get("/status/:storeId", json(getStatus));
router.get("/history/:storeId", json(getHistory));
router.get("/partner-stores", json(getPartnerStores));
router.get("/owner/dashboard", json(getOwnerDashboard));
router.patch("/owner/toggle", json(toggleStoreProgram));
router.post("/owner/confirm-reward", json(confirmRewardRoute));

router.post("/scan", streakScanLimiter, upload.single("receipt"), async (req: Request, res: Response) => {
  try {
    const models = (req as any).models;
    const user = (req as any).user;
    const storeId = req.body?.storeId?.toString();
    const timezone = req.body?.timezone?.toString();
    const file = req.file as Express.Multer.File | undefined;

    if (!user?._id) {
      throw new Exception("Authentication required", Exception.Type.AuthFailed);
    }
    if (!storeId) {
      throw new Exception("storeId is required", Exception.Type.InvalidParam);
    }
    if (!file) {
      throw new Exception("Receipt image is required", Exception.Type.InvalidParam);
    }
    if (!file.mimetype?.startsWith("image/")) {
      throw new Exception(
        "Receipt must be uploaded as an image file",
        Exception.Type.InvalidParam
      );
    }
    if (file.size > STREAK_IMAGE_MAX_SIZE_MB * 1024 * 1024) {
      throw new Exception(
        `Receipt image must be ${STREAK_IMAGE_MAX_SIZE_MB}MB or smaller`,
        Exception.Type.InvalidParam
      );
    }

    if (timezone && user.timezone !== timezone) {
      await models.user.findByIdAndUpdate(user._id, { $set: { timezone } });
    }

    const imageUrl = await uploadToGCS(file, "receipt-scans");
    const imageDataUrl = fileBufferToDataUrl(file.buffer, file.mimetype);
    const aiResult = await analyzeReceipt(imageDataUrl);
    const result = await processReceiptScan(
      models,
      user._id.toString(),
      storeId,
      aiResult,
      imageUrl,
      timezone || user.timezone
    );

    const statusPayload = await buildStatusPayload(
      req,
      storeId,
      timezone || user.timezone
    );

    return res.status(result.success ? 200 : 400).json({
      ...result,
      status: statusPayload,
    });
  } catch (error) {
    return sendError(res, error);
  }
});

export { router };
