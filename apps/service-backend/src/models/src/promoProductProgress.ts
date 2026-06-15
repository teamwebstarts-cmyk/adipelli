import { Connection, Model, Schema, Types } from "mongoose";
import {
  IPromoProductProgress,
  PROMO_PROGRESS_STATUSES,
  PROMO_COOLDOWNS,
} from "@adipeli/shared-types/src/promoProduct";

type _Doc = IPromoProductProgress<Types.ObjectId>;

const PromoProductProgressSchema = new Schema<_Doc>(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    promoProductId: {
      type: Schema.Types.ObjectId,
      ref: "PromoProduct",
      required: true,
      index: true,
    },
    conditionIndex: { type: Number, required: true },
    window: {
      type: String,
      enum: PROMO_COOLDOWNS.filter((c) => c !== "none"),
      required: true,
    },
    windowKey: { type: String, required: true },
    progressValue: { type: Number, default: 0 },
    progressTarget: { type: Number, default: 0 },
    progressPercent: { type: Number, default: 0 },
    status: {
      type: String,
      enum: [...PROMO_PROGRESS_STATUSES],
      default: "not_started",
      index: true,
    },
    completedAt: { type: Date },
    /** Source purchase id, used to dedupe the receipt-scan hook. */
    purchaseId: { type: String, index: true },
  },
  { timestamps: { createdAt: "createdAt", updatedAt: "updatedAt" } }
);

PromoProductProgressSchema.index(
  { userId: 1, promoProductId: 1, conditionIndex: 1, windowKey: 1 },
  { unique: true }
);
PromoProductProgressSchema.index({ userId: 1, promoProductId: 1, status: 1 });

export const promoProductProgress = (connection: Connection): Model<_Doc> =>
  connection.model<_Doc>("PromoProductProgress", PromoProductProgressSchema);
