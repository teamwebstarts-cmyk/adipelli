/**
 * Mock axios adapter — installed in `apiConfig.ts` when
 * `MOCK_CONFIG.enabled` is true. It pattern-matches the request URL
 * and HTTP method and returns a synthetic response. Every handler
 * returns a plain object that the service layer casts into the
 * expected shape (e.g. `IStore[]`, `IProduct`, `IDealCard[]`).
 *
 * Behavior contract:
 *   - `config.url` is the part AFTER the baseURL (axios strips it).
 *   - `config.params` is the parsed query string as an object.
 *   - `config.data` may be a JSON string (axios stringifies) or an
 *     object — we tolerate both.
 *   - The returned object is wrapped in an `AxiosResponse`-shaped
 *     promise so it goes through axios's standard response pipeline.
 *   - Every handler simulates a small network delay so loading
 *     skeletons are visible.
 */

import { isMockModeEnabled, MOCK_CONFIG } from "./mockMode";
import {
  MOCK_CATEGORIES,
  MOCK_STORES,
  MOCK_PRODUCTS,
  MOCK_DEALS,
  MOCK_BANNERS,
  MOCK_NOTIFICATIONS,
  MOCK_WALLET_INFO,
  MOCK_TRANSACTIONS,
  MOCK_WITHDRAWALS,
  getFavoriteStoresList,
  getFavoriteProductsList,
  MOCK_REFERRAL_CODE,
  MOCK_REFERRAL_STATS,
  MOCK_REFERRALS,
  MOCK_REWARDS_WALLET,
  MOCK_TIERS,
  MOCK_EARN_TRANSACTIONS,
  MOCK_REDEEM_TRANSACTIONS,
  MOCK_TASKS,
  MOCK_REVIEWS,
  MOCK_COFFEE_STREAK_ENROLLMENTS,
  MOCK_PROMO_PRODUCTS,
  MOCK_RECEIPTS,
  MOCK_USER,
  MOCK_AUTH_TOKEN,
  MOCK_SIGN_IN_RESPONSE,
  MOCK_SIGN_UP_RESPONSE,
  MOCK_SESSION_RESPONSE,
  MOCK_OTP_RESPONSE,
  MOCK_FORGOT_PASSWORD_RESPONSE,
  MOCK_RESET_PASSWORD_RESPONSE,
  MOCK_GENERIC_SUCCESS,
  makeUserFromId,
  getStoreById,
  getProductById,
  getReviewsByStore,
  getReviewStats,
  withDistance,
  buildHomeFeed,
  buildNearbyDealsResponse,
  buildPersonalizedDealsResponse,
  buildSmartBasketResponse,
  buildSmartBasketSearchResponse,
  buildSavedSmartBaskets,
  getSearchResponse,
  getSearchSuggestions,
  getInventoryByProductId,
  getInventoryByUpc,
  SEARCH_HISTORY,
} from "./mockData";
import {
  getStreakStatusForStore,
  getStreakHistoryForStore,
  getStreakPartnerStoresResponse,
  getStreakScanResponse,
} from "./mockData/coffeeStreak";

type AnyConfig = {
  url?: string;
  method?: string;
  params?: Record<string, any> | undefined;
  data?: any;
  headers?: Record<string, any>;
  baseURL?: string;
};

type AxiosResponseShape<T> = {
  data: T;
  status: number;
  statusText: string;
  headers: Record<string, string>;
  config: AnyConfig;
  request?: any;
};

const MIN_LATENCY_MS = 200;
const MAX_LATENCY_MS = 500;

function sleep(): Promise<void> {
  const ms = MIN_LATENCY_MS + Math.random() * (MAX_LATENCY_MS - MIN_LATENCY_MS);
  return new Promise((r) => setTimeout(r, ms));
}

function ok<T>(data: T, config: AnyConfig): AxiosResponseShape<T> {
  return {
    data,
    status: 200,
    statusText: "OK",
    headers: {},
    config,
    request: {},
  };
}

function parseBody<T = any>(data: any): T {
  if (data == null) return {} as T;
  if (typeof data === "string") {
    try {
      return JSON.parse(data) as T;
    } catch {
      return {} as T;
    }
  }
  if (typeof data === "object") return data as T;
  return {} as T;
}

function pathOnly(url: string): string {
  // Strip protocol+host, drop query string, normalize leading slash.
  // axios has already done the heavy lifting; we just want the path
  // portion so pattern matching is consistent.
  //
  // Service code sometimes builds URLs without a leading slash (e.g.
  // `users/${id}`) which axios happily forwards to the adapter as
  // `users/abc` rather than `/users/abc`. We normalize that here so
  // every handler can be written with a leading slash and still match.
  const noQuery = url.split("?")[0];
  let path: string;
  if (noQuery.startsWith("http")) {
    try {
      path = new URL(noQuery).pathname;
    } catch {
      path = noQuery;
    }
  } else {
    path = noQuery;
  }
  if (!path.startsWith("/")) path = "/" + path;
  return path;
}

