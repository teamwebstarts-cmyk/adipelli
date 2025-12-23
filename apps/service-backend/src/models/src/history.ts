// models/history.ts
import { Connection, Model, Schema, Types } from "mongoose";

type HistoryDoc = {
  user: Types.ObjectId;
  term: string;
  type: "product" | "station" | "query";
  target?: Types.ObjectId | string | null;
  createdAt?: Date;
};

const HistorySchema = new Schema<HistoryDoc>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    term: { type: String, required: true, trim: true, index: true },
    type: { type: String, enum: ["product", "station", "query"], default: "query" },
    target: { type: Schema.Types.Mixed, default: null },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// optional: compound index to help upserts (user+term)
HistorySchema.index({ user: 1, term: 1 }, { unique: false });

export const history = (connection: Connection): Model<HistoryDoc> =>
  connection.model<HistoryDoc>("History", HistorySchema);
