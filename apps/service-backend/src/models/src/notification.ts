import { Connection, Model, Schema, Types } from "mongoose";
import {INotification, NOTIFICATION_CHANNELS} from "@adipeli/shared-types/src/notification"

// MongoDB-specific type
type _Notification = INotification<Types.ObjectId>;

// ---- Main Schema ----
const NotificationSchema = new Schema<_Notification>(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    channel: {
      type: String,
      enum: [...NOTIFICATION_CHANNELS],
      required: true,
    },
    title: { type: String },
    body: { type: String },
    data: { type: Map, of: String },
    read: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now, index: true },
  },
  { versionKey: false }
);

// ---- Indexes ----
NotificationSchema.index({ userId: 1, read: 1, createdAt: -1 });

// ---- Exported Model Factory ----
export const notification = (connection: Connection): Model<_Notification> =>
  connection.model<_Notification>("Notification", NotificationSchema);