function warnOnce(message: string): void {
  const w = globalThis as any;
  if (!w.__FIND_MOCK_WARNED__) w.__FIND_MOCK_WARNED__ = new Set();
  if (w.__FIND_MOCK_WARNED__.has(message)) return;
  w.__FIND_MOCK_WARNED__.add(message);
  // eslint-disable-next-line no-console
  console.warn(`[mockAdapter] ${message}`);
}

type Handler = (config: AnyConfig, parsed: { path: string; method: string; body: any; query: Record<string, any> }) => any;

function match(method: string, pattern: string | RegExp): Handler | undefined {
  const upper = method.toUpperCase();
  return (config) => {
    const path = pathOnly(config.url || "");
    if (typeof pattern === "string") {
      // Allow :param segments (e.g. /users/:id) and a trailing wildcard.
      const regex = new RegExp(
        "^" +
          pattern
            .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
            .replace(/:([a-zA-Z_][a-zA-Z0-9_]*)/g, "(?<$1>[^/]+)")
            .replace(/\*/g, ".*") +
          "$"
      );
      const m = path.match(regex);
      if (!m) return undefined;
      return { match: m, params: m.groups || {} };
    }
    const m = path.match(pattern);
    if (!m) return undefined;
    return { match: m, params: m.groups || {} };
  };
}

// The order of these handlers matters — the first match wins. We
// list the most specific paths first and fall back to generic list /
// get-by-id handlers at the bottom.
const HANDLERS: Array<{ method: string; pattern: string | RegExp; handle: (config: AnyConfig, params: Record<string, string>) => any }> = [];

function handle(method: string, pattern: string | RegExp, h: (config: AnyConfig, params: Record<string, string>) => any) {
  HANDLERS.push({ method: method.toUpperCase(), pattern, handle: h });
}

function safeQuery(config: AnyConfig): Record<string, any> {
  return config.params && typeof config.params === "object" ? config.params : {};
}

function safeBody(config: AnyConfig): any {
  return parseBody(config.data);
}

// ===== AUTH / SESSION / USER =====

handle("POST", "/auth", (c) => {
  // The Auth service POSTs to `${mountPath}` (no `/sign-in` suffix) for `authenticate()`.
  const body = safeBody(c);
  const authType = body?.authType ?? "local";
  if (authType === "google" || authType === "local") {
    return MOCK_SIGN_IN_RESPONSE;
  }
  return MOCK_SIGN_IN_RESPONSE;
});

handle("POST", "/auth/sign-in", () => MOCK_SIGN_IN_RESPONSE);
handle("POST", "/auth/sign-up", () => MOCK_SIGN_UP_RESPONSE);
handle("POST", "/auth/forgot-password", () => MOCK_FORGOT_PASSWORD_RESPONSE);
handle("POST", "/auth/verify-otp", () => ({ success: true, verified: true, message: "OTP verified" }));
handle("POST", "/auth/reset-password", () => MOCK_RESET_PASSWORD_RESPONSE);

handle("POST", "/session", () => MOCK_SESSION_RESPONSE);
handle("DELETE", "/session", () => ({ success: true }));

handle("POST", "/users", () => MOCK_SIGN_UP_RESPONSE);
handle("POST", "/users/bulk", () => MOCK_PRODUCTS.map((p) => ({ ...MOCK_USER, _id: p._id })));
handle("GET", "/users", () => [MOCK_USER]);

handle("GET", "/users/me", () => MOCK_USER);
handle("GET", "/users/:id", (c, p) => makeUserFromId(p.id));

handle("PUT", "/users/:id/password", () => ({ message: "Password updated" }));
handle("POST", "/users/send-verification-code", () => ({ message: "Verification code sent", email: MOCK_USER.email, expiresIn: 300 }));
handle("POST", "/users/verify-email", () => ({ message: "Email verified", email: MOCK_USER.email, verified: true }));
handle("POST", "/users/send-forgot-password-code", () => MOCK_FORGOT_PASSWORD_RESPONSE);
handle("POST", "/users/reset-password", () => MOCK_RESET_PASSWORD_RESPONSE);
handle("POST", "/users/send-phone-verification-code", () => ({ message: "Code sent", phone: MOCK_USER.phone, expiresIn: 300 }));
handle("POST", "/users/verify-phone", () => ({ message: "Phone verified", phone: MOCK_USER.phone, verified: true }));
handle("POST", "/users/send-verification-code-for-deletion", () => ({ message: "Code sent", email: MOCK_USER.email, expiresIn: 300 }));
handle("POST", "/users/send-phone-verification-code-for-deletion", () => ({ message: "Code sent", phone: MOCK_USER.phone, expiresIn: 300 }));
handle("POST", "/users/update-email", () => ({ message: "Email updated", email: MOCK_USER.email }));
handle("POST", "/users/update-phone", () => ({ message: "Phone updated", phone: MOCK_USER.phone }));
handle("DELETE", "/users/:id", () => ({ message: "Account deleted", deleted: true }));

