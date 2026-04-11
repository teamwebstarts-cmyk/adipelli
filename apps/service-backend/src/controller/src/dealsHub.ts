import express, { Request } from "express";
import { Types } from "mongoose";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { InventoryStatus } from "@adipeli/shared-types/src/inventory";
import type {
  IDealCard,
  INearbyDealsResponse,
  IPersonalizedDealsResponse,
  ISmartBasketResult,
} from "@adipeli/shared-types/src/dealsHub";
import type { TaskLevel } from "@adipeli/shared-types/src/task";
import { findNearestVerifiedStoreDocs, extractStoreCoords } from "./storeGeoQueries";
import { formatDistanceMiles } from "./googleMaps";
import {
  sumCustomerRewardsMonthSpend,
  utcMonthKey,
  UNLOCK_GOLD_MONTH_USD,
  UNLOCK_SILVER_MONTH_USD,
} from "../../utils/src/customerRewardsTier";
import { buildUserPurchaseProfile } from "../../services/src/userProfileBuilder";
import { bucket, bucketName } from "../../config/storage";

const router = express.Router();

const DEFAULT_RADIUS = 100000;
const DEFAULT_STORE_LIMIT = 20;
const MAX_STORE_LIMIT = 40;
const MAX_DEAL_RESULTS = 60;
const MAX_FALLBACK_COUPONS = 12;
const SMART_BASKET_LIMIT = 6;

type CashbackContext = {
  cashbackRate: number;
  cashbackTier: TaskLevel;
};

type NearbyDealsArgs = {
  lat: number;
  lng: number;
  radius: number;
  limit: number;
  category?: string;
  sortBy?: "savings" | "distance";
};

type InternalDealCard = IDealCard & {
  storeRatingCount?: number;
};

function parseNumber(
  value: unknown,
  fallback: number,
  { min, max }: { min?: number; max?: number } = {}
): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  if (min != null && parsed < min) return fallback;
  if (max != null && parsed > max) return fallback;
  return parsed;
}

function normalizeText(value: unknown): string {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function dealKey(deal: IDealCard): string {
  return `${deal.source || "deal"}:${String(deal.couponId || deal.productId)}:${String(deal.storeId)}`;
}

function calculateHaversineDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  if (![lat1, lon1, lat2, lon2].every((value) => Number.isFinite(value))) return 0;
  const R = 6371e3;
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

async function signDocumentUrl(url: string | undefined): Promise<string | undefined> {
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
  } catch (error) {
    console.error("[DealsHub] Error signing URL:", error);
    return url;
  }
}

async function getCashbackContext(req: Request): Promise<CashbackContext> {
  const user = (req as any).user;
  const Purchase = (req as any).models.purchase;

  if (!user?._id || !Purchase) {
    return { cashbackRate: 0.008, cashbackTier: "bronze" };
  }

  const monthSpend = await sumCustomerRewardsMonthSpend(
    Purchase,
    String(user._id),
    utcMonthKey(new Date())
  );

  if (monthSpend >= UNLOCK_GOLD_MONTH_USD) {
    return { cashbackRate: 0.012, cashbackTier: "gold" };
  }
  if (monthSpend >= UNLOCK_SILVER_MONTH_USD) {
    return { cashbackRate: 0.01, cashbackTier: "silver" };
  }
  return { cashbackRate: 0.008, cashbackTier: "bronze" };
}

