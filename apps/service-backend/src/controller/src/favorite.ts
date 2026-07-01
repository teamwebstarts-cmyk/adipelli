import express, { Request } from "express";
import { Types } from "mongoose";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { googleMapsService, formatDistanceMiles, LatLng } from "./googleMaps";
import { bucket, bucketName } from "../../config/storage";

const router = express.Router();

// --- HELPERS ---

const extractCoords = (store: any): LatLng | null => {
  if (!store) return null;
  if (store.location?.geo?.coordinates?.length >= 2) {
    return { lat: Number(store.location.geo.coordinates[1]), lng: Number(store.location.geo.coordinates[0]) };
  }
  if (store.location?.coordinates?.length >= 2) {
    return { lat: Number(store.location.coordinates[1]), lng: Number(store.location.coordinates[0]) };
  }
  if (store.lat != null && store.lng != null) {
    return { lat: Number(store.lat), lng: Number(store.lng) };
  }
  return null;
};

function calculateHaversineDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return 0;
  const R = 6371e3;
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Toggle favorite (Like/Unlike)
const toggle = async (req: Request) => {
  const { stationId } = req.body;
  const user = (req as any).user;
  if (!user || !user._id) throw new Exception("Unauthorized", Exception.Type.AuthFailed);

  const Favorite = (req as any).models.favorite;

  if (!stationId) {
    throw new Exception("Station ID is required", Exception.Type.InvalidParam);
  }

  const existing = await Favorite.findOne({ user: user._id, station: stationId });

  if (existing) {
    await existing.deleteOne();
    return { status: "removed", stationId };
  } else {
    // Verify station exists
    const Store = (req as any).models.store;
    const station = await Store.findById(stationId);
    if (!station) throw new Exception("Station not found", Exception.Type.NotFound);

    const newFavorite = new Favorite({ user: user._id, station: stationId });
    await newFavorite.save();
    return { status: "added", stationId };
  }
};

// Check if specific station is favorited
const check = async (req: Request) => {
  const { stationId } = req.params;
  const user = (req as any).user;
  // If route is protected, user should be present. If not, just return false.
  if (!user || !user._id) throw new Exception("Unauthorized", Exception.Type.AuthFailed);

  const Favorite = (req as any).models.favorite;
  const existing = await Favorite.exists({ user: user._id, station: stationId });

  return { isFavorite: !!existing };
};

// List user's favorites
const list = async (req: Request) => {
  const user = (req as any).user;
  if (!user || !user._id) throw new Exception("Unauthorized", Exception.Type.AuthFailed);

  const lat = req.query.lat ? parseFloat(req.query.lat as string) : NaN;
  const lng = req.query.lng ? parseFloat(req.query.lng as string) : NaN;

  const Favorite = (req as any).models.favorite;
  let favorites = await Favorite.find({ user: user._id })
    .populate("station", "name location rating photos imageUrl image categories category status verified isStreakPartner") // Populate basic station info including categories
    .sort({ createdAt: -1 })
    .lean();

  // Calculate distances if location provided
  if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
    const destinations: LatLng[] = [];
    const favoritesToEnrich: any[] = [];

    favorites.forEach((fav: any) => {
      if (fav.station) {
        const c = extractCoords(fav.station);
        if (c) {
          destinations.push(c);
          favoritesToEnrich.push(fav);
        }
      }
    });

    let distanceData: any[] = [];
    if (destinations.length > 0) {
      try {
        // Try Google Matrix
        distanceData = await googleMapsService.getDistanceMatrix({ lat, lng }, destinations);
      } catch (e) {
        console.warn("Google Matrix failed in favorites list", e);
        // Fallback handled below
      }
    }

    favorites = favorites.map((fav: any) => {
      // Find matching enriched index? 
      // Logic above separates them. Easier to iterate and match if needed or just iterate all.
      if (!fav.station) return fav;

      const c = extractCoords(fav.station);
      if (!c) return fav;

      // Find if we have matrix data. 
      // Note: destinations array aligned with favoritesToEnrich array.
      // We need to map back carefully. 
      // Best to just re-map carefully or use map index if 1:1.
      // But favorites array might have items without coords.

      const idx = favoritesToEnrich.findIndex(f => f._id.toString() === fav._id.toString());

      if (idx !== -1) {
        const gData = distanceData[idx] || {};
        const station = fav.station;

        if (gData.distanceValue) {
          station._distanceMeters = gData.distanceValue;
          station._distanceText = gData.distanceText;
          station._durationSeconds = gData.durationValue;
          station._durationText = gData.durationText;
        } else {
          // Haversine fallback
          const dist = calculateHaversineDistance(lat, lng, c.lat, c.lng);
          station._distanceMeters = dist;
          station._distanceText = formatDistanceMiles(dist);
          station._durationText = `${Math.ceil(dist / 500)} min`;
        }
        fav.station = station;
      }
      return fav;
    });

    // Optional: Sort by distance instead of created time if location provided?
    // User might prefer "Nearest Favorites". 
    // For now, let's keep CreatedAt sort or just client sort. 
    // Task is "show distance time correctly", not "sort by distance".
  }

  return favorites;
};

