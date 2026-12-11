/**
 * `/home/*` endpoints — the single feed that drives the dashboard.
 */

import { MOCK_USER } from "../config";
import {
  MOCK_BANNERS,
  MOCK_CATEGORIES,
  MOCK_PRODUCTS,
  MOCK_PROMO_BY_PRODUCT_ID,
  MOCK_STORES,
  MOCK_STORE_FILTERS,
  type MockProduct,
  type MockStore,
} from "../data/catalog";
import { ok, type MockHandler, type MockRequest } from "../router";

type DealCard = {
  productId: string;
  productName: string;
  productImage?: string;
  brand?: string;
  category?: string;
  storeId: string;
  storeName: string;
  storeImage?: string;
  storeAddress?: string;
  storeDistanceText?: string;
  storeDistanceMeters?: number;
  originalPrice?: number | null;
  dealPrice?: number | null;
  savingsPercent?: number | null;
  savingsAmount?: number | null;
  dealDescription?: string;
  isStreakPartner?: boolean;
  kind?: "deal" | "coupon" | "streak" | "campaign" | "promo";
  isPromo?: boolean;
  promoProductId?: string;
  badgeLabel?: string;
  couponType?: string;
  couponValue?: number;
  isFavorited?: boolean;
};

/** Build a deal card for a product, using a rotating store as the seller. */
export function buildDealCard(product: MockProduct, index: number): DealCard {
  const store = MOCK_STORES[index % MOCK_STORES.length] as MockStore;
  const promo = MOCK_PROMO_BY_PRODUCT_ID[product._id];
  const original = Number((product.price ?? 2) * 1.35);
  const deal = Number(product.price ?? 2);
  const savingsPercent = Math.round(((original - deal) / original) * 100);

  return {
    productId: product._id,
    productName: product.name,
    productImage: product.images?.[0],
    brand: product.brand,
    category: product.category,
    storeId: store._id,
    storeName: store.name,
    storeImage: store.photos?.[0],
    storeAddress: store.location?.address,
    storeDistanceText: store._distanceText,
    storeDistanceMeters: store._distanceMeters,
    originalPrice: Number(original.toFixed(2)),
    dealPrice: Number(deal.toFixed(2)),
    savingsPercent,
    savingsAmount: Number((original - deal).toFixed(2)),
    dealDescription: `${savingsPercent}% off ${product.name} at ${store.name}`,
    isStreakPartner: !!store.isStreakPartner,
    kind: promo ? "promo" : "deal",
    isPromo: !!promo,
    promoProductId: promo?.promoProductId,
    badgeLabel: promo?.badgeLabel,
    isFavorited: index % 5 === 0,
  };
}

/** Deals used by the home carousel and the Top Deals list. */
export const MOCK_DEAL_CARDS: DealCard[] = MOCK_PRODUCTS.map(buildDealCard);

/** Only the promo ones — the home carousel prefers these. */
export const MOCK_PROMO_DEAL_CARDS: DealCard[] = MOCK_DEAL_CARDS.filter((card) => card.isPromo);

function rewardsSummary() {
  const promoCoins = MOCK_USER.promoCoins ?? 0;
  const referralCoins = MOCK_USER.referralCoins ?? 0;
  const cashback =
    (MOCK_USER.rewardsCashbackByTier?.bronze ?? 0) +
    (MOCK_USER.rewardsCashbackByTier?.silver ?? 0) +
    (MOCK_USER.rewardsCashbackByTier?.gold ?? 0);

  return {
    points: Math.round(promoCoins + referralCoins + cashback * 10),
    coins: Math.round(promoCoins + referralCoins + cashback * 10),
    tier: "silver" as const,
    totalCashback: Number(cashback.toFixed(2)),
    cashbackTotal: Number(cashback.toFixed(2)),
    unreadNotifications: 3,
    promoCoins,
    referralCoins,
    monthKey: "2026-12",
    monthSpend: 184.5,
  };
}

/** Distinct store chips actually present in the feed. */
function storeFiltersFor(stores: MockStore[]) {
  const present = new Set(stores.map((store) => store.storeType));
  return MOCK_STORE_FILTERS.filter(
    (filter) => filter.key === "all" || present.has(filter.key as never),
  );
}

export const mockHomeHandlers: MockHandler[] = [
  // POST /home/feed
  (request: MockRequest) => {
    if (request.method !== "post" || request.path !== "home/feed") return null;

    const body = (request.body ?? {}) as {
      storeFilter?: string;
      categoryId?: string;
      categoryIds?: string[];
      storeTypes?: string[];
      dealLimit?: number;
      storeLimit?: number;
    };

    const activeFilter = body.storeFilter ?? body.storeTypes?.[0];
    const filteredStores =
      activeFilter && activeFilter !== "all"
        ? MOCK_STORES.filter((store) => store.storeType === activeFilter)
        : MOCK_STORES;

    const stores = filteredStores.slice(0, body.storeLimit ?? 10);
    const dealLimit = body.dealLimit ?? 8;

    return ok({
      rewardsSummary: rewardsSummary(),
      categories: MOCK_CATEGORIES,
      banners: MOCK_BANNERS,
      topDeals: MOCK_DEAL_CARDS.slice(0, dealLimit),
      promoTopDeals: MOCK_PROMO_DEAL_CARDS.slice(0, Math.min(6, dealLimit)),
      stores,
      storeFilters: storeFiltersFor(filteredStores),
    });
  },

  // GET /home/rewards-summary
  (request: MockRequest) => {
    if (request.method !== "get" || request.path !== "home/rewards-summary") return null;
    return ok({ rewardsSummary: rewardsSummary() });
  },
];
