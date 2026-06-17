/**
 * Mock Deals Hub responses — the data the Smart Basket, Personalized
 * Deals, Nearby Deals and Saved Smart Baskets screens consume.
 *
 * Three endpoints are wired here:
 *   - POST /deals-hub/nearby-deals           → buildNearbyDealsResponse
 *   - POST /deals-hub/personalized           → buildPersonalizedDealsResponse
 *   - POST /deals-hub/smart-basket           → buildSmartBasketResponse
 *   - POST /deals-hub/smart-basket/nearby    → buildNearbyDealsResponse
 *   - POST /deals-hub/smart-basket/search    → buildSmartBasketSearchResponse
 *   - GET  /deals-hub/smart-baskets          → buildSavedSmartBaskets
 *   - GET  /deals-hub/smart-baskets/:id      → single saved basket
 *   - POST /deals-hub/smart-baskets          → create
 *   - PATCH/DELETE /deals-hub/smart-baskets/:id → update / delete
 */

import { MOCK_DEALS, MOCK_PROMO_DEALS_HELPER, type MockDeal } from "./deals";
import { MOCK_PRODUCTS } from "./products";
import { MOCK_STORES, withDistance } from "./stores";
import { newId, randInt, randFloat } from "./helpers";

/* ============================================================
 *  NEARBY DEALS (cards on the Deals Hub "Nearby" tab)
 * ============================================================ */
export function buildNearbyDealsResponse(
  opts: { lat?: number; lng?: number; limit?: number; sortBy?: "savings" | "distance"; category?: string } = {}
) {
  const lat = opts.lat ?? 37.7749;
  const lng = opts.lng ?? -122.4194;
  const limit = opts.limit ?? 30;
  const all = MOCK_DEALS.map((d) => {
    const store = MOCK_STORES.find((s) => s._id === d.storeId);
    if (!store) return d;
    const enriched = withDistance(store, lat, lng);
    return {
      ...d,
      storeDistanceText: enriched.__distanceText,
      storeDistanceMeters: enriched.__distanceMeters,
      distanceText: enriched.__distanceText,
      distanceMeters: enriched.__distanceMeters,
    };
  });
  const filtered = opts.category ? all.filter((d) => d.category === opts.category) : all;
  const sorted = [...filtered];
  if (opts.sortBy === "savings") {
    sorted.sort((a, b) => (b.savings ?? 0) - (a.savings ?? 0));
  } else if (opts.sortBy === "distance") {
    sorted.sort((a, b) => (a.distanceMeters ?? 999999) - (b.distanceMeters ?? 999999));
  }
  return {
    deals: sorted.slice(0, limit),
    coupons: sorted.slice(0, Math.min(8, limit)),
    fallbackCoupons: [],
    categories: ["Coffee", "Drinks", "Snacks", "Restaurants", "Pharmacy", "Gas", "Groceries", "Bakery", "Desserts"],
  };
}

/* ============================================================
 *  PERSONALIZED DEALS (For-You tab)
 * ============================================================ */
export function buildPersonalizedDealsResponse(
  opts: { lat?: number; lng?: number; limit?: number } = {}
) {
  const lat = opts.lat ?? 37.7749;
  const lng = opts.lng ?? -122.4194;
  const limit = opts.limit ?? 18;
  const deals = MOCK_DEALS.slice(0, limit).map((d) => {
    const store = MOCK_STORES.find((s) => s._id === d.storeId);
    if (!store) return d;
    const enriched = withDistance(store, lat, lng);
    return {
      ...d,
      storeDistanceText: enriched.__distanceText,
      storeDistanceMeters: enriched.__distanceMeters,
    };
  });
  return {
    deals,
    sections: {
      basedOnPurchases: deals.slice(0, 6),
      favoriteStores: deals.slice(6, 12),
      becauseYouBrowsed: deals.slice(12, 18),
    },
  };
}

/* ============================================================
 *  SMART BASKET — default "best-basket" view
 *  Returns 18 comparison items with offers across multiple stores.
 * ============================================================ */
