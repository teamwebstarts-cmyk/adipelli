/**
 * Mock deals — 30+ deals across categories, paired with stores/products
 * and shaped to match the `IDealCard` wire type consumed by the home
 * Top Deals carousel and the deals-hub endpoints.
 */

import { MOCK_PRODUCTS, type MockProduct } from "./products";
import { MOCK_STORES, type MockStore } from "./stores";
import { daysFromNow, newId, pickIds, randFloat, randInt } from "./helpers";

export interface MockDeal {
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
  productDescription?: string;
  isStreakPartner?: boolean;
  cashbackRate?: number;
  cashbackTier?: "bronze" | "silver" | "gold";
  personalizedReason?: string;
  source?: "deal" | "coupon" | "streak" | "campaign" | "promo";
  kind?: "deal" | "coupon" | "streak" | "campaign" | "promo";
  isPromo?: boolean;
  promoProductId?: string;
  couponId?: string;
  couponName?: string;
  couponType?: "percentage" | "fixed" | "bogo" | "spend";
  couponValue?: number;
  badgeLabel?: string;
  rewardPoints?: number;
  isFavorited?: boolean;
  minSpend?: number | null;
  /** Mock-only extras used by the deals-hub sorting. */
  validUntil?: string;
  savings?: number;
  distanceText?: string;
  distanceMeters?: number;
}

