/**
 * queryKeys — the central registry of stable cache keys.
 *
 * Why centralize?
 *  - Same key string across components, so cache hits actually work.
 *  - Refactor-safe: a typo in one screen invalidates the wrong key
 *    silently — a registry forces the key to be defined once.
 *  - IDE-friendly: Cmd+Click jumps to the definition.
 *
 * Conventions:
 *  - Keys are arrays (TanStack Query style).
 *  - Variable parts come last as a plain object so JSON.stringify
 *    produces a stable string.
 *  - NEVER include functions, Dates, or class instances in a key.
 */

export const queryKeys = {
  // --- Dashboard (Home) ---
  homeFeed: (params: { lat?: number; lng?: number } = {}) =>
    ["home", "feed", params] as const,
  rewardsSummary: () => ["home", "rewards-summary"] as const,
  homeBanners: (params: { lat?: number; lng?: number } = {}) =>
    ["ad-campaigns", "active", "banners", params] as const,
  smartNearby: () => ["notifications", "smart-nearby"] as const,
  categories: () => ["categories"] as const,

  // --- Deals Hub ---
  nearbyDeals: (params: { lat: number; lng: number; category?: string }) =>
    ["deals-hub", "nearby-deals", params] as const,
  /**
   * Cache key for the promo-products top-deals feed (the `/promo-products/top-deals`
   * endpoint). Reused by both `TopDealsList` and the Deals Hub "For You" tab,
   * so a single user navigating between them gets an instant render.
   */
  promoTopDeals: (params: { lat?: number; lng?: number; limit?: number } = {}) =>
    ["promo-products", "top-deals", params] as const,
  dealsHubBanners: (params: { lat?: number; lng?: number } = {}) =>
    ["ad-campaigns", "active", "deals-hub", params] as const,
  favoriteStores: () => ["favorites", "stores"] as const,

  // --- Smart Basket ---
  smartBasketSearch: (params: { q: string; lat?: number; lng?: number }) =>
    ["deals-hub", "smart-basket", "search", params] as const,
  smartBasketSaved: () => ["deals-hub", "smart-basket", "saved"] as const,
  smartBasketById: (id: string) => ["deals-hub", "smart-basket", id] as const,

  // --- Search ---
  nearestStores: (params: { lat: number; lng: number }) =>
    ["stores", "nearby", params] as const,
  popularProducts: (params: { lat: number; lng: number }) =>
    ["products", "nearby-popular", params] as const,
  searchSuggestions: (q: string) => ["search", "suggestions", q] as const,
  searchHistory: () => ["search", "history"] as const,

  // --- Store Detail ---
  store: (storeId: string) => ["stores", "detail", storeId] as const,
  storeInventory: (storeId: string) => ["inventories", "store", storeId] as const,
  storeInventoryPage: (
    storeId: string,
    params: { skip: number; limit: number; search?: string },
  ) => ["inventories", "store", storeId, "page", params] as const,
  storeProductConfigs: (storeId: string) =>
    ["store-product-configs", storeId] as const,
  storeReviews: (storeId: string) => ["reviews", "store", storeId] as const,
  storeReviewStats: (storeId: string) => ["reviews", "stats", storeId] as const,
  storeFavorite: (storeId: string) => ["favorites", "check", storeId] as const,
  storeBanners: (storeId: string) =>
    ["ad-campaigns", "active", "store", storeId] as const,

  // --- Scan ---
  upcLookup: (upc: string) => ["search", "upc", upc] as const,
  productAvailability: (productId: string, params: { lat?: number; lng?: number }) =>
    ["search", "products", productId, "inventory", params] as const,

  // --- Wallet / Withdraw ---
  walletBalance: () => ["wallet", "balance"] as const,
  walletTransactions: (page: number, pageSize: number) =>
    ["wallet", "transactions", page, pageSize] as const,
  withdrawalHistory: (page: number, pageSize: number) =>
    ["wallet", "withdrawals", page, pageSize] as const,

  // --- Rewards / Tasks ---
  tasksWallet: () => ["tasks", "wallet"] as const,
  availableTasks: () => ["tasks", "available"] as const,

  // --- Notifications ---
  notifications: (params: { userId?: string; channel?: string } = {}) =>
    ["notifications", "find", params] as const,
  unreadCount: (userId: string, channel: string) =>
    ["notifications", "unread-count", userId, channel] as const,

  // --- Referral ---
  referralStats: () => ["referral", "stats"] as const,
  myReferrals: (page: number, pageSize: number) =>
    ["referral", "my-referrals", page, pageSize] as const,

  // --- Digital Receipts ---
  digitalReceipts: () => ["purchases", "digital-receipts"] as const,

  // --- User / Session ---
  userSession: () => ["session", "user"] as const,

  // --- Favorites ---
  favoriteProducts: () => ["favorites", "products"] as const,
  favoriteAll: () => ["favorites"] as const,

  // --- Streak / Coffee ---
  streakStatus: () => ["streak", "status"] as const,
  streakPartnerStores: () => ["streak", "partner-stores"] as const,
  coffeeStreakEnrollments: () => ["coffee-streak", "enrollments"] as const,

  // --- Cart ---
  cart: () => ["cart"] as const,
  cartById: (cartId: string) => ["cart", cartId] as const,

  // --- Coupons ---
  availableCoupons: () => ["coupons", "available"] as const,
  myCoupons: () => ["coupons", "mine"] as const,

  // --- Promotional Products (Top Deals v2) ---
  promoProduct: (id: string) => ["promo-products", id] as const,
  promoProductByProductId: (productId: string) =>
    ["promo-products", "by-product", productId] as const,
  promoProgress: (promoId: string) => ["promo-products", promoId, "progress", "me"] as const,
} as const;

// ---------------------------------------------------------------------------
// TTL constants — exported here so screens can use the same numbers
// without re-declaring them. Adjusting these here adjusts everywhere.
// ---------------------------------------------------------------------------

export const queryTTL = {
  /** 1 minute. For volatile list data. */
  veryShort: 60_000,
  /** 30 seconds. For balance / count data that should feel "live". */
  nearRealtime: 30_000,
  /** 3 minutes. For Home, Search popular. */
  short: 3 * 60_000,
  /** 5 minutes. For banners, favorites lists. */
  medium: 5 * 60_000,
  /** 10 minutes. For deals. */
  long: 10 * 60_000,
  /** 30 minutes. */
  halfHour: 30 * 60_000,
  /** 1 hour. */
  hour: 60 * 60_000,
  /** 4 hours. */
  fourHours: 4 * 60 * 60_000,
  /** 24 hours. */
  day: 24 * 60 * 60_000,
  /** Effectively never expire while session is alive. */
  session: Number.POSITIVE_INFINITY,
} as const;

export const queryGC = {
  short: 5 * 60_000,
  medium: 15 * 60_000,
  long: 30 * 60_000,
  hour: 60 * 60_000,
  day: 24 * 60 * 60_000,
} as const;
