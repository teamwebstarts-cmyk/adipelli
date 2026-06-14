import express, { Request } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import {
  ITask,
  TASK_CATEGORIES,
  TASK_BADGES,
  normalizeTaskReward,
  TaskCategory,
  TaskBadge,
  TASK_PROGRESS_METRICS,
  TASK_PROGRESS_WINDOWS,
  TASK_REWARD_TYPES,
  TASK_LEVELS,
} from "@adipeli/shared-types/src/task";
import { UserRole } from "@adipeli/shared-types/src/user";
import { bucket, bucketName } from "../../config/storage";
import {
  applyMonthlyTierBalanceTransfers,
  sumCustomerRewardsMonthSpend,
  UNLOCK_GOLD_MONTH_USD,
  UNLOCK_SILVER_MONTH_USD,
  utcMonthKey,
} from "../../utils/src/customerRewardsTier";
import { evaluateCustomerTasks } from "../../services/src/taskProgressService";

const router = express.Router();

const signImageUrl = async (url: string | undefined): Promise<string | undefined> => {
  if (!url) return undefined;
  if (typeof url !== "string" || !url.includes("storage.googleapis.com")) return url;
  try {
    const parts = url.split(`${bucketName}/`);
    if (parts.length < 2) return url;
    const filename = parts[1].split("?")[0].split("#")[0];
    const [signedUrl] = await bucket.file(filename).getSignedUrl({
      version: "v4",
      action: "read",
      expires: Date.now() + 60 * 60 * 1000,
    });
    return signedUrl;
  } catch (error) {
    console.error("Task signImageUrl:", error);
    return url;
  }
};

const signTask = async (doc: any) => {
  if (!doc) return doc;
  const t = doc.toObject ? doc.toObject() : doc;
  if (t.image) t.image = await signImageUrl(t.image);
  return t;
};

const requireAdmin = (user: any) => {
  if (!user || user.role !== UserRole.ADMIN) {
    throw new Exception("Only admins can manage tasks", Exception.Type.AuthFailed);
  }
};

const requireCustomer = (user: any) => {
  if (!user?._id || user.role !== UserRole.CUSTOMER) {
    throw new Exception("Customers only", Exception.Type.AuthFailed);
  }
};

const add = async (req: Request) => {
  const user = (req as any).user;
  requireAdmin(user);

  const Task = (req as any).models.task;

  const {
    heading,
    subHeading,
    reward,
    expiresAt,
    description,
    storeTypeTags,
    inStoreOnly,
    image,
    category,
    badge,
    receiptRequired,
    rewardType,
    rewardCashbackAmount,
    automation,
  } = req.body;

  if (!heading || typeof heading !== "string" || !heading.trim()) {
    throw new Exception("Heading is required", Exception.Type.InvalidParam);
  }
  if (!reward || typeof reward !== "string" || !reward.trim()) {
    throw new Exception("Reward is required", Exception.Type.InvalidParam);
  }
  if (!description || typeof description !== "string" || !description.trim()) {
    throw new Exception("Description is required", Exception.Type.InvalidParam);
  }
  if (!expiresAt) {
    throw new Exception("Expiry date is required", Exception.Type.InvalidParam);
  }
  if (!category || !TASK_CATEGORIES.includes(category as TaskCategory)) {
    throw new Exception(`Category must be one of: ${TASK_CATEGORIES.join(", ")}`, Exception.Type.InvalidParam);
  }

  if (badge != null && badge !== "" && !TASK_BADGES.includes(badge as TaskBadge)) {
    throw new Exception(`Badge must be one of: ${TASK_BADGES.join(", ")}`, Exception.Type.InvalidParam);
  }

  const tags = Array.isArray(storeTypeTags)
    ? storeTypeTags.filter((s: unknown) => typeof s === "string" && s.trim()).map((s: string) => s.trim())
    : [];

  const doc: Partial<ITask> = {
    heading: heading.trim(),
    subHeading: subHeading?.trim?.() || undefined,
    reward: normalizeTaskReward(reward),
    expiresAt: new Date(expiresAt),
    description: description.trim(),
    storeTypeTags: tags,
    inStoreOnly: Boolean(inStoreOnly),
    image: image?.trim?.() || undefined,
    category: category as TaskCategory,
    badge: badge && TASK_BADGES.includes(badge as TaskBadge) ? (badge as TaskBadge) : undefined,
    receiptRequired: Boolean(receiptRequired),
    rewardType:
      rewardType && TASK_REWARD_TYPES.includes(rewardType) ? rewardType : Number(rewardCashbackAmount) > 0 ? "cashback" : "non_cashback",
    rewardCashbackAmount: Number(rewardCashbackAmount) > 0 ? Number(rewardCashbackAmount) : 0,
    automation:
      automation &&
      TASK_PROGRESS_METRICS.includes(automation.metric) &&
      TASK_PROGRESS_WINDOWS.includes(automation.window) &&
      Number(automation.target) > 0
        ? {
            metric: automation.metric,
            target: Number(automation.target),
            window: automation.window,
            rewardTier:
              automation.rewardTier && TASK_LEVELS.includes(automation.rewardTier)
                ? automation.rewardTier
                : undefined,
            repeatable: Boolean(automation.repeatable),
          }
        : undefined,
    createdBy: user._id,
  };

  const inst = new Task(doc);
  const saved = await inst.save();
  return await signTask(saved);
};

