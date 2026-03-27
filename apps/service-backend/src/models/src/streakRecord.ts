import { Connection, Model, Schema, Types } from "mongoose";
import { IStreakRecord, STREAK_STATUSES } from "@adipeli/shared-types/src/streakRecord";

// MongoDB-specific type
type _StreakRecord = IStreakRecord<Types.ObjectId>;

// ---- Main Schema ----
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
    },
    lastScanDate: { type: String, default: null }, // "YYYY-MM-DD" in user's timezone
    streakStartDate: { type: Date, default: null },
    rewardIssuedAt: { type: Date, default: null },
    rewardCouponId: { type: Schema.Types.ObjectId, ref: "Coupon", default: null },
  },
  {
    timestamps: { createdAt: "createdAt", updatedAt: "updatedAt" },
  }
);

// ---- Indexes ----
StreakRecordSchema.index({ userId: 1, storeId: 1 }, { unique: true });
StreakRecordSchema.index({ status: 1 });
StreakRecordSchema.index({ lastScanDate: 1 });
StreakRecordSchema.index({ storeId: 1, status: 1 }); // For owner completions query

// ---- Exported Model Factory ----
export const streakRecord = (connection: Connection): Model<_StreakRecord> =>
  connection.model<_StreakRecord>("StreakRecord", StreakRecordSchema);