const toggleProduct = async (req: Request) => {
  const productId = typeof req.body.productId === "string" ? req.body.productId.trim() : "";
  const user = (req as any).user;
  if (!user || !user._id) throw new Exception("Unauthorized", Exception.Type.AuthFailed);

  const ProductFavorite = (req as any).models.productFavorite;
  const Product = (req as any).models.product;
  if (!ProductFavorite || !Product) throw new Exception("Product models unavailable", Exception.Type.InternalError);
  if (!productId) throw new Exception("Product ID is required", Exception.Type.InvalidParam);

  const isObjectId = Types.ObjectId.isValid(productId);
  const product = await Product.findOne(
    isObjectId
      ? { $or: [{ _id: new Types.ObjectId(productId) }, { productId }] }
      : { productId }
  ).lean();

  const key = product ? String(product.productId || product._id) : String(productId);

  const existingFilter = product
    ? {
      user: user._id,
      $or: [
        { productId: String(product._id) },
        { productId: String(product.productId) }
      ]
    }
    : { user: user._id, productId: String(productId) };

  const existing = await ProductFavorite.findOne(existingFilter);
  if (existing) {
    await existing.deleteOne();
    return { status: "removed", productId: key };
  }

  const row = new ProductFavorite({ user: user._id, productId: key });
  await row.save();
  return { status: "added", productId: key };
};

const checkProduct = async (req: Request) => {
  const productId = typeof req.params.productId === "string" ? req.params.productId.trim() : "";
  const user = (req as any).user;
  if (!user || !user._id) throw new Exception("Unauthorized", Exception.Type.AuthFailed);

  const ProductFavorite = (req as any).models.productFavorite;
  const Product = (req as any).models.product;
  if (!ProductFavorite || !Product) return { isFavorite: false };
  if (!productId) return { isFavorite: false };

  const isObjectId = Types.ObjectId.isValid(productId);
  const product = await Product.findOne(
    isObjectId
      ? { $or: [{ _id: new Types.ObjectId(productId) }, { productId }] }
      : { productId }
  ).lean();

  if (!product) {
    const existing = await ProductFavorite.exists({ user: user._id, productId: String(productId) });
    return { isFavorite: !!existing };
  }

  const existing = await ProductFavorite.exists({
    user: user._id,
    $or: [
      { productId: String(product._id) },
      { productId: String(product.productId) }
    ]
  });

  return { isFavorite: !!existing };
};

// --- PRODUCT IMAGES SIGNING HELPERS ---

const signDocumentUrl = async (url: string | undefined): Promise<string | undefined> => {
  if (!url) return undefined;
  if (typeof url !== "string" || !url.includes("storage.googleapis.com")) return url;
  try {
    const parts = url.split(`${bucketName}/`);
    if (parts.length < 2) return url;
    const filename = parts[1].split("?")[0].split("#")[0];
    const [signedUrl] = await bucket.file(filename).getSignedUrl({
      version: "v4",
      action: "read",
      expires: Date.now() + 60 * 60 * 1000,
    });
    return signedUrl;
  } catch {
    return url;
  }
};

