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
  enrichCategoryForHome,
  enrichDealCardForHome,
  enrichStoreForHome,
  dealHasOfferBadge,
  filterStoresByCategoryId,
  filterStoresByHomeFilter,
  resolveRewardsTier,
} from "./helper/homeEnrichment";
import { promoProductService, activePromoMongoFilter } from "../../services/src/promoProductService";
import { resolveUserCoinBalances } from "../../services/src/userDisplayCoins";

const router = express.Router();

/** ponytail: in-process cache; resets on deploy — upgrade path: Redis */
let categoriesCache: { at: number; data: ICategory[] } | null = null;
const CATEGORIES_CACHE_MS = 5 * 60_000;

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

async function loadRewardsSummary(req: Request, opts?: { light?: boolean }) {
  const user = (req as any).user;
  const Notification = (req as any).models.notification;
  let unreadNotifications = 0;
  const light = opts?.light === true;

  if (user?._id) {
    if (!light) {
      await applyMonthlyTierBalanceTransfers(req, String(user._id));
    }
    const User = (req as any).models.user;
    const Purchase = (req as any).models.purchase;
    const u = await User.findById(user._id)
      .select("rewardsCashbackByTier promoCoins referralCoins coinsRedeemed coinsRedemptionPending")
      .lean();
    const r = (u as any)?.rewardsCashbackByTier || {};
    const bronze = Number(r.bronze) || 0;
    const silver = Number(r.silver) || 0;
    const gold = Number(r.gold) || 0;
    const totalCashback = Math.round((bronze + silver + gold) * 100) / 100;
    const promoCoins = Number((u as any)?.promoCoins) || 0;
    const referralCoins = Number((u as any)?.referralCoins) || 0;
    const coinBalances = resolveUserCoinBalances(u);
    // Locked decision: tier is derived from cashback only. Promo coins never
    // change bronze/silver/gold tier.
    const tier = resolveRewardsTier(bronze, silver, gold);
    // Visible coin badge = withdrawable coins (gross minus redeemed / pending).
    const displayPoints = coinBalances.displayCoins;

    if (Notification) {
      unreadNotifications = await Notification.countDocuments({
        userId: user._id,
        channel: "inapp",
        read: false,
      });
    }

    return {
      points: displayPoints,
      coins: displayPoints,
      tier,
      totalCashback,
      cashbackTotal: totalCashback,
      promoCoins,
      referralCoins,
      unreadNotifications,
      monthKey: utcMonthKey(new Date()),
      monthSpend: light
        ? 0
        : await sumCustomerRewardsMonthSpend(Purchase, String(user._id), utcMonthKey(new Date())),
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
  const now = Date.now();
  if (categoriesCache && now - categoriesCache.at < CATEGORIES_CACHE_MS) {
    return categoriesCache.data;
  }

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
  categoriesCache = { at: now, data: enriched };
  return enriched;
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

  const mapped = await Promise.all(
    campaigns
      .filter((c: any) => c.bannerConfig?.backgroundImage)
      .map(async (c: any) => {
        const cfg = c.bannerConfig || {};
        const imageUrl = await signDocumentUrl(cfg.backgroundImage);
        const link = cfg.bannerLink || cfg.buttonLink;
        return {
          id: String(c._id),
          imageUrl,
          link: typeof link === "string" && link.startsWith("http") ? link : undefined,
          title: cfg.title || c.name,
        };
      }),
  );
  return mapped;
}

const getHomeFeed = async (req: Request): Promise<IHomeFeedResponse> => {
  const startedAt = Date.now();
  const {
    lat,
    lng,
    radius = 15000,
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
    loadRewardsSummary(req, { light: true }),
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
  let promoTopDeals: any[] = [];

  const parsedStoreLimit = Number(storeLimit);
  const shouldFetchStores = Number.isFinite(parsedStoreLimit) && parsedStoreLimit > 0;
  const dealCap = Number(dealLimit) || 6;

  if (hasCoords) {
    const geoRadius = Number(radius) || 15000;
    const effectiveStoreLimit = shouldFetchStores
      ? Math.max(1, Math.round(parsedStoreLimit))
      : 0;

    const storesTask = shouldFetchStores
      ? (async () => {
          const prevBody = req.body;
          req.body = {
            lat,
            lng,
            radius,
            limit: effectiveStoreLimit,
            categoryIds: categoryIds || (categoryId ? [categoryId] : undefined),
            storeTypes,
            storeFilter,
          };
          let nextStores: any[] = [];
          try {
            nextStores = await getNearestStores(req);
            nextStores = nextStores.map((s: any) => enrichStoreForHome(s));
          } catch (e) {
            console.error("[home] getNearestStores failed:", e);
            nextStores = [];
          } finally {
            req.body = prevBody;
          }

          if (selectedCategory) {
            nextStores = filterStoresByCategoryId(
              nextStores,
              enrichCategoryForHome(selectedCategory as ICategory),
            );
          }
          if (storeFilter) {
            nextStores = filterStoresByHomeFilter(nextStores, storeFilter);
          }

          if (nextStores.length === 0) {
            try {
              nextStores = await pickRandomStoresForHome(req, Math.min(effectiveStoreLimit, 4));
            } catch (e) {
              console.error("[home] pickRandomStoresForHome failed:", e);
              nextStores = [];
            }
          }
          return nextStores;
        })()
      : Promise.resolve([]);

    const promosTask = promoProductService
      .listTopDeals(req, {
        lat,
        lng,
        radius: geoRadius,
        limit: dealCap,
      })
      .catch((e) => {
        console.error("[home] promoProductService.listTopDeals failed", e);
        return [];
      });

    const [storesRaw, promoResults] = await Promise.all([storesTask, promosTask]);
    stores = storesRaw;
    promoTopDeals = promoResults;

    if (promoTopDeals.length > 0) {
      topDeals = promoTopDeals.map((promo) => enrichDealCardForHome(promo, favoriteProductIds));
    } else {
      try {
        const dealsResponse = await resolveNearbyDeals(req, {
          lat,
          lng,
          radius: geoRadius,
          limit: Math.max(dealCap * 3, 20),
          sortBy: "savings",
        });
        topDeals = dealsResponse.deals
          .map((deal) => enrichDealCardForHome(deal, favoriteProductIds))
          .filter((deal) => dealHasOfferBadge(deal))
          .slice(0, dealCap);
      } catch (e) {
        console.error("[home] resolveNearbyDeals failed:", e);
        topDeals = [];
      }
    }
  } else {
    if (shouldFetchStores) {
      try {
        stores = await pickRandomStoresForHome(req, Math.min(Math.max(1, Math.round(parsedStoreLimit)), 4));
      } catch (e) {
        // eslint-disable-next-line no-console
        console.error("[home] pickRandomStoresForHome (no-coords) failed:", e);
        stores = [];
      }
    }
    topDeals = [];
    promoTopDeals = [];
  }

  const response: IHomeFeedResponse = {
    rewardsSummary: {
      points: rewardsSummary.points,
      coins: rewardsSummary.coins,
      tier: rewardsSummary.tier,
      totalCashback: rewardsSummary.totalCashback,
      unreadNotifications: rewardsSummary.unreadNotifications,
      promoCoins: rewardsSummary.promoCoins,
      referralCoins: rewardsSummary.referralCoins,
      cashbackTotal: rewardsSummary.cashbackTotal,
      monthKey: rewardsSummary.monthKey,
      monthSpend: rewardsSummary.monthSpend,
    },
    categories,
    banners,
    topDeals,
    promoTopDeals,
    stores,
    storeFilters: buildStoreFilters(stores),
  };

  const elapsedMs = Date.now() - startedAt;
  if (elapsedMs > 3000) {
    console.warn("[home/feed] slow response", {
      elapsedMs,
      storeCount: stores.length,
      dealCount: topDeals.length,
      promoCount: promoTopDeals.length,
    });
  }

  return response;
};

router.post("/feed", json(getHomeFeed));

const getRewardsSummary = async (req: Request) => {
  const rewardsSummary = await loadRewardsSummary(req);
  return { rewardsSummary };
};

router.get("/rewards-summary", json(getRewardsSummary));

export { router, getHomeFeed, loadRewardsSummary, getRewardsSummary };
