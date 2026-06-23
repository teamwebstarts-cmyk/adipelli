import express, { Request, Response } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { INotification, NOTIFICATION_CHANNELS } from "@adipeli/shared-types/src/notification";
import { UserRole } from "@adipeli/shared-types/src/user";
import { findNearestVerifiedStoreDocs } from "./storeGeoQueries";
import { getTodayInTimezone } from "../../services/src/streakService";

const SMART_NEARBY_TITLE = "Nearby Stores";
const STREAK_REMINDER_TITLE = "Coffee Streak";

function assertOwnUserId(req: Request, requestedUserId: string | undefined): string {
  const currentUser = (req as any).user?._id?.toString();
  if (!currentUser) {
    throw new Exception("Authentication required", Exception.Type.AuthFailed);
  }
  if (requestedUserId && String(requestedUserId) !== currentUser) {
    throw new Exception("Forbidden", Exception.Type.AuthFailed);
  }
  return currentUser;
}

function buildSmartNearbyBody(stores: any[]): string {
  const sorted = [...stores].sort((a, b) => (a._distanceMeters ?? Infinity) - (b._distanceMeters ?? Infinity));
  const names = sorted.map((s) => String(s.name || "A store")).filter(Boolean);
  const rewardNames = sorted.filter((s) => s.isStreakPartner).map((s) => String(s.name || "A store")).filter(Boolean);

  if (names.length === 0) return "";
  let loc = names.length === 1 ? `You're near ${names[0]}.` : `You're near ${names[0]} and others.`;
  let reward = rewardNames.length > 0 ? " Earn your Coffee Streak rewards today!" : "";

  return (loc + reward).trim();
}

const smartNearby = async (req: Request) => {
  const user = (req as any).user;
  if (!user?._id) {
    throw new Exception("Authentication required", Exception.Type.AuthFailed);
  }

  const { lat, lng, radius = 100000, limit = 20, timezone } = req.body ?? {};
  if (typeof lat !== "number" || typeof lng !== "number" || Number.isNaN(lat) || Number.isNaN(lng)) {
    throw new Exception("Latitude and longitude are required", Exception.Type.InvalidParam);
  }

  const Store = (req as any).models.store;
  const Notification = (req as any).models.notification;
  const StreakRecord = (req as any).models.streakRecord;
  if (!Store || !Notification) {
    throw new Exception("Service unavailable", Exception.Type.InternalError);
  }

  const stores = await findNearestVerifiedStoreDocs(Store, lat, lng, Number(radius), Number(limit));
  const dateKey = getTodayInTimezone(typeof timezone === "string" && timezone ? timezone : undefined);

  // Generate Coffee Streak Reminders
  if (StreakRecord) {
    const activeStreaks = await StreakRecord.find({
      userId: user._id,
      status: "active",
      currentStreak: { $gt: 0 }
    });

    for (const streak of activeStreaks) {
      if (streak.lastScanDate !== dateKey) {
        // Fetch store name
        const store = await Store.findById(streak.storeId).lean();
        if (store) {
          // Check if we already created a reminder for this store today
          const existingReminder = await Notification.findOne({
            userId: user._id,
            channel: "inapp",
            "data.type": "streak_reminder",
            "data.dateKey": dateKey,
            "data.storeId": streak.storeId.toString(),
          });

          if (!existingReminder) {
            const data = new Map<string, string>();
            data.set("type", "streak_reminder");
            data.set("dateKey", dateKey);
            data.set("storeId", streak.storeId.toString());

            const reminderDoc = new Notification({
              userId: user._id,
              channel: "inapp",
              title: store.name || STREAK_REMINDER_TITLE,
              body: `Time for coffee! Keep your Day ${streak.currentStreak + 1} streak alive at ${store.name}.`,
              data,
              read: false,
              createdAt: new Date(),
            });
            await reminderDoc.save();
          }
        }
      }
    }
  }

  if (stores.length === 0) {
    return { created: false, reason: "no_nearby_stores" };
  }

  const geoBucket = `${Number(lat).toFixed(3)}_${Number(lng).toFixed(3)}`;
  const body = buildSmartNearbyBody(stores);
  const storeIds = stores.map((s: any) => s._id?.toString?.() ?? String(s._id)).join(",");

  await Notification.deleteMany({
    userId: user._id,
    channel: "inapp",
    "data.type": "smart_nearby",
    "data.dateKey": dateKey,
  });

  const data = new Map<string, string>();
  data.set("type", "smart_nearby");
  data.set("dateKey", dateKey);
  data.set("geoBucket", geoBucket);
  if (storeIds) data.set("storeIds", storeIds);

  const doc = new Notification({
    userId: user._id,
    channel: "inapp",
    title: SMART_NEARBY_TITLE,
    body,
    data,
    read: false,
    createdAt: new Date(),
  });
  const saved = await doc.save();
  return { created: true, notification: saved };
};

