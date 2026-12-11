/**
 * `/favorites/*` endpoints.
 *
 * Favourites are held in memory so tapping a heart actually persists for the
 * rest of the session — the toggle is not a no-op.
 */

import { MOCK_PRODUCTS, MOCK_STORES } from "../data/catalog";
import { matchId, ok, type MockHandler, type MockRequest } from "../router";

const favoriteStoreIds = new Set<string>([MOCK_STORES[0]._id, MOCK_STORES[4]._id]);
const favoriteProductIds = new Set<string>([MOCK_PRODUCTS[0]._id, MOCK_PRODUCTS[3]._id]);

function toggle(set: Set<string>, id: string): "added" | "removed" {
  if (set.has(id)) {
    set.delete(id);
    return "removed";
  }
  set.add(id);
  return "added";
}

export const mockFavoriteHandlers: MockHandler[] = [
  // POST /favorites/toggle  (stores)
  (request: MockRequest) => {
    if (request.method !== "post" || request.path !== "favorites/toggle") return null;
    const body = (request.body ?? {}) as { stationId?: string };
    const stationId = String(body.stationId ?? "");
    return ok({ status: toggle(favoriteStoreIds, stationId), stationId });
  },

  // GET /favorites/check/:id
  (request: MockRequest) => {
    if (request.method !== "get") return null;
    const storeId = matchId(request.path, "favorites/check");
    if (!storeId) return null;
    return ok({ isFavorite: favoriteStoreIds.has(storeId) });
  },

  // GET /favorites  → list of favourited stores
  (request: MockRequest) => {
    if (request.method !== "get" || request.path !== "favorites") return null;
    return ok(MOCK_STORES.filter((store) => favoriteStoreIds.has(store._id)));
  },

  // POST /favorites/products/toggle
  (request: MockRequest) => {
    if (request.method !== "post" || request.path !== "favorites/products/toggle") return null;
    const body = (request.body ?? {}) as { productId?: string };
    const productId = String(body.productId ?? "");
    return ok({ status: toggle(favoriteProductIds, productId), productId });
  },

  // GET /favorites/products/check/:id
  (request: MockRequest) => {
    if (request.method !== "get") return null;
    const productId = matchId(request.path, "favorites/products/check");
    if (!productId) return null;
    return ok({ isFavorite: favoriteProductIds.has(productId) });
  },

  // GET /favorites/products
  (request: MockRequest) => {
    if (request.method !== "get" || request.path !== "favorites/products") return null;
    return ok(MOCK_PRODUCTS.filter((product) => favoriteProductIds.has(product._id)));
  },
];

export function isProductFavorited(productId: string): boolean {
  return favoriteProductIds.has(productId);
}
