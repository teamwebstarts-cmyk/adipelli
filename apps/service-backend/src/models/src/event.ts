import { Connection, Model, Schema, Types } from "mongoose";

// ---- Interfaces ----
export interface IEvent<T = Types.ObjectId> {
  _id?: T;
  type: "impression" | "click" | "conversion" | "cart_add" | "purchase_request" | "sync";
  refId?: T;
  userId?: T;
  storeId?: T;
  createdAt?: Date;
  meta?: Map<string, string>;
}

// ---- Main Schema ----
const EventSchema = new Schema<IEvent>(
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
export const event = (connection: Connection): Model<IEvent> =>
  connection.model<IEvent>("Event", EventSchema);

