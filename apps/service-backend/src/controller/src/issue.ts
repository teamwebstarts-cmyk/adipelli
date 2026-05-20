import express, { Request } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { Types } from "mongoose";

const router = express.Router();

const VALID_STATUSES = ["open", "in_progress", "resolved", "closed"];

// List issues for an entity (e.g. product)
// Admin/owner/store_manager see ALL issues; regular users see only their own.
// When ownOnly=true (e.g. from cart-sync app), always filter by current user regardless of role.
const list = async (req: Request) => {
  const user = (req as any).user;
  if (!user || !user._id) {
    throw new Exception("Unauthorized", Exception.Type.AuthFailed);
  }

  const { entityType, entityId, ownOnly } = req.query;
  if (!entityType || !entityId) {
    throw new Exception("entityType and entityId are required", Exception.Type.InvalidParam);
  }

  const Issue = (req as any).models.issue;
  const User = (req as any).models.user;
  if (!Issue) {
    throw new Exception("Issue model not available", Exception.Type.InternalError);
  }

  const forceOwnOnly = ownOnly === "true" || ownOnly === "1";
  const userDoc = await User.findById(user._id).lean();
  const isAdmin = !forceOwnOnly && ["admin", "owner", "store_manager"].includes(userDoc?.role || "");

  const filter: any = {
    entityType: entityType as string,
    entityId: Types.ObjectId.isValid(entityId as string) ? new Types.ObjectId(entityId as string) : entityId,
  };
  if (!isAdmin) {
    filter.userId = user._id;
  }

  const issues = await Issue.find(filter)
    .sort({ createdAt: -1 })
    .populate("userId", "name email")
    .lean();

  return issues;
};

// Create a new issue
const create = async (req: Request) => {
  const user = (req as any).user;
  if (!user || !user._id) {
    throw new Exception("Unauthorized", Exception.Type.AuthFailed);
  }

  const { entityType, entityId, description } = req.body;
  if (!entityType || !entityId || !description?.trim()) {
    throw new Exception("entityType, entityId and description are required", Exception.Type.InvalidParam);
  }

  const Issue = (req as any).models.issue;
  if (!Issue) {
    throw new Exception("Issue model not available", Exception.Type.InternalError);
  }

  const issue = new Issue({
    entityType,
    entityId: Types.ObjectId.isValid(entityId) ? new Types.ObjectId(entityId) : entityId,
    userId: user._id,
    description: description.trim(),
    status: "open",
    comments: [],
  });

  await issue.save();
  const populated = await Issue.findById(issue._id)
    .populate("userId", "name email")
    .lean();

  return populated;
};

// Get a single issue by ID
// Admin/owner/store_manager can view any issue; regular users only their own
const get = async (req: Request) => {
  const user = (req as any).user;
  if (!user || !user._id) {
    throw new Exception("Unauthorized", Exception.Type.AuthFailed);
  }

  const { id } = req.params;
  const Issue = (req as any).models.issue;
  const User = (req as any).models.user;
  if (!Issue) {
    throw new Exception("Issue model not available", Exception.Type.InternalError);
  }

  const issue = await Issue.findById(id)
    .populate("userId", "name email")
    .populate("comments.userId", "name email")
    .lean();

  if (!issue) {
    throw new Exception("Issue not found", Exception.Type.NotFound);
  }

  const userDoc = await User.findById(user._id).lean();
  const isAdmin = ["admin", "owner", "store_manager"].includes(userDoc?.role || "");

  const issueUserId = (issue.userId as any)?._id ?? issue.userId;
  if (issueUserId.toString() !== user._id.toString() && !isAdmin) {
    throw new Exception("Forbidden", Exception.Type.AuthFailed);
  }

  return issue;
};

