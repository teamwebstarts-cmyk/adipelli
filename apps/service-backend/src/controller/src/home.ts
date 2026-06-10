import express, { Request } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import type { ICategory } from "@adipeli/shared-types/src/category";
import type { IHomeFeedResponse } from "@adipeli/shared-types/src/home";
import { bucket, bucketName } from "../../config/storage";
import { getNearestStores } from "./store";
import { resolveNearbyDeals } from "./dealsHub";
import {
  applyMonthlyTierBalanceTransfers,
  sumCustomerRewardsMonthSpend,
  utcMonthKey,
} from "../../utils/src/customerRewardsTier";
import {
  buildStoreFilters,
  computeDisplayPoints,
  enrichCategoryForHome,
  enrichDealCardForHome,
  enrichStoreForHome,
  dealHasOfferBadge,
  filterStoresByCategoryId,
  filterStoresByHomeFilter,
  resolveRewardsTier,
} from "./helper/homeEnrichment";

const router = express.Router();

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

async function getFavoriteProductIds(req: Request, userId?: string): Promise<Set<string>> {
  if (!userId) return new Set();
  const ProductFavorite = (req as any).models?.productFavorite;
  if (!ProductFavorite) return new Set();
  const rows = await ProductFavorite.find({ user: userId }).select("productId").lean();
  return new Set(rows.map((r: { productId: string }) => String(r.productId)));
}

async function loadRewardsSummary(req: Request) {
  const user = (req as any).user;
  const Notification = (req as any).models.notification;
  let unreadNotifications = 0;

  if (user?._id) {
    await applyMonthlyTierBalanceTransfers(req, String(user._id));
    const User = (req as any).models.user;
    const Purchase = (req as any).models.purchase;
    const u = await User.findById(user._id).select("rewardsCashbackByTier").lean();
    const r = (u as any)?.rewardsCashbackByTier || {};
    const bronze = Number(r.bronze) || 0;
    const silver = Number(r.silver) || 0;
    const gold = Number(r.gold) || 0;
    const totalCashback = Math.round((bronze + silver + gold) * 100) / 100;
    const points = computeDisplayPoints(bronze, silver, gold, totalCashback);
    const tier = resolveRewardsTier(bronze, silver, gold);

    if (Notification) {
      unreadNotifications = await Notification.countDocuments({
        userId: user._id,
        channel: "inapp",
        read: false,
      });
    }

    return {
      points,
      coins: points,
      tier,
      totalCashback,
      unreadNotifications,
      monthKey: utcMonthKey(new Date()),
      monthSpend: await sumCustomerRewardsMonthSpend(Purchase, String(user._id), utcMonthKey(new Date())),
    };
  }

  return {
    points: 0,
    coins: 0,
    tier: "bronze" as const,
    totalCashback: 0,
    unreadNotifications: 0,
  };
}

async function loadStoreCategories(req: Request): Promise<ICategory[]> {
  const Category = (req as any).models.category;
  const rows = await Category.find({
    type: { $in: ["store", "products"] },
  })
    .sort({ sortOrder: 1, name: 1 })
    .lean();

  const enriched = await Promise.all(
    rows.map(async (cat: ICategory) => {
      const base = enrichCategoryForHome(cat);
      return {
        ...base,
        icon: base.icon ? await signDocumentUrl(base.icon) : base.icon,
        heroImageUrl: base.heroImageUrl ? await signDocumentUrl(base.heroImageUrl) : base.heroImageUrl,
      };
    })
  );
  return enriched;
}

async function pickRandomProductsForHome(req: Request, limit: number) {
  const Product = (req as any).models?.product;
  if (!Product) return [];

  const pool = await Product.find({ name: { $exists: true, $ne: "" } })
    .select("name category brand images price description")
    .limit(Math.max(Number(limit) * 25, 50))
    .lean();

  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled.slice(0, limit).map((product: any) => ({
    productId: String(product._id),
    productName: product.name || "Product",
    productImage: Array.isArray(product.images) && product.images.length ? product.images[0] : undefined,
    brand: product.brand,
    category: product.category,
    storeId: "",
    storeName: "",
    originalPrice: product.price ?? null,
    dealPrice: null,
    savingsPercent: null,
    savingsAmount: null,
    source: "deal" as const,
  }));
}

async function pickRandomStoresForHome(req: Request, limit: number) {
  const Store = (req as any).models?.store;
  if (!Store) return [];

  const pool = await Store.find({ verified: true, status: "active" })
    .limit(Math.max(limit * 12, 48))
    .lean();

  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled.slice(0, limit).map((s: any) => enrichStoreForHome(s));
}