const find = async (req: Request) => {
  const user = (req as any).user;
  requireAdmin(user);

  const Task = (req as any).models.task;
  const { category, heading } = req.query;

  const filter: Record<string, unknown> = {};
  if (category && TASK_CATEGORIES.includes(category as TaskCategory)) filter.category = category;
  if (heading && typeof heading === "string") {
    filter.heading = { $regex: new RegExp(heading, "i") };
  }

  const list = await Task.find(filter).populate("createdBy", "name email").sort({ createdAt: -1 });

  return await Promise.all(list.map((t: any) => signTask(t)));
};

const get = async (req: Request) => {
  const user = (req as any).user;
  requireAdmin(user);

  const { id } = req.params;
  const Task = (req as any).models.task;

  const t = await Task.findById(id).populate("createdBy", "name email");

  if (!t) throw new Exception("Task not found", Exception.Type.NotFound);
  return await signTask(t);
};

const update = async (req: Request) => {
  const user = (req as any).user;
  requireAdmin(user);

  const { id } = req.params;
  const Task = (req as any).models.task;

  const existing = await Task.findById(id);
  if (!existing) throw new Exception("Task not found", Exception.Type.NotFound);

  const body = req.body;
  const patch: Record<string, unknown> = {};

  if (body.heading != null) {
    if (typeof body.heading !== "string" || !body.heading.trim()) {
      throw new Exception("Heading cannot be empty", Exception.Type.InvalidParam);
    }
    patch.heading = body.heading.trim();
  }
  if (body.subHeading !== undefined) patch.subHeading = body.subHeading?.trim?.() || "";
  if (body.reward != null) {
    if (typeof body.reward !== "string" || !body.reward.trim()) {
      throw new Exception("Reward cannot be empty", Exception.Type.InvalidParam);
    }
    patch.reward = normalizeTaskReward(body.reward);
  }
  if (body.description != null) {
    if (typeof body.description !== "string" || !body.description.trim()) {
      throw new Exception("Description cannot be empty", Exception.Type.InvalidParam);
    }
    patch.description = body.description.trim();
  }
  if (body.expiresAt != null) patch.expiresAt = new Date(body.expiresAt);
  if (body.storeTypeTags != null) {
    patch.storeTypeTags = Array.isArray(body.storeTypeTags)
      ? body.storeTypeTags.filter((s: unknown) => typeof s === "string" && s.trim()).map((s: string) => s.trim())
      : [];
  }
  if (body.inStoreOnly !== undefined) patch.inStoreOnly = Boolean(body.inStoreOnly);
  if (body.image !== undefined) patch.image = body.image?.trim?.() || undefined;
  if (body.category != null) {
    if (!TASK_CATEGORIES.includes(body.category)) {
      throw new Exception(`Category must be one of: ${TASK_CATEGORIES.join(", ")}`, Exception.Type.InvalidParam);
    }
    patch.category = body.category;
  }
  if (body.badge !== undefined) {
    patch.badge =
      body.badge && TASK_BADGES.includes(body.badge as TaskBadge) ? body.badge : undefined;
  }
  if (body.receiptRequired !== undefined) patch.receiptRequired = Boolean(body.receiptRequired);
  if (body.rewardType !== undefined && TASK_REWARD_TYPES.includes(body.rewardType)) {
    patch.rewardType = body.rewardType;
  }
  if (body.rewardCashbackAmount !== undefined) {
    const n = Number(body.rewardCashbackAmount);
    patch.rewardCashbackAmount = Number.isFinite(n) && n > 0 ? n : 0;
  }
  if (body.automation !== undefined) {
    const a = body.automation;
    if (
      a &&
      TASK_PROGRESS_METRICS.includes(a.metric) &&
      TASK_PROGRESS_WINDOWS.includes(a.window) &&
      Number(a.target) > 0
    ) {
      patch.automation = {
        metric: a.metric,
        target: Number(a.target),
        window: a.window,
        rewardTier: a.rewardTier && TASK_LEVELS.includes(a.rewardTier) ? a.rewardTier : undefined,
        repeatable: Boolean(a.repeatable),
      };
    } else {
      patch.automation = undefined;
    }
  }
  Object.assign(existing, patch);
  if (body.badge !== undefined && !patch.badge) {
    existing.set("badge", undefined);
  }
  const saved = await existing.save();
  return await signTask(saved);
};

