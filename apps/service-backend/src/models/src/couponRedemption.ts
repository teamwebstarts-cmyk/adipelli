import { Connection, Model, Schema, Types } from "mongoose";
import { ICouponRedemption, REDEMPTION_STATUSES } from "@adipeli/shared-types/src/couponRedemption";

// MongoDB-specific type
type _CouponRedemption = ICouponRedemption<Types.ObjectId>;

// ---- Main Schema ----
const CouponRedemptionSchema = new Schema<_CouponRedemption>(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    couponId: { type: Schema.Types.ObjectId, ref: "Coupon", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    ownerId: { type: Schema.Types.ObjectId, ref: "User" },
    storeId: { type: Schema.Types.ObjectId, ref: "Store" },
    uniqueCode: { type: String, required: true, unique: true, index: true }, // Unique 8-char code for customer
    qrCode: { type: String }, // URL to QR code image (optional)
    status: {
      type: String,
      enum: [...REDEMPTION_STATUSES],
      default: "scratched",
      index: true,
    },
    scratchedAt: { type: Date },
    redeemedAt: { type: Date },
    orderAmount: { type: Number, min: 0 },
    discountApplied: { type: Number, min: 0 },
  },
  {
    timestamps: { createdAt: "createdAt", updatedAt: "updatedAt" },
  }
);

// ---- Indexes ----
CouponRedemptionSchema.index({ couponId: 1, userId: 1 }, { unique: true }); // One redemption per user per coupon
CouponRedemptionSchema.index({ uniqueCode: 1 }, { unique: true }); // Unique code lookup
CouponRedemptionSchema.index({ userId: 1, status: 1 });
CouponRedemptionSchema.index({ ownerId: 1, redeemedAt: 1 });
CouponRedemptionSchema.index({ storeId: 1 });

// ---- Exported Model Factory ----
export const couponRedemption = (connection: Connection): Model<_CouponRedemption> =>
  connection.model<_CouponRedemption>("CouponRedemption", CouponRedemptionSchema);
