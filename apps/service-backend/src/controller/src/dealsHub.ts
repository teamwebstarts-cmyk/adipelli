import express, { Request } from "express";
import { Types } from "mongoose";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { InventoryStatus } from "@adipeli/shared-types/src/inventory";
import { StoreStatus } from "@adipeli/shared-types/src/store";
import type {
  IDealCard,
  INearbyDealsResponse,
  IPersonalizedDealsResponse,
  ISavedSmartBasket,
  ISmartBasketSearchResponse,
  ISmartBasketResult,
} from "@adipeli/shared-types/src/dealsHub";
import type { TaskLevel } from "@adipeli/shared-types/src/task";
import {
  hasDisplayableProductName,
  normalizeProductName,
} from "@adipeli/shared-types/src/productNameSanity";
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
import { sanitizeStoreName, promoProductService } from "../../services/src/promoProductService";
import logger from "../../utils/src/logger";

const router = express.Router();

const DEFAULT_RADIUS = 100000;
const DEFAULT_STORE_LIMIT = 20;
const MAX_STORE_LIMIT = 40;
const MAX_DEAL_RESULTS = 250;
const MAX_FALLBACK_COUPONS = 12;
const MAX_COUPON_DEALS = 16;
const SMART_BASKET_LIMIT = 30;
const SMART_BASKET_SHOWCASE_LIMIT = 10;
const SMART_BASKET_SHOWCASE_MIN = 5;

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