const remove = async (req: Request) => {
  const user = (req as any).user;
  requireAdmin(user);

  const { id } = req.params;
  const Task = (req as any).models.task;
  const res = await Task.findByIdAndDelete(id);
  if (!res) throw new Exception("Task not found", Exception.Type.NotFound);
  return { ok: true };
};

const getRewardsWallet = async (req: Request) => {
  const user = (req as any).user;
  requireCustomer(user);
  await applyMonthlyTierBalanceTransfers(req, String(user._id));

  const User = (req as any).models.user;
  const Purchase = (req as any).models.purchase;
  const u = await User.findById(user._id).select("rewardsCashbackByTier").lean();
  const r = (u as any)?.rewardsCashbackByTier || {};
  const bronze = Number(r.bronze) || 0;
  const silver = Number(r.silver) || 0;
  const gold = Number(r.gold) || 0;
  const monthKey = utcMonthKey(new Date());
  const monthSpend = await sumCustomerRewardsMonthSpend(Purchase, String(user._id), monthKey);

  return {
    bronze,
    silver,
    gold,
    totalCashback: Math.round((bronze + silver + gold) * 100) / 100,
    monthKey,
    monthSpend,
    unlockSilver: monthSpend >= UNLOCK_SILVER_MONTH_USD,
    unlockGold: monthSpend >= UNLOCK_GOLD_MONTH_USD,
  };
};

const listCustomerAvailable = async (req: Request) => {
  const user = (req as any).user;
  requireCustomer(user);

  const Task = (req as any).models.task;
  // Return ALL admin-defined tasks to the customer (do not silently drop
  // past-expiry ones — customers must be able to see what was offered).
  // The frontend renders an "Expired" pill for tasks whose expiresAt is in
  // the past, so admins and customers stay in sync on what is available.
  const list = await Task.find({}).sort({ expiresAt: 1 });

  const signed = await Promise.all(list.map((t: any) => signTask(t)));
  const progressRows = await evaluateCustomerTasks((req as any).models, String(user._id));
  const progressMap = new Map(progressRows.map((p) => [String(p.taskId), p.progress]));
  return signed.map((t: any) => {
    const { createdBy, ...pub } = t;
    return {
      ...pub,
      progress: progressMap.get(String(pub._id)) || null,
    };
  });
};

router.post("/", json(add));
router.get("/wallet", json(getRewardsWallet));
router.get("/customer-available", json(listCustomerAvailable));
router.get("/", json(find));
router.get("/:id", json(get));
router.put("/:id", json(update));
router.delete("/:id", json(remove));

export { router };