// Recent locations
handle("GET", "/users/:id/recent-locations", () => [
  { id: "rl_1", type: "Home", address: "100 Market St, San Francisco, CA", lat: 37.7749, lng: -122.4194, label: "Home", timestamp: new Date().toISOString() },
  { id: "rl_2", type: "Work", address: "350 Mission St, San Francisco, CA", lat: 37.7894, lng: -122.3942, label: "Work", timestamp: new Date(Date.now() - 86400000).toISOString() },
  { id: "rl_3", type: "Other", address: "900 North Point St, San Francisco, CA", lat: 37.8059, lng: -122.4196, label: "Ghirardelli Square", timestamp: new Date(Date.now() - 172800000).toISOString() },
]);
handle("POST", "/users/:id/recent-locations", (c, p) => {
  const body = safeBody(c);
  const loc = body?.location ?? {};
  return [{ id: loc.id ?? "rl_new", ...loc, timestamp: new Date().toISOString() }];
});
handle("DELETE", "/users/:id/recent-locations/:locationId", () => undefined);

// ===== PASSWORD RESET =====
handle("POST", "/password-reset/forgot-password", () => MOCK_FORGOT_PASSWORD_RESPONSE);
handle("POST", "/password-reset/reset-password", () => MOCK_RESET_PASSWORD_RESPONSE);

// ===== HOME =====
handle("POST", "/home/feed", (c) => {
  const body = safeBody(c);
  return buildHomeFeed({
    lat: body?.lat,
    lng: body?.lng,
    storeLimit: body?.storeLimit,
    dealLimit: body?.dealLimit,
    categoryId: body?.categoryId,
    storeFilter: body?.storeFilter,
  });
});

// ===== CATEGORIES =====
handle("GET", "/categories", () => MOCK_CATEGORIES);
handle("GET", "/categories/:id", (c, p) => MOCK_CATEGORIES.find((cat) => cat._id === p.id) ?? MOCK_CATEGORIES[0]);
handle("POST", "/categories", (c) => ({ _id: "cat_new", ...safeBody(c) }));
handle("PATCH", "/categories/:id", (c, p) => ({ _id: p.id, ...safeBody(c) }));
handle("PUT", "/categories/:id", (c, p) => ({ _id: p.id, ...safeBody(c) }));
handle("DELETE", "/categories/:id", () => MOCK_CATEGORIES[0]);

// ===== STORES =====
handle("GET", "/stores", () => MOCK_STORES);
handle("GET", "/stores/nearby-stores", (c) => {
  // POST /stores/nearby-stores — but if it's a GET (just in case)
  const body = safeBody(c);
  return MOCK_STORES.map((s) => withDistance(s, body?.lat ?? 37.7749, body?.lng ?? -122.4194));
});
handle("POST", "/stores/nearby-stores", (c) => {
  const body = safeBody(c);
  return MOCK_STORES.map((s) => withDistance(s, body?.lat ?? 37.7749, body?.lng ?? -122.4194));
});
handle("POST", "/stores/nearby-popular", (c) => {
  const body = safeBody(c);
  return MOCK_STORES.slice(0, 10).map((s) => withDistance(s, body?.lat ?? 37.7749, body?.lng ?? -122.4194));
});
handle("GET", "/stores/:id", (c, p) => getStoreById(p.id) ?? MOCK_STORES[0]);
handle("POST", "/stores", (c) => ({ _id: "store_new", ...safeBody(c) }));
handle("PATCH", "/stores/:id", (c, p) => ({ _id: p.id, ...safeBody(c) }));
handle("DELETE", "/stores/:id", () => MOCK_STORES[0]);
handle("PUT", "/stores/:id/gas-price", () => ({
  effectiveGasStationPrice: 4.39,
  gasStationPrice: 4.39,
  effectiveGasStationPrices: {
    regularCash: 4.39,
    regularCredit: 4.49,
    midgradeCash: 4.59,
    midgradeCredit: 4.69,
    dieselCash: 4.79,
    dieselCredit: 4.89,
  },
}));

// ===== PRODUCTS =====
handle("GET", "/products", () => MOCK_PRODUCTS);
handle("GET", "/products/:id", (c, p) => getProductById(p.id) ?? MOCK_PRODUCTS[0]);
handle("POST", "/products", (c) => ({ _id: "prod_new", ...safeBody(c) }));
handle("PATCH", "/products/:id", (c, p) => ({ _id: p.id, ...safeBody(c) }));
handle("DELETE", "/products/:id", () => MOCK_PRODUCTS[0]);
handle("POST", "/products/nearby-popular", (c) => {
  const body = safeBody(c);
  const lat = body?.lat ?? 37.7749;
  const lng = body?.lng ?? -122.4194;
  return MOCK_PRODUCTS.slice(0, 12).map((p) => {
    const store = MOCK_STORES.find((s) => s._id === p.storeId);
    if (!store) return p;
    const enriched = withDistance(store, lat, lng);
    return {
      ...p,
      storeName: store.name,
      storeLogo: store.photos?.[0],
      distanceText: enriched.__distanceText,
      distanceMeters: enriched.__distanceMeters,
    };
  });
});