const DEAL_TEMPLATES: Array<{
  productIndex: number;
  storeIndex: number;
  savingsPercent: number;
  badgeLabel?: string;
  personalizedReason?: string;
  isStreak?: boolean;
  kind: "deal" | "coupon" | "streak" | "campaign" | "promo";
  source: "deal" | "coupon" | "streak" | "campaign" | "promo";
  couponType?: "percentage" | "fixed" | "bogo" | "spend";
  couponValue?: number;
  couponName?: string;
  minSpend?: number;
  rewardPoints?: number;
  isFavorited?: boolean;
  isPromo?: boolean;
}> = [
  { productIndex: 0, storeIndex: 0, savingsPercent: 25, badgeLabel: "25% OFF", kind: "deal", source: "deal", isStreak: true, personalizedReason: "Because you buy coffee often", rewardPoints: 50, isFavorited: true },
  { productIndex: 1, storeIndex: 0, savingsPercent: 20, badgeLabel: "20% OFF", kind: "deal", source: "deal" },
  { productIndex: 2, storeIndex: 1, savingsPercent: 15, badgeLabel: "15% OFF", kind: "deal", source: "deal", personalizedReason: "Top pick near you" },
  { productIndex: 3, storeIndex: 3, savingsPercent: 30, badgeLabel: "30% OFF", kind: "deal", source: "deal" },
  { productIndex: 4, storeIndex: 2, savingsPercent: 15, badgeLabel: "15% OFF", kind: "deal", source: "deal", isFavorited: true },
  { productIndex: 5, storeIndex: 2, savingsPercent: 22, badgeLabel: "22% OFF", kind: "deal", source: "deal" },
  { productIndex: 6, storeIndex: 14, savingsPercent: 18, badgeLabel: "18% OFF", kind: "coupon", source: "coupon", couponName: "Coke BOGO", couponType: "bogo", couponValue: 1 },
  { productIndex: 7, storeIndex: 14, savingsPercent: 10, badgeLabel: "10% OFF", kind: "coupon", source: "coupon", couponName: "Diet Coke 2 for $4", couponType: "fixed", couponValue: 1 },
  { productIndex: 8, storeIndex: 14, savingsPercent: 12, badgeLabel: "12% OFF", kind: "coupon", source: "coupon", couponName: "Sprite 2 for $4" },
  { productIndex: 9, storeIndex: 15, savingsPercent: 20, badgeLabel: "20% OFF", kind: "deal", source: "deal" },
  { productIndex: 10, storeIndex: 15, savingsPercent: 15, badgeLabel: "15% OFF", kind: "deal", source: "deal" },
  { productIndex: 11, storeIndex: 15, savingsPercent: 25, badgeLabel: "25% OFF", kind: "deal", source: "deal" },
  { productIndex: 12, storeIndex: 15, savingsPercent: 18, badgeLabel: "18% OFF", kind: "deal", source: "deal" },
  { productIndex: 13, storeIndex: 15, savingsPercent: 30, badgeLabel: "30% OFF", kind: "deal", source: "deal", isFavorited: true },
  { productIndex: 14, storeIndex: 28, savingsPercent: 20, badgeLabel: "20% OFF", kind: "deal", source: "deal" },
  { productIndex: 15, storeIndex: 28, savingsPercent: 18, badgeLabel: "18% OFF", kind: "deal", source: "deal" },
  { productIndex: 16, storeIndex: 28, savingsPercent: 12, badgeLabel: "12% OFF", kind: "deal", source: "deal" },
  { productIndex: 17, storeIndex: 28, savingsPercent: 15, badgeLabel: "15% OFF", kind: "deal", source: "deal" },
  { productIndex: 18, storeIndex: 28, savingsPercent: 10, badgeLabel: "10% OFF", kind: "deal", source: "deal" },
  { productIndex: 19, storeIndex: 28, savingsPercent: 12, badgeLabel: "12% OFF", kind: "deal", source: "deal" },
  { productIndex: 20, storeIndex: 21, savingsPercent: 25, badgeLabel: "25% OFF", kind: "deal", source: "deal", isFavorited: true },
  { productIndex: 21, storeIndex: 21, savingsPercent: 25, badgeLabel: "25% OFF", kind: "deal", source: "deal" },
  { productIndex: 22, storeIndex: 22, savingsPercent: 30, badgeLabel: "30% OFF", kind: "deal", source: "deal", personalizedReason: "Because you order burgers" },
  { productIndex: 23, storeIndex: 22, savingsPercent: 20, badgeLabel: "20% OFF", kind: "deal", source: "deal" },
  { productIndex: 24, storeIndex: 23, savingsPercent: 28, badgeLabel: "28% OFF", kind: "deal", source: "deal" },
  { productIndex: 25, storeIndex: 24, savingsPercent: 22, badgeLabel: "22% OFF", kind: "deal", source: "deal" },
  { productIndex: 26, storeIndex: 3, savingsPercent: 10, badgeLabel: "10% OFF", kind: "deal", source: "deal", isFavorited: true },
  { productIndex: 27, storeIndex: 26, savingsPercent: 15, badgeLabel: "15% OFF", kind: "deal", source: "deal" },
  { productIndex: 28, storeIndex: 26, savingsPercent: 12, badgeLabel: "12% OFF", kind: "deal", source: "deal" },
  { productIndex: 29, storeIndex: 15, savingsPercent: 35, badgeLabel: "35% OFF", kind: "deal", source: "deal" },
  { productIndex: 30, storeIndex: 18, savingsPercent: 8, badgeLabel: "8% OFF", kind: "deal", source: "deal" },
  { productIndex: 31, storeIndex: 18, savingsPercent: 10, badgeLabel: "10% OFF", kind: "deal", source: "deal" },
  { productIndex: 32, storeIndex: 18, savingsPercent: 8, badgeLabel: "8% OFF", kind: "deal", source: "deal" },

  // Streak-partner deals
  { productIndex: 0, storeIndex: 0, savingsPercent: 50, badgeLabel: "Free Coffee", kind: "streak", source: "streak", isStreak: true, personalizedReason: "Complete your 7-day coffee streak", rewardPoints: 200 },
  { productIndex: 0, storeIndex: 3, savingsPercent: 50, badgeLabel: "Free Coffee", kind: "streak", source: "streak", isStreak: true, rewardPoints: 200 },
  { productIndex: 0, storeIndex: 4, savingsPercent: 50, badgeLabel: "Free Coffee", kind: "streak", source: "streak", isStreak: true, rewardPoints: 200 },
  { productIndex: 0, storeIndex: 6, savingsPercent: 50, badgeLabel: "Free Coffee", kind: "streak", source: "streak", isStreak: true, rewardPoints: 200 },
  { productIndex: 0, storeIndex: 7, savingsPercent: 50, badgeLabel: "Free Coffee", kind: "streak", source: "streak", isStreak: true, rewardPoints: 200 },
];

export const MOCK_DEALS: MockDeal[] = DEAL_TEMPLATES.map((tpl, idx) => {
  const product: MockProduct = MOCK_PRODUCTS[tpl.productIndex % MOCK_PRODUCTS.length];
  const store: MockStore = MOCK_STORES[tpl.storeIndex % MOCK_STORES.length];
  const originalPrice = product.discount?.originalPrice ?? product.price;
  const savingsAmount = +(originalPrice * (tpl.savingsPercent / 100)).toFixed(2);
  const dealPrice = +(originalPrice - savingsAmount).toFixed(2);
  const distanceMeters = randInt(200, 8000);
  return {
    productId: product._id,
    productName: product.name,
    productImage: product.image,
    brand: product.brand,
    category: product.category,
    storeId: store._id,
    storeName: store.name,
    storeImage: store.photos?.[0],
    storeAddress: store.location.address,
    storeDistanceText: `${(distanceMeters / 1609.34).toFixed(1)} mi`,
    storeDistanceMeters: distanceMeters,
    originalPrice,
    dealPrice,
    savingsPercent: tpl.savingsPercent,
    savingsAmount,
    dealDescription: `${tpl.savingsPercent}% off ${product.name} at ${store.name}.`,
    productDescription: product.description,
    isStreakPartner: store.isStreakPartner ?? tpl.isStreak,
    cashbackRate: 0.02,
    cashbackTier: "bronze",
    personalizedReason: tpl.personalizedReason,
    source: tpl.source,
    kind: tpl.kind,
    isPromo: tpl.isPromo ?? false,
    promoProductId: tpl.isPromo ? newId("promo_") : undefined,
    couponId: tpl.kind === "coupon" ? newId("coupon_") : undefined,
    couponName: tpl.couponName,
    couponType: tpl.couponType,
    couponValue: tpl.couponValue,
    badgeLabel: tpl.badgeLabel,
    rewardPoints: tpl.rewardPoints,
    isFavorited: tpl.isFavorited,
    minSpend: tpl.minSpend ?? null,
    validUntil: daysFromNow(14 + (idx % 7)),
    savings: savingsAmount,
    distanceText: `${(distanceMeters / 1609.34).toFixed(1)} mi`,
    distanceMeters,
  };
});

