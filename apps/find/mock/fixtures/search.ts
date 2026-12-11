/**
 * `/suggestions/*` endpoints — search, trending, history.
 */

import { MOCK_PRODUCTS, MOCK_SEARCH_TRENDING, MOCK_STORES } from "../data/catalog";
import { matchId, ok, type MockHandler, type MockRequest } from "../router";

/** Match a product or store against the typed query (case-insensitive, loose). */
function matchesQuery(haystack: (string | undefined)[], query: string): boolean {
  if (!query) return true;
  const needle = query.toLowerCase();
  return haystack.some((value) => typeof value === "string" && value.toLowerCase().includes(needle));
}

function toProductSuggestion(product: (typeof MOCK_PRODUCTS)[number]) {
  return {
    id: product._id,
    productId: product.productId,
    name: product.name,
    category: product.category,
    image: product.images?.[0] ?? null,
    brand: product.brand,
    variant: product.sizeOrVariant,
  };
}

function toStationSuggestion(store: (typeof MOCK_STORES)[number]) {
  return {
    id: store._id,
    name: store.name,
    address: store.location?.address,
    location: store.location,
    distance: store._distanceText,
    _distanceMeters: store._distanceMeters,
    time: store._durationText,
    openNow: true,
    rating: store.rating?.avg ?? 0,
    reviews: store.rating?.count ?? 0,
    category: store.category,
    categories: store.categories,
    image: store.photos?.[0],
    isStreakPartner: store.isStreakPartner,
    storeType: store.storeType,
    gasStationPrice: store.gasStationPrice,
    gasStationPriceUnit: store.gasStationPriceUnit,
    effectiveGasStationPrices: store.effectiveGasStationPrices,
    verified: store.verified,
    status: store.status,
  };
}

const SEARCH_HISTORY = [
  { _id: "hist-1", term: "Coca-Cola", type: "product", targetId: MOCK_PRODUCTS[0]._id },
  { _id: "hist-2", term: "Coffee", type: "query" },
  { _id: "hist-3", term: "Lay's", type: "product", targetId: MOCK_PRODUCTS[1]._id },
];

export const mockSearchHandlers: MockHandler[] = [
  // GET /suggestions?q=...
  (request: MockRequest) => {
    if (request.method !== "get" || request.path !== "suggestions") return null;

    const query = String(request.params.q ?? "");
    const types = String(request.params.types ?? "both");
    const limit = Number(request.params.limit ?? 10);

    const products =
      types === "station"
        ? []
        : MOCK_PRODUCTS.filter((product) =>
            matchesQuery([product.name, product.brand, product.category], query),
          )
            .slice(0, limit)
            .map(toProductSuggestion);

    const stations =
      types === "product"
        ? []
        : MOCK_STORES.filter((store) =>
            matchesQuery([store.name, store.category, store.location?.address], query),
          )
            .slice(0, limit)
            .map(toStationSuggestion);

    return ok({
      products,
      stations,
      // With an empty query the search screen shows recent history.
      historyFirst: query.trim() ? [] : SEARCH_HISTORY,
      trending: query.trim() ? [] : MOCK_SEARCH_TRENDING,
    });
  },

  // POST /suggestions/reindex
  (request: MockRequest) => {
    if (request.method !== "post" || request.path !== "suggestions/reindex") return null;
    return ok({ ok: true, reindexed: true });
  },

  // POST /suggestions/history
  (request: MockRequest) => {
    if (request.method !== "post" || request.path !== "suggestions/history") return null;
    return ok({ success: true });
  },

  // GET /suggestions/history?limit=
  (request: MockRequest) => {
    if (request.method !== "get" || request.path !== "suggestions/history") return null;
    return ok({ history: SEARCH_HISTORY });
  },

  // DELETE /suggestions/history/:id  and  DELETE /suggestions/history
  (request: MockRequest) => {
    if (request.method !== "delete") return null;
    if (request.path === "suggestions/history") return ok({ success: true });
    const historyId = matchId(request.path, "suggestions/history");
    if (!historyId) return null;
    return ok({ success: true });
  },
];
