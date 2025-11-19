import { Connection, Model, Schema, Types } from "mongoose";

// ---- Interfaces ----
export interface INotification<T = Types.ObjectId> {
  _id?: T;
  userId: T;
  channel: "push" | "email" | "sms" | "inapp";
  title?: string;
  body?: string;
  data?: Map<string, string>;
  read?: boolean;
  createdAt?: Date;
}

// ---- Main Schema ----
const NotificationSchema = new Schema<INotification>(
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
export const notification = (connection: Connection): Model<INotification> =>
  connection.model<INotification>("Notification", NotificationSchema);

