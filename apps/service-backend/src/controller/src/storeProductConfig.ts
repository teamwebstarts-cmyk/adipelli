import express, { Request } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { Types } from "mongoose";
import { UserRole } from "@adipeli/shared-types/src/user";

const router = express.Router();

const canManageStore = (user: any, store: any): boolean => {
  if (!user?._id || !store) return false;
  if (user.role === UserRole.ADMIN) return true;
  const uid = user._id.toString();
  if (store.ownerId?.toString() === uid) return true;
  if (Array.isArray(store.storeManagers) && store.storeManagers.some((m: any) => (m?.toString?.() ?? String(m)) === uid)) {
    return true;
  }
  return false;
};

const resolveProduct = async (Product: any, productId: string) => {
  const productMatch = Types.ObjectId.isValid(productId)
    ? { $or: [{ _id: new Types.ObjectId(productId) }, { productId }] }
    : { productId };
  const product = await Product.findOne(productMatch).lean().exec();
  if (!product) {
    throw new Exception("Product not found", Exception.Type.NotFound);
  }
  return product;
};

const parseOptionalNumber = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : parseFloat(String(v));
  if (!Number.isFinite(n)) {
    throw new Exception("Invalid numeric value for price", Exception.Type.InvalidParam);
  }
  return n;
};

/** GET ?storeId=&productId= */
const getOne = async (req: Request) => {
  const user = (req as any).user;
  if (!user?._id) throw new Exception("Unauthorized", Exception.Type.AuthFailed);

  const storeId = req.query.storeId as string;
  const productIdParam = req.query.productId as string;
  if (!storeId || !productIdParam) {
    throw new Exception("storeId and productId are required", Exception.Type.InvalidParam);
  }

  const Store = (req as any).models.store;
  const Product = (req as any).models.product;
  const StoreProductConfig = (req as any).models.storeProductConfig;

  const store = await Store.findById(storeId).lean();
  if (!store) throw new Exception("Store not found", Exception.Type.NotFound);
  // Read is allowed for authenticated users (customer/find app needs store pricing & deal info).
  // Write remains restricted in `upsert` via `canManageStore`.

  const product = await resolveProduct(Product, productIdParam);
  const canonicalProductId = product._id;

  const doc = await StoreProductConfig.findOne({
    storeId: new Types.ObjectId(storeId),
    productId: canonicalProductId,
  }).lean();

  return doc ?? null;
};

/** POST body: { storeId, productIds: string[] } — returns configs for all requested ids in one query (avoids N+1 HTTP). */
const getBatch = async (req: Request) => {
  const user = (req as any).user;
  if (!user?._id) throw new Exception("Unauthorized", Exception.Type.AuthFailed);

  const storeId = req.body?.storeId as string;
  const productIds = req.body?.productIds as unknown;
  if (!storeId || !Array.isArray(productIds)) {
    throw new Exception("storeId and productIds (array) are required", Exception.Type.InvalidParam);
  }

  const rawList = [...new Set(productIds.map((p) => String(p ?? "").trim()).filter(Boolean))];
  if (rawList.length === 0) {
    return { byProductId: {} as Record<string, any> };
  }
  if (rawList.length > 15000) {
    throw new Exception("Too many productIds in one request (max 15000)", Exception.Type.InvalidParam);
  }

  const Store = (req as any).models.store;
  const Product = (req as any).models.product;
  const StoreProductConfig = (req as any).models.storeProductConfig;

  const store = await Store.findById(storeId).lean();
  if (!store) throw new Exception("Store not found", Exception.Type.NotFound);

  const orConditions: any[] = [];
  for (const rid of rawList) {
    if (Types.ObjectId.isValid(rid)) {
      orConditions.push({ _id: new Types.ObjectId(rid) });
      orConditions.push({ productId: rid });
    } else {
      orConditions.push({ productId: rid });
    }
  }

  const productDocs =
    orConditions.length > 0 ? await Product.find({ $or: orConditions }).lean().exec() : [];

  const resolveRaw = (rawId: string): any | null => {
    const rid = String(rawId).trim();
    for (const p of productDocs) {
      if (String(p._id) === rid || String(p.productId) === rid) {
        return p;
      }
    }
    return null;
  };

  const canonicalIds: Types.ObjectId[] = [];
  const canonicalSet = new Set<string>();
  for (const rid of rawList) {
    const p = resolveRaw(rid);
    if (p) {
      const idStr = String(p._id);
      if (!canonicalSet.has(idStr)) {
        canonicalSet.add(idStr);
        canonicalIds.push(p._id as Types.ObjectId);
      }
    }
  }

  const storeOid = new Types.ObjectId(storeId);
  const docs =
    canonicalIds.length > 0
      ? await StoreProductConfig.find({ storeId: storeOid, productId: { $in: canonicalIds } })
          .lean()
          .exec()
      : [];

  const cfgByCanonical = new Map<string, any>();
  for (const d of docs as any[]) {
    cfgByCanonical.set(String(d.productId), d);
  }

  const byProductId: Record<string, any> = {};
  for (const rid of rawList) {
    const p = resolveRaw(rid);
    if (!p) {
      byProductId[rid] = null;
      continue;
    }
    const cfg = cfgByCanonical.get(String(p._id)) ?? null;
    byProductId[rid] = cfg;
  }

  return { byProductId };
};