// ===== INVENTORIES =====
handle("GET", "/inventories", () => MOCK_PRODUCTS.map((p) => ({ storeId: p.storeId, products: [p] })));
handle("GET", "/inventories/:id", (c, p) => MOCK_PRODUCTS.find((pr) => pr._id === p.id) ?? MOCK_PRODUCTS[0]);
handle("GET", "/inventories/store/:storeId", (c, p) => ({
  storeId: p.storeId,
  products: MOCK_PRODUCTS.filter((pr) => pr.storeId === p.storeId),
}));
handle("GET", "/inventories/by-product/:productId", (c, p) => getInventoryByProductId(p.productId));
handle("POST", "/inventories", (c) => ({ _id: "inv_new", ...safeBody(c) }));
handle("PATCH", "/inventories/:id", (c, p) => ({ _id: p.id, ...safeBody(c) }));
handle("DELETE", "/inventories/:id", () => MOCK_PRODUCTS[0]);

// ===== CART =====
handle("GET", "/cart", () => MOCK_PRODUCTS.slice(0, 3).map((p) => ({ _id: "cart_" + p._id, items: [{ productId: p._id, qty: 1 }], total: p.price })));
handle("GET", "/cart/:id", () => ({ _id: "cart_1", items: MOCK_PRODUCTS.slice(0, 3).map((p) => ({ productId: p._id, qty: 1 })), total: 24.5 }));
handle("POST", "/cart", (c) => ({ _id: "cart_new", ...safeBody(c) }));
handle("PATCH", "/cart/:id", (c, p) => ({ _id: p.id, ...safeBody(c) }));
handle("DELETE", "/cart/:id", () => ({ _id: "cart_1" }));

// ===== CATEGORIES (alias) =====
handle("GET", "/categories/:id/products", (c, p) => MOCK_PRODUCTS.filter((pr) => pr.category === p.id).slice(0, 10));

// ===== ORGANIZATIONS =====
handle("GET", "/organizations", () => [
  { _id: "org_1", name: "Fyngo Inc.", slug: "fyngo", domain: "fyngo.app" },
]);
handle("GET", "/organizations/:id", () => ({ _id: "org_1", name: "Fyngo Inc.", slug: "fyngo", domain: "fyngo.app" }));

// ===== EVENTS =====
handle("GET", "/events", () => [
  { _id: "evt_1", name: "Fall Promo", description: "20% off all groceries", startDate: new Date().toISOString() },
  { _id: "evt_2", name: "Coffee Streak Bonus", description: "Earn double coins this week", startDate: new Date().toISOString() },
]);
handle("GET", "/events/:id", () => ({ _id: "evt_1", name: "Fall Promo", description: "20% off all groceries" }));

// ===== AD CAMPAIGNS =====
handle("GET", "/ad-campaigns", () => MOCK_BANNERS);
handle("GET", "/ad-campaigns/active", () => MOCK_BANNERS);
handle("GET", "/ad-campaigns/:id", () => MOCK_BANNERS[0]);
handle("POST", "/ad-campaigns", () => MOCK_BANNERS[0]);

// ===== NOTIFICATIONS =====
handle("GET", "/notifications", () => MOCK_NOTIFICATIONS);
handle("GET", "/notifications/:id", (c, p) => MOCK_NOTIFICATIONS.find((n) => n._id === p.id) ?? MOCK_NOTIFICATIONS[0]);
handle("POST", "/notifications", () => MOCK_NOTIFICATIONS[0]);
handle("PATCH", "/notifications/:id", () => MOCK_NOTIFICATIONS[0]);
handle("DELETE", "/notifications/:id", () => MOCK_NOTIFICATIONS[0]);
handle("GET", "/notifications/unread", () => MOCK_NOTIFICATIONS.filter((n) => !n.read));
handle("GET", "/notifications/unread-count", () => ({ userId: MOCK_USER._id, count: MOCK_NOTIFICATIONS.filter((n) => !n.read).length }));
handle("PUT", "/notifications/:id/read", () => MOCK_NOTIFICATIONS[0]);
handle("PUT", "/notifications/mark-all-read", () => ({ modifiedCount: 4 }));
handle("POST", "/notifications/smart-nearby", () => ({ created: true }));