async function resolveNearbyDeals(
  req: Request,
  args: NearbyDealsArgs
): Promise<INearbyDealsResponse> {
  const Store = (req as any).models.store;
  const Inventory = (req as any).models.inventory;
  const Product = (req as any).models.product;
  const StoreProductConfig = (req as any).models.storeProductConfig;
  const Coupon = (req as any).models.coupon;

  if (!Store || !Inventory || !Product || !StoreProductConfig || !Coupon) {
    throw new Exception("Deals service unavailable", Exception.Type.InternalError);
  }

  const cashbackContext = await getCashbackContext(req);
  const nearbyStores = await findNearestVerifiedStoreDocs(
    Store,
    args.lat,
    args.lng,
    args.radius,
    args.limit
  );

  if (!nearbyStores.length) {
    return { deals: [], fallbackCoupons: [], categories: [] };
  }

  const stores = nearbyStores
    .map((store: any) => {
      const coords = extractStoreCoords(store);
      const distanceMeters = coords
        ? calculateHaversineDistance(args.lat, args.lng, coords.lat, coords.lng)
        : Number.POSITIVE_INFINITY;
      return {
        ...store,
        _distanceMeters: Number.isFinite(distanceMeters) ? distanceMeters : Number.POSITIVE_INFINITY,
        _distanceText: Number.isFinite(distanceMeters) ? formatDistanceMiles(distanceMeters) : "Nearby",
      };
    })
    .sort((a: any, b: any) => (a._distanceMeters ?? Infinity) - (b._distanceMeters ?? Infinity));

  const storeIds = stores
    .map((store: any) => String(store._id))
    .filter((id: string) => Types.ObjectId.isValid(id))
    .map((id: string) => new Types.ObjectId(id));

  const storeById = new Map<string, any>(stores.map((store: any) => [String(store._id), store]));

  const inventories = await Inventory.find({ storeId: { $in: storeIds } })
    .select("storeId products.productId products.status")
    .lean();

  const availableProductsByStore = new Map<string, Set<string>>();
  const allAvailableProductIds = new Set<string>();

  for (const inventory of inventories) {
    const storeId = String(inventory.storeId);
    const available = new Set<string>();
    for (const product of inventory.products || []) {
      if (product?.status === InventoryStatus.OUT_OF_STOCK) continue;
      const productId = String(product?.productId);
      if (!productId) continue;
      available.add(productId);
      allAvailableProductIds.add(productId);
    }
    availableProductsByStore.set(storeId, available);
  }

  const productIds = [...allAvailableProductIds]
    .filter((id) => Types.ObjectId.isValid(id))
    .map((id) => new Types.ObjectId(id));

  const products = productIds.length
    ? await Product.find({ _id: { $in: productIds } })
        .select("name category brand images price description")
        .lean()
    : [];

  const productById = new Map<string, any>(products.map((product: any) => [String(product._id), product]));

  const categoriesByStore = new Map<string, Set<string>>();
  const allNearbyCategories = new Set<string>();
  for (const [storeId, productIdSet] of availableProductsByStore.entries()) {
    const categories = new Set<string>();
    for (const productId of productIdSet) {
      const product = productById.get(productId);
      if (product?.category) {
        const category = String(product.category);
        categories.add(category);
        allNearbyCategories.add(category);
      }
    }
    categoriesByStore.set(storeId, categories);
  }

  const dealConfigs = await StoreProductConfig.find({
    storeId: { $in: storeIds },
    dealPrice: { $ne: null, $gt: 0 },
  }).lean();

  const normalizedCategory = normalizeText(args.category);
  const dealCards: InternalDealCard[] = [];
  const categorySet = new Set<string>();

  for (const config of dealConfigs) {
    const storeId = String(config.storeId);
    const productId = String(config.productId);
    const availableProducts = availableProductsByStore.get(storeId);
    if (!availableProducts?.has(productId)) continue;

    const product = productById.get(productId);
    const store = storeById.get(storeId);
    if (!product || !store) continue;

    if (normalizedCategory && normalizeText(product.category) !== normalizedCategory) {
      continue;
    }

    const originalPrice = Number.isFinite(Number(config.productPrice))
      ? Number(config.productPrice)
      : Number.isFinite(Number(product.price))
        ? Number(product.price)
        : null;
    const dealPrice = Number.isFinite(Number(config.dealPrice)) ? Number(config.dealPrice) : null;
    if (dealPrice == null) continue;

    const savingsAmount =
      originalPrice != null && originalPrice > dealPrice
        ? Math.round((originalPrice - dealPrice) * 100) / 100
        : 0;
    const savingsPercent =
      originalPrice != null && originalPrice > 0 && originalPrice > dealPrice
        ? Math.round(((originalPrice - dealPrice) / originalPrice) * 100)
        : 0;

    const imageUrl = Array.isArray(product.images) && product.images.length > 0
      ? await signDocumentUrl(product.images[0])
      : undefined;

    if (product.category) {
      categorySet.add(String(product.category));
    }

    dealCards.push({
      productId,
      productName: product.name || "Deal",
      productImage: imageUrl,
      brand: product.brand,
      category: product.category,
      storeId,
      storeName: store.name || "Store",
      storeAddress: store.location?.address || store.location?.addressLine1,
      storeDistanceText: store._distanceText,
      storeDistanceMeters: store._distanceMeters,
      originalPrice,
      dealPrice,
      savingsPercent,
      savingsAmount,
      dealDescription: config.dealDescription || "",
      productDescription: config.productDescription || product.description || "",
      isStreakPartner: !!store.isStreakPartner,
      cashbackRate: cashbackContext.cashbackRate,
      cashbackTier: cashbackContext.cashbackTier,
      source: "deal",
      storeRatingCount: Number(store.rating?.count) || 0,
    });
  }

  const sortBy = args.sortBy === "distance" ? "distance" : "savings";
  dealCards.sort((a, b) => {
    if (sortBy === "distance") {
      const distanceDiff = (a.storeDistanceMeters ?? Infinity) - (b.storeDistanceMeters ?? Infinity);
      if (distanceDiff !== 0) return distanceDiff;
      return (b.savingsPercent ?? 0) - (a.savingsPercent ?? 0);
    }
    const savingsDiff = (b.savingsPercent ?? 0) - (a.savingsPercent ?? 0);
    if (savingsDiff !== 0) return savingsDiff;
    return (a.storeDistanceMeters ?? Infinity) - (b.storeDistanceMeters ?? Infinity);
  });

  const trimmedDeals = dealCards.slice(0, MAX_DEAL_RESULTS).map(({ storeRatingCount, ...deal }) => deal);

  if (trimmedDeals.length > 0) {
    return {
      deals: trimmedDeals,
      fallbackCoupons: [],
      categories: [...categorySet].sort(),
    };
  }

  const nearbyCategoryNames = [...allNearbyCategories];
  const availableProductIdList = [...allAvailableProductIds]
    .filter((id) => Types.ObjectId.isValid(id))
    .map((id) => new Types.ObjectId(id));

  const now = new Date();
  const fallbackCouponsRaw = await Coupon.find({
    status: "active",
    $and: [
      { $or: [{ startDate: { $exists: false } }, { startDate: null }, { startDate: { $lte: now } }] },
      { $or: [{ endDate: { $exists: false } }, { endDate: null }, { endDate: { $gte: now } }] },
    ],
    $or: [
      nearbyCategoryNames.length ? { categories: { $in: nearbyCategoryNames } } : { _id: { $exists: false } },
      availableProductIdList.length ? { products: { $in: availableProductIdList } } : { _id: { $exists: false } },
    ],
  })
    .select("name description type value image categories products")
    .lean();

  const fallbackCoupons: IDealCard[] = [];
  for (const coupon of fallbackCouponsRaw) {
    const matchesSelectedCategory =
      !normalizedCategory ||
      (Array.isArray(coupon.categories) &&
        coupon.categories.some((category: string) => normalizeText(category) === normalizedCategory)) ||
      (Array.isArray(coupon.products) &&
        coupon.products.some((productId: any) => {
          const product = productById.get(String(productId));
          return normalizeText(product?.category) === normalizedCategory;
        }));

    if (!matchesSelectedCategory) continue;

    const matchedStore = stores.find((store: any) => {
      const categories = categoriesByStore.get(String(store._id));
      if (categories && (coupon.categories || []).some((category: string) => categories.has(String(category)))) {
        return true;
      }
      const availableProducts = availableProductsByStore.get(String(store._id));
      return !!availableProducts && (coupon.products || []).some((productId: any) => availableProducts.has(String(productId)));
    }) || stores[0];

    if (!matchedStore) continue;

    fallbackCoupons.push({
      productId: `coupon:${String(coupon._id)}`,
      productName: coupon.name || "Coupon",
      productImage: await signDocumentUrl(coupon.image),
      category: Array.isArray(coupon.categories) ? coupon.categories[0] : undefined,
      storeId: String(matchedStore._id),
      storeName: matchedStore.name || "Store",
      storeAddress: matchedStore.location?.address || matchedStore.location?.addressLine1,
      storeDistanceText: matchedStore._distanceText,
      storeDistanceMeters: matchedStore._distanceMeters,
      dealDescription: coupon.description || "Coupon available at a nearby store.",
      isStreakPartner: !!matchedStore.isStreakPartner,
      cashbackRate: cashbackContext.cashbackRate,
      cashbackTier: cashbackContext.cashbackTier,
      source: "coupon",
      couponId: String(coupon._id),
      couponName: coupon.name,
      couponType: coupon.type,
      couponValue: Number(coupon.value) || 0,
    });
  }

  fallbackCoupons.sort((a, b) => {
    if (sortBy === "distance") {
      return (a.storeDistanceMeters ?? Infinity) - (b.storeDistanceMeters ?? Infinity);
    }
    const couponDiff = (b.couponValue ?? 0) - (a.couponValue ?? 0);
    if (couponDiff !== 0) return couponDiff;
    return (a.storeDistanceMeters ?? Infinity) - (b.storeDistanceMeters ?? Infinity);
  });

  return {
    deals: [],
    fallbackCoupons: fallbackCoupons.slice(0, MAX_FALLBACK_COUPONS),
    categories: nearbyCategoryNames.sort(),
  };
}