async function loadHomeBanners(req: Request) {
  const AdCampaign = (req as any).models.adCampaign;
  const now = new Date();
  const campaigns = await AdCampaign.find({
    status: "running",
    $or: [
      { startAt: { $lte: now }, endAt: { $gte: now } },
      { startAt: { $lte: now }, endAt: null },
      { startAt: null, endAt: { $gte: now } },
      { startAt: null, endAt: null },
    ],
    "target.audience": { $in: ["customers", "both"] },
  })
    .sort({ updatedAt: -1 })
    .limit(12)
    .lean();

  const mapped = [];
  for (const c of campaigns) {
    const cfg = c.bannerConfig || {};
    if (!cfg.backgroundImage) continue;
    const imageUrl = await signDocumentUrl(cfg.backgroundImage);
    const link = cfg.bannerLink || cfg.buttonLink;
    mapped.push({
      id: String(c._id),
      imageUrl,
      link: typeof link === "string" && link.startsWith("http") ? link : undefined,
      title: cfg.title || c.name,
    });
  }
  return mapped;
}

const getHomeFeed = async (req: Request): Promise<IHomeFeedResponse> => {
  const {
    lat,
    lng,
    radius = 100000,
    storeLimit = 20,
    dealLimit = 6,
    storeFilter,
    categoryId,
    categoryIds,
    storeTypes,
  } = req.body ?? {};

  const hasCoords = typeof lat === "number" && typeof lng === "number";

  const user = (req as any).user;
  const userId = user?._id ? String(user._id) : undefined;
  const Category = (req as any).models.category;

  const [rewardsSummary, categories, banners, favoriteProductIds] = await Promise.all([
    loadRewardsSummary(req),
    loadStoreCategories(req),
    loadHomeBanners(req),
    getFavoriteProductIds(req, userId),
  ]);

  const selectedCategory = categoryId
    ? categories.find((c) => String(c._id) === String(categoryId)) ||
    (await Category.findById(categoryId).lean())
    : null;

  let stores: any[] = [];
  let topDeals: ReturnType<typeof enrichDealCardForHome>[] = [];

  if (hasCoords) {
    const prevBody = req.body;
    req.body = {
      lat,
      lng,
      radius,
      limit: storeLimit,
      categoryIds: categoryIds || (categoryId ? [categoryId] : undefined),
      storeTypes,
      storeFilter,
    };
    try {
      stores = await getNearestStores(req);
      stores = stores.map((s: any) => enrichStoreForHome(s));
    } finally {
      req.body = prevBody;
    }

    if (selectedCategory) {
      stores = filterStoresByCategoryId(stores, enrichCategoryForHome(selectedCategory as ICategory));
    }
    if (storeFilter) {
      stores = filterStoresByHomeFilter(stores, storeFilter);
    }

    if (stores.length === 0) {
      stores = await pickRandomStoresForHome(req, Math.min(Number(storeLimit) || 4, 4));
    }

    const dealsResponse = await resolveNearbyDeals(req, {
      lat,
      lng,
      radius: Math.min(Number(radius), 25000),
      limit: 10,
      sortBy: "savings",
    });

    const rawDeals =
      dealsResponse.deals.length > 0
        ? dealsResponse.deals
        : [...(dealsResponse.fallbackCoupons || []), ...(dealsResponse.coupons || [])];

    const enrichedDeals = rawDeals.map((deal) => enrichDealCardForHome(deal, favoriteProductIds));
    const dealsWithOffers = enrichedDeals.filter((deal) => dealHasOfferBadge(deal));
    const dealCap = Number(dealLimit) || 6;

    if (dealsWithOffers.length > 0) {
      topDeals = dealsWithOffers.slice(0, dealCap);
    } else {
      const randomProducts = await pickRandomProductsForHome(req, dealCap);
      topDeals = randomProducts.map((deal) => enrichDealCardForHome(deal, favoriteProductIds));
    }
  } else {
    stores = await pickRandomStoresForHome(req, Math.min(Number(storeLimit) || 4, 4));
    const dealCap = Number(dealLimit) || 6;
    const randomProducts = await pickRandomProductsForHome(req, dealCap);
    topDeals = randomProducts.map((deal) => enrichDealCardForHome(deal, favoriteProductIds));
  }

  return {
    rewardsSummary: {
      points: rewardsSummary.points,
      coins: rewardsSummary.coins,
      tier: rewardsSummary.tier,
      totalCashback: rewardsSummary.totalCashback,
      unreadNotifications: rewardsSummary.unreadNotifications,
    },
    categories,
    banners,
    topDeals,
    stores,
    storeFilters: buildStoreFilters(stores),
  };
};

router.post("/feed", json(getHomeFeed));

export { router, getHomeFeed };