const router = express.Router();

/** Get store team user IDs (owner + store managers) for the current user. Returns [] if user has no store. */
const getStoreTeamUserIds = async (req: Request): Promise<string[]> => {
  const user = (req as any).user;
  if (!user?._id) return [];
  const Store = (req as any).models.store;
  if (!Store) return [];
  const userId = user._id.toString();
  let store: any = null;
  if (user.role === UserRole.OWNER) {
    store = await Store.findOne({ ownerId: user._id }).lean();
  } else if (user.role === UserRole.STORE_MANAGER) {
    store = await Store.findOne({ storeManagers: user._id }).lean();
  }
  if (!store) return [userId]; // Fallback: just current user
  const ids: string[] = [];
  if (store.ownerId) ids.push(store.ownerId.toString());
  if (store.storeManagers && Array.isArray(store.storeManagers)) {
    for (const id of store.storeManagers) {
      const s = id?.toString?.() || String(id);
      if (s && !ids.includes(s)) ids.push(s);
    }
  }
  return ids.length > 0 ? ids : [userId];
};

const add = async (req: Request) => {
  const { userId, channel, title, body, data } = req.body;
  const Notification = (req as any).models.notification;

  // Validate required fields
  if (!userId) {
    throw new Exception("User ID is required", Exception.Type.InvalidParam);
  }

  if (!channel) {
    throw new Exception("Channel is required", Exception.Type.InvalidParam);
  }

  if (!NOTIFICATION_CHANNELS.includes(channel as any)) {
    throw new Exception(`Invalid channel type. Valid channels: ${NOTIFICATION_CHANNELS.join(', ')}`, Exception.Type.InvalidParam);
  }

  const newNotification: Partial<INotification> = {
    userId,
    channel,
    title,
    body,
    data: data || new Map(),
    read: false,
    createdAt: new Date(),
  };

  try {
    // Save the notification to the database
    const notificationInstance = new Notification(newNotification);
    const savedNotification = await notificationInstance.save();

    return savedNotification;
  } catch (err: any) {
    console.error(err);
    throw new Exception(`Notification creation failed: ${err.message}`, Exception.Type.InternalError);
  }
};


const find = async (req: Request) => {
  const Notification = (req as any).models.notification;
  const { userId, channel, read, startDate, endDate, limit, includeStoreTeam } = req.query;

  // Build filter object
  const filter: any = {};
  if (String(includeStoreTeam) === "true") {
    const teamIds = await getStoreTeamUserIds(req);
    filter.userId = { $in: teamIds };
  } else if (userId) {
    assertOwnUserId(req, userId as string);
    filter.userId = userId;
  } else {
    filter.userId = assertOwnUserId(req, undefined);
  }
  if (channel) filter.channel = channel;
  if (read !== undefined) filter.read = read === "true";

  // Date range filter
  if (startDate || endDate) {
    filter.createdAt = {};
    if (startDate) filter.createdAt.$gte = new Date(startDate as string);
    if (endDate) filter.createdAt.$lte = new Date(endDate as string);
  }

  const queryLimit = limit ? parseInt(limit as string) : 50;

  const notifications = await Notification.find(filter)
    .populate('userId', 'name email')
    .sort({ createdAt: -1 })
    .limit(queryLimit);

  return notifications;
};

const get = async (req: Request) => {
  const { id } = req.params;
  const Notification = (req as any).models.notification;
  const notification = await Notification.findById(id)
    .populate('userId', 'name email');

  if (!notification) {
    throw new Exception("Notification not found", Exception.Type.NotFound);
  }

  return notification;
};