function productNamePreferenceScore(productName: string, topNames: string[]): number {
  const normalizedName = normalizeText(productName);
  if (!normalizedName || topNames.length === 0) return 0;

  let best = 0;
  for (const topName of topNames) {
    if (normalizedName === topName) return 3;
    if (normalizedName.includes(topName) || topName.includes(normalizedName)) {
      best = Math.max(best, 2);
      continue;
    }
    const topWords = new Set(topName.split(" ").filter((word) => word.length > 2));
    const overlap = normalizedName
      .split(" ")
      .filter((word) => word.length > 2 && topWords.has(word)).length;
    if (overlap > 0) {
      best = Math.max(best, 1.5);
    }
  }
  return best;
}

const nearbyDeals = async (req: Request): Promise<INearbyDealsResponse> => {
  const { lat, lng, radius, limit, category, sortBy } = req.body ?? {};
  if (typeof lat !== "number" || typeof lng !== "number") {
    throw new Exception("Latitude and longitude are required", Exception.Type.InvalidParam);
  }

  return await resolveNearbyDeals(req, {
    lat,
    lng,
    radius: parseNumber(radius, DEFAULT_RADIUS, { min: 1000 }),
    limit: parseNumber(limit, DEFAULT_STORE_LIMIT, { min: 1, max: MAX_STORE_LIMIT }),
    category: typeof category === "string" ? category : undefined,
    sortBy: sortBy === "distance" ? "distance" : "savings",
  });
};

