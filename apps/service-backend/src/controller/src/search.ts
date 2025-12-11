// src/controller/src/suggestions.ts
import express, { Request } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { Types } from "mongoose";

const router = express.Router();

/**
 * Defensive helpers & types
 */
type ModelsOnReq = {
  product?: any;
  store?: any;
  station?: any;
  inventory?: any;
  [key: string]: any;
};

const ensureModels = (req: Request): ModelsOnReq => {
  const models = (req as any).models as ModelsOnReq | undefined;
  if (!models) {
    console.error("suggestions.getSuggestions: req.models is undefined");
    throw new Exception(
      "Server misconfiguration: models not available on request",
      Exception.Type.InternalError
    );
  }
  return models;
};

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * GET / -> get suggestions for products and stations.
 * Query params:
 *  - q (required): search query
 *  - limit (optional): overall limit (default 10)
 *  - types (optional): 'product', 'station', 'both' (default both)
 */
export const getSuggestions = async (req: Request) => {
  const models = ensureModels(req);

  // prefer these keys; station may be an alias for store
  const Product = models.product;
  const Station = models.station ?? models.store;

  if (!Product || !Station) {
    console.error(
      "suggestions.getSuggestions: missing model(s). product:",
      !!Product,
      "station/store:",
      !!Station
    );
    throw new Exception(
      "Server misconfiguration: product or station model missing",
      Exception.Type.InternalError
    );
  }

  const q = (req.query.q as string) || "";
  const types = (req.query.types as string) || "both";
  const limit = Math.max(
    1,
    Math.min(100, parseInt((req.query.limit as string) || "10", 10))
  );

  if (!q || !q.trim()) {
    return { products: [], stations: [] };
  }

  const tryTextSearch = async (model: any, projection: any) => {
    try {
      const docs = await model
        .find({ $text: { $search: q } }, projection)
        .limit(limit)
        .lean()
        .exec();
      if (docs && docs.length) return docs;
      return null;
    } catch (e) {
      return null;
    }
  };

  // PRODUCTS
  let productResults: any[] = [];
  if (types === "both" || types === "product") {
    const prodProjection = { _id: 1, productId: 1, name: 1, category: 1, images: 1, price: 1, currency: 1 };
    const fromText = await tryTextSearch(Product, prodProjection);
    if (fromText && fromText.length) {
      productResults = fromText.slice(0, limit).map((p: any) => ({
        id: p._id,
        productId: p.productId,
        name: p.name,
        category: p.category,
        image: (p.images && p.images[0]) || null,
        price: p.price ?? null,
        currency: p.currency ?? "INR",
      }));
    } else {
      const regex = new RegExp(escapeRegex(q), "i");
      const prods = await Product.find({
        $or: [
          { name: { $regex: regex } },
          { category: { $regex: regex } },
          { brand: { $regex: regex } },
          { tags: { $regex: regex } },
        ],
      }, prodProjection)
        .limit(limit)
        .lean()
        .exec();

      productResults = prods.map((p: any) => ({
        id: p._id,
        productId: p.productId,
        name: p.name,
        category: p.category,
        image: (p.images && p.images[0]) || null,
        price: p.price ?? null,
        currency: p.currency ?? "INR",
      }));
    }
  }

  // STATIONS (alias: store)
  let stationResults: any[] = [];
  if (types === "both" || types === "station") {
    const storeProjection = { _id: 1, name: 1, location: 1, rating: 1, metadata: 1, status: 1 };
    const fromText = await tryTextSearch(Station, storeProjection);
    if (fromText && fromText.length) {
      stationResults = fromText.slice(0, limit).map((s: any) => ({
        id: s._id,
        name: s.name,
        address: s.location ? s.location.address ?? null : null,
        location: s.location ? s.location.geo ?? null : null,
        // enrich with front-end friendly fields (use metadata if available)
        color: (s.metadata && s.metadata.get && s.metadata.get("color")) || (s.metadata && s.metadata.color) || "#8B5CF6",
        rating: s.rating?.avg ?? 0,
        reviews: s.rating?.count ?? 0,
        distance: null,
        openNow: s.status === "ACTIVE" || s.status === "active" || s.status === undefined,
        time: null,
        popular: (s.metadata && s.metadata.get && s.metadata.get("popular") ? (String(s.metadata.get("popular")).split(",") ) : (s.metadata && s.metadata.popular ? s.metadata.popular : [])),
        discount: (s.metadata && s.metadata.get && s.metadata.get("discount")) || (s.metadata && s.metadata.discount) || null,
      }));
    } else {
      const regex = new RegExp(escapeRegex(q), "i");
      const stations = await Station.find({
        $or: [
          { name: { $regex: regex } },
          { "location.address": { $regex: regex } },
          { category: { $regex: regex } },
        ],
      }, storeProjection)
        .limit(limit)
        .lean()
        .exec();

      stationResults = stations.map((s: any) => ({
        id: s._id,
        name: s.name,
        address: s.location ? s.location.address ?? null : null,
        location: s.location ? s.location.geo ?? null : null,
        color: (s.metadata && s.metadata.get && s.metadata.get("color")) || (s.metadata && s.metadata.color) || "#8B5CF6",
        rating: s.rating?.avg ?? 0,
        reviews: s.rating?.count ?? 0,
        distance: null,
        openNow: s.status === "ACTIVE" || s.status === "active" || s.status === undefined,
        time: null,
        popular: (s.metadata && s.metadata.get && s.metadata.get("popular") ? (String(s.metadata.get("popular")).split(",") ) : (s.metadata && s.metadata.popular ? s.metadata.popular : [])),
        discount: (s.metadata && s.metadata.get && s.metadata.get("discount")) || (s.metadata && s.metadata.discount) || null,
      }));
    }
  }

  return { products: productResults, stations: stationResults };
};

