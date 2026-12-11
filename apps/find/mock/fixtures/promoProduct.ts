/**
 * `/promo-products/*` endpoints (the "Spend $X, earn coins" cards).
 */

import { MOCK_PROMO_DEAL_CARDS } from "./home";
import { MOCK_PRODUCTS, MOCK_PROMO_BY_PRODUCT_ID, MOCK_STORES } from "../data/catalog";
import { matchId, notFound, ok, type MockHandler, type MockRequest } from "../router";

export const mockPromoProductHandlers: MockHandler[] = [
  // GET /promo-products/top-deals
  (request: MockRequest) => {
    if (request.method !== "get" || request.path !== "promo-products/top-deals") return null;

    return ok(
      MOCK_PROMO_DEAL_CARDS.map((card) => {
        const promo = MOCK_PROMO_BY_PRODUCT_ID[card.productId];
        return {
          promoProductId: promo?.promoProductId,
          productId: card.productId,
          productName: card.productName,
          productImage: card.productImage,
          category: card.category,
          brand: card.brand,
          storeId: card.storeId,
          storeName: card.storeName,
          dealPrice: card.dealPrice,
          originalPrice: card.originalPrice,
          dealDescription: card.dealDescription,
          badgeLabel: promo?.badgeLabel,
          coinReward: promo?.coinReward,
          spendThreshold: promo?.spendThreshold,
          status: "active",
          startsAt: new Date("2026-01-01T00:00:00.000Z").toISOString(),
          endsAt: new Date("2027-01-01T00:00:00.000Z").toISOString(),
          isFavorited: false,
        };
      }),
    );
  },

  // GET /promo-products/:id/progress
  (request: MockRequest) => {
    if (request.method !== "get") return null;
    const match = /^promo-products\/([^/]+)\/progress$/.exec(request.path);
    if (!match) return null;
    const promoId = decodeURIComponent(match[1]);
    const entry = Object.entries(MOCK_PROMO_BY_PRODUCT_ID).find(
      ([, meta]) => meta.promoProductId === promoId,
    );
    if (!entry) return notFound("Promo not found");
    const [, meta] = entry;
    const spend = Number((meta.spendThreshold * 0.6).toFixed(2));
    return ok({
      promoProductId: meta.promoProductId,
      spendThreshold: meta.spendThreshold,
      currentSpend: spend,
      progressPercent: Math.round((spend / meta.spendThreshold) * 100),
      claimsRemaining: 3,
      coinReward: meta.coinReward,
      status: "active",
      endsAt: new Date("2027-01-01T00:00:00.000Z").toISOString(),
    });
  },

  // GET /promo-products/:id
  (request: MockRequest) => {
    if (request.method !== "get") return null;
    const promoId = matchId(request.path, "promo-products");
    if (!promoId) return null;

    const entry = Object.entries(MOCK_PROMO_BY_PRODUCT_ID).find(
      ([, meta]) => meta.promoProductId === promoId,
    );
    if (!entry) return notFound("Promo not found");
    const [productId, meta] = entry;
    const product = MOCK_PRODUCTS.find((row) => row._id === productId);
    const store = MOCK_STORES.find((row) => product?.storeIds.includes(row._id));

    return ok({
      promoProductId: meta.promoProductId,
      productId,
      productName: product?.name,
      productImage: product?.images?.[0],
      description: product?.description,
      brand: product?.brand,
      category: product?.category,
      storeId: store?._id,
      storeName: store?.name,
      badgeLabel: meta.badgeLabel,
      coinReward: meta.coinReward,
      spendThreshold: meta.spendThreshold,
      status: "active",
      startsAt: new Date("2026-01-01T00:00:00.000Z").toISOString(),
      endsAt: new Date("2027-01-01T00:00:00.000Z").toISOString(),
    });
  },
];
