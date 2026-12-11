/**
 * Remaining low-traffic endpoints: events, organisations, cart, coupons,
 * ad campaigns, store product configs. These keep analytics/telemetry and
 * secondary screens from erroring without needing dedicated demo data.
 */

import { MOCK_PRODUCTS, MOCK_STORES } from "../data/catalog";
import { ok, type MockHandler, type MockRequest } from "../router";

export const mockMiscHandlers: MockHandler[] = [
  // ---------------------------------------------------------------- events
  (request: MockRequest) => {
    if (request.path !== "events" && !request.path.startsWith("events/")) return null;
    if (request.method === "get") return ok([]);
    return ok({ success: true, _id: `mock-event-${Date.now()}` });
  },

  // --------------------------------------------------------- organisations
  (request: MockRequest) => {
    if (request.path !== "organizations" && !request.path.startsWith("organizations/")) {
      return null;
    }
    if (request.method === "get") {
      return ok({
        _id: "mock-org-1",
        name: "Fyngo Demo Retail Group",
        loginURL: "https://fyngo.app",
        stores: MOCK_STORES.slice(0, 3),
      });
    }
    return ok({ success: true });
  },

  // ---------------------------------------------------------------- carts
  (request: MockRequest) => {
    if (request.path !== "carts" && !request.path.startsWith("carts/")) return null;
    if (request.method === "get") {
      return ok({
        _id: "mock-cart-1",
        items: MOCK_PRODUCTS.slice(0, 4).map((product, index) => ({
          productId: product._id,
          name: product.name,
          image: product.images?.[0],
          price: product.price,
          quantity: index + 1,
          storeId: MOCK_STORES[index % MOCK_STORES.length]._id,
        })),
        subtotal: 12.75,
        total: 12.75,
        itemCount: 4,
      });
    }
    return ok({ success: true });
  },

  // -------------------------------------------------------------- coupons
  (request: MockRequest) => {
    if (request.path !== "coupons" && !request.path.startsWith("coupons/")) return null;
    if (request.method === "get") {
      return ok(
        MOCK_PRODUCTS.slice(0, 5).map((product, index) => ({
          _id: `mock-coupon-${index}`,
          name: `${10 + index * 5}% off ${product.name}`,
          code: `FY${10 + index * 5}`,
          type: "percentage",
          value: 10 + index * 5,
          minSpend: 5,
          expiresAt: new Date(Date.now() + 20 * 86_400_000).toISOString(),
          storeId: MOCK_STORES[index % MOCK_STORES.length]._id,
        })),
      );
    }
    return ok({ success: true });
  },

  // --------------------------------------------------------- ad campaigns
  (request: MockRequest) => {
    if (request.path !== "ad-campaigns" && !request.path.startsWith("ad-campaigns/")) {
      return null;
    }
    if (request.method === "get") return ok([]);
    return ok({ success: true });
  },

  // ------------------------------------------------- store product configs
  (request: MockRequest) => {
    if (
      request.path !== "store-product-configs" &&
      !request.path.startsWith("store-product-configs/")
    ) {
      return null;
    }
    return ok({
      _id: "mock-config-1",
      storeId: MOCK_STORES[0]._id,
      categories: ["Snacks", "Drinks", "Household"],
      lowStockThreshold: 5,
    });
  },

  // --------------------------------------------------------- password reset
  (request: MockRequest) => {
    if (!request.path.startsWith("password-reset")) return null;
    return ok({ message: "Password reset code sent. In demo mode use 123456.", expiresIn: 600 });
  },

  // ------------------------------------------------------------ push token
  (request: MockRequest) => {
    if (!request.path.includes("push-token")) return null;
    return ok({ success: true });
  },
];
