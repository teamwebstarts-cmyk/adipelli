import { Types } from "mongoose";
import type { Request } from "express";
import {
  IPromoProduct,
  PromoStatus,
  PROMO_STATUSES,
} from "@adipeli/shared-types/src/promoProduct";

type PromoDoc = IPromoProduct<Types.ObjectId>;
type PromoModelLike = {
  findById(id: any): any;
  findOne(filter: any): any;
  find(filter: any): any;
  countDocuments(filter: any): Promise<number>;
  create(doc: any): Promise<PromoDoc>;
  findByIdAndUpdate(id: any, update: any, opts?: any): any;
  findByIdAndDelete(id: any): any;
};

// Mongoose `.find(...).select(...).lean()` chain — typed loosely so the
// service compiles under `ts-node` strict checks without depending on
// the full Mongoose Model<T> generic surface. We never mutate the
// result here; we only read fields off it.
type ProductFindQuery = {
  select(_fields: string): ProductFindQuery;
  lean(): Promise<any[]>;
};
type ProductModelLike = {
  findById(id: any): any;
  find(filter: any): ProductFindQuery;
  updateOne(filter: any, update: any): any;
  countDocuments(filter: any): Promise<number>;
};

export class AdminPromoValidationError extends Error {
  readonly status = 400;
  constructor(message: string) {
    super(message);
    this.name = "AdminPromoValidationError";
  }
}

export class AdminPromoNotFoundError extends Error {
  readonly status = 404;
  constructor(message = "Promotional Product not found") {
    super(message);
    this.name = "AdminPromoNotFoundError";
  }
}

function readAdminModels(req: Request) {
  const models = (req as any).models;
  if (!models) {
    throw new Error("Models not attached to request — db not ready");
  }
  return {
    promoProduct: models.promoProduct as PromoModelLike,
    product: models.product as ProductModelLike,
  };
}

const NOTES_ITEM_MAX = 500;
const NOTES_TOTAL_MAX = 2000;

function validatePayload(payload: any) {
  if (!payload || typeof payload !== "object") {
    throw new AdminPromoValidationError("payload is required");
  }
  if (!payload.productId || !Types.ObjectId.isValid(String(payload.productId))) {
    throw new AdminPromoValidationError("productId is required and must be an ObjectId");
  }
  // v3: title and description are no longer collected from the admin
  // form. The customer-facing title is derived from the linked product
  // (name + category) and the description block has been removed.
  // We accept (and drop) any legacy title/description in the payload
  // for back-compat with older admin clients.
  if (typeof payload.coinReward !== "number" || payload.coinReward < 1) {
    throw new AdminPromoValidationError("coinReward must be a number ≥ 1");
  }
  if (typeof payload.maxClaims !== "number" || payload.maxClaims < 1) {
    throw new AdminPromoValidationError("maxClaims must be a number ≥ 1");
  }
  if (typeof payload.spendThreshold !== "number" || payload.spendThreshold < 0) {
    throw new AdminPromoValidationError("spendThreshold must be a number ≥ 0");
  }
  if (payload.status && !PROMO_STATUSES.includes(payload.status)) {
    throw new AdminPromoValidationError("status is invalid");
  }

  // notes is an array of free-text condition strings. Each item ≤ 500
  // characters, total length ≤ 2000.
  if (payload.notes !== undefined && payload.notes !== null) {
    if (!Array.isArray(payload.notes)) {
      throw new AdminPromoValidationError("notes must be an array of strings");
    }
    let total = 0;
    for (let i = 0; i < payload.notes.length; i++) {
      const item = payload.notes[i];
      if (typeof item !== "string") {
        throw new AdminPromoValidationError(`notes[${i}] must be a string`);
      }
      if (item.length > NOTES_ITEM_MAX) {
        throw new AdminPromoValidationError(
          `notes[${i}] must be ${NOTES_ITEM_MAX} characters or fewer`
        );
      }
      total += item.length;
    }
    if (total > NOTES_TOTAL_MAX) {
      throw new AdminPromoValidationError(
        `notes total length must be ${NOTES_TOTAL_MAX} characters or fewer`
      );
    }
  }

  // includes / excludes / aliasMap must be string arrays if present.
  for (const field of ["includes", "excludes", "aliasMap"]) {
    if (payload[field] !== undefined) {
      if (!Array.isArray(payload[field])) {
        throw new AdminPromoValidationError(`${field} must be an array of strings`);
      }
      for (let i = 0; i < payload[field].length; i++) {
        if (typeof payload[field][i] !== "string") {
          throw new AdminPromoValidationError(`${field}[${i}] must be a string`);
        }
      }
    }
  }

  // images is optional. If present, must be a string array.
  if (payload.images !== undefined) {
    if (!Array.isArray(payload.images)) {
      throw new AdminPromoValidationError("images must be an array of strings");
    }
    for (let i = 0; i < payload.images.length; i++) {
      if (typeof payload.images[i] !== "string") {
        throw new AdminPromoValidationError(`images[${i}] must be a string`);
      }
    }
  }
}

/**
 * Re-evaluate Product.isPromotional based on the count of active promos for it.
 * Called from create / update / end paths and from the model post-save hook.
 *
 * Takes the models directly (not a Connection) so we can call it from both
 * the request handler (where we have `req.models`) and the model's
 * post-save hook (where we have the saved Mongoose model). The previous
 * version tried to read `req.connection` / `req.models.connection`, which
 * is a Node http Socket / a plain class instance — neither is a Mongoose
 * Connection, so `connection.model(...)` threw at runtime.
 */
async function recomputeProductFlag(
  promoModel: { countDocuments(filter: any): Promise<number> },
  productModel: { updateOne(filter: any, update: any): any },
  productId: Types.ObjectId
) {
  const active = await promoModel.countDocuments({ productId, status: "active" });
  await productModel.updateOne({ _id: productId }, { $set: { isPromotional: active > 0 } });
}

