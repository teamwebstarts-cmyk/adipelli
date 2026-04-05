import express, { Request } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { Types } from "mongoose";
import Authenticator from "../../middleware/src/authenticator";
import passport from "passport";
import { bucket, bucketName } from "../../config/storage";

import {
  googleMapsService,
  formatDistanceMiles,
  DistanceMatrixResult,
  LatLng
} from "./googleMaps";

const router = express.Router();

// --- HELPERS ---

// Helper to sign a single URL
const signDocumentUrl = async (url: string | undefined): Promise<string | undefined> => {
  if (!url) return undefined;

  // Check if it's a GCS URL
  if (typeof url !== 'string' || !url.includes('storage.googleapis.com')) return url;

  try {
    // Extract filename from URL (strip query string and hash from signed or public URLs)
    const parts = url.split(`${bucketName}/`);
    if (parts.length < 2) return url;

    const filename = parts[1].split('?')[0].split('#')[0];

    // Generate Signed URL
    const [signedUrl] = await bucket.file(filename).getSignedUrl({
      version: 'v4',
      action: 'read',
      expires: Date.now() + 60 * 60 * 1000, // 1 hour
    });

    return signedUrl;
  } catch (error) {
    console.error("Error signing URL:", error);
    return url; // Fallback to original
  }
};

// Helper to sign all images in a product
const signProductImages = async (product: any): Promise<any> => {
  if (!product) return product;

  // Handle Mongoose document -> Object conversion if needed
  const p = product.toObject ? product.toObject() : product;

  if (p.images && Array.isArray(p.images) && p.images.length > 0) {
    p.images = await Promise.all(p.images.map((img: string) => signDocumentUrl(img)));
  }

  // Also sign single image field if it exists
  if (p.image) {
    p.image = await signDocumentUrl(p.image);
  }

  return p;
};

type ModelsOnReq = {
  product?: any;
  store?: any;
  inventory?: any;
  [key: string]: any;
};

const ensureModels = (req: Request): ModelsOnReq => {
  const models = (req as any).models as ModelsOnReq | undefined;
  if (!models) {
    throw new Exception("Server misconfiguration", Exception.Type.InternalError);
  }
  return models;
};

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const extractCoords = (store: any): LatLng | null => {
  if (!store) return null;
  if (store.location?.geo?.coordinates?.length >= 2) {
    return { lat: Number(store.location.geo.coordinates[1]), lng: Number(store.location.geo.coordinates[0]) };
  }
  return null;
};

function calculateHaversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return 0;
  const R = 6371e3;
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// RELAXED MATCHER (Distance Only ~5km)
const matchGooglePlacesToMongoStores = (googlePlaces: any[], mongoStores: any[]) => {
  const matchedStoreIds: string[] = [];
  const placeMap = new Map<string, any>();
  const DISTANCE_THRESHOLD = 0.05; // ~5.5 km buffer for test data

  for (const ms of mongoStores) {
    const coords = extractCoords(ms);
    if (!coords) continue;

    const bestMatch = googlePlaces.find(gp => {
      const latDiff = Math.abs(coords.lat - gp.lat);
      const lngDiff = Math.abs(coords.lng - gp.lng);
      return latDiff < DISTANCE_THRESHOLD && lngDiff < DISTANCE_THRESHOLD;
    });

    if (bestMatch) {
      const idStr = ms._id.toString();
      matchedStoreIds.push(idStr);
      placeMap.set(idStr, bestMatch);
    }
  }

  return { matchedStoreIds, placeMap };
};

// --- CONTROLLERS ---