const signProductImages = async (product: any) => {
  if (!product) return product;
  const p = product.toObject ? product.toObject() : product;
  if (p.images && Array.isArray(p.images) && p.images.length > 0) {
    p.images = await Promise.all(p.images.map((img: string) => signDocumentUrl(img)));
  }
  return p;
};

// List user's favorite products
const listProducts = async (req: Request) => {
  const user = (req as any).user;
  if (!user || !user._id) throw new Exception("Unauthorized", Exception.Type.AuthFailed);

  const ProductFavorite = (req as any).models.productFavorite;
  const Product = (req as any).models.product;
  const StoreProductConfig = (req as any).models.storeProductConfig;
  if (!ProductFavorite || !Product) {
    throw new Exception("Product models unavailable", Exception.Type.InternalError);
  }

  const favs = await ProductFavorite.find({ user: user._id }).sort({ createdAt: -1 }).lean();
  const productIds = favs.map((f: any) => String(f.productId));

  const objectIds = productIds.filter((id: string) => Types.ObjectId.isValid(id)).map((id: string) => new Types.ObjectId(id));
  const products = await Product.find({
    $or: [
      { _id: { $in: objectIds } },
      { productId: { $in: productIds } }
    ]
  }).lean();

  const productMap = new Map();
  products.forEach((p: any) => {
    productMap.set(String(p._id), p);
    if (p.productId) {
      productMap.set(String(p.productId), p);
    }
  });

  const seenProductIds = new Set<string>();
  const sortedProducts = productIds
    .map((id: string) => {
      const found = productMap.get(id);
      if (found) return found;
      // Orphan favorite row — still show on Favorites (e.g. added from Smart Basket
      // before product cache warmed, or legacy productId format).
      const trimmed = String(id).trim();
      if (!trimmed || trimmed.includes("|")) return null;
      if (/^(coupon|streak|campaign):/i.test(trimmed)) return null;
      return {
        _id: trimmed,
        productId: trimmed,
        name: "Saved product",
        category: "Product",
      };
    })
    .filter(Boolean)
    .filter((p: any) => {
      const key = String(p._id);
      if (seenProductIds.has(key)) return false;
      seenProductIds.add(key);
      return true;
    });

  // Sign images and enrich with store configurations
  const enrichedProducts = await Promise.all(
    sortedProducts.map(async (p: any) => {
      const signedP = await signProductImages(p);

      if (StoreProductConfig) {
        const config = await StoreProductConfig.findOne({ productId: p._id })
          .populate("storeId", "name")
          .lean();

        if (config) {
          const storeInfo = config.storeId as any;
          signedP.storeId = storeInfo?._id ? String(storeInfo._id) : undefined;
          signedP.storeName = storeInfo?.name || "Nearby store";
          signedP.dealPrice = config.dealPrice != null ? config.dealPrice : undefined;
          signedP.dealDescription = config.dealDescription || undefined;
          signedP.productDescription = config.productDescription || p.description;

          if (config.productPrice != null) {
            signedP.price = config.productPrice;
          }

          if (config.dealPrice != null && config.productPrice != null && config.productPrice > config.dealPrice) {
            signedP.originalPrice = config.productPrice;
            signedP.savingsPercent = ((config.productPrice - config.dealPrice) / config.productPrice) * 100;
            signedP.rewardPoints = Math.round(config.dealPrice * 10);
          }
        }
      }

      return signedP;
    })
  );

  return enrichedProducts;
};

// Routes
// Authentication is handled in the main router (index.ts) before this router is mounted.
router.post("/toggle", json(toggle));
router.get("/check/:stationId", json(check));
router.get("/products", json(listProducts));
router.get("/", json(list));
router.post("/products/toggle", json(toggleProduct));
router.get("/products/check/:productId", json(checkProduct));

export { router };
