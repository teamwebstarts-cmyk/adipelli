import { Connection, Model, Schema, Types } from "mongoose";
import { IPromoProduct, PROMO_STATUSES } from "@adipeli/shared-types/src/promoProduct";

type _PromoProduct = IPromoProduct<Types.ObjectId>;

// Note: the old `PromoConditionSchema` and `cooldownWindow` / `storeIds`
// fields were removed in the v2 simplification pass. The admin form no
// longer collects them; persistence is now just title, descriptions,
// reward math, validity window, the `notes` free-text block, and the
// `images` array (already in v1).

// v3: `title` and `description` were removed entirely. The customer-
// facing title on the product detail is derived from
// `<product name> · <category>` and there is no description block.
// Existing documents may still have these fields; Mongoose ignores
// extra fields by default (strict: true drops them on save, strict:
// false keeps them) — we set strict: "throw" elsewhere, so legacy
// fields simply get dropped on the next save.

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
    heroImage: { type: String },
    images: { type: [String], default: [] },
    coinReward: { type: Number, required: true, min: 1 },
    maxClaims: { type: Number, required: true, min: 1, default: 5 },
    spendThreshold: { type: Number, required: true, min: 0 },
    notes: { type: [String], default: [] },
    includes: { type: [String], default: [] },
    excludes: { type: [String], default: [] },
    aliasMap: { type: [String], default: [] },
    status: { type: String, enum: [...PROMO_STATUSES], default: "active", index: true },
    startsAt: { type: Date, index: true },
    endsAt: { type: Date, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: { createdAt: "createdAt", updatedAt: "updatedAt" }, strict: false }
);

PromoProductSchema.index({ status: 1, startsAt: -1, endsAt: -1 });

/**
 * Post-save hook: maintain Product.isPromotional = (active promos > 0).
 * The admin service layer also calls recomputeProductFlag() explicitly on
 * create / update / end to avoid race conditions; the hook is a safety net.
 *
 * Uses the schema's own registered connection (`this.db`) so we never need
 * to import the Models class (which would create a circular import) and we
 * never depend on private members like `.collection.conn` or `.$connection`.
 */
async function recomputeProductFlag(this: any, productId: Types.ObjectId | string | undefined) {
  if (!productId) return;
  // Mongoose model instances expose `.db` (the underlying driver Db) and
  // `.model(name)` works on the connection. Using `this` (the model)
  // avoids threading a connection through every call.
  const conn = this.db as Connection | undefined;
  if (!conn) return;
  // Same trick: from a connection we can fetch the registered models.
  // `this.model` resolves to the model itself, so the promoModel reference
  // we get is the *same* model class — there is no per-request split here.
  const promoModel = this;
  const ProductModel = conn.model("Product");
  const active = await promoModel.countDocuments({ productId, status: "active" });
  await ProductModel.updateOne({ _id: productId }, { $set: { isPromotional: active > 0 } });
}

PromoProductSchema.post("save", function (doc: any) {
  // Fire-and-forget. Errors here should never block the request that saved.
  // `this` inside a Mongoose post-save hook is the Mongoose model itself.
  recomputeProductFlag.call(doc.constructor, doc.productId).catch((e) => {
    // eslint-disable-next-line no-console
    console.error("[promo] recomputeProductFlag failed", e);
  });
});

export const promoProduct = (connection: Connection): Model<_PromoProduct> =>
  connection.model<_PromoProduct>("PromoProduct", PromoProductSchema);

export { recomputeProductFlag };