export const getSuggestions = async (req: Request) => {
  const models = ensureModels(req);
  const Product = models.product;
  const Store = models.store;
  const Inventory = models.inventory;

  const q = (req.query.q as string) || "";
  const types = (req.query.types as string) || "both";
  // Increased limit to show all products by default (no limit for search results)
  const limit = parseInt((req.query.limit as string) || "100", 10);
  const lat = req.query.lat ? parseFloat(req.query.lat as string) : NaN;
  const lng = req.query.lng ? parseFloat(req.query.lng as string) : NaN;

  // 🔧 FIX 1: declare result variables EARLY
  let productResults: any[] = [];
  let stationResults: any[] = [];

  console.log("USER IN SEARCH:", req.user);


  if (!q || !q.trim()) {
    const userId = (req as any).user?._id;
    if (userId && (req as any).models?.history) {
      const recent = await (req as any).models.history
        .find({ user: userId })
        .sort({ createdAt: -1 })
        .limit(10)
        .lean();
      console.log("recent", recent);

      return { historyFirst: recent, products: [], stations: [] };
    }
    return { historyFirst: [], products: [], stations: [] };
  }

  const searchTerms = q.trim().split(/\s+/).filter(t => t.length > 0);
  const regexTerms = searchTerms.map(t => new RegExp(escapeRegex(t), "i"));

  // --- HISTORY FIRST ---
  const HistoryModel = (req as any).models?.history;
  let historyMatches: any[] = [];
  const userId = (req as any).user?._id;

  if (userId && HistoryModel) {
    try {
      // 🔧 FIX 2: prefix-only (^q) → partial match
      const regexAny = new RegExp(escapeRegex(q), "i");

      historyMatches = await HistoryModel.find({
        user: userId,
        term: { $regex: regexAny }
      })
        .sort({ createdAt: -1 })
        .limit(10)
        .lean();
    } catch {
      historyMatches = [];
    }
  }

  // --- PARALLEL EXECUTION ---
  const searchLocationPromise = (async () => {
    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      return { matchedStoreIds: [], placeMap: new Map(), candidateStores: [] };
    }

    const googlePlaces = await googleMapsService.getNearbyPlaces(lat, lng, 50000);
    if (googlePlaces.length === 0) {
      return { matchedStoreIds: [], placeMap: new Map(), candidateStores: [] };
    }

    const bboxBuffer = 0.5;
    const candidateStores = await Store.find({
      "location.geo.coordinates.1": { $gte: lat - bboxBuffer, $lte: lat + bboxBuffer },
      "location.geo.coordinates.0": { $gte: lng - bboxBuffer, $lte: lng + bboxBuffer },
      status: "active",
      verified: true // Only return verified stores to users
    })
      .select("_id name location status rating metadata isStreakPartner")
      .lean();

    const { matchedStoreIds, placeMap } =
      matchGooglePlacesToMongoStores(googlePlaces, candidateStores);

    return { matchedStoreIds, placeMap, candidateStores };
  })();

  const searchProductPromise = (async () => {
    if (types !== "both" && types !== "product") return [];

    const andQuery = searchTerms.map(term => {
      const r = new RegExp(escapeRegex(term), "i");
      return {
        $or: [
          { name: { $regex: r } },
          { brand: { $regex: r } },
          { category: { $regex: r } }
        ]
      };
    });

    let products = await Product.find({ $and: andQuery })
      .select("_id name category brand images sizeOrVariant")
      .limit(100)
      .lean();

    if (products.length === 0) {
      products = await Product.find({
        $or: regexTerms.map(r => ({ name: { $regex: r } }))
      })
        .select("_id name category brand images sizeOrVariant")
        .limit(100)
        .lean();
    }

    return products;
  })();

  const [locationResult, matchedProducts] = await Promise.all([
    searchLocationPromise,
    searchProductPromise
  ]);

  let { matchedStoreIds, placeMap, candidateStores } = locationResult as {
    matchedStoreIds: string[];
    placeMap: Map<string, any>;
    candidateStores: any[];
  };

  // FALLBACK: When Google Places matching fails (e.g. foreign locations like USA),
  // use MongoDB $geoNear directly - same as getNearestStores - ensures search works everywhere
  if (matchedStoreIds.length === 0 && !Number.isNaN(lat) && !Number.isNaN(lng)) {
    const SEARCH_RADIUS_M = 50000; // 50km - same as getNearestStores
    const geoStores = await Store.aggregate([
      {
        $geoNear: {
          near: { type: "Point", coordinates: [lng, lat] },
          distanceField: "_distanceMeters",
          maxDistance: SEARCH_RADIUS_M,
          query: { status: "active", verified: true },
          spherical: true
        }
      },
      { $limit: 50 },
      {
        $project: {
          _id: 1,
          name: 1,
          location: 1,
          status: 1,
          rating: 1,
          metadata: 1,
          isStreakPartner: 1,
        }
      }
    ]);

    if (geoStores.length > 0) {
      matchedStoreIds = geoStores.map((s: any) => s._id.toString());
      candidateStores = geoStores;
    }
  }

  // --- STATION RESULTS ---
  if ((types === "both" || types === "station") && candidateStores.length > 0) {
    const stationRegex = new RegExp(escapeRegex(q), "i");

    stationResults = candidateStores
      .filter(s => matchedStoreIds.includes(s._id.toString()))
      .filter(
        s =>
          stationRegex.test(s.name) ||
          stationRegex.test(s.location?.address || "")
      )
      .slice(0, limit)
      .map(s => {
        const gp = placeMap.get(s._id.toString());
        return {
          id: s._id,
          name: s.name,
          address: s.location?.address || gp?.vicinity,
          rating: s.rating?.avg ?? 0,
          openNow: true,
          distance: "Nearby",
          lat: s.location?.geo?.coordinates?.[1],
          lng: s.location?.geo?.coordinates?.[0],
          isStreakPartner: !!s.isStreakPartner,
        };
      });
  }

  // --- PRODUCT RESULTS ---
  if (
    (types === "both" || types === "product") &&
    matchedProducts.length > 0 &&
    matchedStoreIds.length > 0
  ) {
    const matchedProductIds = matchedProducts.map((p: any) => p._id);

    const inventoryMatches = await Inventory.find({
      storeId: { $in: matchedStoreIds.map(id => new Types.ObjectId(id)) },
      "products.productId": { $in: matchedProductIds },
      "products.quantity": { $gt: 0 }
    })
      .select("products.productId")
      .lean();

    const availableProductIds = new Set<string>();

    (inventoryMatches as any[]).forEach((inv: any) => {
      (inv.products as any[]).forEach((p: any) => {
        if (
          matchedProductIds.find(
            (mp: any) => mp.toString() === p.productId.toString()
          )
        ) {
          availableProductIds.add(p.productId.toString());
        }
      });
    });

    // Sign product images before mapping
    const signedProducts = await Promise.all(
      matchedProducts
        .filter((p: any, index: number, arr: any[]) => {
          return arr.findIndex(
            (x: any) => x._id.toString() === p._id.toString()
          ) === index;
        })
        .filter((p: any) => availableProductIds.has(p._id.toString()))
        .slice(0, limit)
        .map(async (p: any) => {
          // Sign the first image if it exists
          const firstImage = p.images?.[0] || null;
          const signedImage = firstImage ? await signDocumentUrl(firstImage) : null;

          return {
            id: p._id,
            name: p.name,
            category: p.category,
            brand: p.brand,
            variant: p.sizeOrVariant && p.sizeOrVariant.length > 0 ? p.sizeOrVariant[0] : null,
            image: signedImage || null,
            images: p.images ? await Promise.all(p.images.map((img: string) => signDocumentUrl(img))) : null
          };
        })
    );

    productResults = signedProducts;

  }

  return {
    historyFirst: historyMatches,
    products: productResults,
    stations: stationResults
  };
};



