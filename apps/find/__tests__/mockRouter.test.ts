/**
 * Guard rails for the mock API layer.
 *
 * These tests are the safety net for the demo build: they assert that every
 * screen-driving endpoint returns usable data, so a screenshot run never
 * lands on an empty screen or an error toast.
 */

import { resolveMockRoute } from "../mock/router";
import { MOCK_ENABLED, MOCK_TOKEN, MOCK_USER } from "../mock/config";

function call(
  method: string,
  path: string,
  options: { params?: Record<string, unknown>; body?: unknown } = {},
) {
  return resolveMockRoute({
    method,
    path,
    params: options.params ?? {},
    body: options.body,
  });
}

describe("mock mode configuration", () => {
  it("is enabled by default", () => {
    expect(MOCK_ENABLED).toBe(true);
  });

  it("exposes a demo token and user", () => {
    expect(MOCK_TOKEN).toBeTruthy();
    expect(MOCK_USER.email).toContain("@");
    expect(MOCK_USER.onboardingCompleted).toBe(true);
  });
});

describe("auth endpoints never block the tester", () => {
  it("accepts any email + password", () => {
    const result = call("post", "auth", {
      body: { authType: "local", username: "tester@example.com", password: "anything" },
    });
    expect(result.status).toBe(200);
    expect((result.data as { authToken: string }).authToken).toBeTruthy();
    expect((result.data as { user: { role: string } }).user.role).toBe("customer");
  });

  it("accepts a phone number as the identifier", () => {
    const result = call("post", "auth", {
      body: { authType: "local", username: "+15550001111", password: "x" },
    });
    expect(result.status).toBe(200);
    expect((result.data as { user: { phone: string } }).user.phone).toBe("+15550001111");
  });

  it("accepts a plain user id", () => {
    const result = call("post", "auth", {
      body: { authType: "local", username: "cus1000001", password: "x" },
    });
    expect(result.status).toBe(200);
  });

  it("accepts google sign-in without a real token", () => {
    const result = call("post", "auth", { body: { authType: "google" } });
    expect(result.status).toBe(200);
  });

  it("only rejects a completely empty submission", () => {
    const result = call("post", "auth", { body: {} });
    expect(result.status).toBe(400);
  });

  it("exchanges an auth token for a session", () => {
    const result = call("post", "session", { body: { authToken: "any" } });
    expect(result.status).toBe(200);
    expect((result.data as { token: string }).token).toBe(MOCK_TOKEN);
  });
});

describe("home feed", () => {
  it("returns categories, banners, deals and stores", () => {
    const result = call("post", "home/feed", { body: { lat: 52.95, lng: -1.15 } });
    const feed = result.data as {
      categories: unknown[];
      banners: unknown[];
      topDeals: unknown[];
      stores: unknown[];
      rewardsSummary: { coins: number };
      storeFilters: unknown[];
    };

    expect(result.status).toBe(200);
    expect(feed.categories.length).toBeGreaterThan(0);
    expect(feed.banners.length).toBeGreaterThan(0);
    expect(feed.topDeals.length).toBeGreaterThan(0);
    expect(feed.stores.length).toBeGreaterThan(0);
    expect(feed.storeFilters.length).toBeGreaterThan(0);
    expect(feed.rewardsSummary.coins).toBeGreaterThan(0);
  });

  it("filters stores by storeType", () => {
    const result = call("post", "home/feed", { body: { storeFilter: "gas_station" } });
    const stores = (result.data as { stores: { storeType: string }[] }).stores;
    expect(stores.length).toBeGreaterThan(0);
    expect(stores.every((store) => store.storeType === "gas_station")).toBe(true);
  });
});

describe("catalog endpoints", () => {
  it("lists stores", () => {
    const result = call("get", "stores");
    expect(Array.isArray(result.data)).toBe(true);
    expect((result.data as unknown[]).length).toBeGreaterThan(5);
  });

  it("returns a store detail with a product shelf", () => {
    const result = call("get", "stores/mock-store-001");
    const store = result.data as { name: string; products: unknown[] };
    expect(store.name).toBeTruthy();
    expect(store.products.length).toBeGreaterThan(0);
  });

  it("returns product availability", () => {
    const result = call("get", "suggestions/inventory/by-product/mock-product-001");
    const payload = result.data as { product: { name: string }; availability: unknown[] };
    expect(payload.product.name).toBeTruthy();
    expect(payload.availability.length).toBeGreaterThan(0);
  });

  it("returns categories", () => {
    const result = call("get", "categories");
    expect((result.data as unknown[]).length).toBeGreaterThan(3);
  });
});

