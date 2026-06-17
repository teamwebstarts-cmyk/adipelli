/**
 * Mock search data — suggestions, history, and per-query product
 * / station results. The wire shape mirrors
 * `SuggestResponse` from `services/search.ts`.
 */

import { searchProducts, MOCK_PRODUCTS } from "./products";
import { MOCK_STORES, withDistance } from "./stores";
import { newId } from "./helpers";
import { formatDistance, randInt } from "./helpers";

export const SEARCH_SUGGESTIONS = [
  "coffee near me",
  "cheap gas",
  "pizza",
  "pizza near me",
  "ice cream",
  "vegan food",
  "grocery store",
  "shell gas",
  "pharmacy open now",
  "cheap groceries",
  "salad delivery",
  "smoothie",
  "snacks",
  "energy drink",
  "cold brew",
  "latte",
  "espresso",
  "bakery",
  "donuts",
  "chocolate",
  "sourdough bread",
  "burger",
  "sushi",
  "thai food",
];

export const SEARCH_HISTORY = [
  "blue bottle coffee",
  "shell gas",
  "safeway grocery",
  "starbucks",
  "pharmacy",
  "trader joe's",
  "philz coffee",
  "cvs",
  "smart basket",
  "sourdough bread",
];

export function getSearchSuggestions(q: string = "", limit = 10): string[] {
  const term = q.toLowerCase().trim();
  if (!term) return SEARCH_SUGGESTIONS.slice(0, limit);
  return SEARCH_SUGGESTIONS.filter((s) => s.toLowerCase().includes(term)).slice(0, limit);
}

export function getSearchResponse(q: string, lat?: number, lng?: number) {
  const term = (q || "").toLowerCase().trim();
  const products = term ? searchProducts(q) : MOCK_PRODUCTS.slice(0, 8);
  const stations = MOCK_STORES.filter((s) =>
    term ? s.name.toLowerCase().includes(term) || s.categories?.some((c) => c.toLowerCase().includes(term)) : true
  )
    .slice(0, 12)
    .map((s) => {
      const enriched = lat && lng ? withDistance(s, lat, lng) : s;
      return {
        id: enriched._id,
        name: enriched.name,
        address: enriched.location,
        location: enriched.location,
        distance: enriched.__distanceText,
        time: enriched.__durationText,
        openNow: true,
        rating: enriched.rating?.avg ?? 4.5,
        reviews: enriched.rating?.count ?? 100,
        color: "#FF5C00",
        category: enriched.category,
        categories: enriched.categories,
        image: enriched.photos?.[0],
        isStreakPartner: enriched.isStreakPartner,
        gasStationPrice: enriched.effectiveGasStationPrice,
        gasStationPriceUnit: enriched.gasStationPriceUnit,
        effectiveGasStationPrices: enriched.effectiveGasStationPrices,
      };
    });

  return {
    products: products.map((p) => ({
      id: p._id,
      productId: p.productId,
      name: p.name,
      category: p.category,
      image: p.image,
      brand: p.brand,
      variant: p.sizeOrVariant,
    })),
    stations,
    historyFirst: term ? [] : SEARCH_HISTORY.map((h, i) => ({
      id: newId("h_"),
      term: h,
      type: "query" as const,
      timestamp: new Date(Date.now() - i * 86400000).toISOString(),
    })),
  };
}

export function getInventoryByProductId(productId: string) {
  const product = MOCK_PRODUCTS.find((p) => p._id === productId || p.productId === productId);
  if (!product) {
    return { product: null, availability: [] };
  }
  const availability = MOCK_STORES.slice(0, 8).map((store, i) => {
    const enriched = withDistance(store, 37.7749, -122.4194);
    return {
      inventoryId: newId("inv_"),
      stationId: store._id,
      stationName: store.name,
      address: store.location,
      location: store.location,
      quantity: randInt(0, 50),
      sku: product.sku,
      status: "IN_STOCK",
      lastUpdatedAt: new Date().toISOString(),
      inStock: true,
      price: product.price,
      currency: "USD",
      distance: enriched.__distanceText,
      time: enriched.__durationText,
      _distanceMeters: enriched.__distanceMeters,
      _durationSeconds: enriched.__durationSeconds,
      color: "#FF5C00",
      rating: store.rating,
      reviews: store.rating?.count ?? 0,
      discount: product.discount?.badgeText,
      popular: [],
    };
  });
  return {
    product: {
      _id: product._id,
      productId: product.productId,
      name: product.name,
      images: product.images,
      category: product.category,
    },
    availability,
  };
}

export function getInventoryByUpc(upc: string) {
  const product = MOCK_PRODUCTS.find((p) => p.upc === upc);
  if (!product) return { product: null, availability: [] };
  return getInventoryByProductId(product._id);
}