export const getInventoryByProduct = async (req: Request) => {
  const models = ensureModels(req);
  const Inventory = models.inventory;
  const Product = models.product;
  const Store = models.store;

  const productIdParam = req.params.productId as string;
  const lat = parseFloat((req.query.lat as string) || "");
  const lng = parseFloat((req.query.lng as string) || "");

  if (!productIdParam) throw new Exception("productId required", Exception.Type.InvalidParam);
  if (Number.isNaN(lat) || Number.isNaN(lng)) throw new Exception("User location (lat, lng) required", Exception.Type.InvalidParam);

  const isObjectId = Types.ObjectId.isValid(productIdParam);
  const productMatch = isObjectId
    ? { $or: [{ _id: new Types.ObjectId(productIdParam) }, { productId: productIdParam }] }
    : { productId: productIdParam };

  // 1. Parallel Fetch
  const [product, googlePlaces] = await Promise.all([
    Product.findOne(productMatch).lean(),
    googleMapsService.getNearbyPlaces(lat, lng, 50000)
  ]);

  if (!product) throw new Exception("Product not found", Exception.Type.NotFound);

  // Sign product images before creating response
  const signedProduct = await signProductImages(product);

  const baseProductResponse = {
    _id: signedProduct._id,
    productId: signedProduct.productId,
    name: signedProduct.name,
    images: signedProduct.images || [],
    image: signedProduct.image || null, // Also include single image field
    category: signedProduct.category,
    price: signedProduct.price,
    currency: signedProduct.currency || "INR",
    description: signedProduct.description || "",
    brand: signedProduct.brand || "",
    skuOrUpc: signedProduct.upc ?? signedProduct.sku ?? null,
  };

  let matchedStoreIds: string[] = [];

  // Try Google Places + MongoDB matching first (works well for India)
  if (googlePlaces.length > 0) {
    const bboxBuffer = 0.5;
    const candidateStores = await Store.find({
      "location.geo.coordinates.1": { $gte: lat - bboxBuffer, $lte: lat + bboxBuffer },
      "location.geo.coordinates.0": { $gte: lng - bboxBuffer, $lte: lng + bboxBuffer },
      status: "active",
      verified: true
    }).lean();

    const matchResult = matchGooglePlacesToMongoStores(googlePlaces, candidateStores);
    matchedStoreIds = matchResult.matchedStoreIds;
  }

  // FALLBACK: When Google Places returns nothing or no matches (e.g. USA locations),
  // use MongoDB $geoNear directly - ensures product availability shows for our DB stores
  if (matchedStoreIds.length === 0) {
    const geoStores = await Store.aggregate([
      {
        $geoNear: {
          near: { type: "Point", coordinates: [lng, lat] },
          distanceField: "_distanceMeters",
          maxDistance: 50000,
          query: { status: "active", verified: true },
          spherical: true
        }
      },
      { $limit: 50 }
    ]);
    matchedStoreIds = geoStores.map((s: any) => s._id.toString());
  }

  if (matchedStoreIds.length === 0) return { product: baseProductResponse, availability: [] };

  // 4. Inventory
  const pipeline = [
    {
      $match: {
        storeId: { $in: matchedStoreIds.map(id => new Types.ObjectId(id)) },
        $or: [{ "products.productId": product._id }, { "products.productId": product.productId }]
      }
    },
    { $unwind: "$products" },
    {
      $match: {
        $or: [{ "products.productId": product._id }, { "products.productId": product.productId }],
        "products.quantity": { $gt: 0 }
      }
    },
    {
      $lookup: {
        from: "stores",
        localField: "storeId",
        foreignField: "_id",
        as: "store"
      }
    },
    { $unwind: "$store" },
    {
      $project: {
        inventoryId: "$_id",
        stationId: "$store._id",
        stationName: "$store.name",
        address: "$store.location.address",
        location: "$store.location.geo",
        quantity: "$products.quantity",
        price: { $ifNull: ["$products.price", product.price] },
        storeMeta: "$store.metadata",
        rating: "$store.rating"
      }
    }
  ];

  const inventoryResults = await Inventory.aggregate(pipeline);
  if (inventoryResults.length === 0) return { product: baseProductResponse, availability: [] };

  // 5. Distance Matrix
  const origin = { lat, lng };
  const destinations: LatLng[] = [];
  const resultsToEnrich: any[] = [];

  inventoryResults.forEach((inv: any) => {
    const coords = extractCoords({ location: { geo: inv.location } });
    if (coords) {
      destinations.push(coords);
      resultsToEnrich.push(inv);
    }
  });

  let distanceData: DistanceMatrixResult[] = [];
  if (destinations.length > 0) {
    distanceData = await googleMapsService.getDistanceMatrix(origin, destinations);
  }

  // 6. Format Final Response (use haversine when Google Matrix has no data)
  const finalAvailability = resultsToEnrich.map((inv: any, index: number) => {
    const gData = distanceData[index] || {};
    const coords = extractCoords({ location: { geo: inv.location } });
    let distanceText = gData.distanceText;
    let durationText = gData.durationText;
    let distMeters = gData.distanceValue;
    let durationSec = gData.durationValue;

    if (!distMeters && coords) {
      distMeters = calculateHaversineDistance(lat, lng, coords.lat, coords.lng);
      distanceText = formatDistanceMiles(distMeters);
      durationText = `${Math.ceil(distMeters / 500)} min`;
    }

    return {
      ...inv,
      price: product.price,
      currency: product.currency || "INR",
      inStock: true,
      color: inv.storeMeta?.color || "#8B5CF6",
      rating: inv.rating?.avg ?? 0,
      reviews: inv.rating?.count ?? 0,
      distance: distanceText || "N/A",
      time: durationText || "N/A",
      _distanceMeters: distMeters,
      _durationSeconds: durationSec
    };
  });

  finalAvailability.sort((a: any, b: any) => (a._durationSeconds ?? a._distanceMeters ?? 9999999) - (b._durationSeconds ?? b._distanceMeters ?? 9999999));

  return {
    product: baseProductResponse,
    availability: finalAvailability
  };
};

