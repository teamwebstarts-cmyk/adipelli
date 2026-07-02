import { Connection, Types } from "mongoose";
import type { Request } from "express";
import {
  IPromoProduct,
  IPromoProductClaim,
  PROMO_STATUSES,
  type PromoStatus,
} from "@adipeli/shared-types/src/promoProduct";
import type { IPromoDealCard } from "@adipeli/shared-types/src/dealsHubPromo";
import { StoreStatus } from "@adipeli/shared-types/src/store";

type PromoModel = {
  findById(id: any): any;
  findOne(filter: any): any;
  find(filter: any): any;
};

type ClaimModel = {
  findOne(filter: any): any;
  find(filter: any): any;
};

type ProductModel = {
  findById(id: any): any;
  find(filter: any): any;
};

type StoreModel = {
  find(filter: any): any;
  findById(id: any): any;
};

type InventoryModel = {
  find(filter: any): any;
};

type StoreProductConfigModel = {
  findOne(filter: any): any;
  find(filter: any): any;
};

function readModels(req: Request) {
  const models = (req as any).models;
  if (!models) throw new Error("Models not attached to request — db not ready");
  return {
    promoProduct: models.promoProduct as PromoModel,
    product: models.product as ProductModel,
    store: models.store as StoreModel,
    inventory: models.inventory as InventoryModel,
    storeProductConfig: models.storeProductConfig as StoreProductConfigModel,
    promoProductClaim: models.promoProductClaim as ClaimModel,
  };
}

/** Convert miles to a human-friendly "X mi" string. */
function formatMiles(meters: number | null | undefined): string | undefined {
  if (meters == null || !Number.isFinite(meters)) return undefined;
  const miles = meters / 1609.344;
  if (miles < 0.1) return `${Math.round(meters)} m`;
  return `${miles.toFixed(1)} mi`;
}

function toObjectId(v: string | Types.ObjectId | undefined): Types.ObjectId | undefined {
  if (!v) return undefined;
  if (v instanceof Types.ObjectId) return v;
  if (Types.ObjectId.isValid(String(v))) return new Types.ObjectId(String(v));
  return undefined;
}

/** Mongo filter: status active and within startsAt/endsAt window. */
export function activePromoMongoFilter(now = new Date()) {
  return {
    status: "active" as const,
    $and: [
      {
        $or: [
          { startsAt: { $exists: false } },
          { startsAt: null },
          { startsAt: { $lte: now } },
        ],
      },
      {
        $or: [
          { endsAt: { $exists: false } },
          { endsAt: null },
          { endsAt: { $gte: now } },
        ],
      },
    ],
  };
}

/**
 * Replace junk-looking store names with a neutral placeholder so the
 * frontend never has to render "Nh", "Nhh", "pepos11159@dyleris.com",
 * or other artifacts of the cart-sync `Store` collection not enforcing
 * a name validator. Used as a belt-and-braces guard alongside the
 * upstream store-status and verified filters.
 */
export function sanitizeStoreName(raw: string | undefined | null): string {
  const s = String(raw ?? "").trim();
  if (!s) return "Local store";
  if (/@.+\..+/.test(s)) return "Local store";
  const alpha = s.replace(/[^A-Za-z]/g, "");
  if (alpha.length < 2) return "Local store";
  return s;
}

export interface TopDealsParams {
  lat?: number;
  lng?: number;
  radius?: number;
  limit?: number;
}

/**
 * Geofilter active promos by nearest store and enrich with the user's
 * per-promo claim progress. Used by both the Finder home and the
 * Finder TopDealsList page.
 *
 * Note: we do not require coordinates. If `lat`/`lng` are missing we
 * return active promos sorted by `coinReward * maxClaims` desc — still
 * useful when the app doesn't have GPS.
 *
 * Visibility rule (v2): when a `nearestStoreIds` set is computed from
 * the user's coordinates, only stores that have a `StoreProductConfig`
 * row for `(storeId, productId)` are eligible to surface the promo.
 * If NEITHER nearby store has a config row, the promo is still emitted
 * as a "normal" product card (no promo overlay) — the home/feed
 * pipeline already supports a fallback to non-promo deals when
 * `promoTopDeals` is empty.
 */
