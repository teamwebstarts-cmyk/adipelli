/**
 * Mock Deals Hub responses — the data the Smart Basket, Personalized
 * Deals, Nearby Deals and Saved Smart Baskets screens consume.
 */

import { MOCK_DEALS, MOCK_PROMO_DEALS_HELPER, type MockDeal } from "./deals";
import { MOCK_PRODUCTS } from "./products";
import { MOCK_STORES, withDistance } from "./stores";
import { newId, randInt } from "./helpers";

export function buildNearbyDealsResponse(opts: { lat?: number; lng?: number; limit?: number; sortBy?: "savings" | "distance"; category?: string } = {}) {
  const lat = opts.lat ?? 37.7749;
  const lng = opts.lng ?? -122.4194;
  const limit = opts.limit ?? 20;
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
    coupons: sorted.slice(0, Math.min(5, limit)),
    fallbackCoupons: [],
    categories: ["Coffee", "Drinks", "Snacks", "Restaurants", "Pharmacy", "Gas"],
  };
}

export function buildPersonalizedDealsResponse(opts: { lat?: number; lng?: number; limit?: number } = {}) {
  const lat = opts.lat ?? 37.7749;
  const lng = opts.lng ?? -122.4194;
  const limit = opts.limit ?? 12;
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
      basedOnPurchases: deals.slice(0, 4),
      favoriteStores: deals.slice(4, 8),
    },
  };
}

export function buildSmartBasketResponse(opts: { lat?: number; lng?: number; limit?: number } = {}) {
  const items = MOCK_PROMO_DEALS_HELPER.slice(0, 8).map((d) => ({
    ...d,
    effectivePrice: d.dealPrice ?? d.originalPrice ?? 0,
  }));
  const estimatedSavings = items.reduce((acc, it) => acc + ((it.originalPrice ?? 0) - (it.dealPrice ?? 0)), 0);
  const storeGroups = MOCK_STORES.slice(0, 4).map((s) => ({
    storeId: s._id,
    storeName: s.name,
    storeDistanceText: "0.5 mi",
    storeDistanceMeters: 800,
    items: items.slice(0, 3),
  }));
  return {
    basketItems: items,
    estimatedSavings: +estimatedSavings.toFixed(2),
    storeGroups,
    comparisonItems: MOCK_PRODUCTS.slice(0, 6).map((p) => ({
      comparisonKey: p._id,
      productId: p._id,
      productName: p.name,
      brand: p.brand,
      category: p.category,
      productImage: p.image,
      bestOffer: {
        ...items[0],
        effectivePrice: p.price,
        productId: p._id,
        productName: p.name,
      },
      offers: items.slice(0, 3),
    })),
  };
}

export function buildSmartBasketSearchResponse(query: string) {
  const items = MOCK_PROMO_DEALS_HELPER.slice(0, 6).map((d) => ({
    ...d,
    effectivePrice: d.dealPrice ?? d.originalPrice ?? 0,
  }));
  return {
    basketItems: items,
    estimatedSavings: 24.5,
    storeGroups: [],
    comparisonItems: MOCK_PRODUCTS.filter((p) => p.name.toLowerCase().includes(query.toLowerCase())).slice(0, 5).map((p) => ({
      comparisonKey: p._id,
      productId: p._id,
      productName: p.name,
      brand: p.brand,
      category: p.category,
      productImage: p.image,
      bestOffer: {
        ...items[0],
        effectivePrice: p.price,
        productId: p._id,
        productName: p.name,
      },
      offers: items.slice(0, 3),
    })),
    appliedFilters: { query },
    totalComparableCount: 14,
  };
}

export function buildSavedSmartBaskets() {
  return Array.from({ length: 4 }, (_, i) => ({
    _id: newId("sb_"),
    name: ["Morning Coffee Run", "Weekly Groceries", "Pharmacy Essentials", "Lunch Ideas"][i],
    query: ["coffee", "groceries", "pharmacy", "lunch"][i],
    selectedComparisonKeys: MOCK_PRODUCTS.slice(i * 2, i * 2 + 3).map((p) => p._id),
    comparisonItems: MOCK_PRODUCTS.slice(i * 2, i * 2 + 3).map((p) => ({
      comparisonKey: p._id,
      productId: p._id,
      productName: p.name,
      brand: p.brand,
      category: p.category,
      productImage: p.image,
      bestOffer: {
        productId: p._id,
        productName: p.name,
        effectivePrice: p.price,
      },
      offers: [],
    })),
    createdAt: new Date(Date.now() - i * 86400000).toISOString(),
    updatedAt: new Date(Date.now() - i * 86400000).toISOString(),
  }));
}