const getUnread = async (req: Request) => {
  const Notification = (req as any).models.notification;
  const { userId, channel, includeStoreTeam } = req.query;

  const filter: any = { read: false };
  if (String(includeStoreTeam) === "true") {
    const teamIds = await getStoreTeamUserIds(req);
    filter.userId = { $in: teamIds };
  } else if (userId) {
    assertOwnUserId(req, userId as string);
    filter.userId = userId;
  } else {
    filter.userId = assertOwnUserId(req, undefined);
  }
  if (channel) filter.channel = channel;

  const unreadNotifications = await Notification.find(filter)
    .sort({ createdAt: -1 });

  return unreadNotifications;
};

const getUnreadCount = async (req: Request) => {
  const Notification = (req as any).models.notification;
  const { userId, channel, includeStoreTeam } = req.query;

  const filter: any = { read: false };
  if (String(includeStoreTeam) === "true") {
    const teamIds = await getStoreTeamUserIds(req);
    filter.userId = { $in: teamIds };
  } else if (userId) {
    assertOwnUserId(req, userId as string);
    filter.userId = userId;
  } else {
    filter.userId = assertOwnUserId(req, undefined);
  }
  if (channel) filter.channel = channel;

  const count = await Notification.countDocuments(filter);

  return { userId: (req as any).user?._id?.toString(), count };
};

const markAsRead = async (req: Request) => {
  const { id } = req.params;
  const Notification = (req as any).models.notification;
  const user = (req as any).user;

  const notification = await Notification.findById(id);
  if (!notification) {
    throw new Exception("Notification not found", Exception.Type.NotFound);
  }

  // Ensure user can access this notification (own or store team)
  const teamIds = await getStoreTeamUserIds(req);
  const notifUserId = (notification.userId as any)?.toString?.() ?? String(notification.userId);
  if (!teamIds.includes(notifUserId)) {
    throw new Exception("Not authorized to access this notification", Exception.Type.AuthFailed);
  }

  notification.read = true;
  await notification.save();

  return notification;
};

const markAsUnread = async (req: Request) => {
  const { id } = req.params;
  const Notification = (req as any).models.notification;

  const notification = await Notification.findById(id);
  if (!notification) {
    throw new Exception("Notification not found", Exception.Type.NotFound);
  }

  notification.read = false;
  await notification.save();

  return notification;
};

const markAllAsRead = async (req: Request) => {
  const { userId, channel, includeStoreTeam } = req.body;
  const Notification = (req as any).models.notification;

  const filter: any = { read: false };
  if (String(includeStoreTeam) === "true") {
    const teamIds = await getStoreTeamUserIds(req);
    filter.userId = { $in: teamIds };
  } else if (userId) {
    filter.userId = userId;
  } else {
    throw new Exception("User ID or includeStoreTeam is required", Exception.Type.InvalidParam);
  }
  if (channel) filter.channel = channel;

  const result = await Notification.updateMany(filter, { read: true });

  return { modifiedCount: result.modifiedCount };
};

const remove = async (req: Request) => {
  const { id } = req.params;
  const Notification = (req as any).models.notification;

  const notification = await Notification.findByIdAndDelete(id);
  if (!notification) {
    throw new Exception("Notification not found", Exception.Type.NotFound);
  }

  return notification;
};

const bulkDelete = async (req: Request) => {
  const { userId, channel, read, beforeDate } = req.body;
  const Notification = (req as any).models.notification;

  if (!userId) {
    throw new Exception("User ID is required", Exception.Type.InvalidParam);
  }

  // Build filter object
  const filter: any = { userId };
  if (channel) filter.channel = channel;
  if (read !== undefined) filter.read = read;
  if (beforeDate) filter.createdAt = { $lt: new Date(beforeDate) };

  const result = await Notification.deleteMany(filter);

  return { deletedCount: result.deletedCount };
};

router.post("/", json(add));
router.post("/smart-nearby", json(smartNearby));
router.get("/", json(find));
router.get("/unread", json(getUnread));
router.get("/unread-count", json(getUnreadCount));
router.get("/:id", json(get));
router.put("/:id/read", json(markAsRead));
router.put("/:id/unread", json(markAsUnread));
router.put("/mark-all-read", json(markAllAsRead));
router.delete("/bulk", json(bulkDelete));
router.delete("/:id", json(remove));

export { router, add };