export async function listTopDeals(req: Request, params: TopDealsParams = {}): Promise<IPromoDealCard[]> {
  const { promoProduct, product, store, inventory, storeProductConfig, promoProductClaim } = readModels(req);
  const user = (req as any).user;
  const userId = user?._id ? String(user._id) : undefined;
  const limit = Math.min(Math.max(Number(params.limit) || 12, 1), 50);

  const promos = await promoProduct.find(activePromoMongoFilter()).lean();
  if (!promos.length) return [];

  // Pull linked products in one shot.
  const productIds = promos.map((p: any) => p.productId);
  const products: any[] = await product.find({ _id: { $in: productIds } }).lean();
  const productById = new Map<string, any>(products.map((p: any) => [String(p._id), p]));

  // Pull user claims in one shot.
  const userClaimsMap = new Map<string, any>();
  if (userId) {
    const promoIds = promos.map((p: any) => p._id);
    const claims = await promoProductClaim
      .find({ userId: new Types.ObjectId(userId), promoProductId: { $in: promoIds } })
      .lean();
    for (const c of claims) userClaimsMap.set(String(c.promoProductId), c);
  }

  // Optional geo filter: find stores near (lat, lng). We deliberately
  // use a coarse radius (default 100 km) to avoid empty results.
  let nearestStoreIds: Set<string> | null = null;
  let storeById: Map<string, any> = new Map();
  if (typeof params.lat === "number" && typeof params.lng === "number") {
    const radius = Number(params.radius) || 100_000;
    const stores: any[] = await store
      .find({
        "location.geo": {
          $near: {
            $geometry: { type: "Point", coordinates: [params.lng, params.lat] },
            $maxDistance: radius,
          },
        },
      })
      .limit(200)
      .lean();
    storeById = new Map<string, any>(stores.map((s: any) => [String(s._id), s]));
    nearestStoreIds = new Set<string>(stores.map((s: any) => String(s._id)));
  }

  // Pre-fetch the visibility rows: which (storeId, productId) pairs are
  // "turned on" by their store? We only need to do this once for the
  // intersection of nearby stores × promo productIds.
  let storeProductConfigMap: Map<string, Set<string>> = new Map();
  const prefetchedConfigsMap = new Map<string, any>();
  if (nearestStoreIds && nearestStoreIds.size > 0) {
    const storeIdsArr = Array.from(nearestStoreIds);
    const configs: any[] = await storeProductConfig
      .find({ storeId: { $in: storeIdsArr }, productId: { $in: productIds } })
      .lean();
    // productId -> set of storeIds that have it turned on
    for (const cfg of configs) {
      const pid = String(cfg.productId);
      const sid = String(cfg.storeId);
      if (!storeProductConfigMap.has(pid)) storeProductConfigMap.set(pid, new Set());
      storeProductConfigMap.get(pid)!.add(sid);
      prefetchedConfigsMap.set(`${pid}_${sid}`, cfg);
    }
  }

  const cards: IPromoDealCard[] = [];
  for (const promo of promos as any[]) {
    const prod: any = productById.get(String(promo.productId));
    if (!prod) continue;

    // Pick a "best" store. For v1, use the first store that has the product
    // in inventory and is in the geo radius (if any). This is intentionally
    // cheap; the existing top-deals pipeline does the heavy lifting.
    let chosenStore: any = null;
    if (nearestStoreIds) {
      const inventoryStoreIds = [...nearestStoreIds];
      if (inventoryStoreIds.length > 0) {
        const inv: any[] = await inventory
          .find({ "products.productId": promo.productId, storeId: { $in: inventoryStoreIds } })
          .limit(1)
          .lean();
        if (inv[0]) {
          const candidate = storeById.get(String((inv[0] as any).storeId)) ?? null;
          // Only adopt the candidate if it is an active, verified store.
          // Dead / unverified / draft stores used to surface here and
          // leak junk names like "Nh" or "pepos11159@dyleris.com".
          if (candidate && candidate.status === StoreStatus.ACTIVE && candidate.verified === true) {
            chosenStore = candidate;
          }
        }
      }
    }
    // No geo-restricted store → fall back to a verified, active store
    // anywhere in the catalog. We deliberately do NOT pick a random
    // store, because that surfaced cards with junk store names for
    // users without coordinates. If no such store stocks the product,
    // we drop the promo entirely.
    if (!chosenStore) {
      const inv: any[] = await inventory
        .find({ "products.productId": promo.productId })
        .limit(50)
        .lean();
      const candidateIds = inv
        .map((row: any) => String(row.storeId))
        .filter((id: string) => Types.ObjectId.isValid(id))
        .map((id: string) => new Types.ObjectId(id));
      if (candidateIds.length > 0) {
        const candidates: any[] = await store
          .find({
            _id: { $in: candidateIds },
            status: StoreStatus.ACTIVE,
            verified: true,
          })
          .sort({ "rating.avg": -1, updatedAt: -1 })
          .limit(1)
          .lean();
        chosenStore = candidates[0] ?? null;
      }
    }

    // Visibility rule: a promo only surfaces a deal card at a store when
    // there is a StoreProductConfig row for (storeId, productId). If
    // multiple stores are nearby, emit a card per eligible store so the
    // Finder home shows the same promo at every store that "turned it on".
    if (nearestStoreIds) {
      const eligibleStoreIds: string[] = storeProductConfigMap.get(String(promo.productId))
        ? Array.from(storeProductConfigMap.get(String(promo.productId))!).filter((sid) => nearestStoreIds!.has(sid))
        : [];
      if (eligibleStoreIds.length === 0) {
        // No nearby store has turned the deal on — fall through to the
        // "chosen store" path (which may be a non-promoted variant).
        if (!chosenStore) continue;
      } else {
        for (const sid of eligibleStoreIds) {
          const s = storeById.get(sid);
          if (!s) continue;
          const card = await buildPromoCard({
            promo,
            prod,
            store: s,
            storeProductConfig,
            userClaimsMap,
            userId,
            prefetchedConfig: prefetchedConfigsMap.get(`${String(promo.productId)}_${sid}`) ?? null,
          });
          cards.push(card);
        }
        continue;
      }
    }

    // No geo / no eligible nearby store with a config row → use the
    // best available chosenStore (which may be a non-promo variant).
    if (!chosenStore) continue;
    const card = await buildPromoCard({
      promo,
      prod,
      store: chosenStore,
      storeProductConfig,
      userClaimsMap,
      userId,
      prefetchedConfig: prefetchedConfigsMap.get(`${String(promo.productId)}_${String(chosenStore._id)}`) ?? null,
    });
    cards.push(card);
  }

  // Sort by remaining claims desc, then by totalProgressPercent desc.
  cards.sort((a, b) => {
    if (b.remainingClaims !== a.remainingClaims) return b.remainingClaims - a.remainingClaims;
    return b.totalProgressPercent - a.totalProgressPercent;
  });

  return cards.slice(0, limit);
}