/** Find product by UPC/barcode and return same shape as getInventoryByProduct */
export const getInventoryByUpc = async (req: Request) => {
  const models = ensureModels(req);
  const Inventory = models.inventory;
  const Product = models.product;
  const Store = models.store;

  const upcParam = (req.params.upc as string)?.trim();
  const lat = parseFloat((req.query.lat as string) || "");
  const lng = parseFloat((req.query.lng as string) || "");

  if (!upcParam) throw new Exception("UPC required", Exception.Type.InvalidParam);
  if (Number.isNaN(lat) || Number.isNaN(lng)) throw new Exception("User location (lat, lng) required", Exception.Type.InvalidParam);

  const productMatch = {
    $or: [
      { upc: upcParam },
      { barcode: upcParam },
    ],
  };

  const [product, googlePlaces] = await Promise.all([
    Product.findOne(productMatch).lean(),
    googleMapsService.getNearbyPlaces(lat, lng, 50000),
  ]);

  if (!product) throw new Exception("Product not found", Exception.Type.NotFound);

  const signedProduct = await signProductImages(product);

  const baseProductResponse = {
    _id: signedProduct._id,
    productId: signedProduct.productId,
    name: signedProduct.name,
    images: signedProduct.images || [],
    image: signedProduct.image || null,
    category: signedProduct.category,
    price: signedProduct.price,
    currency: signedProduct.currency || "INR",
    description: signedProduct.description || "",
    brand: signedProduct.brand || "",
    skuOrUpc: signedProduct.upc ?? signedProduct.sku ?? null,
  };

  let matchedStoreIds: string[] = [];

  if (googlePlaces.length > 0) {
    const bboxBuffer = 0.5;
    const candidateStores = await Store.find({
      "location.geo.coordinates.1": { $gte: lat - bboxBuffer, $lte: lat + bboxBuffer },
      "location.geo.coordinates.0": { $gte: lng - bboxBuffer, $lte: lng + bboxBuffer },
      status: "active",
      verified: true,
    }).lean();

    const matchResult = matchGooglePlacesToMongoStores(googlePlaces, candidateStores);
    matchedStoreIds = matchResult.matchedStoreIds;
  }

  if (matchedStoreIds.length === 0) {
    const geoStores = await Store.aggregate([
      {
        $geoNear: {
          near: { type: "Point", coordinates: [lng, lat] },
          distanceField: "_distanceMeters",
          maxDistance: 50000,
          query: { status: "active", verified: true },
          spherical: true
        }
      },
      { $limit: 50 }
    ]);
    matchedStoreIds = geoStores.map((s: any) => s._id.toString());
  }

  if (matchedStoreIds.length === 0) return { product: baseProductResponse, availability: [] };

  const pipeline = [
    {
      $match: {
        storeId: { $in: matchedStoreIds.map((id: string) => new Types.ObjectId(id)) },
        $or: [{ "products.productId": product._id }, { "products.productId": product.productId }],
      },
    },
    { $unwind: "$products" },
    {
      $match: {
        $or: [{ "products.productId": product._id }, { "products.productId": product.productId }],
        "products.quantity": { $gt: 0 },
      },
    },
    {
      $lookup: {
        from: "stores",
        localField: "storeId",
        foreignField: "_id",
        as: "store",
      },
    },
    { $unwind: "$store" },
    {
      $project: {
        inventoryId: "$_id",
        stationId: "$store._id",
        stationName: "$store.name",
        address: "$store.location.address",
        location: "$store.location.geo",
        quantity: "$products.quantity",
        price: { $ifNull: ["$products.price", product.price] },
        storeMeta: "$store.metadata",
        rating: "$store.rating",
      },
    },
  ];

  const inventoryResults = await Inventory.aggregate(pipeline);
  if (inventoryResults.length === 0) return { product: baseProductResponse, availability: [] };

  const origin = { lat, lng };
  const destinations: LatLng[] = [];
  const resultsToEnrich: any[] = [];

  inventoryResults.forEach((inv: any) => {
    const coords = extractCoords({ location: { geo: inv.location } });
    if (coords) {
      destinations.push(coords);
      resultsToEnrich.push(inv);
    }
  });

  let distanceData: DistanceMatrixResult[] = [];
  if (destinations.length > 0) {
    distanceData = await googleMapsService.getDistanceMatrix(origin, destinations);
  }

  const finalAvailability = resultsToEnrich.map((inv: any, index: number) => {
    const gData = distanceData[index] || {};
    const coords = extractCoords({ location: { geo: inv.location } });
    let distanceText = gData.distanceText;
    let durationText = gData.durationText;
    let distMeters = gData.distanceValue;
    let durationSec = gData.durationValue;

    if (!distMeters && coords) {
      distMeters = calculateHaversineDistance(lat, lng, coords.lat, coords.lng);
      distanceText = formatDistanceMiles(distMeters);
      durationText = `${Math.ceil(distMeters / 500)} min`;
    }

    return {
      ...inv,
      price: product.price,
      currency: product.currency || "INR",
      inStock: true,
      color: inv.storeMeta?.color || "#8B5CF6",
      rating: inv.rating?.avg ?? 0,
      reviews: inv.rating?.count ?? 0,
      distance: distanceText || "N/A",
      time: durationText || "N/A",
      _distanceMeters: distMeters,
      _durationSeconds: durationSec,
    };
  });

  finalAvailability.sort((a: any, b: any) => (a._durationSeconds ?? a._distanceMeters ?? 9999999) - (b._durationSeconds ?? b._distanceMeters ?? 9999999));

  return {
    product: baseProductResponse,
    availability: finalAvailability,
  };
};

