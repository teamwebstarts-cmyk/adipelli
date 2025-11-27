import { Connection, Model, Schema, Types } from "mongoose";
import { IEvent, EVENT_TYPES } from "@adipeli/shared-types/src/event";

// MongoDB-specific type
type _Event = IEvent<Types.ObjectId>;

// ---- Main Schema ----
const EventSchema = new Schema<_Event>(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    type: {
      type: String,
      enum: [...EVENT_TYPES], // FIX: Spread tuple for Mongoose compatibility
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
EventSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 });

// ---- Exported Model Factory ----
export const event = (connection: Connection): Model<_Event> =>
  connection.model<_Event>("Event", EventSchema);