async function buildPromoCard(args: {
  promo: any;
  prod: any;
  store: any;
  storeProductConfig: StoreProductConfigModel;
  userClaimsMap: Map<string, any>;
  userId?: string;
  prefetchedConfig?: any;
}): Promise<IPromoDealCard> {
  const { promo, prod, store, storeProductConfig, userClaimsMap, prefetchedConfig } = args;
  let originalPrice: number | null = null;
  let dealPrice: number | null = null;
  const spc: any = prefetchedConfig !== undefined
    ? prefetchedConfig
    : await storeProductConfig.findOne({ productId: promo.productId, storeId: store._id }).lean();
  if (spc) {
    if (typeof spc.price === "number") originalPrice = spc.price;
    if (typeof spc.dealPrice === "number") dealPrice = spc.dealPrice;
  }
  if (originalPrice == null && typeof prod.price === "number") originalPrice = prod.price;

  const claim = userClaimsMap.get(String(promo._id));
  const userClaimsUsed = Number(claim?.claimsUsed ?? 0);
  const currentSpend = Number(claim?.currentSpend ?? 0);
  const remainingClaims = Math.max(0, Number(promo.maxClaims) - userClaimsUsed);
  const totalProgressPercent =
    promo.spendThreshold > 0
      ? Math.min(100, Math.round((currentSpend / Number(promo.spendThreshold)) * 100))
      : 0;

  return {
    kind: "promo",
    isPromo: true,
    promoProductId: String(promo._id),
    productId: String(promo.productId),
    productName: prod.name,
    productImage: promo.heroImage ?? (Array.isArray(prod.images) && prod.images[0]) ?? prod.image,
    brand: prod.brand,
    category: prod.category,
    storeId: String(store._id),
    storeName: sanitizeStoreName(store.name),
    storeImage: store.image ?? store.storeImage,
    storeAddress: store.address?.street ?? store.address?.full,
    storeDistanceMeters: store._distanceMeters,
    storeDistanceText: formatMiles(store._distanceMeters),
    originalPrice,
    dealPrice,
    savingsPercent: originalPrice && dealPrice && originalPrice > 0
      ? Math.max(0, Math.round(((originalPrice - dealPrice) / originalPrice) * 100))
      : null,
    savingsAmount: originalPrice && dealPrice ? Math.max(0, originalPrice - dealPrice) : null,
    dealDescription: `Earn ${promo.coinReward} coins per $${promo.spendThreshold} spent.`,
    productDescription: prod.description,
    personalizedReason: `Earn ${promo.coinReward} coins per $${promo.spendThreshold} spent`,
    source: "promo",
    badgeLabel: `Spend $${promo.spendThreshold}`,
    rewardPoints: Math.max(0, Number(promo.coinReward) * Math.max(0, Number(promo.maxClaims) - userClaimsUsed)),
    minSpend: Number(promo.spendThreshold),
    coinReward: Number(promo.coinReward),
    maxClaims: Number(promo.maxClaims),
    spendThreshold: Number(promo.spendThreshold),
    remainingClaims,
    userClaimsUsed,
    userSpendCurrentClaim: currentSpend,
    totalProgressPercent,
    // `conditions` is deprecated on the wire shape; new clients should
    // read `notes` instead. Keep the field but always empty so old
    // consumers don't accidentally render structured conditions.
    conditions: [],
    endsAt: promo.endsAt ? new Date(promo.endsAt).toISOString() : undefined,
    aliasMap: Array.isArray(promo.aliasMap) ? promo.aliasMap : [],
  };
}