// ===== SEARCH =====
handle("GET", "/suggestions", (c) => {
  const q = safeQuery(c).q ?? safeQuery(c).query ?? "";
  const lat = safeQuery(c).lat;
  const lng = safeQuery(c).lng;
  return getSearchResponse(q, lat, lng);
});
handle("GET", "/search", (c) => {
  const q = safeQuery(c).q ?? safeQuery(c).query ?? "";
  const lat = safeQuery(c).lat;
  const lng = safeQuery(c).lng;
  return getSearchResponse(q, lat, lng);
});
handle("POST", "/search/reindex", () => ({ ok: true, reindexed: true }));
handle("GET", "/search/inventory/by-product/:productId", (c, p) => getInventoryByProductId(p.productId));
handle("GET", "/search/inventory/by-upc/:upc", (c, p) => getInventoryByUpc(p.upc));
handle("GET", "/search/history", () => ({ history: SEARCH_HISTORY.map((term, i) => ({ id: `h_${i}`, term, type: "query", timestamp: new Date(Date.now() - i * 86400000).toISOString() })) }));
handle("POST", "/search/history", () => ({ success: true }));
handle("DELETE", "/search/history", () => ({ success: true }));
handle("DELETE", "/search/history/:id", () => ({ success: true }));

// ===== LOCATION =====
handle("GET", "/location/autocomplete", (c) => {
  const q = (safeQuery(c).query ?? safeQuery(c).q ?? "").toLowerCase();
  const suggestions = [
    { placeId: "p1", description: "100 Market St, San Francisco, CA" },
    { placeId: "p2", description: "350 Mission St, San Francisco, CA" },
    { placeId: "p3", description: "1 Ferry Building, San Francisco, CA" },
    { placeId: "p4", description: "1455 Market St, San Francisco, CA" },
    { placeId: "p5", description: "900 North Point St, San Francisco, CA" },
    { placeId: "p6", description: "2 Marina Blvd, San Francisco, CA" },
    { placeId: "p7", description: "199 Fremont St, San Francisco, CA" },
    { placeId: "p8", description: "865 Market St, San Francisco, CA" },
    { placeId: "p9", description: "1 Dr Carlton B Goodlett Pl, San Francisco, CA" },
    { placeId: "p10", description: "101 California St, San Francisco, CA" },
    { placeId: "p11", description: "345 Spear St, San Francisco, CA" },
    { placeId: "p12", description: "888 Brannan St, San Francisco, CA" },
    { placeId: "p13", description: "1255 Battery St, San Francisco, CA" },
    { placeId: "p14", description: "1700 Owens St, San Francisco, CA" },
    { placeId: "p15", description: "3251 20th St, San Francisco, CA" },
    { placeId: "p16", description: "2 New Montgomery St, San Francisco, CA" },
    { placeId: "p17", description: "525 Market St, San Francisco, CA" },
    { placeId: "p18", description: "600 Montgomery St, San Francisco, CA" },
    { placeId: "p19", description: "388 Market St, San Francisco, CA" },
    { placeId: "p20", description: "1 Embarcadero Ctr, San Francisco, CA" },
  ];
  if (!q) return suggestions;
  return suggestions.filter((s) => s.description.toLowerCase().includes(q));
});
handle("GET", "/location/place-details", (c) => {
  const placeId = safeQuery(c).placeId ?? "p1";
  const ALL = [
    { formattedAddress: "100 Market St, San Francisco, CA", lat: 37.7944, lng: -122.3949 },
    { formattedAddress: "350 Mission St, San Francisco, CA", lat: 37.7905, lng: -122.3961 },
    { formattedAddress: "1 Ferry Building, San Francisco, CA", lat: 37.7955, lng: -122.3937 },
    { formattedAddress: "1455 Market St, San Francisco, CA", lat: 37.7762, lng: -122.4172 },
    { formattedAddress: "900 North Point St, San Francisco, CA", lat: 37.8059, lng: -122.4204 },
    { formattedAddress: "2 Marina Blvd, San Francisco, CA", lat: 37.8061, lng: -122.4331 },
    { formattedAddress: "199 Fremont St, San Francisco, CA", lat: 37.7896, lng: -122.3923 },
    { formattedAddress: "865 Market St, San Francisco, CA", lat: 37.7842, lng: -122.4076 },
  ];
  // Pick deterministically by the last digit of the placeId (p1 -> idx 0, etc.)
  const idx = Math.max(0, Math.min(ALL.length - 1, parseInt(String(placeId).replace(/\D/g, ""), 10) - 1));
  const pick = ALL[idx] || ALL[0];
  return { ...pick, placeId };
});
handle("GET", "/location/directions", (c) => {
  // Return a richer directions payload with multiple route alternatives
  // so the NavigationScreen and ViewOnMapScreen can show distance + ETA
  // for each travel mode. Polylines are short OSRM-encoded sample paths.
  const origin = safeQuery(c).origin ?? "37.7749,-122.4194";
  const destination = safeQuery(c).destination ?? "37.7849,-122.4094";
  const baseDistance = 1.2; // miles
  return {
    points: "_p~iF~ps|U_ulLnnqC_mqNvxq`@",
    distance: `${baseDistance.toFixed(1)} mi`,
    duration: "5 min",
    origin,
    destination,
    routes: [
      {
        mode: "car",
        points: "_p~iF~ps|U_ulLnnqC_mqNvxq`@",
        distance: "1.2 mi",
        duration: "5 min",
      },
      {
        mode: "bike",
        points: "_p~iF~ps|U_ulLnnqC_mqNvxq`@",
        distance: "1.4 mi",
        duration: "9 min",
      },
      {
        mode: "walk",
        points: "_p~iF~ps|U_ulLnnqC_mqNvxq`@",
        distance: "1.2 mi",
        duration: "26 min",
      },
      {
        mode: "transit",
        points: "_p~iF~ps|U_ulLnnqC_mqNvxq`@",
        distance: "1.3 mi",
        duration: "7 min",
      },
    ],
  };
});
handle("GET", "/location/reverse-geocode", () => ({
  formattedAddress: "350 Mission St, San Francisco, CA",
  city: "San Francisco",
  state: "CA",
  country: "USA",
  postalCode: "94105",
  lat: 37.7905,
  lng: -122.3961,
}));
handle("GET", "/location/recent", () => MOCK_STORES.slice(0, 6).map((s, i) => {
  const coords = s.location?.geo?.coordinates ?? [0, 0];
  return {
    id: s._id,
    name: s.name,
    address: s.location?.address,
    lat: coords[1],
    lng: coords[0],
    lastUsed: new Date(Date.now() - i * 3600_000).toISOString(),
  };
}));
handle("GET", "/location/saved", () => MOCK_STORES.slice(0, 8).map((s) => {
  const coords = s.location?.geo?.coordinates ?? [0, 0];
  return {
    id: s._id,
    name: s.name,
    address: s.location?.address,
    lat: coords[1],
    lng: coords[0],
    label: ["Home", "Work", "Gym", "Parents", "Other"][Math.floor(Math.random() * 5)],
  };
}));

