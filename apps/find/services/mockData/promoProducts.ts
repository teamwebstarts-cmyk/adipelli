/**
 * Mock promo products — 30+ entries for the top deals carousel.
 * Each entry maps the `IPromoDealCard` shape consumed by the
 * `TopDealsListScreen` and the home Top Deals carousel.
 */

import { MOCK_PRODUCTS } from "./products";
import { MOCK_STORES, withDistance } from "./stores";
import { daysAgo, daysFromNow, newId, randInt } from "./helpers";

export interface MockPromoProduct {
  _id: string;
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
  cashbackRate?: number;
  cashbackTier?: "bronze" | "silver" | "gold";
  source?: "promo" | "deal" | "coupon" | "streak" | "campaign";
  kind?: "promo" | "deal" | "coupon" | "streak" | "campaign";
  isPromo: boolean;
  promoProductId: string;
  coinReward: number;
  maxClaims: number;
  spendThreshold: number;
  remainingClaims: number;
  userClaimsUsed: number;
  userSpendCurrentClaim: number;
  totalProgressPercent: number;
  conditions: any[];
  endsAt?: string;
  aliasMap: string[];
  badgeLabel?: string;
  rewardPoints?: number;
  isFavorited?: boolean;
  minSpend?: number | null;
}

export const MOCK_PROMO_PRODUCTS: MockPromoProduct[] = MOCK_PRODUCTS.map((p, i) => {
  const store = MOCK_STORES[i % MOCK_STORES.length];
  const enriched = withDistance(store, 37.7749, -122.4194);
  const spendThreshold = [5, 10, 15, 20, 25][i % 5];
  const coinReward = [50, 75, 100, 150, 200, 250][i % 6];
  const userClaimsUsed = i % 4;
  const maxClaims = 5;
  const remainingClaims = Math.max(0, maxClaims - userClaimsUsed);
  const userSpendCurrentClaim = (i % 5) * spendThreshold;
  const totalProgressPercent = Math.min(100, Math.round((userSpendCurrentClaim / spendThreshold) * 100));
  return {
    _id: p._id,
    productId: p._id,
    productName: p.name,
    productImage: p.image,
    brand: p.brand,
    category: p.category,
    storeId: store._id,
    storeName: store.name,
    storeImage: store.photos?.[0],
    storeAddress: store.location.address,
    storeDistanceText: enriched.__distanceText,
    storeDistanceMeters: enriched.__distanceMeters,
    originalPrice: p.discount?.originalPrice ?? p.price,
    dealPrice: p.price,
    savingsPercent: p.discount?.percent ?? 15,
    savingsAmount: p.discount ? +(((p.discount.originalPrice ?? p.price) - p.price)).toFixed(2) : +(p.price * 0.15).toFixed(2),
    dealDescription: `Earn ${coinReward} coins on every $${spendThreshold} spent on ${p.name}.`,
    isStreakPartner: store.isStreakPartner,
    cashbackRate: 0.02,
    cashbackTier: "bronze",
    source: "promo",
    kind: "promo",
    isPromo: true,
    promoProductId: newId("promo_"),
    coinReward,
    maxClaims,
    spendThreshold,
    remainingClaims,
    userClaimsUsed,
    userSpendCurrentClaim,
    totalProgressPercent,
    conditions: [],
    endsAt: daysFromNow(30 + (i % 14)),
    aliasMap: [p.name.toLowerCase(), p.brand?.toLowerCase() ?? ""].filter(Boolean),
    badgeLabel: `Spend $${spendThreshold}`,
    rewardPoints: coinReward,
    isFavorited: i % 3 === 0,
    minSpend: spendThreshold,
    // `isActivePromo` (used by the Top Deals Detail gate) returns
    // `false` when `status !== 'active'`, so without this explicit
    // field the empty-state ("No active promo") is always rendered.
    // Add `status: "active"` for the vast majority of products and a
    // few well-known non-promo SKUs so the screen still has variety.
    status: i % 17 === 0 ? "paused" : "active",
    startsAt: daysAgo(7),
  };
});