const personalized = async (req: Request): Promise<IPersonalizedDealsResponse> => {
  const user = (req as any).user;
  if (!user?._id) {
    throw new Exception("Authentication required", Exception.Type.AuthFailed);
  }

  const { lat, lng, radius, limit } = req.body ?? {};
  if (typeof lat !== "number" || typeof lng !== "number") {
    throw new Exception("Latitude and longitude are required", Exception.Type.InvalidParam);
  }

  const nearby = await resolveNearbyDeals(req, {
    lat,
    lng,
    radius: parseNumber(radius, DEFAULT_RADIUS, { min: 1000 }),
    limit: parseNumber(limit, DEFAULT_STORE_LIMIT, { min: 1, max: MAX_STORE_LIMIT }),
    sortBy: "savings",
  });

  const sourceDeals = nearby.deals.length > 0 ? nearby.deals : nearby.fallbackCoupons || [];
  if (!sourceDeals.length) {
    return {
      deals: [],
      sections: {
        basedOnPurchases: [],
        favoriteStores: [],
        trending: [],
      },
    };
  }

  const profile = await buildUserPurchaseProfile((req as any).models, String(user._id));
  const coldStart =
    profile.historyCount < 3 &&
    profile.topProductNames.length === 0 &&
    profile.topCategories.length === 0 &&
    profile.topBrands.length === 0;

  const scored = sourceDeals
    .map((deal) => {
      const normalizedCategory = normalizeText(deal.category);
      const normalizedBrand = normalizeText(deal.brand);
      const isFavoriteStore = profile.frequentStoreIds.includes(String(deal.storeId));
      const categoryMatch = normalizedCategory
        ? profile.topCategories.includes(normalizedCategory)
        : false;
      const brandMatch = normalizedBrand ? profile.topBrands.includes(normalizedBrand) : false;
      const nameScore = productNamePreferenceScore(deal.productName, profile.topProductNames);

      let score = 0;
      if (categoryMatch) score += 3;
      if (brandMatch) score += 2;
      if (isFavoriteStore) score += 2;
      score += nameScore;
      score += Math.max(0, (deal.savingsPercent ?? 0) / 10);
      if (deal.isStreakPartner) score += 1;
      if (deal.dealPrice != null && profile.avgSpend > 0 && deal.dealPrice <= profile.avgSpend) {
        score += 0.5;
      }
      let personalizedReason = "Trending near you";
      let section: keyof NonNullable<IPersonalizedDealsResponse["sections"]> = "trending";

      if (!coldStart) {
        if (nameScore >= 2) {
          personalizedReason = `Based on items you buy often`;
          section = "basedOnPurchases";
        } else if (categoryMatch && deal.category) {
          personalizedReason = `You often buy ${deal.category}`;
          section = "basedOnPurchases";
        } else if (brandMatch && deal.brand) {
          personalizedReason = `From a brand you already choose`;
          section = "basedOnPurchases";
        } else if (isFavoriteStore) {
          personalizedReason = `New at a store you shop often`;
          section = "favoriteStores";
        } else if ((deal.savingsPercent ?? 0) >= 25) {
          personalizedReason = `Top savings near you`;
        }
      }

      return { ...deal, personalizedReason, section, score };
    })
    .sort((a, b) => {
      if (coldStart) {
        const distanceDiff = (a.storeDistanceMeters ?? Infinity) - (b.storeDistanceMeters ?? Infinity);
        if (distanceDiff !== 0) return distanceDiff;
        return (b.savingsPercent ?? 0) - (a.savingsPercent ?? 0);
      }
      if (b.score !== a.score) return b.score - a.score;
      return (a.storeDistanceMeters ?? Infinity) - (b.storeDistanceMeters ?? Infinity);
    });

  const deals = scored.slice(0, MAX_DEAL_RESULTS).map(({ score, section, ...deal }) => deal);
  const dealsByKey = new Map(deals.map((deal) => [dealKey(deal), deal]));

  const basedOnPurchases = scored
    .filter((deal) => deal.section === "basedOnPurchases")
    .slice(0, 8)
    .map(({ score, section, ...deal }) => deal);

  const basedKeys = new Set<string>(basedOnPurchases.map((deal) => dealKey(deal)));
  const favoriteStores = scored
    .filter(
      (deal) =>
        !basedKeys.has(dealKey(deal)) &&
        (deal.section === "favoriteStores" || profile.frequentStoreIds.includes(String(deal.storeId)))
    )
    .slice(0, 8)
    .map(({ score, section, ...deal }) => deal);

  const usedKeys = new Set<string>([
    ...basedOnPurchases.map((deal) => dealKey(deal)),
    ...favoriteStores.map((deal) => dealKey(deal)),
  ]);

  const trending = deals
    .filter((deal) => !usedKeys.has(dealKey(deal)))
    .slice(0, 8)
    .map((deal) => dealsByKey.get(dealKey(deal)) || deal);

  return {
    deals,
    sections: {
      basedOnPurchases,
      favoriteStores,
      trending,
    },
  };
};

