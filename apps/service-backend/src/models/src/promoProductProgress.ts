import { Connection, Model, Schema, Types } from "mongoose";
import {
  IPromoProductProgress,
  PROMO_PROGRESS_STATUSES,
} from "@adipeli/shared-types/src/promoProduct";

type _Doc = IPromoProductProgress<Types.ObjectId>;

/**
 * v2 simplification: the per-condition / per-window breakdown has been
 * collapsed into a single "amount spent on the latest qualifying receipt"
 * row. The unique key is now `(userId, promoProductId, purchaseId)` —
 * the receipt id naturally dedupes re-scans.
 *
 * The `window` / `windowKey` fields are kept on the type for back-compat
 * with any existing documents in MongoDB; the field is no longer used by
 * the match engine. New rows are written with `window: "lifetime"`.
 */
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
    /** v2: always 0 — kept for back-compat. */
    conditionIndex: { type: Number, default: 0 },
    /** v2: always "lifetime" — kept for back-compat with v1 docs. */
    window: { type: String, default: "lifetime" },
    /** v2: per-receipt id, e.g. "lifetime:<purchaseId>". */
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
    /**
     * Timestamp at which this row's spend was last applied to the
     * current claim cycle. Set by the match engine; used to make
     * replays idempotent at the claim-credit layer.
     */
    appliedToClaimAt: { type: Date },
    /** 1-based claim number that consumed this row's spend. */
    claimNumber: { type: Number },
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
