import express, { Request, Response } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { INotification, NOTIFICATION_CHANNELS } from "../../models/src/notification";

const router = express.Router();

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

    return {
      notification: {
        _id: savedNotification._id,
        userId: savedNotification.userId,
        channel: savedNotification.channel,
        title: savedNotification.title,
        body: savedNotification.body,
        read: savedNotification.read,
        createdAt: savedNotification.createdAt,
      }
    };
  } catch (err: any) {
    console.error(err);
    throw new Exception(`Notification creation failed: ${err.message}`, Exception.Type.InternalError);
  }
};


const find = async (req: Request) => {
  const Notification = (req as any).models.notification;
  const { userId, channel, read, startDate, endDate, limit } = req.query;

  // Build filter object
  const filter: any = {};
  if (userId) filter.userId = userId;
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
  const { userId, channel } = req.query;

  if (!userId) {
    throw new Exception("User ID is required", Exception.Type.InvalidParam);
  }

  // Build filter object
  const filter: any = {
    userId,
    read: false
  };
  if (channel) filter.channel = channel;

  const unreadNotifications = await Notification.find(filter)
    .sort({ createdAt: -1 });

  return unreadNotifications;
};

const getUnreadCount = async (req: Request) => {
  const Notification = (req as any).models.notification;
  const { userId, channel } = req.query;

  if (!userId) {
    throw new Exception("User ID is required", Exception.Type.InvalidParam);
  }

  // Build filter object
  const filter: any = {
    userId,
    read: false
  };
  if (channel) filter.channel = channel;

  const count = await Notification.countDocuments(filter);

  return { userId, count };
};

const markAsRead = async (req: Request) => {
  const { id } = req.params;
  const Notification = (req as any).models.notification;

  const notification = await Notification.findById(id);
  if (!notification) {
    throw new Exception("Notification not found", Exception.Type.NotFound);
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
  const { userId, channel } = req.body;
  const Notification = (req as any).models.notification;

  if (!userId) {
    throw new Exception("User ID is required", Exception.Type.InvalidParam);
  }

  // Build filter object
  const filter: any = {
    userId,
    read: false
  };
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

