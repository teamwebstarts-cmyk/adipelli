import express, { Request, Response } from "express";
import { Exception } from "../../utils/src/exception";
import { sendControllerError } from "../../utils/src/apiErrors";
import logger from "../../utils/src/logger";
import { json } from "../../middleware/src/middlewareFactory";
import { upload } from "../../config/storage";
import {
  analyzeReceipt,
  fileBufferToDataUrl,
} from "../../services/src/receiptAIService";
import { evaluateCustomerTasks } from "../../services/src/taskProgressService";
import {
  getOwnerAccessibleStores,
  getTodayInTimezone,
  handleStoreStreakOff,
  processReceiptScan,
  redeemByBarcode,
  STREAK_CYCLE_DAYS,
  STREAK_REQUIRED_SCANS,
} from "../../services/src/streakService";
import { streakScanLimiter } from "../../middleware/src/rateLimiter";

const router = express.Router({ mergeParams: true });

const STREAK_IMAGE_MAX_SIZE_MB = parseInt(
  process.env.STREAK_IMAGE_MAX_SIZE_MB || "5",
  10
);

function sendError(res: Response, error: unknown) {
  return sendControllerError(res, error, (msg, meta) =>
    logger.error(`[streak] ${msg}`, meta)
  );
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
      rewardCode: streakRecord?.status === "completed" ? (streakRecord?.rewardCode ?? null) : null,
      lastRedeemedAt: streakRecord?.lastRedeemedAt
        ? new Date(streakRecord.lastRedeemedAt).toISOString()
        : null,
      canScanToday:
        !!store.isStreakPartner &&
        !scannedToday &&
        streakRecord?.status !== "completed",
      /** Scans left until the reward unlocks (not calendar days). */
      daysRemaining: Math.max(
        0,
        streakRecord?.status === "completed"
          ? 0
          : STREAK_REQUIRED_SCANS - (streakRecord?.currentStreak || 0)
      ),
      maxDays: STREAK_CYCLE_DAYS,
      requiredScans: STREAK_REQUIRED_SCANS,
      completedDays: Array.from(
        {
          length: Math.min(
            streakRecord?.currentStreak || 0,
            STREAK_REQUIRED_SCANS
          ),
        },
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

  const store = await models.store.findById(storeId).select("_id name").lean();
  if (!store) {
    throw new Exception("Store not found", Exception.Type.NotFound);
  }

  const streakRecord = await models.streakRecord
    .findOne({ userId: user._id, storeId })
    .select("lastRedeemedAt")
    .lean();

  const history = await models.receiptScan
    .find({ userId: user._id, storeId })
    .sort({ createdAt: -1 })
    .limit(4)
    .select(
      "merchantName receiptDate receiptTime totalAmount validationStatus rejectionReason dayNumber createdAt imageUrl flaggedForReview"
    )
    .lean();

  const merged = [...history];
  if (streakRecord?.lastRedeemedAt) {
    const redeemedAt = new Date(streakRecord.lastRedeemedAt);
    const userTimezone = (user as any)?.timezone;
    const receiptDate = userTimezone
      ? redeemedAt.toLocaleDateString("en-CA", { timeZone: userTimezone })
      : redeemedAt.toISOString().split("T")[0];
    merged.unshift({
      _id: `reward-claimed-${storeId}`,
      merchantName: store.name,
      receiptDate,
      validationStatus: "reward_claimed",
      createdAt: redeemedAt,
    });
  }

  merged.sort(
    (a: any, b: any) =>
      new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
  );

  return { history: merged.slice(0, 4) };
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
    };
  }

  const ownerToday = getTodayInTimezone(user?.timezone);
  const [active, today, redeemed, pending] = await Promise.all([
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
      lastRedeemedAt: { $exists: true, $ne: null },
    }),
    models.streakRecord.countDocuments({
      storeId: { $in: storeIds },
      status: "completed",
    }),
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
  };
};

