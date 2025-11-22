import { Connection, Model, Schema, Types } from "mongoose";

// ---- Constants ----
export const EVENT_TYPES = ["impression", "click", "conversion", "cart_add", "purchase_request", "sync"] as const;
export type EventType = typeof EVENT_TYPES[number];

// ---- Interfaces ----
export interface IEvent<_Id = string> {
  _id?: _Id;
  type: EventType;
  refId?: _Id;
  userId?: _Id;
  storeId?: _Id;
  createdAt?: Date;
  meta?: Map<string, string>;
}

// MongoDB-specific type
type _Event = IEvent<Types.ObjectId>;

// ---- Main Schema ----
const EventSchema = new Schema<_Event>(
  {
    type: {
      type: String,
      enum: ["impression", "click", "conversion", "cart_add", "purchase_request", "sync"],
      required: true,
      index: true,
    },
    refId: { type: Schema.Types.ObjectId },
    userId: { type: Schema.Types.ObjectId, ref: "User", index: true },
    storeId: { type: Schema.Types.ObjectId, ref: "Store" },
    createdAt: { type: Date, default: Date.now, index: true },
    meta: { type: Map, of: String },
  },
  { versionKey: false }
);

// ---- Indexes ----
EventSchema.index({ type: 1, "meta.campaignId": 1, createdAt: -1 });
EventSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 }); // auto-delete after 90 days

// ---- Exported Model Factory ----
export const event = (connection: Connection): Model<_Event> =>
  connection.model<_Event>("Event", EventSchema);