export const promoAdminService = {
  recomputeProductFlag,

  async list(req: Request, query: Record<string, string | undefined> = {}) {
    const { promoProduct, product } = readAdminModels(req);
    const filter: Record<string, unknown> = {};
    if (query.status && PROMO_STATUSES.includes(query.status as PromoStatus)) {
      filter.status = query.status;
    }
    if (query.productId && Types.ObjectId.isValid(String(query.productId))) {
      filter.productId = new Types.ObjectId(String(query.productId));
    }
    const limit = Math.min(parseInt(String(query.limit ?? "50"), 10) || 50, 200);
    const skip = Math.max(parseInt(String(query.skip ?? "0"), 10) || 0, 0);
    const rows: any[] = await promoProduct
      .find(filter)
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // v3: title/description are gone. The admin list table now joins
    // each promo with its linked product so the table can show
    // `productName` / `productCategory` instead of the old title. We
    // also support a free-text `q` filter by product name / UPC.
    const productIds: string[] = Array.from(
      new Set(rows.map((r: any) => String(r.productId)).filter(Boolean))
    );
    const productMap = new Map<string, any>();
    if (productIds.length > 0) {
      const products = await product
        .find({ _id: { $in: productIds.map((id) => new Types.ObjectId(id)) } })
        .select("name category upc images")
        .lean();
      for (const p of products as any[]) {
        productMap.set(String(p._id), p);
      }
    }
    const q = (query.q ?? "").toString().trim();
    const qLower = q.toLowerCase();
    const enriched: any[] = rows
      .map((r: any) => {
        const prod = productMap.get(String(r.productId));
        return {
          ...r,
          productName: prod?.name ?? "",
          productCategory: prod?.category ?? "",
          productUPC: prod?.upc ?? "",
          productImage:
            (Array.isArray(prod?.images) && prod.images[0]) || prod?.image || null,
        };
      })
      .filter((row: any) => {
        if (!qLower) return true;
        const haystack = [
          row.productName,
          row.productCategory,
          row.productUPC,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return haystack.includes(qLower);
      });

    return enriched;
  },

  async getById(req: Request, id: string) {
    const { promoProduct } = readAdminModels(req);
    if (!Types.ObjectId.isValid(id)) {
      throw new AdminPromoNotFoundError();
    }
    const doc = await promoProduct.findById(id).lean();
    if (!doc) throw new AdminPromoNotFoundError();
    return doc;
  },

  async create(req: Request, payload: any) {
    validatePayload(payload);
    const { promoProduct, product } = readAdminModels(req);
    const productId = new Types.ObjectId(String(payload.productId));

    const existingProduct = await product.findById(productId);
    if (!existingProduct) {
      throw new AdminPromoValidationError("Referenced productId does not exist");
    }
    // productId is unique at the schema level. If a soft-deleted promo exists,
    // we update it instead of creating a new one — keeps the audit trail.
    const existing = await promoProduct.findOne({ productId });
    if (existing) {
      throw new AdminPromoValidationError(
        "A promotional product already exists for this product. Edit or end the existing one first."
      );
    }

    const user = (req as any).user;
    const createdBy = user?._id ? new Types.ObjectId(String(user._id)) : productId;
    // v3: drop legacy title/description if a stale client still sends them.
    const { title: _t, description: _d, ...cleanPayload } = payload;
    const doc: any = await promoProduct.create({
      ...cleanPayload,
      productId,
      createdBy,
      status: payload.status ?? "active",
    });
    if (doc.status === "active") {
      const { promoProduct: promoModel, product: productModel } = readAdminModels(req);
      await recomputeProductFlag(promoModel, productModel, productId);
    }
    return typeof doc.toObject === "function" ? doc.toObject() : doc;
  },

  async update(req: Request, id: string, payload: any) {
    validatePayload(payload);
    const { promoProduct } = readAdminModels(req);
    if (!Types.ObjectId.isValid(id)) {
      throw new AdminPromoNotFoundError();
    }
    // We never persist client-only flags on the Mongoose model. `images`
    // and `notes` are already the canonical fields, so we can pass them
    // through as-is. `heroImage` is a derived/fallback for back-compat.
    // v3: strip legacy title/description if a stale client still sends them.
    const { title: _t, description: _d, ...cleanPayload } = payload;
    const $set: Record<string, unknown> = { ...cleanPayload };
    const doc: any = await promoProduct.findByIdAndUpdate(
      id,
      { $set },
      { new: true }
    );
    if (!doc) throw new AdminPromoNotFoundError();
    const { promoProduct: promoModel, product: productModel } = readAdminModels(req);
    const productId = doc.productId instanceof Types.ObjectId
      ? doc.productId
      : new Types.ObjectId(String(doc.productId));
    await recomputeProductFlag(promoModel, productModel, productId);
    return typeof doc.toObject === "function" ? doc.toObject() : doc;
  },

  async end(req: Request, id: string) {
    const { promoProduct } = readAdminModels(req);
    if (!Types.ObjectId.isValid(id)) {
      throw new AdminPromoNotFoundError();
    }
    const doc: any = await promoProduct.findByIdAndUpdate(
      id,
      { $set: { status: "ended" as PromoStatus } },
      { new: true }
    );
    if (!doc) throw new AdminPromoNotFoundError();
    const { promoProduct: promoModel, product: productModel } = readAdminModels(req);
    const productId = doc.productId instanceof Types.ObjectId
      ? doc.productId
      : new Types.ObjectId(String(doc.productId));
    await recomputeProductFlag(promoModel, productModel, productId);
    return typeof doc.toObject === "function" ? doc.toObject() : doc;
  },
};
