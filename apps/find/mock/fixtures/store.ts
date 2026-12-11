/**
 * `/stores/*` endpoints.
 */

import { MOCK_PRODUCTS, MOCK_STORES, getStoreById } from "../data/catalog";
import { matchId, notFound, ok, type MockHandler, type MockRequest } from "../router";

/** Build a plausible product row for a store's shelf. */
function storeShelf(storeIndex: number, count = 8) {
  return Array.from({ length: count }, (_, offset) => {
    const product = MOCK_PRODUCTS[(storeIndex * 3 + offset) % MOCK_PRODUCTS.length];
    return {
      ...product,
      price: Number(((product.price ?? 2) * (1 + (offset % 3) * 0.05)).toFixed(2)),
      quantity: 40 + offset * 7,
      inStock: true,
      storeId: MOCK_STORES[storeIndex % MOCK_STORES.length]._id,
    };
  });
}

export const mockStoreHandlers: MockHandler[] = [
  // GET /stores
  (request: MockRequest) => {
    if (request.method !== "get" || request.path !== "stores") return null;
    const storeType = request.params.storeType;
    const filtered =
      typeof storeType === "string" && storeType && storeType !== "all"
        ? MOCK_STORES.filter((store) => store.storeType === storeType)
        : MOCK_STORES;
    return ok(filtered);
  },

  // POST /stores/nearby-stores and /stores/nearby-popular
  (request: MockRequest) => {
    if (request.method !== "post") return null;
    if (request.path === "stores/nearby-stores" || request.path === "stores/nearby-popular") {
      const body = (request.body ?? {}) as { limit?: number };
      const limit = Number(body.limit ?? MOCK_STORES.length);
      return ok(MOCK_STORES.slice(0, Math.max(1, limit)));
    }
    return null;
  },

  // POST /stores → create
  (request: MockRequest) => {
    if (request.method !== "post" || request.path !== "stores") return null;
    return ok(MOCK_STORES[0]);
  },

  // PUT /stores/:id/gas-price
  (request: MockRequest) => {
    if (request.method !== "put") return null;
    const match = /^stores\/([^/]+)\/gas-price$/.exec(request.path);
    if (!match) return null;
    const store = getStoreById(match[1]);
    if (!store) return notFound("Store not found");
    const body = (request.body ?? {}) as Record<string, number>;
    const effective = {
      regularCash: body.regularCash ?? store.effectiveGasStationPrices?.regularCash,
      regularCredit: body.regularCredit ?? store.effectiveGasStationPrices?.regularCredit,
      midgradeCash: body.midgradeCash ?? store.effectiveGasStationPrices?.midgradeCash,
      midgradeCredit: body.midgradeCredit ?? store.effectiveGasStationPrices?.midgradeCredit,
      dieselCash: body.dieselCash ?? store.effectiveGasStationPrices?.dieselCash,
      dieselCredit: body.dieselCredit ?? store.effectiveGasStationPrices?.dieselCredit,
    };
    return ok({
      effectiveGasStationPrice: effective.regularCash,
      gasStationPrice: effective.regularCash,
      effectiveGasStationPrices: effective,
    });
  },

  // GET /stores/:id  → store detail incl. shelf
  (request: MockRequest) => {
    if (request.method !== "get") return null;
    const storeId = matchId(request.path, "stores");
    if (!storeId) return null;
    const index = MOCK_STORES.findIndex((store) => store._id === storeId);
    const store = index >= 0 ? MOCK_STORES[index] : undefined;
    if (!store) return notFound("Store not found");

    return ok({
      ...store,
      products: storeShelf(index),
    });
  },

  // PATCH /stores/:id, DELETE /stores/:id
  (request: MockRequest) => {
    if (request.method !== "patch" && request.method !== "delete") return null;
    const storeId = matchId(request.path, "stores");
    if (!storeId) return null;
    return ok({ success: true, _id: storeId });
  },
];
