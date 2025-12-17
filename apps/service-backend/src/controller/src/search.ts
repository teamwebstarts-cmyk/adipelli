import express, { Request } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { Types } from "mongoose";

import { 
  googleMapsService, 
  DistanceMatrixResult, 
  LatLng 
} from "./googleMaps"; 

const router = express.Router();

// --- HELPERS ---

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

// RELAXED MATCHER (Distance Only ~5km)
const matchGooglePlacesToMongoStores = (googlePlaces: any[], mongoStores: any[]) => {
  const matchedStoreIds: string[] = []; 
  const placeMap = new Map<string, any>();
  const DISTANCE_THRESHOLD = 0.05; // ~5.5 km buffer for test data

  for (const ms of mongoStores) {
    const coords = extractCoords(ms);
    if(!coords) continue;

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
  const limit = Math.min(20, parseInt((req.query.limit as string) || "10", 10));
  const lat = req.query.lat ? parseFloat(req.query.lat as string) : NaN;
  const lng = req.query.lng ? parseFloat(req.query.lng as string) : NaN;

  if (!q || !q.trim()) return { products: [], stations: [] };
  
  const searchTerms = q.trim().split(/\s+/).filter(t => t.length > 0);
  const regexTerms = searchTerms.map(t => new RegExp(escapeRegex(t), "i"));

  // --- PARALLEL EXECUTION ---
  
  const searchLocationPromise = (async () => {
      if (Number.isNaN(lat) || Number.isNaN(lng)) return { matchedStoreIds: [], placeMap: new Map(), candidateStores: [] };

      // 1. Fetch Google Places
      const googlePlaces = await googleMapsService.getNearbyPlaces(lat, lng, 50000);
      if (googlePlaces.length === 0) return { matchedStoreIds: [], placeMap: new Map(), candidateStores: [] };

      // 2. Fetch Mongo Stores
      const bboxBuffer = 0.5;
      const candidateStores = await Store.find({
          "location.geo.coordinates.1": { $gte: lat - bboxBuffer, $lte: lat + bboxBuffer }, 
          "location.geo.coordinates.0": { $gte: lng - bboxBuffer, $lte: lng + bboxBuffer },
          status: "active"
      }).select("_id name location status rating metadata").lean();

      // 3. Match
      const { matchedStoreIds, placeMap } = matchGooglePlacesToMongoStores(googlePlaces, candidateStores);
      return { matchedStoreIds, placeMap, candidateStores };
  })();

  const searchProductPromise = (async () => {
      if (types !== "both" && types !== "product") return [];

      const andQuery = searchTerms.map(term => {
          const r = new RegExp(escapeRegex(term), "i");
          return { 
              $or: [ { name: { $regex: r } }, { brand: { $regex: r } }, { category: { $regex: r } } ] 
          };
      });

      let products = await Product.find({ $and: andQuery })
          .select("_id name category brand images")
          .limit(30) 
          .lean();

      if (products.length === 0) {
          const orQuery = { 
              $or: regexTerms.map(r => ({ name: { $regex: r } })) 
          };
          products = await Product.find(orQuery)
             .select("_id name category brand images")
             .limit(20)
             .lean();
      }
      return products;
  })();

  const [locationResult, matchedProducts] = await Promise.all([searchLocationPromise, searchProductPromise]);
  
  const { matchedStoreIds, placeMap, candidateStores } = locationResult as { 
      matchedStoreIds: string[]; 
      placeMap: Map<string, any>; 
      candidateStores: any[] 
  };

  let productResults: any[] = [];
  let stationResults: any[] = [];

  // --- STATION RESULTS ---
  if ((types === "both" || types === "station") && candidateStores.length > 0) {
      const stationRegex = new RegExp(escapeRegex(q), "i");
      
      stationResults = candidateStores
          .filter((s: any) => matchedStoreIds.includes(s._id.toString()))
          .filter((s: any) => stationRegex.test(s.name) || stationRegex.test(s.location?.address || ""))
          .slice(0, limit)
          .map((s: any) => {
              const gp = placeMap.get(s._id.toString());
              return {
                  id: s._id,
                  name: s.name,
                  address: s.location?.address || gp?.vicinity,
                  rating: s.rating?.avg ?? 0,
                  openNow: true, 
                  distance: "Nearby",
                  lat: s.location?.geo?.coordinates?.[1],
                  lng: s.location?.geo?.coordinates?.[0]
              };
          });
  }

  // --- PRODUCT RESULTS ---
  if ((types === "both" || types === "product") && matchedProducts.length > 0 && matchedStoreIds.length > 0) {
      const matchedProductIds = matchedProducts.map((p:any) => p._id);

      const inventoryMatches = await Inventory.find({
          storeId: { $in: matchedStoreIds.map(id => new Types.ObjectId(id)) },
          "products.productId": { $in: matchedProductIds },
          "products.quantity": { $gt: 0 }
      }).select("products.productId").lean();

      const availableProductIds = new Set();
      inventoryMatches.forEach((inv: any) => {
          inv.products.forEach((p: any) => {
             if(matchedProductIds.find((mp: any) => mp.toString() === p.productId.toString())) {
                 availableProductIds.add(p.productId.toString());
             }
          });
      });

      productResults = matchedProducts
          .filter((v: any, i: number, a: any[]) => 
              a.findIndex((v2: any) => v2._id.toString() === v._id.toString()) === i
          )
          .filter((p: any) => availableProductIds.has(p._id.toString()))
          .slice(0, limit)
          .map((p: any) => ({
              id: p._id,
              name: p.name,
              category: p.category,
              image: (p.images && p.images[0]) || null
          }));
  }

  return { products: productResults, stations: stationResults };
};


export const getInventoryByProduct = async (req: Request) => {
  const models = ensureModels(req);
  const Inventory = models.inventory;
  const Product = models.product;
  const Store = models.store;

  const productIdParam = req.params.productId;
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
  
  // Helper to return valid product even if no stores found
  const baseProductResponse = {
      _id: product._id,
      productId: product.productId,
      name: product.name,
      images: product.images || [],
      category: product.category,
      price: product.price,
      currency: product.currency || "INR",
      // DYNAMIC FIELDS from Schema
      description: product.description || "",
      brand: product.brand || "",
      skuOrUpc: product.skuOrUPC || null,
  };

  if (googlePlaces.length === 0) return { product: baseProductResponse, availability: [] };

  // 2. Fetch Candidates
  const bboxBuffer = 0.5;
  const candidateStores = await Store.find({
      "location.geo.coordinates.1": { $gte: lat - bboxBuffer, $lte: lat + bboxBuffer },
      "location.geo.coordinates.0": { $gte: lng - bboxBuffer, $lte: lng + bboxBuffer },
      status: "active"
  }).lean();

  // 3. Match
  const { matchedStoreIds } = matchGooglePlacesToMongoStores(googlePlaces, candidateStores);
  
  if (matchedStoreIds.length === 0) return { product: baseProductResponse, availability: [] };

  // 4. Inventory
  const pipeline = [
    {
      $match: {
        storeId: { $in: matchedStoreIds.map(id => new Types.ObjectId(id)) },
        $or: [ { "products.productId": product._id }, { "products.productId": product.productId } ]
      }
    },
    { $unwind: "$products" },
    {
      $match: {
        $or: [ { "products.productId": product._id }, { "products.productId": product.productId } ],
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

  // 6. Format Final Response
  const finalAvailability = resultsToEnrich.map((inv: any, index: number) => {
      const gData = distanceData[index] || {};
      return {
          ...inv,
          // Explicitly use Product model price as base
          price: product.price, 
          currency: product.currency || "INR",
          inStock: true,
          color: inv.storeMeta?.color || "#8B5CF6",
          rating: inv.rating?.avg ?? 0,
          reviews: inv.rating?.count ?? 0,
          distance: gData.distanceText || "N/A",
          time: gData.durationText || "N/A",
          _distanceMeters: gData.distanceValue,
          _durationSeconds: gData.durationValue
      };
  });

  finalAvailability.sort((a: any, b: any) => (a._durationSeconds || 9999999) - (b._durationSeconds || 9999999));

  return {
    product: baseProductResponse,
    availability: finalAvailability
  };
};

router.get("/", json(getSuggestions));
router.get("/inventory/by-product/:productId", json(getInventoryByProduct));

export { router };