// ===== FAVORITES =====
handle("POST", "/favorites/toggle", (c) => {
  const body = safeBody(c);
  return { status: "added", stationId: body?.stationId };
});
handle("GET", "/favorites/check/:stationId", () => ({ isFavorite: true }));
handle("GET", "/favorites/", () => getFavoriteStoresList());
handle("GET", "/favorites", () => getFavoriteStoresList());
handle("POST", "/favorites/products/toggle", (c) => {
  const body = safeBody(c);
  return { status: "added", productId: body?.productId };
});
handle("GET", "/favorites/products/check/:productId", () => ({ isFavorite: true }));
handle("GET", "/favorites/products", () => getFavoriteProductsList());

// ===== REVIEWS =====
handle("POST", "/reviews", (c) => {
  const body = safeBody(c);
  return {
    _id: "rev_new",
    storeId: body?.storeId,
    rating: body?.rating,
    comment: body?.comment,
    user: MOCK_USER,
    createdAt: new Date().toISOString(),
  };
});
handle("PATCH", "/reviews/:id", (c, p) => ({ _id: p.id, ...safeBody(c) }));
handle("DELETE", "/reviews/:id", () => ({ message: "Review deleted" }));
handle("GET", "/reviews/store/:storeId", (c, p) => ({
  reviews: getReviewsByStore(p.storeId),
  pagination: { page: 1, limit: 20, total: 0, totalPages: 1 },
}));
handle("GET", "/reviews/store/:storeId/stats", (c, p) => getReviewStats(p.storeId));
handle("GET", "/reviews/store/:storeId/user", () => null);

// ===== STREAK =====
handle("GET", "/streak/status/:storeId", (c, p) => getStreakStatusForStore(p.storeId));
handle("GET", "/streak/history/:storeId", (c, p) => getStreakHistoryForStore(p.storeId));
handle("GET", "/streak/partner-stores", () => getStreakPartnerStoresResponse());
handle("POST", "/streak/scan", (c) => {
  const body = safeBody(c);
  return getStreakScanResponse(body?.storeId ?? MOCK_STORES[0]._id);
});
handle("POST", "/streak/enrollments", () => MOCK_COFFEE_STREAK_ENROLLMENTS[0]);
handle("GET", "/streak/enrollments", () => MOCK_COFFEE_STREAK_ENROLLMENTS);
handle("GET", "/coffee-streak/enrollments", () => MOCK_COFFEE_STREAK_ENROLLMENTS);
handle("GET", "/coffee-streak-enrollments/enrollments", () => MOCK_COFFEE_STREAK_ENROLLMENTS);
handle("GET", "/coffee-streak-enrollments", () => MOCK_COFFEE_STREAK_ENROLLMENTS);

