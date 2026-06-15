import { Connection, Model, Schema, Types } from "mongoose";
import {
  IPromoProduct,
  IPromoCondition,
  PROMO_STATUSES,
  PROMO_COOLDOWNS,
  PROMO_CONDITION_KINDS,
} from "@adipeli/shared-types/src/promoProduct";

type _PromoProduct = IPromoProduct<Types.ObjectId>;

// Sub-schema for conditions. _id is enabled so each condition row has a
// stable ObjectId that PromoProductProgress can reference by `conditionIndex`.
const PromoConditionSchema = new Schema<IPromoCondition>(
  {
    kind: { type: String, enum: [...PROMO_CONDITION_KINDS], required: true },
    target: { type: Number, required: true, min: 0 },
    window: {
      type: String,
      enum: PROMO_COOLDOWNS.filter((c) => c !== "none"),
      required: true,
    },
    storeId: { type: Schema.Types.ObjectId, ref: "Store" },
    categoryName: { type: String },
    productId: { type: Schema.Types.ObjectId, ref: "Product" },
    description: { type: String, required: true, trim: true },
  },
  { _id: true }
);

const PromoProductSchema = new Schema<_PromoProduct>(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      index: true,
      unique: true,
    },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    heroImage: { type: String },
    images: { type: [String], default: [] },
    coinReward: { type: Number, required: true, min: 1 },
    maxClaims: { type: Number, required: true, min: 1, default: 5 },
    spendThreshold: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "USD" },
    cooldownWindow: {
      type: String,
      enum: [...PROMO_COOLDOWNS],
      default: "lifetime",
    },
    conditions: {
      type: [PromoConditionSchema],
      required: true,
      validate: {
        validator: (v: unknown[]) => Array.isArray(v) && v.length >= 1,
        message: "At least one condition is required",
      },
    },
    includes: { type: [String], default: [] },
    excludes: { type: [String], default: [] },
    aliasMap: { type: [String], default: [] },
    status: { type: String, enum: [...PROMO_STATUSES], default: "active", index: true },
    startsAt: { type: Date, index: true },
    endsAt: { type: Date, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: { createdAt: "createdAt", updatedAt: "updatedAt" } }
);

PromoProductSchema.index({ status: 1, startsAt: -1, endsAt: -1 });

/**
 * Post-save hook: maintain Product.isPromotional = (active promos > 0).
 * The admin service layer also calls recomputeProductFlag() explicitly on
 * create / update / end to avoid race conditions; the hook is a safety net.
 *
 * We resolve `models` lazily through the connection to avoid a circular
 * import (promoProduct → models index → promoProduct).
 */
async function recomputeProductFlag(connection: Connection, productId: Types.ObjectId | string | undefined) {
  if (!productId) return;
  const models = (connection as any).models ?? null;
  // We can't import Models here without a cycle, so fall back to connection.model().
  const ProductModel = connection.model("Product");
  const PromoModel = connection.model("PromoProduct");
  const active = await PromoModel.countDocuments({ productId, status: "active" });
  await ProductModel.updateOne({ _id: productId }, { $set: { isPromotional: active > 0 } });
}

PromoProductSchema.post("save", function (doc: any) {
  // Fire-and-forget. Errors here should never block the request that saved.
  const conn: Connection = (doc as any).$connection ?? (doc.constructor as any).collection.conn;
  if (!conn) return;
  recomputeProductFlag(conn, doc.productId).catch((e) => {
    // eslint-disable-next-line no-console
    console.error("[promo] recomputeProductFlag failed", e);
  });
});

export const promoProduct = (connection: Connection): Model<_PromoProduct> =>
  connection.model<_PromoProduct>("PromoProduct", PromoProductSchema);

export { recomputeProductFlag };