// Add explicitly "promo" deals so the Top Deals carousel can show its
// mix of promo + non-promo rows. We mirror the real backend's
// `IPromoDealCard` shape here (isPromo + promoProductId + Spend
// thresholds + coin rewards) so the dashboard's `!!deal.promoProductId`
// filter keeps these rows on the home rail.
const PROMO_SPEND_THRESHOLDS = [5, 10, 15, 20, 25];
const PROMO_COIN_REWARDS = [50, 75, 100, 150, 200, 250];

const EXTRA_PROMO_DEALS: MockDeal[] = MOCK_PRODUCTS.map((p, i) => {
  const store = MOCK_STORES[i % MOCK_STORES.length];
  const original = p.discount?.originalPrice ?? p.price;
  const promoId = newId("promo_");
  const spendThreshold = PROMO_SPEND_THRESHOLDS[i % PROMO_SPEND_THRESHOLDS.length];
  const coinReward = PROMO_COIN_REWARDS[i % PROMO_COIN_REWARDS.length];
  return {
    productId: p._id,
    productName: p.name,
    productImage: p.image,
    brand: p.brand,
    category: p.category,
    storeId: store._id,
    storeName: store.name,
    storeImage: store.photos?.[0],
    storeAddress: store.location.address,
    storeDistanceText: `${(0.3 + (i % 7) * 0.2).toFixed(1)} mi`,
    storeDistanceMeters: 480 + (i % 10) * 220,
    originalPrice: original,
    dealPrice: +(original * 0.85).toFixed(2),
    savingsPercent: 15,
    savingsAmount: +(original * 0.15).toFixed(2),
    dealDescription: `Earn ${coinReward} coins on every $${spendThreshold} spent on ${p.name}.`,
    isStreakPartner: store.isStreakPartner,
    source: "promo",
    kind: "promo",
    isPromo: true,
    promoProductId: promoId,
    badgeLabel: `Spend $${spendThreshold}`,
    rewardPoints: coinReward,
    minSpend: spendThreshold,
    validUntil: daysFromNow(30 + (i % 14)),
    savings: +(original * 0.15).toFixed(2),
    distanceText: `${(0.3 + (i % 7) * 0.2).toFixed(1)} mi`,
    distanceMeters: 480 + (i % 10) * 220,
  };
});

MOCK_DEALS.push(...EXTRA_PROMO_DEALS);

// Public helper for downstream mock modules (e.g. homeFeed.ts) to
// grab the promo-only slice of the deal pool.
export const MOCK_PROMO_DEALS_HELPER = getPromoDeals();

export function getDealsByStore(storeId: string): MockDeal[] {
  return MOCK_DEALS.filter((d) => d.storeId === storeId);
}

export function getPromoDeals(): MockDeal[] {
  return MOCK_DEALS.filter((d) => d.isPromo);
}

export function getNonPromoDeals(): MockDeal[] {
  return MOCK_DEALS.filter((d) => !d.isPromo);
}

// Helper that returns a randomized, deterministic-by-id selection of
// nearby deals for the home feed / nearby-deals endpoints.
export function getRandomDealSample(count: number, seed: number = 0): MockDeal[] {
  const out: MockDeal[] = [];
  for (let i = 0; i < count; i++) {
    out.push(MOCK_DEALS[(i * 7 + seed * 13) % MOCK_DEALS.length]);
  }
  return Array.from(new Set(out.map((d) => d.productId))).map(
    (id) => MOCK_DEALS.find((d) => d.productId === id) as MockDeal
  );
}

export function getStoresFromDeals(): MockStore[] {
  return MOCK_DEALS.map((d) => MOCK_STORES.find((s) => s._id === d.storeId)!).filter(Boolean);
}