// ===== REFERRAL =====
handle("POST", "/referral/generate", () => ({ referralCode: MOCK_REFERRAL_CODE, referralLink: `https://fyngo.app/r/${MOCK_REFERRAL_CODE}` }));
handle("GET", "/referral/stats", () => MOCK_REFERRAL_STATS);
handle("GET", "/referral/my-referrals", () => ({ referrals: MOCK_REFERRALS, total: MOCK_REFERRALS.length, page: 1, limit: 20 }));
handle("POST", "/referral/track", () => ({ success: true, message: "Referral tracked" }));
handle("GET", "/referral/can-claim", () => ({ canClaim: true, claimStatus: "completed" }));
handle("GET", "/referral/claim-status", () => ({
  isReferred: true,
  referredByCode: "SARAH-2026",
  step1Complete: true,
  step2Complete: true,
  rewardCredited: true,
  rewardAmount: 5,
  referrerName: "Sarah Johnson",
}));
handle("GET", "/referral/validate/:code", () => ({ valid: true, referrerName: "Sarah Johnson", rewardAmount: 5 }));

// ===== WALLET =====
handle("GET", "/wallet/balance", () => MOCK_WALLET_INFO);
handle("GET", "/wallet/transactions", (c) => {
  const q = safeQuery(c);
  const page = Number(q.page ?? 1);
  const limit = Number(q.limit ?? 20);
  return {
    transactions: MOCK_TRANSACTIONS.slice((page - 1) * limit, page * limit),
    total: MOCK_TRANSACTIONS.length,
    page,
    limit,
  };
});
handle("POST", "/wallet/paypal/link", () => ({ success: true, emailMasked: "fr***@gmail.com" }));
handle("DELETE", "/wallet/paypal/link", () => ({ success: true, message: "PayPal unlinked" }));
handle("GET", "/wallet/paypal/status", () => MOCK_WALLET_INFO.paypal);
handle("POST", "/wallet/withdraw", () => ({
  success: true,
  message: "Withdrawal initiated",
  withdrawalId: "wd_mock_" + Date.now(),
  amount: 25,
  estimatedArrival: new Date(Date.now() + 2 * 86400000).toISOString(),
}));
handle("GET", "/wallet/withdrawals", (c) => {
  const q = safeQuery(c);
  const page = Number(q.page ?? 1);
  const limit = Number(q.limit ?? 20);
  return {
    withdrawals: MOCK_WITHDRAWALS.slice((page - 1) * limit, page * limit),
    total: MOCK_WITHDRAWALS.length,
    page,
    limit,
  };
});
handle("POST", "/wallet/withdraw/:id/cancel", () => ({ success: true, message: "Withdrawal cancelled" }));

// ===== TASKS =====
handle("GET", "/tasks/wallet", () => MOCK_REWARDS_WALLET);
handle("GET", "/tasks/customer-available", () => MOCK_TASKS);
handle("GET", "/tasks/:id", (c, p) => MOCK_TASKS.find((t) => t._id === p.id) ?? MOCK_TASKS[0]);

// ===== PURCHASE REWARDS =====
handle("GET", "/purchase-rewards", () => MOCK_TASKS);
handle("GET", "/purchase-rewards/:id", (c, p) => MOCK_TASKS.find((t) => t._id === p.id) ?? MOCK_TASKS[0]);
handle("POST", "/purchase-rewards", () => MOCK_TASKS[0]);
handle("PATCH", "/purchase-rewards/:id", (c, p) => ({ _id: p.id, ...safeBody(c) }));
handle("DELETE", "/purchase-rewards/:id", () => MOCK_TASKS[0]);

// ===== STORE PRODUCT CONFIGS =====
handle("GET", "/store-product-configs", (c) => {
  const q = safeQuery(c);
  return MOCK_PRODUCTS.filter((p) => p.storeId === q.storeId && p._id === q.productId).map((p) => ({
    _id: "spc_" + p._id,
    storeId: p.storeId,
    productId: p._id,
    enabled: true,
    price: p.price,
  }))[0] ?? null;
});
handle("POST", "/store-product-configs/batch", (c) => {
  const body = safeBody(c);
  const byProductId: Record<string, any> = {};
  (body?.productIds ?? []).forEach((id: string) => {
    byProductId[id] = { _id: "spc_" + id, storeId: body?.storeId, productId: id, enabled: true };
  });
  return { byProductId };
});

