import { Connection, Model, Schema, Types } from "mongoose";
import { IPromoProductClaim } from "@adipeli/shared-types/src/promoProduct";

type _Doc = IPromoProductClaim<Types.ObjectId>;

const PromoProductClaimSchema = new Schema<_Doc>(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    promoProductId: {
      type: Schema.Types.ObjectId,
      ref: "PromoProduct",
      required: true,
      index: true,
    },
    claimsUsed: { type: Number, default: 0 },
    currentSpend: { type: Number, default: 0 },
    lastEarnedAt: { type: Date },
    lastClaimedAt: { type: Date },
    cooldownUnlocksAt: { type: Date },
    coinBalanceAfterLastClaim: { type: Number, default: 0 },
  },
  { timestamps: { createdAt: "createdAt", updatedAt: "updatedAt" } }
);

PromoProductClaimSchema.index({ userId: 1, promoProductId: 1 }, { unique: true });

export const promoProductClaim = (connection: Connection): Model<_Doc> =>
  connection.model<_Doc>("PromoProductClaim", PromoProductClaimSchema);
