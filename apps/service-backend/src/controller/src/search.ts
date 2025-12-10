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
  // ensure models attached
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

  const tryTextSearch = async (model: any) => {
    try {
      // attempt text search; if no text index or no hits, return null to fallback to regex
      const docs = await model
        .find({ $text: { $search: q } })
        .limit(limit)
        .lean()
        .exec();
      if (docs && docs.length) return docs;
      return null;
    } catch (e) {
      // likely no text index — fallback to regex
      return null;
    }
  };

  // PRODUCTS
  let productResults: any[] = [];
  if (types === "both" || types === "product") {
    const fromText = await tryTextSearch(Product);
    if (fromText && fromText.length) {
      productResults = fromText.slice(0, limit).map((p: any) => ({
        id: p._id,
        productId: p.productId,
        name: p.name,
        category: p.category,
        image: (p.images && p.images[0]) || null,
      }));
    } else {
      const regex = new RegExp(escapeRegex(q), "i");
      const prods = await Product.find({
        $or: [
          { name: { $regex: regex } },
          { category: { $regex: regex } },
          { brand: { $regex: regex } },
        ],
      })
        .limit(limit)
        .lean()
        .exec();

      productResults = prods.map((p: any) => ({
        id: p._id,
        productId: p.productId,
        name: p.name,
        category: p.category,
        image: (p.images && p.images[0]) || null,
      }));
    }
  }

  // STATIONS (alias: store)
  let stationResults: any[] = [];
  if (types === "both" || types === "station") {
    const fromText = await tryTextSearch(Station);
    if (fromText && fromText.length) {
      stationResults = fromText.slice(0, limit).map((s: any) => ({
        id: s._id,
        name: s.name,
        address: s.address || null,
        location: s.location || null,
      }));
    } else {
      const regex = new RegExp(escapeRegex(q), "i");
      const stations = await Station.find({
        $or: [
          { name: { $regex: regex } },
          { "address.city": { $regex: regex } },
          { "address.street": { $regex: regex } },
        ],
      })
        .limit(limit)
        .lean()
        .exec();

      stationResults = stations.map((s: any) => ({
        id: s._id,
        name: s.name,
        address: s.address || null,
        location: s.location || null,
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
    throw new Exception("productId is required", Exception.Type.InternalError);
  }

  // Resolve product either by _id (ObjectId) or productId (string)
  const isObjectId = Types.ObjectId.isValid(productIdParam);
  const productMatch = isObjectId
    ? { $or: [{ _id: new Types.ObjectId(productIdParam) }, { productId: productIdParam }] }
    : { productId: productIdParam };

  const product = await Product.findOne(productMatch)
    .select("_id productId name images category")
    .lean()
    .exec();
  if (!product) {
    throw new Exception("Product not found", Exception.Type.NotFound);
  }

  // DEBUG counts to understand data shape
  try {
    const countByOidRoot = await Inventory.countDocuments({ productId: product._id }).exec();
    const countByOidInArray = await Inventory.countDocuments({ "products.productId": product._id }).exec();
    console.log("inventory counts -> root productId:", countByOidRoot, "products[].productId:", countByOidInArray);
  } catch (err) {
    console.warn("inventory debug counts failed:", err);
  }

  // Build pipeline
  const pipeline: any[] = [];

  // 1) match docs that may contain the product at root or inside products array
  pipeline.push({
    $match: {
      $or: [
        { productId: product._id },
        { productId: product.productId }, // legacy docs that stored string productId at root
        { "products.productId": product._id },
        { "products.productId": product.productId },
      ],
    },
  });

  // 2) unwind products array so we can normalize fields from either shape
  pipeline.push({ $unwind: { path: "$products", preserveNullAndEmptyArrays: true } });

  // 3) create normalized fields: itemProductId, itemQuantity, itemSku, itemStatus, itemThresholdLow
  pipeline.push({
    $addFields: {
      itemProductId: {
        $cond: [{ $ifNull: ["$products.productId", false] }, "$products.productId", "$productId"],
      },
      itemQuantity: { $cond: [{ $ifNull: ["$products.quantity", false] }, "$products.quantity", "$quantity"] },
      itemSku: { $cond: [{ $ifNull: ["$products.sku", false] }, "$products.sku", "$sku"] },
      itemStatus: { $cond: [{ $ifNull: ["$products.status", false] }, "$products.status", "$status"] },
      itemThresholdLow: { $cond: [{ $ifNull: ["$products.thresholdLow", false] }, "$products.thresholdLow", "$thresholdLow"] },
    },
  });

  // 4) filter again to ensure the unwound item corresponds to our product (compare both ObjectId and productId string)
  pipeline.push({
    $match: {
      $or: [{ itemProductId: product._id }, { itemProductId: product.productId }],
      ...(inStockOnly ? { itemQuantity: { $gt: 0 } } : {}),
    },
  });

  // 5) lookup store details once
  pipeline.push({
    $lookup: {
      from: Store.collection.name,
      localField: "storeId",
      foreignField: "_id",
      as: "store",
    },
  });

  pipeline.push({ $unwind: { path: "$store", preserveNullAndEmptyArrays: true } });

  // 6) project the minimal UI fields (normalize names to what the client expects)
  pipeline.push({
    $project: {
      inventoryId: "$_id",
      stationId: "$store._id",
      stationName: "$store.name",
      // adapt address/location projection to your Store schema shape:
      address: "$store.location.address",
      location: "$store.location.geo",
      quantity: "$itemQuantity",
      sku: "$itemSku",
      status: "$itemStatus",
      thresholdLow: "$itemThresholdLow",
      lastUpdatedAt: "$lastUpdatedAt",
      // keep store raw in case you need more fields later
      _storeRaw: "$store",
    },
  });

  // --- DEDUPLICATION & ORDERING (important) ---
  // 7) add inStock flag so we can prefer in-stock rows
  pipeline.push({
    $addFields: {
      inStockFlag: { $cond: [{ $gt: ["$quantity", 0] }, 1, 0] },
    },
  });

  // 8) sort so the best candidate for each station appears first
  pipeline.push({
    $sort: { inStockFlag: -1, quantity: -1, lastUpdatedAt: -1 },
  });

  // 9) group by stationId and keep the first (best-sorted) doc per station
  pipeline.push({
    $group: {
      _id: "$stationId",
      doc: { $first: "$$ROOT" },
    },
  });

  // 10) replace root with the doc we kept
  pipeline.push({
    $replaceRoot: { newRoot: "$doc" },
  });

  // 11) final sort of the deduped list (optional but keeps ordering consistent)
  pipeline.push({
    $sort: { inStockFlag: -1, quantity: -1, lastUpdatedAt: -1 },
  });

  // Execute aggregation
  const availability = await Inventory.aggregate(pipeline).exec();

  if (!Array.isArray(availability) || availability.length === 0) {
    console.warn(
      `getInventoryByProduct: no inventory rows found for product (product._id=${product._id}, product.productId=${product.productId})`
    );
  } else {
    console.log(`getInventoryByProduct: found ${availability.length} inventory rows for product ${product.productId}`);
  }

  // Optional: if you prefer to remove any internal helper fields before returning
  const cleanedAvailability = (availability || []).map((row: any) => {
    // drop internal fields like _storeRaw if you don't want to expose them
    const { _storeRaw, ...rest } = row;
    return rest;
  });

  return {
    product: {
      _id: product._id,
      productId: product.productId,
      name: product.name,
      images: product.images || [],
      category: product.category ?? null,
    },
    availability: cleanedAvailability,
  };
};

router.get("/", json(getSuggestions));
router.post("/reindex", json(reindex));
router.get("/inventory/by-product/:productId", json(getInventoryByProduct));

export { router };