/**
 * POST /reindex - stubbed admin endpoint
 */
export const reindex = async (_req: Request) => {
  // Implement reindexing if needed
  return { ok: true, reindexed: true };
};


// getInventoryByProduct (robust, matches your schemas)
export const getInventoryByProduct = async (req: Request) => {
  const productIdParam = (req.params.productId || "").toString();
  const inStockOnly = ["1", "true", "yes"].includes(
    ((req.query.inStockOnly as string) || "").toLowerCase()
  );
  const models = ensureModels(req);

  const Inventory = models.inventory;
  const Product = models.product;
  const Store = models.station ?? models.store;

  if (!Inventory || !Product || !Store) {
    console.error(
      "getInventoryByProduct: missing model(s). inventory:",
      !!Inventory,
      "product:",
      !!Product,
      "store/station:",
      !!Store
    );
    throw new Exception(
      "Server misconfiguration: missing inventory/product/store",
      Exception.Type.InternalError
    );
  }

  if (!productIdParam.trim()) {
    throw new Exception("productId is required", Exception.Type.InvalidParam);
  }

  // Resolve product either by _id (ObjectId) or productId (string)
  const isObjectId = Types.ObjectId.isValid(productIdParam);
  const productMatch = isObjectId
    ? { $or: [{ _id: new Types.ObjectId(productIdParam) }, { productId: productIdParam }] }
    : { productId: productIdParam };

  const product = await Product.findOne(productMatch)
    .select("_id productId name images category price currency")
    .lean()
    .exec();
  if (!product) {
    throw new Exception("Product not found", Exception.Type.NotFound);
  }

  // Build pipeline
  const pipeline: any[] = [];

  // 1) match docs that may contain the product inside products array (or legacy root field)
  pipeline.push({
    $match: {
      $or: [
        { "products.productId": product._id },
        { "products.productId": product.productId },
      ],
    },
  });

  // 2) unwind products array so we can normalize fields from either shape
  pipeline.push({ $unwind: { path: "$products", preserveNullAndEmptyArrays: true } });

  // 3) filter a second time to ensure unwound item corresponds to our product
  pipeline.push({
    $match: {
      $or: [{ "products.productId": product._id }, { "products.productId": product.productId }],
      ...(inStockOnly ? { "products.quantity": { $gt: 0 } } : {}),
    },
  });

  // 4) lookup store details
  pipeline.push({
    $lookup: {
      from: Store.collection.name,
      localField: "storeId",
      foreignField: "_id",
      as: "store",
    },
  });

  pipeline.push({ $unwind: { path: "$store", preserveNullAndEmptyArrays: true } });

  // 5) project normalized UI-friendly fields
  pipeline.push({
    $project: {
      inventoryId: "$_id",
      stationId: "$store._id",
      stationName: "$store.name",
      address: "$store.location.address",
      location: "$store.location.geo",
      // quantity, status come from the unwound products subdoc
      quantity: "$products.quantity",
      sku: "$products.sku",
      status: "$products.status",
      thresholdLow: "$products.thresholdLow",
      lastUpdatedAt: "$lastUpdatedAt",
      // add helpful UI fields
      inStock: { $gt: ["$products.quantity", 0] },
      // choose per-station price: prefer products.priceOnStore if present else global product.price
      price: { $ifNull: ["$products.price", product.price, null] },
      currency: product.currency || "INR",
      // include some store metadata for UI
      storeMeta: "$store.metadata",
      storeRating: "$store.rating",
    },
  });

  // 6) sort (prefer in-stock and higher quantity)
  pipeline.push({
    $sort: { inStock: -1, quantity: -1, lastUpdatedAt: -1 },
  });

  // 7) group by stationId and keep best row per station
  pipeline.push({
    $group: {
      _id: "$stationId",
      doc: { $first: "$$ROOT" },
    },
  });

  // 8) replace root & final sort
  pipeline.push({ $replaceRoot: { newRoot: "$doc" } });
  pipeline.push({
    $sort: { inStock: -1, quantity: -1, lastUpdatedAt: -1 },
  });

  // Execute aggregation
  const availability = await Inventory.aggregate(pipeline).exec();

  // Normalize to what the frontend expects
  const cleanedAvailability = (availability || []).map((row: any) => {
    const storeMeta = row.storeMeta || {};
    const popular = storeMeta && (storeMeta.get ? storeMeta.get("popular") : storeMeta.popular);
    const discount = storeMeta && (storeMeta.get ? storeMeta.get("discount") : storeMeta.discount);
    const color = storeMeta && (storeMeta.get ? storeMeta.get("color") : storeMeta.color);

    return {
      inventoryId: row.inventoryId,
      stationId: row.stationId,
      stationName: row.stationName,
      address: row.address ?? null,
      location: row.location ?? null,
      quantity: row.quantity ?? 0,
      sku: row.sku ?? null,
      status: row.status ?? null,
      thresholdLow: row.thresholdLow ?? null,
      lastUpdatedAt: row.lastUpdatedAt ?? null,
      inStock: !!row.inStock,
      price: row.price ?? null,
      currency: row.currency ?? "INR",
      // Helpful UI extras (defaults)
      color: color || "#8B5CF6",
      rating: row.storeRating?.avg ?? 0,
      reviews: row.storeRating?.count ?? 0,
      distance: null,
      openNow: (row.storeRating || {}).status === "ACTIVE" || true,
      time: null,
      popular: (typeof popular === "string" && popular.length) ? popular.split(",") : (Array.isArray(popular) ? popular : []),
      discount: discount || null,
    };
  });

  return {
    product: {
      _id: product._id,
      productId: product.productId,
      name: product.name,
      images: product.images || [],
      category: product.category ?? null,
      price: product.price ?? null,
      currency: product.currency ?? "INR",
    },
    availability: cleanedAvailability,
  };
};

router.get("/", json(getSuggestions));
router.post("/reindex", json(reindex));
router.get("/inventory/by-product/:productId", json(getInventoryByProduct));

export { router };
