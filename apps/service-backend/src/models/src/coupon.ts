import { Connection, Model, Schema, Types } from "mongoose";
import { ICoupon, COUPON_STATUSES, COUPON_TYPES } from "@adipeli/shared-types/src/coupon";

// MongoDB-specific type
type _Coupon = ICoupon<Types.ObjectId>;

// ---- Main Schema ----
const CouponSchema = new Schema<_Coupon>(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    code: { type: String, required: true, unique: true, index: true, uppercase: true },
    name: { type: String, required: true },
    description: { type: String },
    type: {
      type: String,
      enum: [...COUPON_TYPES],
      required: true,
    },
    value: { type: Number, required: true, min: 0 },
    minPurchaseAmount: { type: Number, min: 0 },
    maxDiscountAmount: { type: Number, min: 0 },
    image: { type: String }, // URL to coupon image
    qrCode: { type: String }, // URL to QR code image (auto-generated)
    products: [{ type: Schema.Types.ObjectId, ref: "Product" }], // Array of product IDs
    categories: [{ type: String }], // Array of category names (for filtering products)
    startDate: { type: Date },
    endDate: { type: Date },
    usageLimit: { type: Number, min: 1 },
    usedCount: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: [...COUPON_STATUSES],
      default: "active",
      index: true,
    },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  },
  {
    timestamps: { createdAt: "createdAt", updatedAt: "updatedAt" },
  }
);

// ---- Indexes ----
CouponSchema.index({ code: 1 });
CouponSchema.index({ status: 1, startDate: 1, endDate: 1 });
CouponSchema.index({ createdBy: 1 });
CouponSchema.index({ products: 1 });

// ---- Exported Model Factory ----
export const coupon = (connection: Connection): Model<_Coupon> =>
  connection.model<_Coupon>("Coupon", CouponSchema);