/** PUT body: storeId, productId, productPrice?, costPrice?, dealPrice?, dealDescription?, productDescription? */
const upsert = async (req: Request) => {
  const user = (req as any).user;
  if (!user?._id) throw new Exception("Unauthorized", Exception.Type.AuthFailed);

  const {
    storeId,
    productId: productIdParam,
    productPrice: rawProductPrice,
    costPrice: rawCostPrice,
    dealPrice: rawDealPrice,
    dealDescription,
    productDescription,
  } = req.body;

  if (!storeId || !productIdParam) {
    throw new Exception("storeId and productId are required", Exception.Type.InvalidParam);
  }

  const Store = (req as any).models.store;
  const Product = (req as any).models.product;
  const Inventory = (req as any).models.inventory;
  const StoreProductConfig = (req as any).models.storeProductConfig;

  const store = await Store.findById(storeId).lean();
  if (!store) throw new Exception("Store not found", Exception.Type.NotFound);
  if (!canManageStore(user, store)) throw new Exception("Forbidden", Exception.Type.AuthFailed);

  const product = await resolveProduct(Product, productIdParam);
  const canonicalProductId = product._id as Types.ObjectId;

  const inventory = await Inventory.findOne({ storeId: new Types.ObjectId(storeId) }).lean();
  if (!inventory) {
    throw new Exception("Inventory not found for this store", Exception.Type.NotFound);
  }
  const inInventory = (inventory.products || []).some(
    (p: any) => String(p.productId) === String(canonicalProductId)
  );
  if (!inInventory) {
    throw new Exception("Product is not in this store inventory", Exception.Type.InvalidParam);
  }

  const productPrice =
    rawProductPrice === undefined ? null : parseOptionalNumber(rawProductPrice);
  const costPrice = rawCostPrice === undefined ? null : parseOptionalNumber(rawCostPrice);
  const dealPrice = rawDealPrice === undefined ? null : parseOptionalNumber(rawDealPrice);

  const filter = { storeId: new Types.ObjectId(storeId), productId: canonicalProductId };
  const setDoc = {
    ownerId: store.ownerId,
    productPrice,
    costPrice,
    dealPrice,
    dealDescription: typeof dealDescription === "string" ? dealDescription : "",
    productDescription: typeof productDescription === "string" ? productDescription : "",
  };

  const doc = await StoreProductConfig.findOneAndUpdate(filter, { $set: setDoc }, { new: true, upsert: true, runValidators: true }).lean();

  return doc;
};

router.post("/batch", json(getBatch));
router.get("/", json(getOne));
router.put("/", json(upsert));

export { router };