export async function getPromoById(req: Request, id: string) {
  const { promoProduct, product, promoProductClaim } = readModels(req);
  if (!Types.ObjectId.isValid(id)) return null;
  const promo = await promoProduct.findById(id).lean();
  if (!promo) return null;
  const prod = await product.findById((promo as any).productId).lean();
  const user = (req as any).user;
  let claim: any = null;
  if (user?._id) {
    claim = await promoProductClaim
      .findOne({ userId: new Types.ObjectId(String(user._id)), promoProductId: promo._id })
      .lean();
  }
  return {
    promo,
    product: prod,
    claim,
    userClaimsUsed: Number(claim?.claimsUsed ?? 0),
    userSpendCurrentClaim: Number(claim?.currentSpend ?? 0),
  };
}

export async function getPromoByProductId(req: Request, productId: string) {
  const { promoProduct } = readModels(req);
  if (!Types.ObjectId.isValid(productId)) return null;
  const promo = await promoProduct
    .findOne({ productId: new Types.ObjectId(productId), ...activePromoMongoFilter() })
    .lean();
  return promo ?? null;
}

export async function getMyProgress(req: Request, promoId: string) {
  const { promoProductClaim, promoProduct } = readModels(req);
  const user = (req as any).user;
  if (!user?._id) return null;
  if (!Types.ObjectId.isValid(promoId)) return null;
  const promo = await promoProduct.findById(promoId).lean();
  if (!promo) return null;
  const claim = await promoProductClaim
    .findOne({ userId: new Types.ObjectId(String(user._id)), promoProductId: promo._id })
    .lean();
  const claimsUsed = Number(claim?.claimsUsed ?? 0);
  const maxClaims = Number(promo.maxClaims);
  const spendThreshold = Number(promo.spendThreshold);
  const coinReward = Number(promo.coinReward);
  const currentSpend = Number(claim?.currentSpend ?? 0);
  const isComplete = claimsUsed >= maxClaims;
  const totalEarned = claimsUsed * coinReward;
  const cyclesRemaining = Math.max(0, maxClaims - claimsUsed);
  return {
    promoProductId: String(promo._id),
    claimsUsed,
    maxClaims,
    currentSpend,
    spendThreshold,
    coinReward,
    totalEarned,
    cyclesRemaining,
    isComplete,
    totalProgressPercent:
      spendThreshold > 0
        ? Math.min(100, Math.round((currentSpend / spendThreshold) * 100))
        : 0,
    conditions: [],
  };
}

export const promoProductService = {
  listTopDeals,
  getPromoById,
  getPromoByProductId,
  getMyProgress,
  toObjectId,
};
