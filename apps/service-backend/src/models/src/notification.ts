import { Connection, Model, Schema, Types } from "mongoose";

// ---- Constants ----
export const NOTIFICATION_CHANNELS = ["push", "email", "sms", "inapp"] as const;
export type NotificationChannel = typeof NOTIFICATION_CHANNELS[number];

// ---- Interfaces ----
export interface INotification<_Id = string> {
  _id?: _Id;
  userId: _Id;
  channel: NotificationChannel;
  title?: string;
  body?: string;
  data?: Map<string, string>;
  read?: boolean;
  createdAt?: Date;
}

// MongoDB-specific type
type _Notification = INotification<Types.ObjectId>;

// ---- Main Schema ----
const NotificationSchema = new Schema<_Notification>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    channel: {
      type: String,
      enum: ["push", "email", "sms", "inapp"],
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