type SmartBasketBuildArgs = {
  lat: number;
  lng: number;
  radius: number;
  limit: number;
  excludeProductIds?: string[];
  query?: string;
  categories?: string[];
  brands?: string[];
  productIds?: string[];
  storeIds?: string[];
  maxComparisons?: number;
  sortMode?: "best_price" | "max_savings";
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

function tokenizeText(value: unknown): string[] {
  const normalized = normalizeText(value);
  return normalized ? normalized.split(" ").filter((token) => token.length > 2) : [];
}

const COFFEE_TEA_PATTERN =
  /\b(coffee|cappuccino|latte|espresso|americano|mocha|macchiato|flat white|cold brew|tea|chai)\b/i;

function looksLikeCoffeeStreakProduct(product: any): boolean {
  const searchable = [
    product?.name,
    product?.category,
    product?.brand,
    product?.description,
  ]
    .filter(Boolean)
    .join(" ");

  return COFFEE_TEA_PATTERN.test(searchable);
}

function keywordPreferenceScore(values: unknown[], topKeywords: string[]): number {
  if (!topKeywords.length) return 0;

  const tokenSet = new Set(values.flatMap((value) => tokenizeText(value)));
  let overlap = 0;
  for (const keyword of topKeywords) {
    if (tokenSet.has(keyword)) {
      overlap += 1;
    }
  }

  if (overlap >= 3) return 2.5;
  if (overlap === 2) return 1.5;
  if (overlap === 1) return 0.75;
  return 0;
}

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

function estimateCouponDiscount(item: IDealCard): number {
  if (item.source !== "coupon") return 0;

  const couponValue = Number(item.couponValue) || 0;
  if (couponValue <= 0) return 0;

  if (item.couponType === "fixed") {
    return couponValue;
  }

  if (item.couponType === "percentage") {
    const basePrice =
      item.originalPrice != null && Number.isFinite(Number(item.originalPrice))
        ? Number(item.originalPrice)
        : item.dealPrice != null && Number.isFinite(Number(item.dealPrice))
          ? Number(item.dealPrice)
          : 0;
    if (basePrice <= 0) return 0;
    return roundCurrency((basePrice * couponValue) / 100);
  }

  return 0;
}

function estimateCheckoutPrice(item: IDealCard): number | null {
  if (item.source === "deal") {
    return item.dealPrice != null && Number.isFinite(Number(item.dealPrice))
      ? Number(item.dealPrice)
      : item.originalPrice != null && Number.isFinite(Number(item.originalPrice))
        ? Number(item.originalPrice)
        : null;
  }

  if (item.source === "coupon") {
    const basePrice =
      item.originalPrice != null && Number.isFinite(Number(item.originalPrice))
        ? Number(item.originalPrice)
        : item.dealPrice != null && Number.isFinite(Number(item.dealPrice))
          ? Number(item.dealPrice)
          : null;

    if (basePrice == null) return null;

    if (item.couponType === "fixed") {
      return Math.max(0, roundCurrency(basePrice - (Number(item.couponValue) || 0)));
    }

    if (item.couponType === "percentage") {
      return Math.max(0, roundCurrency(basePrice * (1 - (Number(item.couponValue) || 0) / 100)));
    }

    return basePrice;
  }

  if (item.originalPrice != null && Number.isFinite(Number(item.originalPrice))) {
    return Number(item.originalPrice);
  }

  return item.dealPrice != null && Number.isFinite(Number(item.dealPrice))
    ? Number(item.dealPrice)
    : null;
}

function estimateCashbackValue(item: IDealCard): number {
  const checkoutPrice = estimateCheckoutPrice(item);
  const cashbackRate = Number(item.cashbackRate) || 0;
  if (checkoutPrice == null || checkoutPrice <= 0 || cashbackRate <= 0) return 0;
  return roundCurrency(checkoutPrice * cashbackRate);
}

function estimateBasketValue(item: IDealCard): number {
  const directSavings =
    item.savingsAmount != null && Number.isFinite(Number(item.savingsAmount))
      ? Number(item.savingsAmount)
      : 0;
  const couponDiscount = estimateCouponDiscount(item);
  const cashbackValue = estimateCashbackValue(item);
  return roundCurrency(directSavings + couponDiscount + cashbackValue);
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

async function signedStoreFrontUrl(store: any): Promise<string | undefined> {
  const raw =
    store && Array.isArray(store.photos) && store.photos[0] ? String(store.photos[0]) : undefined;
  return signDocumentUrl(raw);
}

type NearbyCouponBuildContext = {
  Coupon: any;
  normalizedCategory: string;
  stores: any[];
  productById: Map<string, any>;
  categoriesByStore: Map<string, Set<string>>;
  availableProductsByStore: Map<string, Set<string>>;
  allNearbyCategories: Set<string>;
  allAvailableProductIds: Set<string>;
  cashbackContext: CashbackContext;
  now: Date;
  sortBy: "savings" | "distance";
};

/** Active coupons that match nearby inventory/categories (same rules as legacy fallback coupon list). */
async function buildNearbyCouponCards(ctx: NearbyCouponBuildContext): Promise<IDealCard[]> {
  const {
    Coupon,
    normalizedCategory,
    stores,
    productById,
    categoriesByStore,
    availableProductsByStore,
    allNearbyCategories,
    allAvailableProductIds,
    cashbackContext,
    now,
    sortBy,
  } = ctx;

  if (!stores.length) return [];

  const nearbyCategoryNames = [...allNearbyCategories];
  const availableProductIdList = [...allAvailableProductIds]
    .filter((id) => Types.ObjectId.isValid(id))
    .map((id) => new Types.ObjectId(id));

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

  const built: IDealCard[] = [];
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

    // Only attach a coupon to a store that actually stocks at least one
    // of the coupon's products in the user's nearby inventory. Previously
    // this fell back to `stores[0]`, which surfaced coupons at stores
    // that did not carry the product — a classic orphan deal. If no
    // such store exists in the user's radius, drop the coupon entirely.
    const matchedStore =
      stores.find((store: any) => {
        const available = availableProductsByStore.get(String(store._id));
        return (
          !!available &&
          (coupon.products || []).some((productId: any) =>
            available.has(String(productId)),
          )
        );
      }) || null;

    if (!matchedStore) continue;

    const couponStoreImage = await signedStoreFrontUrl(matchedStore);

    built.push({
      productId: `coupon:${String(coupon._id)}`,
      productName: coupon.name || "Coupon",
      productImage: await signDocumentUrl(coupon.image),
      storeImage: couponStoreImage,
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

  built.sort((a, b) => {
    if (sortBy === "distance") {
      return (a.storeDistanceMeters ?? Infinity) - (b.storeDistanceMeters ?? Infinity);
    }
    const couponDiff = (b.couponValue ?? 0) - (a.couponValue ?? 0);
    if (couponDiff !== 0) return couponDiff;
    return (a.storeDistanceMeters ?? Infinity) - (b.storeDistanceMeters ?? Infinity);
  });

  return built;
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

type PromoCoinOverlay = Pick<
  IDealCard,
  "isPromo" | "promoProductId" | "rewardPoints"
> & {
  coinReward?: number;
  maxClaims?: number;
  userClaimsUsed?: number;
};

/** Merge promo coin fields onto inventory rows; keep `source: "deal"` for Store Deals filters. */
export function overlayPromoOnInventoryDeal(
  deal: IDealCard,
  promo: PromoCoinOverlay | undefined
): IDealCard {
  if (!promo?.promoProductId || deal.source !== "deal") return deal;
  return {
    ...deal,
    isPromo: true,
    promoProductId: promo.promoProductId,
    rewardPoints: promo.rewardPoints,
    coinReward: promo.coinReward,
    maxClaims: promo.maxClaims,
    userClaimsUsed: promo.userClaimsUsed,
  } as IDealCard;
}

// ponytail: fails if overlay changes inventory source (Store Deals filter needs source === "deal")
if (process.env.NODE_ENV !== "production") {
  const merged = overlayPromoOnInventoryDeal(
    {
      productId: "p1",
      productName: "Coffee",
      storeId: "s1",
      storeName: "Shop",
      source: "deal",
      dealPrice: 5,
    },
    { isPromo: true, promoProductId: "promo1", coinReward: 10, maxClaims: 5, rewardPoints: 50 }
  );
  console.assert(
    merged.source === "deal" && merged.promoProductId === "promo1",
    "[dealsHub] promo overlay must keep deal source"
  );
}

async function enrichInventoryDealsWithPromos(
  req: Request,
  deals: IDealCard[],
  geo: { lat: number; lng: number; radius: number }
): Promise<IDealCard[]> {
  if (!deals.length) return deals;
  try {
    const promoDeals = await promoProductService.listTopDeals(req, {
      lat: geo.lat,
      lng: geo.lng,
      radius: geo.radius,
      limit: 50,
    });
    if (!promoDeals.length) return deals;

    const promoByKey = new Map<string, PromoCoinOverlay>();
    for (const promo of promoDeals) {
      if (!promo?.productId || !promo?.storeId || !promo.promoProductId) continue;
      promoByKey.set(`${String(promo.storeId)}:${String(promo.productId)}`, promo);
    }
    if (!promoByKey.size) return deals;

    return deals.map((deal) =>
      overlayPromoOnInventoryDeal(
        deal,
        promoByKey.get(`${String(deal.storeId)}:${String(deal.productId)}`)
      )
    );
  } catch (err) {
    logger.warn("[dealsHub/nearby-deals] promo overlay failed", err);
    return deals;
  }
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

  const AdCampaign = (req as any).models.adCampaign;
  const now = new Date();
  const activeStoreCampaigns = storeIds.length
    ? await AdCampaign.find({
      storeId: { $in: storeIds },
      status: "running",
      "target.audience": "customers",
      $and: [
        { $or: [{ startAt: { $exists: false } }, { startAt: null }, { startAt: { $lte: now } }] },
        { $or: [{ endAt: { $exists: false } }, { endAt: null }, { endAt: { $gte: now } }] },
      ],
    })
      .select("storeId name creatives bannerConfig")
      .lean()
    : [];

  const normalizedCategory = normalizeText(args.category);
  const dealCards: InternalDealCard[] = [];
  const campaignOfferCards: InternalDealCard[] = [];
  const streakOfferCards: InternalDealCard[] = [];
  const categorySet = new Set<string>();

  for (const config of dealConfigs) {
    const storeId = String(config.storeId);
    const productId = String(config.productId);
    const availableProducts = availableProductsByStore.get(storeId);
    if (!availableProducts?.has(productId)) continue;

    const product = productById.get(productId);
    const store = storeById.get(storeId);
    if (!product || !store) continue;
    // Only surface deals at active, verified stores. Inactive / suspended
    // / unverified stores used to leak through here, producing cards the
    // user could not actually claim at.
    if (store.status !== StoreStatus.ACTIVE) continue;
    if (store.verified !== true) continue;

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

    const productName = normalizeProductName(product.name);
    if (!hasDisplayableProductName(productName)) continue;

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
    const dealStoreImage = await signedStoreFrontUrl(store);

    if (product.category) {
      categorySet.add(String(product.category));
    }

    dealCards.push({
      productId,
      productName,
      productImage: imageUrl,
      storeImage: dealStoreImage,
      brand: product.brand,
      category: product.category,
      storeId,
      storeName: sanitizeStoreName(store.name) || "Local store",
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

  const sortStreakProductCandidates = (
    a: { product?: any; productId: string },
    b: { product?: any; productId: string }
  ): number => {
    const priceA = Number.isFinite(Number(a.product?.price)) ? Number(a.product.price) : Number.POSITIVE_INFINITY;
    const priceB = Number.isFinite(Number(b.product?.price)) ? Number(b.product.price) : Number.POSITIVE_INFINITY;
    if (priceA !== priceB) return priceA - priceB;
    return String(a.product?.name || "").localeCompare(String(b.product?.name || ""));
  };

  /** One Coffee Streak card per nearby streak partner (even if the shop also has a coffee deal row). */
  for (const store of stores) {
    if (!store?.isStreakPartner) continue;

    const streakStoreBanner = await signedStoreFrontUrl(store);
    const storeId = String(store._id);
    const availableProducts = availableProductsByStore.get(storeId);

    const categoryFilter = (product: any) => {
      if (!normalizedCategory) return true;
      return normalizeText(product?.category) === normalizedCategory;
    };

    let productIdStr: string;
    let productNameStr: string;
    let productImage: string | undefined;
    let brand: string | undefined;
    let category: string | undefined;
    let originalPrice: number | null = null;
    let productDescriptionStr: string;

    if (availableProducts?.size) {
      const mapped = [...availableProducts]
        .map((productId) => ({
          productId,
          product: productById.get(productId),
        }))
        .filter(({ product }) => !!product && categoryFilter(product));

      const coffeeLike = mapped.filter(({ product }) => looksLikeCoffeeStreakProduct(product)).sort(sortStreakProductCandidates);
      const fallbackAny = mapped.filter(({ product }) => !looksLikeCoffeeStreakProduct(product)).sort(sortStreakProductCandidates);
      const bestCandidate = coffeeLike[0] || fallbackAny[0];

      if (bestCandidate?.product) {
        productIdStr = bestCandidate.productId;
        productNameStr = bestCandidate.product.name || "Coffee Streak eligible drink";
        productImage =
          Array.isArray(bestCandidate.product.images) && bestCandidate.product.images.length > 0
            ? await signDocumentUrl(bestCandidate.product.images[0])
            : undefined;
        brand = bestCandidate.product.brand;
        category = bestCandidate.product.category;
        originalPrice = Number.isFinite(Number(bestCandidate.product.price)) ? Number(bestCandidate.product.price) : null;
        productDescriptionStr =
          bestCandidate.product.description || "Eligible Coffee Streak drink at this partner store.";
        if (bestCandidate.product.category) {
          categorySet.add(String(bestCandidate.product.category));
        }
      } else {
        productIdStr = `streak:${storeId}`;
        productNameStr = `${store.name || "Shop"} · Coffee Streak`;
        productImage = await signDocumentUrl(Array.isArray(store.photos) && store.photos[0] ? store.photos[0] : undefined);
        brand = undefined;
        category = store.category ? String(store.category) : undefined;
        productDescriptionStr =
          "Coffee Streak partner. Buy an eligible coffee or tea here, then scan your receipt to keep your streak going.";
      }
    } else {
      productIdStr = `streak:${storeId}`;
      productNameStr = `${store.name || "Shop"} · Coffee Streak`;
      productImage = await signDocumentUrl(Array.isArray(store.photos) && store.photos[0] ? store.photos[0] : undefined);
      brand = undefined;
      category = store.category ? String(store.category) : undefined;
      productDescriptionStr =
        "Coffee Streak partner. Buy an eligible coffee or tea here, then scan your receipt to keep your streak going.";
    }

    streakOfferCards.push({
      productId: productIdStr,
      productName: productNameStr,
      productImage,
      storeImage: streakStoreBanner,
      brand,
      category,
      storeId,
      storeName: store.name || "Store",
      storeAddress: store.location?.address || store.location?.addressLine1,
      storeDistanceText: store._distanceText,
      storeDistanceMeters: store._distanceMeters,
      originalPrice,
      dealPrice: null,
      savingsPercent: 0,
      savingsAmount: 0,
      dealDescription:
        "Coffee Streak partner nearby. Buy an eligible coffee or tea here, then scan your receipt to keep your streak going.",
      productDescription: productDescriptionStr,
      isStreakPartner: true,
      cashbackRate: cashbackContext.cashbackRate,
      cashbackTier: cashbackContext.cashbackTier,
      source: "streak",
      storeRatingCount: Number(store.rating?.count) || 0,
    });
  }

  if (!normalizedCategory) {
    for (const campaign of activeStoreCampaigns) {
      const storeId = String(campaign.storeId);
      const store = storeById.get(storeId);
      if (!store) continue;

      const imageUrl = await signDocumentUrl(
        campaign.bannerConfig?.backgroundImage ||
        (Array.isArray(campaign.creatives) ? campaign.creatives[0] : undefined)
      );
      const campaignStoreImage = await signedStoreFrontUrl(store);
      const title =
        String(campaign.bannerConfig?.title || "").trim() ||
        String(campaign.name || "").trim() ||
        `${store.name || "Store"} offer`;
      const description =
        String(campaign.bannerConfig?.description || "").trim() ||
        String(campaign.bannerConfig?.longDescription || "").trim() ||
        `Special in-store promotion from ${store.name || "this store"}.`;

      campaignOfferCards.push({
        productId: `campaign:${String(campaign._id)}`,
        productName: title,
        productImage: imageUrl,
        storeImage: campaignStoreImage,
        category: store.category,
        storeId,
        storeName: store.name || "Store",
        storeAddress: store.location?.address || store.location?.addressLine1,
        storeDistanceText: store._distanceText,
        storeDistanceMeters: store._distanceMeters,
        originalPrice: null,
        dealPrice: null,
        savingsPercent: 0,
        savingsAmount: 0,
        dealDescription: description,
        productDescription: description,
        isStreakPartner: !!store.isStreakPartner,
        cashbackRate: cashbackContext.cashbackRate,
        cashbackTier: cashbackContext.cashbackTier,
        source: "campaign",
        storeRatingCount: Number(store.rating?.count) || 0,
      });
    }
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

  const couponCards = await buildNearbyCouponCards({
    Coupon,
    normalizedCategory,
    stores,
    productById,
    categoriesByStore,
    availableProductsByStore,
    allNearbyCategories,
    allAvailableProductIds,
    cashbackContext,
    now,
    sortBy,
  });

  if (dealCards.length > 0) {
    const stripMeta = ({ storeRatingCount, ...deal }: InternalDealCard) => deal;
    // Inventory limited deals first — never let streak/campaign rows displace them.
    const inventoryDeals = dealCards.slice(0, MAX_DEAL_RESULTS).map(stripMeta);
    const enrichedInventory = await enrichInventoryDealsWithPromos(req, inventoryDeals, {
      lat: args.lat,
      lng: args.lng,
      radius: args.radius,
    });
    const promoRows = [...campaignOfferCards, ...streakOfferCards]
      .slice(0, 24)
      .map(stripMeta);
    return {
      deals: [...enrichedInventory, ...promoRows],
      coupons: couponCards.slice(0, MAX_COUPON_DEALS),
      fallbackCoupons: [],
      categories: [...categorySet].sort(),
    };
  }

  const fallbackCouponsMerged = [...campaignOfferCards, ...streakOfferCards, ...couponCards];
  fallbackCouponsMerged.sort((a, b) => {
    const fallbackPriority = (deal: IDealCard) => {
      if (deal.source === "campaign") return 0;
      if (deal.source === "streak") return 1;
      return 2;
    };
    const aPriority = fallbackPriority(a);
    const bPriority = fallbackPriority(b);
    if (aPriority !== bPriority) {
      return aPriority - bPriority;
    }
    if (sortBy === "distance") {
      return (a.storeDistanceMeters ?? Infinity) - (b.storeDistanceMeters ?? Infinity);
    }
    const couponDiff = (b.couponValue ?? 0) - (a.couponValue ?? 0);
    if (couponDiff !== 0) return couponDiff;
    return (a.storeDistanceMeters ?? Infinity) - (b.storeDistanceMeters ?? Infinity);
  });

  return {
    deals: [],
    fallbackCoupons: fallbackCouponsMerged.slice(0, MAX_FALLBACK_COUPONS),
    categories: [...allNearbyCategories].sort(),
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

  const sourceDeals = (nearby.deals.length > 0 ? nearby.deals : nearby.fallbackCoupons || []).filter(
    (deal) => deal.source !== "campaign"
  );
  if (!sourceDeals.length) {
    return {
      deals: [],
      sections: {
        basedOnPurchases: [],
        favoriteStores: [],
      },
    };
  }

  const profile = await buildUserPurchaseProfile((req as any).models, String(user._id));
  const hasReceiptSignals =
    profile.historyCount > 0 ||
    profile.topProductNames.length > 0 ||
    profile.topKeywords.length > 0 ||
    profile.topCategories.length > 0 ||
    profile.topBrands.length > 0 ||
    profile.frequentStoreIds.length > 0;

  // For You must remain receipt-driven only.
  if (!hasReceiptSignals) {
    return {
      deals: [],
      sections: {
        basedOnPurchases: [],
        favoriteStores: [],
      },
    };
  }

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
      const keywordScore = keywordPreferenceScore(
        [deal.productName, deal.brand, deal.category, deal.dealDescription, deal.productDescription],
        profile.topKeywords
      );

      let score = 0;
      if (categoryMatch) score += 3;
      if (brandMatch) score += 2;
      if (isFavoriteStore) score += 2;
      score += nameScore;
      score += keywordScore;
      score += Math.max(0, (deal.savingsPercent ?? 0) / 10);
      if (deal.isStreakPartner) score += 1;
      if (deal.source === "streak") score += 1.5;
      if (deal.dealPrice != null && profile.avgSpend > 0 && deal.dealPrice <= profile.avgSpend) {
        score += 0.5;
      }
      let personalizedReason = "";
      let section: keyof NonNullable<IPersonalizedDealsResponse["sections"]> | null = null;

      if (nameScore >= 2 || keywordScore >= 1.5) {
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
      } else if (deal.source === "streak" && keywordScore >= 0.75) {
        personalizedReason = `Coffee Streak option that matches what you already buy`;
        section = "basedOnPurchases";
      }

      return { ...deal, personalizedReason, section, score };
    })
    .filter((deal) => deal.section !== null)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return (a.storeDistanceMeters ?? Infinity) - (b.storeDistanceMeters ?? Infinity);
    });

  const deals = scored.slice(0, MAX_DEAL_RESULTS).map(({ score, section, ...deal }) => deal);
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

  return {
    deals,
    sections: {
      basedOnPurchases,
      favoriteStores,
    },
  };
};

const buildSmartBasketResult = async (
  req: Request,
  args: SmartBasketBuildArgs
): Promise<ISmartBasketResult> => {
  const {
    lat,
    lng,
    radius,
    limit,
    excludeProductIds,
    query,
    categories,
    brands,
    productIds: selectedProductIdsRaw,
    storeIds: selectedStoreIdsRaw,
    maxComparisons,
    sortMode,
  } = args;
  const nearby = await resolveNearbyDeals(req, {
    lat,
    lng,
    radius,
    limit,
    sortBy: "savings",
  });

  const Store = (req as any).models.store;
  const Inventory = (req as any).models.inventory;
  const Product = (req as any).models.product;
  const StoreProductConfig = (req as any).models.storeProductConfig;
  if (!Store || !Inventory || !Product || !StoreProductConfig) {
    throw new Exception("Deals service unavailable", Exception.Type.InternalError);
  }

  const excluded = new Set<string>(Array.isArray(excludeProductIds) ? excludeProductIds.map((id) => String(id)) : []);
  const selectedProducts = new Set<string>(
    Array.isArray(selectedProductIdsRaw) ? selectedProductIdsRaw.map((id) => String(id)) : []
  );
  const selectedStores = new Set<string>(
    Array.isArray(selectedStoreIdsRaw) ? selectedStoreIdsRaw.map((id) => String(id)) : []
  );
  const normalizedQuery = normalizeText(query || "");
  const categorySet = new Set((categories || []).map((c) => normalizeText(c)).filter(Boolean));
  const brandSet = new Set((brands || []).map((b) => normalizeText(b)).filter(Boolean));

  const sourceCandidates = (nearby.deals.length > 0 ? nearby.deals : nearby.fallbackCoupons || []).filter(
    (deal) => deal.source !== "campaign"
  );

  // Build base offers from nearby inventory so comparison can include products
  // even when one store has only original price (no deal config).
  const nearbyStores = await findNearestVerifiedStoreDocs(Store, lat, lng, radius, limit);

  const stores = nearbyStores
    .map((store: any) => {
      const coords = extractStoreCoords(store);
      const distanceMeters = coords
        ? calculateHaversineDistance(lat, lng, coords.lat, coords.lng)
        : Number.POSITIVE_INFINITY;
      return {
        ...store,
        _distanceMeters: Number.isFinite(distanceMeters) ? distanceMeters : Number.POSITIVE_INFINITY,
        _distanceText: Number.isFinite(distanceMeters) ? formatDistanceMiles(distanceMeters) : "Nearby",
      };
    })
    .sort((a: any, b: any) => (a._distanceMeters ?? Infinity) - (b._distanceMeters ?? Infinity));

  const storeObjectIds = stores
    .map((store: any) => String(store._id))
    .filter((id: string) => Types.ObjectId.isValid(id))
    .map((id: string) => new Types.ObjectId(id));

  const storeById = new Map<string, any>(stores.map((store: any) => [String(store._id), store]));

  const inventories = await Inventory.find({ storeId: { $in: storeObjectIds } })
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

  const productObjectIds = [...allAvailableProductIds]
    .filter((id) => Types.ObjectId.isValid(id))
    .map((id) => new Types.ObjectId(id));

  const products = productObjectIds.length
    ? await Product.find({ _id: { $in: productObjectIds } })
      .select("name category brand images price description")
      .lean()
    : [];

  const productById = new Map<string, any>(products.map((product: any) => [String(product._id), product]));

  const dealConfigs = await StoreProductConfig.find({
    storeId: { $in: storeObjectIds },
    productId: { $in: productObjectIds },
  })
    .select("storeId productId dealPrice productPrice dealDescription productDescription")
    .lean();
  const configByStoreProduct = new Map<string, any>();
  for (const config of dealConfigs) {
    configByStoreProduct.set(`${String(config.storeId)}:${String(config.productId)}`, config);
  }

  const baseOffers: IDealCard[] = [];
  for (const [storeId, productIdSet] of availableProductsByStore.entries()) {
    const store = storeById.get(storeId);
    if (!store) continue;
    for (const productId of productIdSet) {
      if (excluded.has(productId)) continue;
      const product = productById.get(productId);
      if (!product) continue;
      const config = configByStoreProduct.get(`${storeId}:${productId}`);
      const productPrice = Number(product?.price);
      const configProductPrice = Number(config?.productPrice);
      const configDealPrice = Number(config?.dealPrice);
      const originalPrice =
        Number.isFinite(configProductPrice) && configProductPrice > 0
          ? configProductPrice
          : Number.isFinite(productPrice) && productPrice > 0
            ? productPrice
            : null;
      const dealPrice =
        Number.isFinite(configDealPrice) && configDealPrice > 0
          ? configDealPrice
          : null;
      const savingsAmount =
        originalPrice != null && dealPrice != null && originalPrice > dealPrice
          ? Math.round((originalPrice - dealPrice) * 100) / 100
          : 0;
      const savingsPercent =
        originalPrice != null && dealPrice != null && originalPrice > 0 && originalPrice > dealPrice
          ? Math.round(((originalPrice - dealPrice) / originalPrice) * 100)
          : 0;

      const imageUrl = Array.isArray(product.images) && product.images.length > 0
        ? await signDocumentUrl(product.images[0])
        : undefined;

      baseOffers.push({
        productId,
        productName: product.name || "Product",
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
        dealDescription: config?.dealDescription || "",
        productDescription: config?.productDescription || product.description || "",
        isStreakPartner: !!store.isStreakPartner,
        source: "deal",
      });
    }
  }

  const mergedCandidatesMap = new Map<string, IDealCard>();
  for (const item of baseOffers) {
    mergedCandidatesMap.set(`${String(item.storeId)}:${String(item.productId)}`, item);
  }
  for (const item of sourceCandidates) {
    const key = `${String(item.storeId)}:${String(item.productId)}`;
    const existing = mergedCandidatesMap.get(key);
    if (!existing) {
      mergedCandidatesMap.set(key, item);
      continue;
    }
    // Prefer richer offer data (deal/coupon metadata) from resolved nearby candidates.
    mergedCandidatesMap.set(key, {
      ...existing,
      ...item,
      dealPrice: item.dealPrice ?? existing.dealPrice,
      originalPrice: item.originalPrice ?? existing.originalPrice,
      source: item.source || existing.source,
    });
  }

  try {
    const promoDeals = await promoProductService.listTopDeals(req, {
      lat,
      lng,
      radius,
      limit: Math.max(SMART_BASKET_SHOWCASE_LIMIT * 2, SMART_BASKET_SHOWCASE_MIN * 3),
    });
    for (const promo of promoDeals) {
      const card = promo as IDealCard;
      if (!card?.productId || !card?.storeId) continue;
      const key = `${String(card.storeId)}:${String(card.productId)}`;
      const existing = mergedCandidatesMap.get(key);
      mergedCandidatesMap.set(key, existing ? { ...existing, ...card, source: card.source || "promo" } : { ...card, source: card.source || "promo" });
    }
  } catch (err) {
    logger.warn("[dealsHub/smart-basket] promo top deals merge failed", err);
  }

  const mergedCandidates = [...mergedCandidatesMap.values()].filter((deal) => {
    if (excluded.has(String(deal.productId))) return false;
    if (selectedProducts.size > 0 && !selectedProducts.has(String(deal.productId))) return false;
    if (selectedStores.size > 0 && !selectedStores.has(String(deal.storeId))) return false;
    if (categorySet.size > 0 && !categorySet.has(normalizeText(deal.category || ""))) return false;
    if (brandSet.size > 0 && !brandSet.has(normalizeText(deal.brand || ""))) return false;
    if (normalizedQuery) {
      const searchable = normalizeText(
        [deal.productName, deal.brand, deal.category, deal.dealDescription, deal.productDescription].join(" ")
      );
      if (!searchable.includes(normalizedQuery)) return false;
    }
    return true;
  });

  const getComparisonKey = (deal: IDealCard): string => {
    const normalizedName = normalizeText(deal.productName);
    const normalizedBrand = normalizeText(deal.brand);
    const normalizedCategory = normalizeText(deal.category);
    const normalizedDescription = normalizeText(deal.productDescription || deal.dealDescription);

    // Attempt to capture size/variant (e.g. 500ml, 1l, 12oz, 2kg) to avoid
    // grouping similarly named products with different pack sizes.
    const sizeSource = [normalizedName, normalizedDescription].filter(Boolean).join(" ");
    const sizeMatch = sizeSource.match(
      /\b(\d+(?:\.\d+)?)\s?(ml|l|oz|kg|g|lb|ltr|liter|litre|pack|ct)\b/i
    );
    const normalizedSize = sizeMatch
      ? `${sizeMatch[1]}${String(sizeMatch[2]).toLowerCase()}`
      : "";

    const normalizedFingerprint = [
      normalizedName,
      normalizedBrand,
      normalizedSize,
      normalizedCategory,
    ]
      .filter(Boolean)
      .join("|");

    if (normalizedFingerprint) return normalizedFingerprint;
    return String(deal.productId);
  };

  const comparableOffers = mergedCandidates.map((deal) => {
    const dealPrice = Number(deal.dealPrice);
    const originalPrice = Number(deal.originalPrice);
    return {
      ...deal,
      _dealPriceValue: Number.isFinite(dealPrice) && dealPrice > 0 ? dealPrice : null,
      _originalPriceValue: Number.isFinite(originalPrice) && originalPrice > 0 ? originalPrice : null,
    };
  });

  const grouped = new Map<string, typeof comparableOffers>();
  for (const offer of comparableOffers) {
    const key = getComparisonKey(offer);
    const existing = grouped.get(key);
    if (existing) {
      existing.push(offer);
    } else {
      grouped.set(key, [offer]);
    }
  }

  const comparisonItems = [...grouped.entries()]
    .map(([comparisonKey, offers]) => {
      const pricedOffers = offers
        .map((offer) => ({
          ...offer,
          // Compare by effective price per store:
          // prefer deal price when present, otherwise use original price.
          effectivePrice: offer._dealPriceValue ?? offer._originalPriceValue,
        }))
        .filter((offer) => offer.effectivePrice != null) as Array<(typeof offers)[number] & { effectivePrice: number }>;

      if (pricedOffers.length < 1) {
        return null;
      }

      const dedupByStore = new Map<string, (typeof pricedOffers)[number]>();
      for (const offer of pricedOffers) {
        const storeKey = String(offer.storeId);
        const existing = dedupByStore.get(storeKey);
        if (!existing || offer.effectivePrice < existing.effectivePrice) {
          dedupByStore.set(storeKey, offer);
        }
      }

      const sortedOffers = [...dedupByStore.values()].sort((a, b) => {
        if (a.effectivePrice !== b.effectivePrice) return a.effectivePrice - b.effectivePrice;
        return String(a.storeName).localeCompare(String(b.storeName));
      });

      if (sortedOffers.length < 1) {
        return null;
      }

      const bestOffer = sortedOffers[0];
      return {
        comparisonKey,
        productId: bestOffer.productId,
        productName: bestOffer.productName,
        brand: bestOffer.brand,
        category: bestOffer.category,
        productImage: bestOffer.productImage,
        bestOffer,
        offers: sortedOffers,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item != null)
    .sort((a, b) =>
      sortMode === "max_savings"
        ? (b.offers[b.offers.length - 1].effectivePrice - b.bestOffer.effectivePrice) -
        (a.offers[a.offers.length - 1].effectivePrice - a.bestOffer.effectivePrice)
        : a.bestOffer.effectivePrice - b.bestOffer.effectivePrice
    )
    .slice(0, Math.max(1, Math.min(maxComparisons ?? SMART_BASKET_LIMIT, 100)));

  const isShowcaseDealItem = (item: (typeof comparisonItems)[number]) => {
    const best = item.bestOffer as any;
    const source = String(best?.source || "").toLowerCase();
    if (source === "promo" || source === "deal" || source === "coupon") return true;
    const dealPrice = Number(best?.dealPrice);
    const originalPrice = Number(best?.originalPrice);
    if (Number.isFinite(dealPrice) && dealPrice > 0 && Number.isFinite(originalPrice) && originalPrice > dealPrice) {
      return true;
    }
    const maxPrice = item.offers.reduce((mx, o) => Math.max(mx, o.effectivePrice), item.bestOffer.effectivePrice);
    return maxPrice > item.bestOffer.effectivePrice;
  };

  const showcaseScore = (item: (typeof comparisonItems)[number]) => {
    let score = 0;
    if (item.offers.length > 1) score += 100;
    const maxPrice = item.offers.reduce((mx, o) => Math.max(mx, o.effectivePrice), item.bestOffer.effectivePrice);
    if (maxPrice > item.bestOffer.effectivePrice) score += 60;
    if ((item.bestOffer as any).source === "promo") score += 40;
    if ((item.bestOffer as any).source === "deal" || (item.bestOffer as any).source === "coupon") score += 20;
    return score;
  };

  const showcaseItemKeys = [...comparisonItems]
    .filter(isShowcaseDealItem)
    .sort((a, b) => showcaseScore(b) - showcaseScore(a) || a.bestOffer.effectivePrice - b.bestOffer.effectivePrice)
    .slice(0, SMART_BASKET_SHOWCASE_LIMIT)
    .map((item) => item.comparisonKey);

  const selected: IDealCard[] = comparisonItems.map((item) => item.bestOffer);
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

  const storeGroups = [...storeGroupsMap.values()];
  const estimatedSavings = roundCurrency(
    comparisonItems.reduce((sum, item) => {
      const best = item.bestOffer.effectivePrice;
      const max = item.offers.reduce((mx, offer) => Math.max(mx, offer.effectivePrice), best);
      return sum + Math.max(0, max - best);
    }, 0)
  );

  logger.info("[dealsHub/smart-basket] build result", {
    lat,
    lng,
    nearbyStoreCount: stores.length,
    mergedCandidateCount: mergedCandidates.length,
    groupedProductCount: grouped.size,
    comparisonItemCount: comparisonItems.length,
    multiStoreCount: comparisonItems.filter((item) => item.offers.length > 1).length,
    sample: comparisonItems.slice(0, 5).map((item) => ({
      key: item.comparisonKey,
      name: item.productName,
      stores: item.offers.length,
      price: item.bestOffer.effectivePrice,
    })),
  });

  return {
    basketItems: selected,
    estimatedSavings,
    storeGroups,
    comparisonItems,
    showcaseItemKeys,
  };
};

const smartBasket = async (req: Request): Promise<ISmartBasketResult> => {
  const user = (req as any).user;
  if (!user?._id) {
    throw new Exception("Authentication required", Exception.Type.AuthFailed);
  }
  const { lat, lng, radius, limit, excludeProductIds, query, categories, brands, productIds, storeIds, maxComparisons, sortMode } = req.body ?? {};
  if (typeof lat !== "number" || typeof lng !== "number") {
    throw new Exception("Latitude and longitude are required", Exception.Type.InvalidParam);
  }
  return buildSmartBasketResult(req, {
    lat,
    lng,
    radius: parseNumber(radius, DEFAULT_RADIUS, { min: 1000 }),
    limit: parseNumber(limit, DEFAULT_STORE_LIMIT, { min: 1, max: MAX_STORE_LIMIT }),
    excludeProductIds,
    query,
    categories,
    brands,
    productIds,
    storeIds,
    maxComparisons: parseNumber(maxComparisons, SMART_BASKET_LIMIT, { min: 1, max: 100 }),
    sortMode: sortMode === "max_savings" ? "max_savings" : "best_price",
  });
};

const smartBasketSearch = async (req: Request): Promise<ISmartBasketSearchResponse> => {
  const started = Date.now();
  const { lat, lng, maxComparisons, query, categories, brands } = req.body ?? {};
  const result = await smartBasket(req);
  logger.info("[dealsHub/smart-basket/search]", {
    lat,
    lng,
    maxComparisons,
    query: typeof query === "string" ? query : undefined,
    comparisonItemCount: result.comparisonItems?.length ?? 0,
    storeGroupCount: result.storeGroups?.length ?? 0,
    ms: Date.now() - started,
  });
  return {
    ...result,
    appliedFilters: {
      query: typeof query === "string" ? query : undefined,
      categories: Array.isArray(categories) ? categories : undefined,
      brands: Array.isArray(brands) ? brands : undefined,
    },
    totalComparableCount: result.comparisonItems?.length ?? 0,
  };
};

/** Client contract: `{ offers: [{ storeId, storeName, distanceKm, items: [{ productId, productName, productImage, bestPrice, savingsVsAverage }] }] }` */
const smartBasketNearby = async (req: Request) => {
  const { lat, lng, radius, radiusKm, limit, excludeProductIds } = req.body ?? {};
  if (typeof lat !== "number" || typeof lng !== "number") {
    throw new Exception("Latitude and longitude are required", Exception.Type.InvalidParam);
  }
  const radiusMeters =
    typeof radius === "number"
      ? radius
      : typeof radiusKm === "number"
        ? radiusKm * 1000
        : DEFAULT_RADIUS;
  (req as any).body = {
    ...((req.body as object) ?? {}),
    lat,
    lng,
    radius: radiusMeters,
    limit,
    excludeProductIds,
  };
  const result = await smartBasket(req);
  const offers = result.storeGroups.map((group) => ({
    storeId: String(group.storeId),
    storeName: group.storeName,
    distanceKm:
      typeof group.storeDistanceMeters === "number"
        ? group.storeDistanceMeters / 1000
        : undefined,
    items: group.items.map((item) => ({
      productId: String(item.productId),
      productName: item.productName,
      productImage: item.productImage,
      bestPrice: item.dealPrice ?? item.originalPrice ?? 0,
      savingsVsAverage: item.savingsAmount ?? undefined,
    })),
  }));
  return { offers };
};

const createSmartBasket = async (req: Request): Promise<ISavedSmartBasket> => {
  const user = (req as any).user;
  const SmartBasketModel = (req as any).models.smartBasket;
  if (!user?._id || !SmartBasketModel) {
    throw new Exception("Smart basket persistence unavailable", Exception.Type.InternalError);
  }
  const payload = req.body ?? {};
  const doc = await SmartBasketModel.create({
    userId: user._id,
    name: typeof payload.name === "string" && payload.name.trim() ? payload.name.trim() : "My Comparison",
    query: typeof payload.query === "string" ? payload.query.trim() : undefined,
    selectedComparisonKeys: Array.isArray(payload.selectedComparisonKeys) ? payload.selectedComparisonKeys.map(String) : [],
    comparisonItems: Array.isArray(payload.comparisonItems) ? payload.comparisonItems : [],
  });
  return doc.toObject();
};

const listSmartBaskets = async (req: Request): Promise<ISavedSmartBasket[]> => {
  const user = (req as any).user;
  const SmartBasketModel = (req as any).models.smartBasket;
  if (!user?._id || !SmartBasketModel) {
    throw new Exception("Smart basket persistence unavailable", Exception.Type.InternalError);
  }
  return SmartBasketModel.find({ userId: user._id }).sort({ updatedAt: -1 }).limit(30).lean();
};

const getSmartBasketById = async (req: Request): Promise<ISavedSmartBasket> => {
  const user = (req as any).user;
  const SmartBasketModel = (req as any).models.smartBasket;
  const doc = await SmartBasketModel.findOne({ _id: req.params.id, userId: user._id }).lean();
  if (!doc) throw new Exception("Saved basket not found", Exception.Type.NotFound);
  return doc;
};

const updateSmartBasketById = async (req: Request): Promise<ISavedSmartBasket> => {
  const user = (req as any).user;
  const SmartBasketModel = (req as any).models.smartBasket;
  const payload = req.body ?? {};
  const updates: Record<string, unknown> = {};
  if (typeof payload.name === "string") updates.name = payload.name.trim() || "My Comparison";
  if (typeof payload.query === "string") updates.query = payload.query.trim();
  if (Array.isArray(payload.selectedComparisonKeys)) updates.selectedComparisonKeys = payload.selectedComparisonKeys.map(String);
  if (Array.isArray(payload.comparisonItems)) updates.comparisonItems = payload.comparisonItems;
  const doc = await SmartBasketModel.findOneAndUpdate(
    { _id: req.params.id, userId: user._id },
    { $set: updates },
    { new: true }
  ).lean();
  if (!doc) throw new Exception("Saved basket not found", Exception.Type.NotFound);
  return doc;
};

const deleteSmartBasketById = async (req: Request): Promise<{ success: boolean }> => {
  const user = (req as any).user;
  const SmartBasketModel = (req as any).models.smartBasket;
  const result = await SmartBasketModel.deleteOne({ _id: req.params.id, userId: user._id });
  if (!result.deletedCount) throw new Exception("Saved basket not found", Exception.Type.NotFound);
  return { success: true };
};

export { resolveNearbyDeals };

router.post("/nearby-deals", json(nearbyDeals));
router.post("/personalized", json(personalized));
router.post("/smart-basket", json(smartBasket));
router.post("/smart-basket/nearby", json(smartBasketNearby));
router.post("/smart-basket/search", json(smartBasketSearch));
router.post("/smart-baskets", json(createSmartBasket));
router.get("/smart-baskets", json(listSmartBaskets));
router.get("/smart-baskets/:id", json(getSmartBasketById));
router.patch("/smart-baskets/:id", json(updateSmartBasketById));
router.delete("/smart-baskets/:id", json(deleteSmartBasketById));

export { router };
