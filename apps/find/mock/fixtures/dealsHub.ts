/**
 * `/deals-hub/*` endpoints — nearby deals, personalised deals, smart basket.
 */

import { MOCK_PRODUCTS, MOCK_STORES, type MockProduct, type MockStore } from "../data/catalog";
import { MOCK_DEAL_CARDS, MOCK_PROMO_DEAL_CARDS, buildDealCard } from "./home";
import { matchId, ok, type MockHandler, type MockRequest } from "../router";

type DealCard = ReturnType<typeof buildDealCard>;

/** Group deal cards by their store so the "Stores" tab can render sections. */
function groupByStore(cards: DealCard[]) {
  const byStore = new Map<string, DealCard[]>();
  for (const card of cards) {
    const bucket = byStore.get(card.storeId) ?? [];
    bucket.push(card);
    byStore.set(card.storeId, bucket);
  }
  return [...byStore.entries()].map(([storeId, items]) => {
    const store = MOCK_STORES.find((row) => row._id === storeId);
    return {
      storeId,
      storeName: store?.name ?? "Store",
      storeDistanceText: store?._distanceText,
      storeDistanceMeters: store?._distanceMeters,
      items,
    };
  });
}

/** Price-comparison rows for the Smart Basket screens. */
function comparisonItems() {
  return MOCK_PRODUCTS.slice(0, 6).map((product, index) => {
    const offers = product.storeIds.slice(0, 3).map((storeId, offerIndex) => {
      const store = MOCK_STORES.find((row) => row._id === storeId) ?? MOCK_STORES[0];
      const base = Number(product.price ?? 2);
      const effectivePrice = Number((base * (1 + offerIndex * 0.07)).toFixed(2));
      return {
        ...buildDealCard(product, index),
        storeId: store._id,
        storeName: store.name,
        dealPrice: effectivePrice,
        effectivePrice,
      };
    });

    const bestOffer = offers.reduce(
      (best, offer) => (offer.effectivePrice < best.effectivePrice ? offer : best),
      offers[0],
    );

    return {
      comparisonKey: `cmp-${product._id}`,
      productId: product._id,
      productName: product.name,
      brand: product.brand,
      category: product.category,
      productImage: product.images?.[0],
      bestOffer,
      offers,
    };
  });
}

function savedBasket(id: string) {
  return {
    _id: id,
    name: "Weekly essentials",
    query: "snacks and drinks",
    selectedComparisonKeys: comparisonItems().slice(0, 3).map((row) => row.comparisonKey),
    comparisonItems: comparisonItems().slice(0, 3),
    createdAt: new Date(Date.now() - 5 * 86_400_000).toISOString(),
    updatedAt: new Date(Date.now() - 2 * 86_400_000).toISOString(),
  };
}

export const mockDealsHubHandlers: MockHandler[] = [
  // POST /deals-hub/nearby-deals
  (request: MockRequest) => {
    if (request.method !== "post" || request.path !== "deals-hub/nearby-deals") return null;
    const body = (request.body ?? {}) as { limit?: number; category?: string };
    const limit = Number(body.limit ?? 30);

    const deals = MOCK_DEAL_CARDS.slice(0, limit);
    return ok({
      deals,
      coupons: MOCK_DEAL_CARDS.slice(0, 4).map((card, index) => ({
        ...card,
        kind: "coupon" as const,
        couponId: `mock-coupon-${index}`,
        couponName: `${card.savingsPercent}% off ${card.productName}`,
        couponType: index % 2 === 0 ? "percentage" : "fixed",
        couponValue: index % 2 === 0 ? card.savingsPercent : 1.5,
        minSpend: 5,
      })),
      fallbackCoupons: [],
      categories: ["Snacks", "Drinks", "Bakery", "Household"],
      storeGroups: groupByStore(deals),
    });
  },

  // POST /deals-hub/personalized
  (request: MockRequest) => {
    if (request.method !== "post" || request.path !== "deals-hub/personalized") return null;
    const deals = MOCK_PROMO_DEAL_CARDS.length ? MOCK_PROMO_DEAL_CARDS : MOCK_DEAL_CARDS.slice(0, 6);
    return ok({
      deals,
      sections: {
        basedOnPurchases: MOCK_DEAL_CARDS.slice(0, 4),
        favoriteStores: MOCK_DEAL_CARDS.slice(4, 8),
      },
    });
  },

  // POST /deals-hub/smart-basket
  (request: MockRequest) => {
    if (request.method !== "post" || request.path !== "deals-hub/smart-basket") return null;
    const items = comparisonItems();
    const basketItems = items.map((row) => row.bestOffer);
    const estimatedSavings = Number(
      items
        .reduce(
          (sum, row) =>
            sum + (row.offers[row.offers.length - 1].effectivePrice - row.bestOffer.effectivePrice),
          0,
        )
        .toFixed(2),
    );

    return ok({
      basketItems,
      estimatedSavings,
      storeGroups: groupByStore(basketItems),
      comparisonItems: items,
      showcaseItemKeys: items.map((row) => row.comparisonKey),
    });
  },

  // POST /deals-hub/smart-basket/nearby
  (request: MockRequest) => {
    if (request.method !== "post" || request.path !== "deals-hub/smart-basket/nearby") return null;
    return ok({
      offers: MOCK_STORES.slice(0, 5).map((store, index) => ({
        storeId: store._id,
        storeName: store.name,
        storeImage: store.photos?.[0],
        distance: store._distanceText,
        totalPrice: Number((24.5 - index * 1.75).toFixed(2)),
        savings: Number((6.2 - index * 0.6).toFixed(2)),
        itemCount: 6,
      })),
    });
  },

  // POST /deals-hub/smart-basket/search
  (request: MockRequest) => {
    if (request.method !== "post" || request.path !== "deals-hub/smart-basket/search") {
      return null;
    }
    const body = (request.body ?? {}) as { query?: string; categories?: string[] };
    const items = comparisonItems();
    const query = String(body.query ?? "").toLowerCase();
    const filtered = query
      ? items.filter((row) => row.productName.toLowerCase().includes(query))
      : items;

    return ok({
      basketItems: filtered.map((row) => row.bestOffer),
      estimatedSavings: 4.35,
      storeGroups: groupByStore(filtered.map((row) => row.bestOffer)),
      comparisonItems: filtered,
      showcaseItemKeys: filtered.map((row) => row.comparisonKey),
      appliedFilters: { query: body.query, categories: body.categories },
      totalComparableCount: filtered.length,
    });
  },

  // GET /deals-hub/smart-baskets  (saved list)
  (request: MockRequest) => {
    if (request.method !== "get" || request.path !== "deals-hub/smart-baskets") return null;
    return ok([savedBasket("mock-basket-1"), savedBasket("mock-basket-2")]);
  },

  // POST /deals-hub/smart-baskets  (create)
  (request: MockRequest) => {
    if (request.method !== "post" || request.path !== "deals-hub/smart-baskets") return null;
    return ok(savedBasket(`mock-basket-${Date.now()}`));
  },

  // GET/PATCH/DELETE /deals-hub/smart-baskets/:id
  (request: MockRequest) => {
    const basketId = matchId(request.path, "deals-hub/smart-baskets");
    if (!basketId) return null;

    if (request.method === "get") return ok(savedBasket(basketId));
    if (request.method === "patch") return ok(savedBasket(basketId));
    if (request.method === "delete") return ok({ success: true });
    return null;
  },
];

/** Re-exported so other fixtures can share the same store typing. */
export type { MockProduct, MockStore };