const smartBasket = async (req: Request): Promise<ISmartBasketResult> => {
  const user = (req as any).user;
  if (!user?._id) {
    throw new Exception("Authentication required", Exception.Type.AuthFailed);
  }

  const { lat, lng, radius, limit, excludeProductIds } = req.body ?? {};
  if (typeof lat !== "number" || typeof lng !== "number") {
    throw new Exception("Latitude and longitude are required", Exception.Type.InvalidParam);
  }

  const nearby = await resolveNearbyDeals(req, {
    lat,
    lng,
    radius: parseNumber(radius, DEFAULT_RADIUS, { min: 1000 }),
    limit: parseNumber(limit, DEFAULT_STORE_LIMIT, { min: 1, max: MAX_STORE_LIMIT }),
    sortBy: "savings",
  });

  const profile = await buildUserPurchaseProfile((req as any).models, String(user._id));
  const excluded = new Set<string>(
    Array.isArray(excludeProductIds) ? excludeProductIds.map((id) => String(id)) : []
  );

  const candidateDeals = nearby.deals
    .filter((deal) => !excluded.has(String(deal.productId)))
    .map((deal) => {
      const favoriteStore = profile.frequentStoreIds.includes(String(deal.storeId));
      const categoryMatch = deal.category
        ? profile.topCategories.includes(normalizeText(deal.category))
        : false;
      const nameScore = productNamePreferenceScore(deal.productName, profile.topProductNames);
      let score = (deal.savingsPercent ?? 0) + (deal.savingsAmount ?? 0);
      if (favoriteStore) score += 15;
      if (categoryMatch) score += 10;
      score += nameScore * 4;
      if (deal.isStreakPartner) score += 4;
      score -= Math.min(10, (deal.storeDistanceMeters ?? 0) / 5000);
      return { ...deal, basketScore: score };
    })
    .sort((a, b) => b.basketScore - a.basketScore);

  const preferredCategories = profile.topCategories;
  const selected: IDealCard[] = [];
  const usedProductIds = new Set<string>();
  const usedCategories = new Set<string>();

  for (const preferredCategory of preferredCategories) {
    const match = candidateDeals.find((deal) => {
      const normalizedCategory = normalizeText(deal.category);
      return (
        normalizedCategory === preferredCategory &&
        !usedProductIds.has(String(deal.productId))
      );
    });
    if (!match) continue;
    selected.push(match);
    usedProductIds.add(String(match.productId));
    if (match.category) usedCategories.add(normalizeText(match.category));
    if (selected.length >= SMART_BASKET_LIMIT) break;
  }

  for (const deal of candidateDeals) {
    if (selected.length >= SMART_BASKET_LIMIT) break;
    if (usedProductIds.has(String(deal.productId))) continue;

    const normalizedCategory = normalizeText(deal.category);
    if (preferredCategories.length > 0 && normalizedCategory && usedCategories.has(normalizedCategory)) {
      continue;
    }

    selected.push(deal);
    usedProductIds.add(String(deal.productId));
    if (normalizedCategory) usedCategories.add(normalizedCategory);
  }

  const storeGroupsMap = new Map<string, { storeId: string; storeName: string; storeDistanceText?: string; storeDistanceMeters?: number; items: IDealCard[] }>();
  for (const item of selected) {
    const key = String(item.storeId);
    const existing = storeGroupsMap.get(key);
    if (existing) {
      existing.items.push(item);
      continue;
    }
    storeGroupsMap.set(key, {
      storeId: key,
      storeName: item.storeName,
      storeDistanceText: item.storeDistanceText,
      storeDistanceMeters: item.storeDistanceMeters,
      items: [item],
    });
  }

  const storeGroups = [...storeGroupsMap.values()].sort(
    (a, b) => (a.storeDistanceMeters ?? Infinity) - (b.storeDistanceMeters ?? Infinity)
  );
  const estimatedSavings = Math.round(
    selected.reduce((sum, item) => sum + (item.savingsAmount ?? 0), 0) * 100
  ) / 100;

  return {
    basketItems: selected,
    estimatedSavings,
    storeGroups,
  };
};

router.post("/nearby-deals", json(nearbyDeals));
router.post("/personalized", json(personalized));
router.post("/smart-basket", json(smartBasket));

export { router };