// --- HISTORY CONTROLLERS ---
// Utility to normalize term
const normalizeTerm = (s: string) => (s || "").toString().trim().toLowerCase();

export const recordHistory = async (req: Request) => {
  const models = ensureModels(req);
  const History = models.history;
  const User = models.user;
  if (!History) throw new Exception("History model not available", Exception.Type.InternalError);

  const userId = (req as any).user?._id;
  if (!userId) throw new Exception("Authentication required", Exception.Type.AuthFailed);

  const { term, type = "query", targetId } = req.body;
  if (!term || !term.toString().trim()) throw new Exception("term required", Exception.Type.InvalidParam);

  const normalized = normalizeTerm(term);

  // Upsert history entry for this user+term
  const entry = await History.findOneAndUpdate(
    { user: userId, term: normalized, type },
    { $set: { user: userId, term: normalized, type, target: targetId || null, createdAt: new Date() } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  // Maintain user.history (push to front, remove duplicates and trim to 50)
  try {
    await User.findByIdAndUpdate(userId, { $pull: { history: entry._id } }).exec();
    await User.findByIdAndUpdate(userId, { $push: { history: { $each: [entry._id], $position: 0 } } }).exec();

    // Trim to 50
    const u = await User.findById(userId).select("history").exec();
    if (u && Array.isArray((u as any).history) && (u as any).history.length > 50) {
      (u as any).history = (u as any).history.slice(0, 50);
      await u.save();
    }
  } catch (err) {
    // non-fatal - log if you have logger
    console.warn("recordHistory: failed to maintain user.history", err);
  }

  return { ok: true, entry };
};

export const getHistory = async (req: Request) => {
  const models = ensureModels(req);
  const History = models.history;
  if (!History) throw new Exception("History model not available", Exception.Type.InternalError);

  const userId = (req as any).user?._id;
  console.log(userId);
  if (!userId) return { history: [] };


  const limit = Math.min(50, parseInt((req.query.limit as string) || "20", 10));

  // Return latest history entries (most recent first)
  const history = await History.find({ user: userId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();

  console.log(history);

  return { history };
};

export const deleteHistory = async (req: Request) => {
  const models = ensureModels(req);
  const History = models.history;
  const User = models.user;
  const userId = (req as any).user?._id;
  if (!userId) throw new Exception("Authentication required", Exception.Type.AuthFailed);

  const id = req.params.id as string;
  if (!id) throw new Exception("id required", Exception.Type.InvalidParam);

  await History.deleteOne({ _id: id, user: userId }).exec();
  await User.findByIdAndUpdate(userId, { $pull: { history: new Types.ObjectId(id) } }).exec();

  return { ok: true };
};

export const clearHistory = async (req: Request) => {
  const models = ensureModels(req);
  const History = models.history;
  const User = models.user;
  const userId = (req as any).user?._id;
  if (!userId) throw new Exception("Authentication required", Exception.Type.AuthFailed);

  // Delete all history for this user
  await History.deleteMany({ user: userId }).exec();

  // Clear user's history array
  await User.findByIdAndUpdate(userId, { $set: { history: [] } }).exec();

  return { ok: true };
};

router.use(passport.initialize());


router.get("/", Authenticator, json(getSuggestions));
router.get("/inventory/by-product/:productId", json(getInventoryByProduct));
router.get("/inventory/by-upc/:upc", json(getInventoryByUpc));

router.post("/history", Authenticator, json(recordHistory));
router.get("/history", Authenticator, json(getHistory));
router.delete("/history/:id", Authenticator, json(deleteHistory));
router.delete("/history", Authenticator, json(clearHistory));

export { router };