function parseOwnerListPagination(req: Request): { page: number; limit: number; skip: number } {
  const page = Math.max(1, parseInt(String(req.query.page || "1"), 10) || 1);
  const rawLimit = parseInt(String(req.query.limit || "20"), 10) || 20;
  const limit = Math.min(100, Math.max(1, rawLimit));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

function resolveOwnerStoreScope(
  stores: any[],
  storeIdQuery?: string
): { storeIds: any[]; storeNameById: Map<string, string> } {
  const storeNameById = new Map<string, string>();
  for (const s of stores) {
    storeNameById.set(s._id.toString(), typeof s.name === "string" ? s.name : "");
  }
  const q = (storeIdQuery || "").trim();
  if (q) {
    const found = stores.find((s: any) => s._id.toString() === q);
    if (!found) {
      throw new Exception("Store not found", Exception.Type.NotFound);
    }
    return { storeIds: [found._id], storeNameById };
  }
  return { storeIds: stores.map((s: any) => s._id), storeNameById };
}

const getOwnerActiveStreaks = async (req: Request) => {
  const models = (req as any).models;
  const user = (req as any).user;
  const stores = await getOwnerAccessibleStores(models, user);
  if (stores.length === 0) {
    return { items: [], total: 0, page: 1, limit: 20 };
  }
  const { page, limit, skip } = parseOwnerListPagination(req);
  const { storeIds, storeNameById } = resolveOwnerStoreScope(
    stores,
    req.query.storeId?.toString()
  );
  const filter = { storeId: { $in: storeIds }, status: "active" as const };
  const total = await models.streakRecord.countDocuments(filter);
  const rows = await models.streakRecord
    .find(filter)
    .populate({ path: "userId", select: "name" })
    .sort({ currentStreak: -1, updatedAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();
  const items = rows.map((r: any) => ({
    customerName: (r.userId && (r.userId as any).name) || "Customer",
    currentStreak: r.currentStreak ?? 0,
    lastScanDate: r.lastScanDate,
    storeId: r.storeId.toString(),
    storeName: storeNameById.get(r.storeId.toString()) || "",
  }));
  return { items, total, page, limit };
};

const getOwnerRewardsHistory = async (req: Request) => {
  const models = (req as any).models;
  const user = (req as any).user;
  const stores = await getOwnerAccessibleStores(models, user);
  if (stores.length === 0) {
    return { items: [], total: 0, page: 1, limit: 20 };
  }
  const { page, limit, skip } = parseOwnerListPagination(req);
  const { storeIds, storeNameById } = resolveOwnerStoreScope(
    stores,
    req.query.storeId?.toString()
  );
  const filter = {
    storeId: { $in: storeIds },
    lastRedeemedAt: { $exists: true, $ne: null },
  };
  const total = await models.streakRecord.countDocuments(filter);
  const rows = await models.streakRecord
    .find(filter)
    .populate({ path: "userId", select: "name" })
    .sort({ lastRedeemedAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();
  const items = rows.map((r: any) => ({
    customerName: (r.userId && (r.userId as any).name) || "Customer",
    redeemedAt: r.lastRedeemedAt
      ? new Date(r.lastRedeemedAt).toISOString()
      : new Date(0).toISOString(),
    storeId: r.storeId.toString(),
    storeName: storeNameById.get(r.storeId.toString()) || "",
    ...(r.rewardIssuedAt
      ? { rewardIssuedAt: new Date(r.rewardIssuedAt).toISOString() }
      : {}),
  }));
  return { items, total, page, limit };
};

const getOwnerScansToday = async (req: Request) => {
  const models = (req as any).models;
  const user = (req as any).user;
  const stores = await getOwnerAccessibleStores(models, user);
  if (stores.length === 0) {
    return { items: [], total: 0, page: 1, limit: 20 };
  }
  const { page, limit, skip } = parseOwnerListPagination(req);
  const { storeIds, storeNameById } = resolveOwnerStoreScope(
    stores,
    req.query.storeId?.toString()
  );
  const ownerToday = getTodayInTimezone(user?.timezone);
  const filter = {
    storeId: { $in: storeIds },
    validationStatus: "valid" as const,
    receiptDate: ownerToday,
  };
  const total = await models.receiptScan.countDocuments(filter);
  const rows = await models.receiptScan
    .find(filter)
    .populate({ path: "userId", select: "name" })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();
  const items = rows.map((r: any) => ({
    customerName: (r.userId && (r.userId as any).name) || "Customer",
    scannedAt: (r.createdAt && new Date(r.createdAt).toISOString()) || new Date(0).toISOString(),
    storeId: r.storeId?.toString?.() || "",
    storeName: (r.storeId && storeNameById.get(r.storeId.toString())) || "",
    ...(r.receiptTime ? { receiptTime: String(r.receiptTime) } : {}),
  }));
  return { items, total, page, limit };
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

const redeemBarcodeRoute = async (req: Request) => {
  const models = (req as any).models;
  const user = (req as any).user;
  const { rewardCode } = req.body || {};

  if (!rewardCode) {
    throw new Exception("rewardCode is required", Exception.Type.InvalidParam);
  }

  return redeemByBarcode(models, rewardCode, user);
};

/** User's active Coffee Streak enrollments (Find app enrollments list). */
export const listCoffeeStreakEnrollments = async (req: Request) => {
  const models = (req as any).models;
  const user = (req as any).user;
  if (!user?._id) {
    throw new Exception("Authentication required", Exception.Type.AuthFailed);
  }

  const records = await models.streakRecord
    .find({
      userId: user._id,
      status: { $in: ["active", "completed", "redeemed"] },
    })
    .sort({ updatedAt: -1 })
    .lean();

  if (!records.length) {
    return { enrollments: [] };
  }

  const storeIds = records.map((r: any) => r.storeId);
  const stores = await models.store.find({ _id: { $in: storeIds } }).select("name photos").lean();
  type StoreBrief = { name?: string; photos?: unknown[] };
  const storeMap = new Map<string, StoreBrief>(
    stores.map((s: StoreBrief & { _id: unknown }) => [String(s._id), s]),
  );

  const enrollments = records.map((r: any) => {
    const store = storeMap.get(String(r.storeId)) as StoreBrief | undefined;
    const photos = store?.photos;
    const storeIcon = Array.isArray(photos) && photos.length > 0 ? photos[0] : undefined;
    return {
      enrollmentId: String(r._id),
      storeId: String(r.storeId),
      storeName: store?.name ?? "Store",
      storeIcon,
      completedDays: r.currentStreak ?? 0,
      streakLength: STREAK_REQUIRED_SCANS,
      lastReceiptDate: r.lastScanDate ?? undefined,
    };
  });

  return { enrollments };
};

router.get("/enrollments", json(listCoffeeStreakEnrollments));
router.get("/status/:storeId", json(getStatus));
router.get("/history/:storeId", json(getHistory));
router.get("/partner-stores", json(getPartnerStores));
router.get("/owner/dashboard", json(getOwnerDashboard));
router.get("/owner/active-streaks", json(getOwnerActiveStreaks));
router.get("/owner/rewards-history", json(getOwnerRewardsHistory));
router.get("/owner/scans-today", json(getOwnerScansToday));
router.patch("/owner/toggle", json(toggleStoreProgram));
router.post("/owner/redeem-barcode", json(redeemBarcodeRoute));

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

    const userTimezone = timezone || user.timezone;
    const todayForAI = getTodayInTimezone(userTimezone);

    const streakRecord = await models.streakRecord
      .findOne({ userId: user._id, storeId })
      .select("status")
      .lean();
    if (streakRecord?.status === "completed") {
      const statusPayload = await buildStatusPayload(req, storeId, userTimezone);
      return res.json({
        success: false,
        message:
          "Your free coffee is waiting for store confirmation. Ask the store to confirm before starting a new streak.",
        rejectionReason: "PENDING_REDEMPTION",
        status: statusPayload,
      });
    }

    const scannedToday = await models.receiptScan.exists({
      userId: user._id,
      storeId,
      receiptDate: todayForAI,
      validationStatus: "valid",
    });
    if (scannedToday) {
      const statusPayload = await buildStatusPayload(req, storeId, userTimezone);
      return res.json({
        success: false,
        message: "You already scanned a valid receipt for this store today.",
        rejectionReason: "ALREADY_SCANNED_TODAY",
        status: statusPayload,
      });
    }

    const imageDataUrl = fileBufferToDataUrl(file.buffer, file.mimetype);
    logger.info("[Streak:Flow] scan:received", {
      userId: user._id?.toString(),
      storeId,
      timezone: userTimezone,
      today: todayForAI,
    });
    const aiStartedAt = Date.now();
    const aiResult = await analyzeReceipt(imageDataUrl, todayForAI);
    logger.info("[Streak:Flow] scan:ai-done", {
      storeId,
      ms: Date.now() - aiStartedAt,
      storeName: aiResult.storeName,
      receiptDate: aiResult.receiptDate,
      coffeeDetected: aiResult.coffeeDetected,
      confidence: aiResult.confidence,
    });

    let promoEarnings: any = null;
    const result = await processReceiptScan(
      models,
      user._id.toString(),
      storeId,
      aiResult,
      undefined,
      userTimezone,
      // Phase 6 callback: when the promo engine credits new coins it
      // surfaces the per-promo summary so the Finder can show a toast.
      (earnings: any) => {
        promoEarnings = earnings;
      }
    );
    if (result?.success) {
      await evaluateCustomerTasks(models, user._id.toString());
    }

    const statusPayload = await buildStatusPayload(
      req,
      storeId,
      timezone || user.timezone
    );

    // Echo a minimal, *safe* summary of the AI-extracted data so the client can
    // confirm to the user what the receipt analysis read. We deliberately do NOT
    // echo full items array or transactionId back to the client to keep the
    // response small and to avoid leaking receipt numbers.
    const extractedData =
      result?.success && aiResult
        ? {
          storeName: aiResult.storeName,
          receiptDate: aiResult.receiptDate,
          itemsCount: Array.isArray(aiResult.items) ? aiResult.items.length : 0,
          totalAmount: aiResult.totalAmount,
        }
        : undefined;

    logger.info("[Streak:Flow] scan:result", {
      userId: user._id?.toString(),
      storeId,
      success: result.success,
      dayNumber: result.dayNumber,
      streakCompleted: result.streakCompleted,
      rejectionReason: result.rejectionReason,
      currentStreak: statusPayload?.streak?.currentStreak,
      canScanToday: statusPayload?.streak?.canScanToday,
      rewardCode: statusPayload?.streak?.rewardCode ? "issued" : null,
    });

    return res.status(result.success ? 200 : 400).json({
      ...result,
      status: statusPayload,
      ...(extractedData ? { extractedData } : {}),
      // Phase 6: surface promo earnings so the Finder can show a
      // "+N coins" toast. We only attach the field when at least one
      // promo touched the receipt so the happy path stays quiet.
      ...(promoEarnings && (promoEarnings.claimsCompleted > 0 || promoEarnings.coinsCredited > 0)
        ? {
          promoEarnings: {
            coinsCredited: promoEarnings.coinsCredited,
            claimsCompleted: promoEarnings.claimsCompleted,
            promoProductIds: promoEarnings.promoProductIds,
            perPromo: promoEarnings.perPromo,
          },
        }
        : {}),
    });
  } catch (error) {
    return sendError(res, error);
  }
});

export { router };
