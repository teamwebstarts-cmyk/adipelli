import { Connection, Model, Schema, Types } from "mongoose";
import { IStreakRecord, STREAK_STATUSES } from "@adipeli/shared-types/src/streakRecord";

type _StreakRecord = IStreakRecord<Types.ObjectId>;

const StreakRecordSchema = new Schema<_StreakRecord>(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true },
    currentStreak: { type: Number, default: 0 },
    longestStreak: { type: Number, default: 0 },
    totalCompletedCycles: { type: Number, default: 0 },
    status: {
      type: String,
      enum: [...STREAK_STATUSES],
      default: "active",
      index: true,
    },
    lastScanDate: { type: String },
    streakStartDate: { type: Date },
    rewardIssuedAt: { type: Date },
    rewardCode: { type: String },
    lastRedeemedAt: { type: Date },
  },
  {
    timestamps: { createdAt: "createdAt", updatedAt: "updatedAt" },
  }
);

StreakRecordSchema.index({ userId: 1, storeId: 1 }, { unique: true });
StreakRecordSchema.index({ storeId: 1, status: 1 });
StreakRecordSchema.index({ status: 1, lastScanDate: 1 });
StreakRecordSchema.index({ rewardCode: 1 }, { unique: true, sparse: true });

export const streakRecord = (connection: Connection): Model<_StreakRecord> =>
  connection.model<_StreakRecord>("StreakRecord", StreakRecordSchema);
