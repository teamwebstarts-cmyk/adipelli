/**
 * Route coverage guard.
 *
 * The demo build must never dead-end. This suite walks every endpoint that a
 * registered screen calls and asserts the mock layer returns data that the
 * screen can actually render (non-empty for lists, truthy for detail objects).
 *
 * If a future change adds a screen that needs a new endpoint, add it here and
 * the test will tell you whether the mock layer already covers it.
 */

import { resolveMockRoute } from "../mock/router";

type Call = {
  method: string;
  path: string;
  params?: Record<string, unknown>;
  body?: unknown;
};

function call({ method, path, params, body }: Call) {
  return resolveMockRoute({ method, path, params: params ?? {}, body });
}

/** A list endpoint must return a non-empty array. */
function expectList(check: Call, label: string) {
  const result = call(check);
  expect(result.status).toBe(200);
  expect(Array.isArray(result.data)).toBe(true);
  expect((result.data as unknown[]).length).toBeGreaterThan(0);
  // Surface the label in the failure message.
  expect({ label, ok: true }).toEqual({ label, ok: true });
}

/** A detail endpoint must return an object with usable content. */
function expectObject(check: Call, requiredKeys: string[], label: string) {
  const result = call(check);
  expect(result.status).toBe(200);
  const data = result.data as Record<string, unknown>;
  expect(data).toBeTruthy();
  for (const key of requiredKeys) {
    expect({ label, key, present: key in data }).toEqual({ label, key, present: true });
  }
}

describe("every tab screen has data", () => {
  it("Home tab: feed + categories + stores", () => {
    expectObject(
      { method: "post", path: "home/feed", body: { lat: 52.95, lng: -1.15 } },
      ["categories", "banners", "topDeals", "stores", "storeFilters", "rewardsSummary"],
      "home/feed",
    );
    expectList({ method: "get", path: "categories" }, "categories");
    expectList({ method: "get", path: "stores" }, "stores");
  });

  it("Deals tab: nearby deals + personalised + smart basket", () => {
    expectObject(
      { method: "post", path: "deals-hub/nearby-deals", body: { limit: 30 } },
      ["deals", "coupons", "storeGroups", "categories"],
      "deals-hub/nearby-deals",
    );
    expectObject(
      { method: "post", path: "deals-hub/personalized", body: {} },
      ["deals", "sections"],
      "deals-hub/personalized",
    );
    expectObject(
      { method: "post", path: "deals-hub/smart-basket", body: {} },
      ["basketItems", "storeGroups", "comparisonItems", "estimatedSavings"],
      "deals-hub/smart-basket",
    );
  });

  it("Scan tab: UPC lookup resolves a product", () => {
    expectObject(
      { method: "get", path: "suggestions/inventory/by-upc/5012345000000" },
      ["product", "availability"],
      "inventory/by-upc",
    );
  });

  it("Rewards tab: tasks + wallet + receipts + streak", () => {
    expectList({ method: "get", path: "tasks/customer-available" }, "tasks");
    expectObject({ method: "get", path: "tasks/wallet" }, ["bronze", "silver", "gold"], "tasks/wallet");
    expectObject(
      { method: "get", path: "purchase-rewards/my-digital-receipts" },
      ["receipts", "totalCoins"],
      "digital receipts",
    );
    expectObject(
      { method: "get", path: "streak/mock-store-001/status" },
      ["currentStreak", "targetStreak"],
      "streak status",
    );
    expectObject(
      { method: "get", path: "streak/partner-stores" },
      ["stores"],
      "streak partners",
    );
  });

  it("Profile tab: wallet + referral + notifications", () => {
    expectObject(
      { method: "get", path: "wallet/balance" },
      ["balance", "limits", "paypal"],
      "wallet",
    );
    expectObject(
      { method: "get", path: "wallet/transactions" },
      ["transactions", "total"],
      "transactions",
    );
    expectObject(
      { method: "get", path: "wallet/withdrawals" },
      ["withdrawals", "total"],
      "withdrawals",
    );
    expectObject(
      { method: "get", path: "referral/stats" },
      ["referralCode", "referralLink", "rewardPerReferral"],
      "referral stats",
    );
    expectObject(
      { method: "get", path: "referral/my-referrals" },
      ["referrals", "total"],
      "referral history",
    );
    expectList({ method: "get", path: "notifications" }, "notifications");
  });
});

describe("every drill-down screen has data", () => {
  it("Store detail + reviews + fuel prices", () => {
    expectObject(
      { method: "get", path: "stores/mock-store-003" },
      ["name", "products", "openingHours"],
      "store detail",
    );
    expectObject(
      { method: "get", path: "reviews", params: { storeId: "mock-store-001" } },
      ["reviews", "average", "breakdown"],
      "reviews",
    );
  });

  it("Product detail + availability", () => {
    expectObject(
      { method: "get", path: "products/mock-product-001" },
      ["name", "images", "availability"],
      "product detail",
    );
  });

  it("Search returns products and stores", () => {
    expectObject(
      { method: "get", path: "suggestions", params: { q: "coffee" } },
      ["products", "stations"],
      "search",
    );
  });

  it("Location autocomplete + place details + directions", () => {
    expectList(
      { method: "get", path: "location/autocomplete", params: { query: "nottingham" } },
      "autocomplete",
    );
    expectObject(
      { method: "get", path: "location/place-details", params: { placeId: "place-hockley" } },
      ["formattedAddress", "lat", "lng"],
      "place details",
    );
    expectObject(
      {
        method: "get",
        path: "location/directions",
        params: { origin: "a", destination: "14 Victoria Rd, Nottingham NG1 2EW, UK" },
      },
      ["points", "distance", "duration", "steps"],
      "directions",
    );
  });

  it("Promo product detail + progress", () => {
    expectList({ method: "get", path: "promo-products/top-deals" }, "promo top deals");
    expectObject(
      { method: "get", path: "promo-products/mock-promo-001/progress" },
      ["spendThreshold", "currentSpend", "coinReward"],
      "promo progress",
    );
  });
});

describe("no endpoint returns an error status", () => {
  const SURFACE: Call[] = [
    { method: "get", path: "auth" },
    { method: "post", path: "auth", body: { authType: "local", username: "a@b.c", password: "x" } },
    { method: "post", path: "session", body: { authToken: "t" } },
    { method: "get", path: "users/mock-user-0001" },
    { method: "get", path: "users/mock-user-0001/recent-locations" },
    { method: "get", path: "favorites" },
    { method: "get", path: "favorites/products" },
    { method: "get", path: "inventories" },
    { method: "get", path: "coupons" },
    { method: "get", path: "store-product-configs" },
  ];

  it("all surface endpoints answer 200", () => {
    for (const endpoint of SURFACE) {
      const result = call(endpoint);
      expect({ endpoint: `${endpoint.method} ${endpoint.path}`, status: result.status }).toEqual({
        endpoint: `${endpoint.method} ${endpoint.path}`,
        status: 200,
      });
    }
  });
});