// ===== DEALS HUB =====
handle("POST", "/deals-hub/nearby-deals", (c) => {
  const body = safeBody(c);
  return buildNearbyDealsResponse({
    lat: body?.lat,
    lng: body?.lng,
    limit: body?.limit,
    sortBy: body?.sortBy,
    category: body?.category,
  });
});
handle("POST", "/deals-hub/personalized", (c) => {
  const body = safeBody(c);
  return buildPersonalizedDealsResponse({ lat: body?.lat, lng: body?.lng, limit: body?.limit });
});
handle("POST", "/deals-hub/smart-basket", (c) => {
  const body = safeBody(c);
  return buildSmartBasketResponse({ lat: body?.lat, lng: body?.lng, limit: body?.limit });
});
handle("POST", "/deals-hub/smart-basket/nearby", (c) => {
  const body = safeBody(c);
  return buildNearbyDealsResponse({ lat: body?.lat, lng: body?.lng, limit: body?.limit });
});
handle("POST", "/deals-hub/smart-basket/search", (c) => {
  const body = safeBody(c);
  return buildSmartBasketSearchResponse(body?.query ?? "");
});
handle("POST", "/deals-hub/smart-baskets", (c) => {
  const body = safeBody(c);
  return { _id: "sb_new", ...body, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
});
handle("GET", "/deals-hub/smart-baskets", () => buildSavedSmartBaskets());
handle("GET", "/deals-hub/smart-baskets/:id", (c, p) => buildSavedSmartBaskets().find((b) => b._id === p.id) ?? buildSavedSmartBaskets()[0]);
handle("PATCH", "/deals-hub/smart-baskets/:id", (c, p) => ({ _id: p.id, ...safeBody(c) }));
handle("DELETE", "/deals-hub/smart-baskets/:id", () => ({ success: true }));

// ===== PROMO PRODUCTS =====
handle("GET", "/promo-products/top-deals", () => MOCK_PROMO_PRODUCTS);
handle("GET", "/promo-products/:id", (c, p) => {
  const promo = MOCK_PROMO_PRODUCTS.find((pp) => pp._id === p.id) ?? MOCK_PROMO_PRODUCTS[0];
  return {
    promo,
    product: MOCK_PRODUCTS.find((pr) => pr._id === promo.productId),
    claim: null,
    userClaimsUsed: promo.userClaimsUsed,
    userSpendCurrentClaim: promo.userSpendCurrentClaim,
  };
});
handle("GET", "/promo-products/by-product/:productId", (c, p) => {
  return MOCK_PROMO_PRODUCTS.find((pp) => pp.productId === p.productId) ?? MOCK_PROMO_PRODUCTS[0];
});
handle("GET", "/promo-products/:id/progress", (c, p) => {
  const promo = MOCK_PROMO_PRODUCTS.find((pp) => pp._id === p.id) ?? MOCK_PROMO_PRODUCTS[0];
  return {
    promoProductId: promo._id,
    claimsUsed: promo.userClaimsUsed,
    maxClaims: promo.maxClaims,
    currentSpend: promo.userSpendCurrentClaim,
    spendThreshold: promo.spendThreshold,
    coinReward: promo.coinReward,
    totalEarned: promo.userClaimsUsed * promo.coinReward,
    cyclesRemaining: promo.remainingClaims,
    isComplete: promo.userClaimsUsed >= promo.maxClaims,
    totalProgressPercent: promo.totalProgressPercent,
    conditions: promo.conditions,
  };
});

// ===== MAIN ADAPTER FUNCTION =====

export async function mockAxiosAdapter(config: AnyConfig): Promise<AxiosResponseShape<any>> {
  if (!isMockModeEnabled()) {
    // Defensive fallback — should not happen because apiConfig only
    // installs us when mock mode is on, but if some weird code path
    // reaches us with mock mode off, throw a clean error.
    throw new Error("[mockAdapter] mockAxiosAdapter invoked but MOCK_CONFIG.enabled is false");
  }

  if (MOCK_CONFIG.logRequests) {
    // eslint-disable-next-line no-console
    console.log(`[mockAdapter] ${(config.method || "GET").toUpperCase()} ${config.url}`);
  }

  const method = (config.method || "GET").toUpperCase();
  const path = pathOnly(config.url || "");

  // Simulate a small network latency so loading skeletons are visible
  // when the user navigates between screens. We keep this short (200–500ms)
  // to avoid making the app feel sluggish.
  await sleep();

  for (const h of HANDLERS) {
    if (h.method !== method) continue;
    if (typeof h.pattern === "string") {
      const regex = new RegExp(
        "^" +
          h.pattern
            .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
            .replace(/:([a-zA-Z_][a-zA-Z0-9_]*)/g, "(?<$1>[^/]+)")
            .replace(/\*/g, ".*") +
          "$"
      );
      const m = path.match(regex);
      if (m) {
        const params = m.groups || {};
        const data = h.handle(config, params);
        return ok(data, config);
      }
    } else {
      const m = path.match(h.pattern);
      if (m) {
        const params = m.groups || {};
        const data = h.handle(config, params);
        return ok(data, config);
      }
    }
  }

  warnOnce(`Unhandled ${method} ${path} — returning empty result`);
  // Sensible defaults so the UI doesn't break on unknown endpoints.
  if (method === "GET") return ok([], config);
  if (method === "DELETE") return ok({ success: true }, config);
  return ok({}, config);
}