describe("search", () => {
  it("finds products by name", () => {
    const result = call("get", "suggestions", { params: { q: "coca" } });
    const payload = result.data as { products: { name: string }[] };
    expect(payload.products.length).toBeGreaterThan(0);
    expect(payload.products[0].name.toLowerCase()).toContain("coca");
  });

  it("returns history for an empty query", () => {
    const result = call("get", "suggestions", { params: { q: "" } });
    const payload = result.data as { historyFirst: unknown[]; trending: unknown[] };
    expect(payload.historyFirst.length).toBeGreaterThan(0);
    expect(payload.trending.length).toBeGreaterThan(0);
  });
});

describe("deals", () => {
  it("returns nearby deals with coupons and store groups", () => {
    const result = call("post", "deals-hub/nearby-deals", { body: { limit: 20 } });
    const payload = result.data as {
      deals: unknown[];
      coupons: unknown[];
      storeGroups: unknown[];
      categories: string[];
    };
    expect(payload.deals.length).toBeGreaterThan(0);
    expect(payload.coupons.length).toBeGreaterThan(0);
    expect(payload.storeGroups.length).toBeGreaterThan(0);
    expect(payload.categories.length).toBeGreaterThan(0);
  });

  it("returns a smart basket with comparison items", () => {
    const result = call("post", "deals-hub/smart-basket", { body: {} });
    const payload = result.data as {
      basketItems: unknown[];
      comparisonItems: unknown[];
      estimatedSavings: number;
    };
    expect(payload.basketItems.length).toBeGreaterThan(0);
    expect(payload.comparisonItems.length).toBeGreaterThan(0);
    expect(payload.estimatedSavings).toBeGreaterThan(0);
  });

  it("returns promo top deals with coin rewards", () => {
    const result = call("get", "promo-products/top-deals");
    const promos = result.data as { coinReward: number; promoProductId: string }[];
    expect(promos.length).toBeGreaterThan(0);
    expect(promos[0].coinReward).toBeGreaterThan(0);
    expect(promos[0].promoProductId).toBeTruthy();
  });
});

describe("rewards, wallet and referrals", () => {
  it("returns reward tasks", () => {
    const result = call("get", "tasks/customer-available");
    expect((result.data as unknown[]).length).toBeGreaterThan(0);
  });

  it("returns digital receipts", () => {
    const result = call("get", "purchase-rewards/my-digital-receipts");
    const payload = result.data as { receipts: unknown[]; totalCoins: number };
    expect(payload.receipts.length).toBeGreaterThan(0);
    expect(payload.totalCoins).toBeGreaterThan(0);
  });

  it("returns wallet balance", () => {
    const result = call("get", "wallet/balance");
    const payload = result.data as {
      balance: { balance: number };
      limits: { minWithdrawalAmount: number };
      paypal: { linked: boolean };
    };
    expect(payload.balance.balance).toBeGreaterThan(0);
    expect(payload.limits.minWithdrawalAmount).toBeGreaterThan(0);
    expect(payload.paypal.linked).toBe(true);
  });

  it("returns referral stats and history", () => {
    const stats = call("get", "referral/stats");
    const referrals = call("get", "referral/my-referrals");
    expect((stats.data as { referralCode: string }).referralCode).toBeTruthy();
    expect((referrals.data as { referrals: unknown[] }).referrals.length).toBeGreaterThan(0);
  });
});

describe("favourites persist", () => {
  it("toggles a product on and back off", () => {
    const on = call("post", "favorites/products/toggle", { body: { productId: "mock-product-002" } });
    expect((on.data as { status: string }).status).toBe("added");

    const list = call("get", "favorites/products");
    expect(
      (list.data as { _id: string }[]).some((row) => row._id === "mock-product-002"),
    ).toBe(true);

    const off = call("post", "favorites/products/toggle", { body: { productId: "mock-product-002" } });
    expect((off.data as { status: string }).status).toBe("removed");
  });
});

describe("unknown endpoints degrade gracefully", () => {
  it("returns an empty list for an unmapped GET instead of throwing", () => {
    const result = call("get", "some/unmapped/endpoint");
    expect(result.status).toBe(200);
    expect(result.missed).toBe(true);
    expect(Array.isArray(result.data)).toBe(true);
  });

  it("returns a success envelope for an unmapped POST", () => {
    const result = call("post", "some/unmapped/action", { body: {} });
    expect(result.status).toBe(200);
    expect(result.missed).toBe(true);
  });
});