export function buildSmartBasketResponse(
  opts: { lat?: number; lng?: number; limit?: number } = {}
) {
  const lat = opts.lat ?? 37.7749;
  const lng = opts.lng ?? -122.4194;

  // Pick a healthy slice of products to compare (18 by default).
  const comparisonItems = MOCK_PRODUCTS.slice(0, 18).map((p) => {
    // Build 3-5 offers per product from different nearby stores so the
    // "multi-store" comparison UI lights up.
    const offerStoreCount = randInt(3, 5);
    const candidateStores = MOCK_STORES.slice().sort(() => Math.random() - 0.5).slice(0, offerStoreCount);
    const basePrice = p.price;
    const offers = candidateStores.map((s, idx) => {
      const enriched = withDistance(s, lat, lng);
      // Each store has a slightly different effective price so the
      // "Best price" badge is meaningful.
      const multiplier = 0.85 + idx * 0.05 + (Math.random() * 0.1 - 0.05);
      const effectivePrice = +(basePrice * multiplier).toFixed(2);
      return {
        storeId: s._id,
        storeName: s.name,
        storeLogo: s.photos?.[0],
        storeDistanceText: enriched.__distanceText,
        storeDistanceMeters: enriched.__distanceMeters,
        storeRating: typeof s.rating === "object" ? s.rating?.avg : s.rating,
        productId: p._id,
        productName: p.name,
        productImage: p.image,
        effectivePrice,
        originalPrice: basePrice,
        inStock: idx !== offerStoreCount - 1, // Last store: out of stock
        stockQuantity: idx === offerStoreCount - 1 ? 0 : randInt(3, 40),
        promoLabel: idx === 0 ? "Best price" : idx === 1 ? "+1 free" : undefined,
      };
    });

    return {
      comparisonKey: p._id,
      productId: p._id,
      productName: p.name,
      brand: p.brand,
      category: p.category,
      productImage: p.image,
      bestOffer: offers[0],
      offers,
    };
  });

  const basketItems = comparisonItems.slice(0, 12);
  const estimatedSavings = +basketItems
    .reduce((acc, it) => acc + ((it.offers[0]?.originalPrice ?? 0) - (it.offers[0]?.effectivePrice ?? 0)), 0)
    .toFixed(2);

  const storeGroups = MOCK_STORES.slice(0, 6).map((s) => {
    const enriched = withDistance(s, lat, lng);
    return {
      storeId: s._id,
      storeName: s.name,
      storeLogo: s.photos?.[0],
      storeDistanceText: enriched.__distanceText,
      storeDistanceMeters: enriched.__distanceMeters,
      storeRating: typeof s.rating === "object" ? s.rating?.avg : s.rating,
      items: basketItems.slice(0, 4).map((it) => ({
        productId: it.productId,
        productName: it.productName,
        productImage: it.productImage,
        effectivePrice: +(it.bestOffer.effectivePrice * (0.95 + Math.random() * 0.1)).toFixed(2),
        originalPrice: it.bestOffer.originalPrice,
      })),
    };
  });

  return {
    basketItems,
    estimatedSavings,
    storeGroups,
    comparisonItems,
    totalSavings: estimatedSavings,
    totalComparableCount: comparisonItems.length,
  };
}

/* ============================================================
 *  SMART BASKET — search-by-product results
 * ============================================================ */
export function buildSmartBasketSearchResponse(query: string) {
  const term = (query || "").toLowerCase().trim();
  const matching = term
    ? MOCK_PRODUCTS.filter(
        (p) => p.name.toLowerCase().includes(term) || p.brand?.toLowerCase().includes(term) || p.category?.toLowerCase().includes(term)
      )
    : MOCK_PRODUCTS.slice(0, 10);

  const comparisonItems = matching.slice(0, 12).map((p) => {
    const offerStoreCount = randInt(3, 5);
    const candidateStores = MOCK_STORES.slice().sort(() => Math.random() - 0.5).slice(0, offerStoreCount);
    const basePrice = p.price;
    const offers = candidateStores.map((s, idx) => ({
      storeId: s._id,
      storeName: s.name,
      storeLogo: s.photos?.[0],
      productId: p._id,
      productName: p.name,
      productImage: p.image,
      effectivePrice: +(basePrice * (0.85 + idx * 0.04 + Math.random() * 0.05)).toFixed(2),
      originalPrice: basePrice,
      inStock: idx !== offerStoreCount - 1,
    }));
    return {
      comparisonKey: p._id,
      productId: p._id,
      productName: p.name,
      brand: p.brand,
      category: p.category,
      productImage: p.image,
      bestOffer: offers[0],
      offers,
    };
  });

  return {
    basketItems: comparisonItems,
    estimatedSavings: +comparisonItems
      .reduce((acc, it) => acc + ((it.offers[0]?.originalPrice ?? 0) - (it.offers[0]?.effectivePrice ?? 0)), 0)
      .toFixed(2),
    storeGroups: [],
    comparisonItems,
    appliedFilters: { query },
    totalComparableCount: comparisonItems.length,
  };
}

/* ============================================================
 *  SAVED SMART BASKETS
 *  Six saved baskets, each with 3-5 comparison items so the list
 *  view shows a mix of sizes.
 * ============================================================ */
const SAVED_BASKET_SEEDS = [
  { name: "Morning Coffee Run", query: "coffee", emoji: "☕" },
  { name: "Weekly Groceries", query: "groceries", emoji: "🛒" },
  { name: "Pharmacy Essentials", query: "pharmacy", emoji: "💊" },
  { name: "Lunch Ideas", query: "lunch", emoji: "🥗" },
  { name: "Snack Stash", query: "snacks", emoji: "🍫" },
  { name: "Gas & Go", query: "gas", emoji: "⛽" },
];

export function buildSavedSmartBaskets() {
  return SAVED_BASKET_SEEDS.map((seed, i) => {
    const productCount = randInt(3, 5);
    const start = i * 3;
    const items = MOCK_PRODUCTS.slice(start, start + productCount).map((p) => {
      const offerStores = MOCK_STORES.slice().sort(() => Math.random() - 0.5).slice(0, 3);
      const offers = offerStores.map((s, idx) => ({
        storeId: s._id,
        storeName: s.name,
        storeLogo: s.photos?.[0],
        productId: p._id,
        productName: p.name,
        productImage: p.image,
        effectivePrice: +(p.price * (0.85 + idx * 0.05)).toFixed(2),
        originalPrice: p.price,
        inStock: true,
      }));
      return {
        comparisonKey: p._id,
        productId: p._id,
        productName: p.name,
        brand: p.brand,
        category: p.category,
        productImage: p.image,
        bestOffer: offers[0],
        offers,
      };
    });
    return {
      _id: newId("sb_"),
      name: `${seed.emoji} ${seed.name}`,
      query: seed.query,
      selectedComparisonKeys: items.map((it) => it.comparisonKey),
      comparisonItems: items,
      createdAt: new Date(Date.now() - i * 86400000 * 2).toISOString(),
      updatedAt: new Date(Date.now() - i * 86400000).toISOString(),
    };
  });
}