// Add a comment to an issue
const addComment = async (req: Request) => {
  const user = (req as any).user;
  if (!user || !user._id) {
    throw new Exception("Unauthorized", Exception.Type.AuthFailed);
  }

  const { id } = req.params;
  const { text } = req.body;
  if (!text?.trim()) {
    throw new Exception("Comment text is required", Exception.Type.InvalidParam);
  }

  const Issue = (req as any).models.issue;
  const User = (req as any).models.user;
  if (!Issue || !User) {
    throw new Exception("Models not available", Exception.Type.InternalError);
  }

  const issue = await Issue.findById(id);
  if (!issue) {
    throw new Exception("Issue not found", Exception.Type.NotFound);
  }

  const userDoc = await User.findById(user._id).lean();
  const isAdmin = ["admin", "owner", "store_manager"].includes(userDoc?.role || "");

  if (issue.userId.toString() !== user._id.toString() && !isAdmin) {
    throw new Exception("Forbidden", Exception.Type.AuthFailed);
  }

  // Conversation role: issue reporter = "user", everyone else (platform support) = "admin".
  // Do not use account role here — cart-sync store owners are "owner" but are the reporter, not support.
  const isIssueReporter = issue.userId.toString() === user._id.toString();

  const comment = {
    userId: user._id,
    text: text.trim(),
    role: isIssueReporter ? "user" : "admin",
    createdAt: new Date(),
  };

  issue.comments.push(comment);
  await issue.save();

  const populated = await Issue.findById(id)
    .populate("userId", "name email")
    .populate("comments.userId", "name email")
    .lean();

  return populated;
};

// Update issue status (admin or owner can update; user can only set to resolved/closed for their own)
const updateStatus = async (req: Request) => {
  const user = (req as any).user;
  if (!user || !user._id) {
    throw new Exception("Unauthorized", Exception.Type.AuthFailed);
  }

  const { id } = req.params;
  const { status } = req.body;
  if (!status || !VALID_STATUSES.includes(status)) {
    throw new Exception("Valid status is required (open, in_progress, resolved, closed)", Exception.Type.InvalidParam);
  }

  const Issue = (req as any).models.issue;
  const User = (req as any).models.user;
  if (!Issue || !User) {
    throw new Exception("Models not available", Exception.Type.InternalError);
  }

  const issue = await Issue.findById(id);
  if (!issue) {
    throw new Exception("Issue not found", Exception.Type.NotFound);
  }

  const userDoc = await User.findById(user._id).lean();
  const isAdmin = ["admin", "owner", "store_manager"].includes(userDoc?.role || "");

  if (issue.userId.toString() !== user._id.toString() && !isAdmin) {
    throw new Exception("Forbidden", Exception.Type.AuthFailed);
  }

  issue.status = status;
  await issue.save();

  const populated = await Issue.findById(id)
    .populate("userId", "name email")
    .populate("comments.userId", "name email")
    .lean();

  return populated;
};

// Get products that have issues (admin only) - for "Products with Issues" section
const getProductsWithIssues = async (req: Request) => {
  const user = (req as any).user;
  if (!user || !user._id) {
    throw new Exception("Unauthorized", Exception.Type.AuthFailed);
  }

  const User = (req as any).models.user;
  const Issue = (req as any).models.issue;
  const Product = (req as any).models.product;
  if (!Issue || !Product || !User) {
    throw new Exception("Models not available", Exception.Type.InternalError);
  }

  const userDoc = await User.findById(user._id).lean();
  const isAdmin = ["admin", "owner", "store_manager"].includes(userDoc?.role || "");
  if (!isAdmin) {
    throw new Exception("Forbidden", Exception.Type.AuthFailed);
  }

  const entityType = (req.query.entityType as string) || "product";

  const aggregated = await Issue.aggregate([
    { $match: { entityType } },
    {
      $group: {
        _id: "$entityId",
        issueCount: { $sum: 1 },
        openCount: { $sum: { $cond: [{ $eq: ["$status", "open"] }, 1, 0] } },
        inProgressCount: { $sum: { $cond: [{ $eq: ["$status", "in_progress"] }, 1, 0] } },
      },
    },
  ]);

  const entityIds = aggregated.map((a: any) => a._id).filter((id: any) => id != null);
  if (entityIds.length === 0) {
    return [];
  }

  const products = await Product.find({ _id: { $in: entityIds } })
    .select("name category images sku upc tag")
    .lean();

  type CountInfo = { issueCount: number; openCount: number; inProgressCount: number };
  const countMap = new Map<string, CountInfo>(
    aggregated.map((a: any) => [
      a._id.toString(),
      { issueCount: a.issueCount, openCount: a.openCount, inProgressCount: a.inProgressCount },
    ])
  );

  return products.map((p: any) => {
    const counts = countMap.get(p._id.toString());
    return {
      ...p,
      issueCount: counts?.issueCount ?? 0,
      openCount: counts?.openCount ?? 0,
      inProgressCount: counts?.inProgressCount ?? 0,
    };
  });
};

router.get("/", json(list));
router.get("/products-with-issues", json(getProductsWithIssues));
router.post("/", json(create));
router.get("/:id", json(get));
router.post("/:id/comments", json(addComment));
router.put("/:id/status", json(updateStatus));

export { router };
