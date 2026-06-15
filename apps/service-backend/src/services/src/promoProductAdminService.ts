import { Connection, Types } from "mongoose";
import type { Request } from "express";
import {
  IPromoProduct,
  PromoStatus,
  PROMO_STATUSES,
  PROMO_COOLDOWNS,
  PROMO_CONDITION_KINDS,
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

type ProductModelLike = {
  findById(id: any): any;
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

function validateConditionShape(condition: any, index: number) {
  if (!condition || typeof condition !== "object") {
    throw new AdminPromoValidationError(`conditions[${index}] must be an object`);
  }
  if (!PROMO_CONDITION_KINDS.includes(condition.kind)) {
    throw new AdminPromoValidationError(`conditions[${index}].kind is invalid`);
  }
  if (typeof condition.target !== "number" || condition.target < 0) {
    throw new AdminPromoValidationError(`conditions[${index}].target must be a number ≥ 0`);
  }
  if (!PROMO_COOLDOWNS.filter((c) => c !== "none").includes(condition.window)) {
    throw new AdminPromoValidationError(`conditions[${index}].window is invalid`);
  }
  if (!condition.description || typeof condition.description !== "string" || !condition.description.trim()) {
    throw new AdminPromoValidationError(`conditions[${index}].description is required`);
  }
}

function validatePayload(payload: any) {
  if (!payload || typeof payload !== "object") {
    throw new AdminPromoValidationError("payload is required");
  }
  if (!payload.productId || !Types.ObjectId.isValid(String(payload.productId))) {
    throw new AdminPromoValidationError("productId is required and must be an ObjectId");
  }
  if (!payload.title || typeof payload.title !== "string" || !payload.title.trim()) {
    throw new AdminPromoValidationError("title is required");
  }
  if (typeof payload.coinReward !== "number" || payload.coinReward < 1) {
    throw new AdminPromoValidationError("coinReward must be a number ≥ 1");
  }
  if (typeof payload.maxClaims !== "number" || payload.maxClaims < 1) {
    throw new AdminPromoValidationError("maxClaims must be a number ≥ 1");
  }
  if (typeof payload.spendThreshold !== "number" || payload.spendThreshold < 0) {
    throw new AdminPromoValidationError("spendThreshold must be a number ≥ 0");
  }
  if (payload.cooldownWindow && !PROMO_COOLDOWNS.includes(payload.cooldownWindow)) {
    throw new AdminPromoValidationError("cooldownWindow is invalid");
  }
  if (payload.status && !PROMO_STATUSES.includes(payload.status)) {
    throw new AdminPromoValidationError("status is invalid");
  }
  if (!Array.isArray(payload.conditions) || payload.conditions.length < 1) {
    throw new AdminPromoValidationError("At least one condition is required");
  }
  payload.conditions.forEach(validateConditionShape);
}

/**
 * Re-evaluate Product.isPromotional based on the count of active promos for it.
 * Called from create / update / end paths and from the model post-save hook.
 */
async function recomputeProductFlag(connection: Connection, productId: Types.ObjectId) {
  const promoProduct = connection.model("PromoProduct");
  const Product = connection.model("Product");
  const active = await promoProduct.countDocuments({ productId, status: "active" });
  await Product.updateOne({ _id: productId }, { $set: { isPromotional: active > 0 } });
}

export const promoAdminService = {
  recomputeProductFlag,

  async list(req: Request, query: Record<string, string | undefined> = {}) {
    const { promoProduct } = readAdminModels(req);
    const filter: Record<string, unknown> = {};
    if (query.status && PROMO_STATUSES.includes(query.status as PromoStatus)) {
      filter.status = query.status;
    }
    if (query.productId && Types.ObjectId.isValid(String(query.productId))) {
      filter.productId = new Types.ObjectId(String(query.productId));
    }
    if (query.q) {
      const re = new RegExp(String(query.q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.title = re;
    }
    const limit = Math.min(parseInt(String(query.limit ?? "50"), 10) || 50, 200);
    const skip = Math.max(parseInt(String(query.skip ?? "0"), 10) || 0, 0);
    const rows = await promoProduct
      .find(filter)
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();
    return rows;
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
    const doc: any = await promoProduct.create({
      ...payload,
      productId,
      createdBy,
      status: payload.status ?? "active",
    });
    if (doc.status === "active") {
      const conn = ((req as any).connection ?? (req as any).models?.connection) as Connection | undefined;
      if (conn) await recomputeProductFlag(conn, productId);
    }
    return typeof doc.toObject === "function" ? doc.toObject() : doc;
  },

  async update(req: Request, id: string, payload: any) {
    validatePayload(payload);
    const { promoProduct } = readAdminModels(req);
    if (!Types.ObjectId.isValid(id)) {
      throw new AdminPromoNotFoundError();
    }
    const doc: any = await promoProduct.findByIdAndUpdate(
      id,
      { $set: payload },
      { new: true }
    );
    if (!doc) throw new AdminPromoNotFoundError();
    const conn = ((req as any).connection ?? (req as any).models?.connection) as Connection | undefined;
    if (conn) {
      const productId = doc.productId instanceof Types.ObjectId
        ? doc.productId
        : new Types.ObjectId(String(doc.productId));
      await recomputeProductFlag(conn, productId);
    }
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
    const conn = ((req as any).connection ?? (req as any).models?.connection) as Connection | undefined;
    if (conn) {
      const productId = doc.productId instanceof Types.ObjectId
        ? doc.productId
        : new Types.ObjectId(String(doc.productId));
      await recomputeProductFlag(conn, productId);
    }
    return typeof doc.toObject === "function" ? doc.toObject() : doc;
  },
};
