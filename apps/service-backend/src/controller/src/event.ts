import express, { Request, Response } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { IEvent, EVENT_TYPES } from "../../models/src/event";

const router = express.Router();

const add = async (req: Request) => {
  const { type, refId, userId, storeId, meta } = req.body;
  const Event = (req as any).models.event;

  // Validate required fields
  if (!type) {
    throw new Exception("Event type is required", Exception.Type.InvalidParam);
  }

  if (!EVENT_TYPES.includes(type as any)) {
    throw new Exception(`Invalid event type. Valid types: ${EVENT_TYPES.join(', ')}`, Exception.Type.InvalidParam);
  }

  const newEvent: Partial<IEvent> = {
    type,
    refId,
    userId,
    storeId,
    createdAt: new Date(),
    meta: meta || new Map(),
  };

  try {
    // Save the event to the database
    const eventInstance = new Event(newEvent);
    const savedEvent = await eventInstance.save();

    return {
      event: {
        _id: savedEvent._id,
        type: savedEvent.type,
        refId: savedEvent.refId,
        userId: savedEvent.userId,
        storeId: savedEvent.storeId,
        createdAt: savedEvent.createdAt,
      }
    };
  } catch (err: any) {
    console.error(err);
    throw new Exception(`Event creation failed: ${err.message}`, Exception.Type.InternalError);
  }
};


const find = async (req: Request) => {
  const Event = (req as any).models.event;
  const { type, userId, storeId, refId, campaignId, startDate, endDate, limit } = req.query;

  // Build filter object
  const filter: any = {};
  if (type) filter.type = type;
  if (userId) filter.userId = userId;
  if (storeId) filter.storeId = storeId;
  if (refId) filter.refId = refId;
  if (campaignId) filter["meta.campaignId"] = campaignId;

  // Date range filter
  if (startDate || endDate) {
    filter.createdAt = {};
    if (startDate) filter.createdAt.$gte = new Date(startDate as string);
    if (endDate) filter.createdAt.$lte = new Date(endDate as string);
  }

  const queryLimit = limit ? parseInt(limit as string) : 100;

  const events = await Event.find(filter)
    .populate('userId', 'name email')
    .populate('storeId', 'name ownerId')
    .sort({ createdAt: -1 })
    .limit(queryLimit);

  return events;
};

const get = async (req: Request) => {
  const { id } = req.params;
  const Event = (req as any).models.event;
  const event = await Event.findById(id)
    .populate('userId', 'name email')
    .populate('storeId', 'name ownerId');

  if (!event) {
    throw new Exception("Event not found", Exception.Type.NotFound);
  }

  return event;
};

const getStats = async (req: Request) => {
  const Event = (req as any).models.event;
  const { type, userId, storeId, campaignId, startDate, endDate } = req.query;

  // Build match filter
  const match: any = {};
  if (type) match.type = type;
  if (userId) match.userId = userId;
  if (storeId) match.storeId = storeId;
  if (campaignId) match["meta.campaignId"] = campaignId;

  // Date range filter
  if (startDate || endDate) {
    match.createdAt = {};
    if (startDate) match.createdAt.$gte = new Date(startDate as string);
    if (endDate) match.createdAt.$lte = new Date(endDate as string);
  }

  // Aggregate events by type
  const stats = await Event.aggregate([
    { $match: match },
    {
      $group: {
        _id: "$type",
        count: { $sum: 1 }
      }
    },
    {
      $project: {
        type: "$_id",
        count: 1,
        _id: 0
      }
    }
  ]);

  // Calculate total
  const total = stats.reduce((sum: number, stat: any) => sum + stat.count, 0);

  return { stats, total };
};

const getCampaignStats = async (req: Request) => {
  const Event = (req as any).models.event;
  const { campaignId, startDate, endDate } = req.query;

  if (!campaignId) {
    throw new Exception("Campaign ID is required", Exception.Type.InvalidParam);
  }

  // Build match filter
  const match: any = {
    "meta.campaignId": campaignId
  };

  // Date range filter
  if (startDate || endDate) {
    match.createdAt = {};
    if (startDate) match.createdAt.$gte = new Date(startDate as string);
    if (endDate) match.createdAt.$lte = new Date(endDate as string);
  }

  // Aggregate events by type for this campaign
  const stats = await Event.aggregate([
    { $match: match },
    {
      $group: {
        _id: "$type",
        count: { $sum: 1 }
      }
    }
  ]);

  // Convert to object
  const result: any = {
    campaignId,
    impressions: 0,
    clicks: 0,
    conversions: 0,
    cart_adds: 0,
    purchase_requests: 0,
    syncs: 0
  };

  stats.forEach((stat: any) => {
    switch (stat._id) {
      case "impression":
        result.impressions = stat.count;
        break;
      case "click":
        result.clicks = stat.count;
        break;
      case "conversion":
        result.conversions = stat.count;
        break;
      case "cart_add":
        result.cart_adds = stat.count;
        break;
      case "purchase_request":
        result.purchase_requests = stat.count;
        break;
      case "sync":
        result.syncs = stat.count;
        break;
    }
  });

  // Calculate CTR and conversion rate
  if (result.impressions > 0) {
    result.ctr = ((result.clicks / result.impressions) * 100).toFixed(2) + "%";
  }
  if (result.clicks > 0) {
    result.conversionRate = ((result.conversions / result.clicks) * 100).toFixed(2) + "%";
  }

  return result;
};

const remove = async (req: Request) => {
  const { id } = req.params;
  const Event = (req as any).models.event;

  const event = await Event.findByIdAndDelete(id);
  if (!event) {
    throw new Exception("Event not found", Exception.Type.NotFound);
  }

  return event;
};

const bulkDelete = async (req: Request) => {
  const Event = (req as any).models.event;
  const { type, userId, storeId, beforeDate } = req.query;

  // Build filter object
  const filter: any = {};
  if (type) filter.type = type;
  if (userId) filter.userId = userId;
  if (storeId) filter.storeId = storeId;
  if (beforeDate) filter.createdAt = { $lt: new Date(beforeDate as string) };

  if (Object.keys(filter).length === 0) {
    throw new Exception("At least one filter parameter is required", Exception.Type.InvalidParam);
  }

  const result = await Event.deleteMany(filter);

  return { deletedCount: result.deletedCount };
};

router.post("/", json(add));
router.get("/", json(find));
router.get("/stats", json(getStats));
router.get("/campaign-stats", json(getCampaignStats));
router.get("/:id", json(get));
router.delete("/bulk", json(bulkDelete));
router.delete("/:id", json(remove));

export { router, add };

