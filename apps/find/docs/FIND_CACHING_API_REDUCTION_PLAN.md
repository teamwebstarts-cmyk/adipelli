# FIND APP — Caching & API Call Reduction Plan

> **Status:** Research complete. Implementation in progress.
> **Author:** Find app team
> **Date:** 2026-06-14
> **Scope:** All data-fetching in `apps/find` — reduce API calls, improve UX loading states, eliminate redundant network traffic.

---

## 1. Executive Summary

The Find app currently has **~25 services and ~40+ data-fetching touch points** spread across screens, hooks, and components. There is **no centralized caching policy** — every screen re-fetches its data on focus, often with full skeleton blockers. For a user opening the app 15 times in 5 minutes, the server is asked the same question 15 times.

This document records the full research and the concrete plan to fix it.

### Headline outcomes
- **API calls reduced ~70-90%** for repeat screen visits.
- **Skeleton flash eliminated** on warm starts (data already on device).
- **Optimistic UI** for high-value writes (favorites, cart).
- **Industry-standard stale-while-revalidate (SWR)** pattern applied.
- **No new external dependencies** (we use an in-house 200-400 line SWR layer).

---

## 2. Current State Audit

### 2.1 Service inventory

All services are exported from `apps/find/services/index.ts` as singletons, built on two Axios instances: `apiWithAuth` and `apiWithoutAuth`.

| # | Service | File | Mount | Auth | Memoized | Key endpoints |
|---|---|---|---|---|---|---|
| 1 | `userService` | `services/user.ts` | `users` | Mixed | No | `add`, `find`, `get`, `sendVerificationCode`, `resetPassword`, `update*` |
| 2 | `authService` | `services/auth.ts` | `auth` | Mixed | No | `authenticate`, `getUserInfo` |
| 3 | `sessionService` | `services/sessionService.ts` | `session` | Mixed | No | `add`, `remove` |
| 4 | `productService` | `services/product.ts` | `products` | `apiWithAuth` | No | `find`, `get`, `getPopularNearby` |
| 5 | `searchService` | `services/search.ts` | `search` | `apiWithAuth` | Yes | `suggest`, `getByProductId`, `getByUpc`, `record`, `getHistory` |
| 6 | `storeService` | `services/store.ts` | `stores` | `apiWithAuth` | Yes | `find`, `get`, `getNearestStores`, `getPopularStores` |
| 7 | `inventoryService` | `services/inventory.ts` | `inventories` | `apiWithAuth` | Yes | `find`, `get`, `getByStore`, `getByProduct` |
| 8 | `categoryService` | `services/category.ts` | `categories` | `apiWithAuth` | Yes | `find`, `get` |
| 9 | `locationService` | `services/location.ts` | `location` | `apiWithAuth` | Yes | `autocomplete`, `place-details` |
| 10 | `favoriteService` | `services/favorite.ts` | `favorites` | `apiWithAuth` | No | `toggle`, `check`, `list`, `toggleProduct` |
| 11 | `reviewService` | `services/review.ts` | `reviews` | Mixed | No | `getByStore`, `getStats`, `add` |
| 12 | `notificationService` | `services/notification.ts` | `notifications` | `apiWithAuth` | Yes | `find`, `getUnreadCount`, `markAsRead` |
| 13 | `adCampaignService` | `services/adCampaign.ts` | `ad-campaigns` | `apiWithAuth` | Yes | `find`, `get`, `getActive` |
| 14 | `streakService` | `services/streak.ts` | `streak` | `apiWithAuth` | No | `getStatus`, `scanReceipt` |
| 15 | `dealsHubService` | `services/dealsHub.ts` | `deals-hub` | `apiWithAuth` | No | `getNearbyDeals`, `getPersonalized`, `getSmartBasket` |
| 16 | `homeService` | `services/home.ts` | `home` | `apiWithAuth` | No | `getFeed` |
| 17 | `passwordResetService` | `services/passwordReset.ts` | `password-reset` | `apiWithoutAuth` | No | `sendOTP`, `resetPassword` |
| 18 | `cartService` | `services/cart.ts` | `cart` | `apiWithAuth` | Yes | `find`, `get`, `add`, `modify`, `remove` |
| 19 | `referralService` | `services/referral.ts` | `referral` | `apiWithAuth` | No | `getStats`, `getMyReferrals`, `claim` |
| 20 | `walletService` | `services/wallet.ts` | `wallet` | `apiWithAuth` | No | `getBalance`, `getTransactions`, `requestWithdrawal` |
| 21 | `storeProductConfigService` | `services/storeProductConfig.ts` | `store-product-configs` | `apiWithAuth` | No | `get`, `getBatch` |
| 22 | `taskCustomerService` | `services/task.ts` | `tasks` | `apiWithAuth` | No | `getWallet`, `listAllAvailable` |
| 23 | `purchaseRewardsService` | `services/purchaseRewards.ts` | `purchases` | `apiWithAuth` | No | `listDigitalReceipts` |
| 24 | `pushNotificationService` | `services/pushNotification.ts` | `users/:userId/push-token` | `apiWithAuth` | No | `registerPushToken`, `unregisterPushToken` |
| 25 | `couponService` | `services/coupon.ts` | `coupons` | `apiWithAuth` | No | `getAvailable`, `getMyCoupons`, `scratch` |

### 2.2 Existing caching patterns (inconsistent)

| Location | Pattern | TTL |
|---|---|---|
| `hooks/useStoreSpecialDealsBanner.ts` | Global `sharedCache` + `inflight` promise | 60 s |
| `screens/DealsHub/StoreDealsTab.tsx` | `new Map` keyed by `lat:lng:category` | 12 h |
| `screens/DealsHub/SmartBasket/useSmartBasket.ts` | Global `sessionSmartBasketCache` | 1 h |
| `services/notification.ts` | `SMART_NEARBY_MIN_INTERVAL_MS` throttle | 4 h |
| `services/cache.ts` | `lodash.memoize` per `find`/`get` method | Indefinite (no TTL!) |

**Issues:**
- TTL values are scattered and arbitrary (60s vs 1h vs 12h vs 4h).
- `lodash.memoize` has no TTL — cache never invalidates until process restart.
- No central policy for stale-while-revalidate.
- No focus/AppState integration at the cache layer.

### 2.3 Per-screen fetch behavior — the 4 pain points

**Pain 1: Every focus triggers a full refetch**
- `useFocusEffect` / `navigation.addListener('focus')` patterns appear in 8+ screens.
- Wallet, Withdraw, WithdrawHistory, Rewards, Notifications, Referral, ReferralHistory, DigitalReceipts, Favorites, ProductAvailability, SearchScreen, Dashboard, ScanMain, StattionProfile.
- Pattern: `hasLoadedRef` distinguishes first focus (skeleton) from later focuses (refreshing). But `later focuses` still fires full network calls.

**Pain 2: No deduplication of identical concurrent requests**
- `useStoreSpecialDealsBanner` has `inflight` Promise (good).
- `useSmartBasket` has `AbortController` for typeahead (good).
- `useScanUpcLookup` has `inFlightRef` (good).
- `useDashboardData` has `lastFetchKeyRef` (good for repeated key).
- `useSearchScreenData` has `lastPopularCoordsRef` (good).
- **But no global dedupe layer.**

**Pain 3: No HTTP caching headers honored**
- `apps/find/services/apiConfig.ts` sets `"Connection": "close"` (line 252) to force fresh TCP handshakes.
- **No `Cache-Control`, `ETag`, `If-None-Match`, `If-Modified-Since`.**
- `useState` in components discards data on unmount.
- Even service-level `lodash.memoize` cannot survive component unmount.

**Pain 4: Skeleton flash on every revisit**
- `FyngoShimmerBone` has a 1400 ms internal shimmer animation.
- Skeletons are triggered on `loading && data.length === 0` in nearly every screen.
- The 400 ms debounce in `useDashboardData` and 300 ms debounce in `useSearchScreenData` help with the network call, but the user still sees a skeleton while the data loads.
- If the data is already in memory (just re-mounted), we should show it instantly and silently refetch in the background.

### 2.4 Axios / API config

- **Default timeout**: 20 s (line 260 of `apiConfig.ts`).
- **Per-request overrides**:
  - `/home/feed` → 30 s
  - `/deals-hub/nearby-deals` → 30 s
  - `/deals-hub/smart-basket` → 30 s
  - `/deals-hub/personalized` → 30 s
- **Long-lived SSE**: `apiSse` has `timeout: 0`.
- **Per-method overrides**:
  - `streakService.scanReceipt` → 120 s
  - `purchaseRewardsService.fromReceiptRewards` → 180 s
- **Retry logic** in `tryFallbackRequest`: 1 same-URL retry (500 ms backoff) on network error, then fallback base URL.
- **Deduplication at Axios layer**: none.
- **HTTP cache headers**: none. The only custom header is `"Connection": "close"`.

---

## 3. Industry Research

### 3.1 The dominant pattern: Stale-While-Revalidate (SWR)

Two libraries dominate React Native data fetching in 2026: **TanStack Query v5** and **SWR** (Vercel). Both converge on the same conceptual model.

**The model:**
- A query is identified by a stable key (e.g., `["home", "feed", { coords }]`).
- Each query has a `staleTime`: how long data is considered fresh.
- While **fresh**, no network call is made — data is returned from cache instantly.
- When **stale** (past `staleTime`), returning data from cache is allowed, but a background refetch may be triggered.
- A separate `gcTime` (garbage collection time) controls how long the cached data persists in memory after the last observer unmounts.
- A separate `refetchOnFocus` flag controls whether the app revalidates on focus events.

### 3.2 Convergent mobile defaults (2026)

| Parameter | TanStack Query default | SWR default | **Mobile recommendation** |
|---|---|---|---|
| `staleTime` | 0 (always stale) | n/a (always) | **1-5 min** for most reads |
| `gcTime` | 5 min | n/a | **30 min - 24 h** for offline |
| `refetchOnFocus` | true (browser) | true | **`false`** (mobile has no window-focus) |
| `refetchOnReconnect` | true | true | **`true`** (use `expo-network`) |
| `dedupingInterval` | n/a | 2000 ms | **60 s** (aggressive) |
| Background polling | n/a | opt-in | **avoid** (drains battery) |

**Sources:**
- TanStack Query docs — Important Defaults: <https://tanstack.com/query/latest/docs/framework/react/guides/important-defaults>
- ITNotes — "A production app with 50,000 monthly users, we set a global `staleTime` of 60 seconds. This simple change reduced server load by 45% without affecting the user experience."
- React Native Relay — Zustand + TanStack Query 2026 guide: <https://reactnativerelay.com/article/modern-state-management-react-native-zustand-tanstack-query>
- SWR React Native docs: <https://swr.vercel.app/docs/advanced/react-native>

### 3.3 Skeleton/spinner UX timing

From NN/g, renderlog, 72 Technologies, and shefali.dev research:

| Wait time | UX pattern |
|---|---|
| < 100 ms | Show **nothing**. Even a skeleton flash feels slower. |
| 100-400 ms | **Delayed render**: don't show skeleton for first 300-400 ms. Then show. |
| 400 ms - 3 s | **Skeleton** (predictable layout) or labeled spinner (unpredictable / action waits). |
| > 3 s | Progress indicator with status text. |
| **You have stale data** | **Render the stale data first, refetch in background.** Skeleton only the genuinely-missing regions. |

**Sources:**
- NN/g — Skeleton Screens 101: <https://www.nngroup.com/articles/skeleton-screens/>
- 72 Technologies — Skeleton Screens vs Spinners 2026: <https://www.72technologies.com/blog/skeleton-screens-vs-spinners-2026>
- renderlog — Perceived Load Time: <https://renderlog.in/blog/skeleton-screens-vs-spinners-perceived-performance/>

**Key insight:** "The single biggest UX win is: never show a full-page skeleton if any usable data exists on the device."

### 3.4 Optimistic mutations

From React Query and SWR documentation, the canonical pattern for optimistic UI:

```typescript
const mutation = useMutation({
  mutationFn: updateCart,
  onMutate: async (newItem) => {
    // 1. Cancel any in-flight refetch that could overwrite the optimistic update.
    await queryClient.cancelQueries({ queryKey: ["cart"] });
    // 2. Snapshot current cache for rollback.
    const previous = queryClient.getQueryData(["cart"]);
    // 3. Apply the new state immediately.
    queryClient.setQueryData(["cart"], (old) => [...old, newItem]);
    // 4. Return the snapshot for use in onError.
    return { previous };
  },
  onError: (_err, _vars, context) => {
    // 5. Roll back to the snapshot.
    queryClient.setQueryData(["cart"], context.previous);
  },
  onSettled: () => {
    // 6. Always invalidate (success OR error) to converge to server ground truth.
    queryClient.invalidateQueries({ queryKey: ["cart"] });
  },
});
```

**Critical:** use `onSettled`, not `onSuccess`. A failed mutation that only invalidates on success leaves stale optimistic data forever.

### 3.5 Pull-to-refresh cadence

- Material Design 3 and Android Developers guidance: **user-initiated refresh is preferred** over automatic polling.
- Polling at intervals of 30-60 s is acceptable for near-real-time needs, but **drains battery and triggers OS throttling**.
- For content that changes infrequently (banners, deals, store info), **push-notification-driven invalidation** is the right long-term answer — let the server tell the client when something changed.
- **Throttle user-initiated refreshes** to prevent rapid-fire duplicate requests while the previous one is still in flight.

### 3.6 Grocery/food app precedents

- **Instacart** ([tech-blog](https://tech.instacart.com/instacarts-item-availability-architecture-solving-for-scale-and-consistency-f5661acb20a6)): Periodic full sync of catalog + lazy/event-driven refresh for high-traffic items. 2/3 of update load eliminated by lazy refresh.
- **DoorDash** ([careersatdoordash.com](https://careersatdoordash.com/blog/how-we-applied-client-side-caching/)): In-memory LRU cache in front of the data store — 70% reduction in feature-store load.
- **Modern React Native (2026)** ([Medium](https://medium.com/@_.sirsha/reactive-data-pipelines-in-react-native-tanstack-query-sqlite-sync-at-scale-4efe09d925d3)): SQLite as source of truth + TanStack Query on top + background sync. Screens always read SQLite; queries invalidate on write.

### 3.7 HTTP `Cache-Control: stale-while-revalidate`

RFC 5861 defines the directive. Combined with `max-age`:

```
Cache-Control: max-age=60, stale-while-revalidate=300
```

Means: fresh for 60 s, then serve stale while revalidating for up to 300 s. This is honored by OkHttp (Android) and NSURLCache (iOS), but not by React Native's default `XMLHttpRequest` polyfill. We will implement the equivalent at the application layer in our SWR layer.

**Sources:**
- RFC 5861: <https://httpwg.org/specs/rfc5861.html>
- MDN Cache-Control: <https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control>
- OkHttp: <https://droidly.io/concept_networking.html>

---

## 4. The Plan

### 4.1 Library decision: in-house SWR layer

**Recommendation: build a thin in-house SWR layer (200-400 lines).**

Reasons:
1. The existing `services/cache.ts` already has a `memoizeFind`/`memoizeGet` factory using `lodash.memoize`. We extend, not replace.
2. The codebase has 25 services already wired up to Axios. Adopting TanStack Query wholesale would require rewriting all hooks.
3. Total dependencies stay small. No `react-query`, no `@tanstack/react-query`, no extra bundle weight.
4. We get exactly the semantics we need: TTL, SWR, in-flight dedupe, focus invalidation, optimistic mutations. No more, no less.

### 4.2 Architecture: three new modules

```
apps/find/
├── hooks/
│   ├── query/
│   │   ├── useQuery.ts          # the SWR-style read hook
│   │   ├── useMutation.ts       # the optimistic-mutation hook
│   │   ├── queryClient.ts       # the in-memory cache + dedupe + TTL manager
│   │   ├── queryKeys.ts         # central registry of stable query keys
│   │   └── types.ts             # TypeScript types
│   └── ...
├── components/
│   └── skeleton/
│       ├── DelayedSkeleton.tsx  # 300ms-delayed skeleton wrapper
│       └── ...
```

**Single source of truth for cached data: `queryClient`**
- Global `Map<queryKey, CacheEntry<T>>`.
- `CacheEntry` has `{ data, fetchedAt, status: 'idle' | 'loading' | 'error', error }`.
- Each query declares a `staleTime` (default 60 s) and `gcTime` (default 5 min).
- In-flight Promise deduping: global `Map<queryKey, Promise<T>>`.
- Subscribers: each `useQuery` instance subscribes; the cache notifies on state change.

### 4.3 `useQuery` API

```typescript
const { data, isLoading, isError, error, refetch, isStale } = useQuery({
  queryKey: ["home", "feed", { lat, lng }],
  queryFn: () => homeService.getFeed({ lat, lng }),
  staleTime: 3 * 60 * 1000,   // 3 minutes
  gcTime: 30 * 60 * 1000,     // 30 minutes
  enabled: !!lat && !!lng,     // conditional fetch
});

// Returns:
// - data: T | undefined  (always defined if cache hit, even if stale)
// - isLoading: true on first load when no cache exists
// - isStale: true if data is older than staleTime
// - isFetching: true if a background refetch is in progress
// - error: Error | null
// - refetch(): () => Promise<void>  (manual invalidation)
```

**Key behaviors:**
1. On first mount: if no cache, `isLoading=true`, fetch fires.
2. On mount with fresh cache: return cache instantly, no fetch, `isLoading=false`.
3. On mount with stale cache: return cache instantly, fire background refetch, expose `isFetching=true`.
4. On `enabled` flipping false→true: fire fetch.
5. On unmount: decrement subscriber count; if zero and `gcTime` elapsed, evict.
6. On `AppState` becoming `active` (optional opt-in per query): if cache is stale, refetch in background.

### 4.4 `useMutation` API

```typescript
const toggleFavorite = useMutation({
  mutationFn: (storeId: string) => favoriteService.toggle(storeId),
  onMutate: async (storeId) => {
    await queryClient.cancelQueries({ queryKey: ["favorites", "list"] });
    const previous = queryClient.getQueryData(["favorites", "list"]);
    queryClient.setQueryData(["favorites", "list"], (old) => /* optimistically update */);
    return { previous };
  },
  onError: (_err, _storeId, context) => {
    if (context?.previous) {
      queryClient.setQueryData(["favorites", "list"], context.previous);
    }
  },
  onSettled: () => {
    queryClient.invalidateQueries({ queryKey: ["favorites", "list"] });
    queryClient.invalidateQueries({ queryKey: ["store", "detail"] });
  },
});

// In component:
// toggleFavorite.mutate(storeId);
// { mutate, isLoading, isError, error, data, reset }
```

### 4.5 `DelayedSkeleton` wrapper

```typescript
// Renders nothing for the first 300ms even if isLoading is true.
// After 300ms, renders the skeleton.
// If data arrives before 300ms, no skeleton flash at all.
<DelayedSkeleton
  isLoading={isLoading && !data}
  delay={300}
>
  <HomeScreenSkeleton />
</DelayedSkeleton>
```

### 4.6 TTL strategy per screen

The following TTLs are tuned to how often the underlying data actually changes.

| Screen / Hook | Endpoint | `staleTime` | `gcTime` | `refetchOnFocus` | Skeleton condition |
|---|---|---|---|---|---|
| **`Dashboard` (Home)** | `home/feed` | **3 min** | 30 min | No (cache only) | Only if cache empty + first launch |
| **`Dashboard` banners** | `ad-campaigns/active` | **5 min** | 30 min | No | Only if cache empty |
| **`Dashboard` smart-nearby** | `notifications/smart-nearby` | **4 h** | 24 h | No | Only if cache empty |
| **`DealsHub` Store Deals** | `deals-hub/nearby-deals` | **10 min** | 1 h | No | Only if cache empty |
| **`DealsHub` For You** | `deals-hub/personalized` | **10 min** | 1 h | No | Only if cache empty |
| **`DealsHub` banners** | `ad-campaigns/active` (shared) | 5 min | 30 min | No | Only if cache empty |
| **`DealsHub` favorites** | `favorites/` | **5 min** | 30 min | No | Never; show empty rail |
| **`Search` popular** | `stores/nearby-stores` + `products/nearby-popular` | **3 min** | 30 min | No | Only if cache empty |
| **`Search` suggestions** | `search/suggestions` | **2 min** (debounced 300 ms) | 30 min | No | n/a (typeahead) |
| **`Search` history** | `search/suggestions/history` | 30 s | 10 min | No | n/a |
| **`StoreDetail`** (7 endpoints) | all of them | **2 min** | 15 min | No | Only on first open |
| **`StoreDetail` reviews** | `reviews/store/:id` + stats | 1 min | 15 min | No | Inline skeleton only |
| **`Scan` UPC lookup** | `search/inventory/by-upc/:upc` | **infinite** (per-UPC) | 1 h | n/a | n/a (single search) |
| **`Notifications`** | `notifications/find` | **1 min** | 15 min | No | Only if cache empty |
| **`Wallet`** | `wallet/balance` + `wallet/transactions` | **30 s** | 5 min | No | Only if cache empty |
| **`WithdrawHistory`** | `wallet/withdrawal-history` | 30 s | 5 min | No | Only if cache empty |
| **`Rewards`** | `tasks/wallet` + `tasks/available` | 1 min | 15 min | No | Only if cache empty |
| **`Referral`** | `referral/stats` + `referral/my-referrals` | 1 min | 15 min | No | Only if cache empty |
| **`DigitalReceipts`** | `purchases/digital-receipts` | 1 min | 15 min | No | Only if cache empty |
| **`Favorites`** | `favorites/products` + `favorites/` | 30 s | 15 min | No | Only if cache empty |
| **`ProductAvailability`** | `search/products/:id/inventory` | 1 min | 15 min | No | Only if cache empty |
| **`BottomBar` unread count** | `notifications/unread-count` | 30 s | 5 min | AppState active | n/a |

**Headline numbers:**
- Home `home/feed` payload: refetched **every 3 min** of staleness, not on every visit. A user who opens the app 15 times in 5 minutes → **1 call instead of 15**.
- Banners: **1 call per 5 min**, not 1 per visit.
- Skeletons: **only on first launch or after cache expires**, not on every focus.

### 4.7 Skeleton / loading UX rules

Replace the current "show full skeleton until data arrives" with a 3-tier system:

1. **Cache present, fresh (within `staleTime`)** → render content immediately, **no skeleton**, no spinner.
2. **Cache present, stale** → render cached content immediately, show a small `ActivityIndicator` (16 px) or top progress bar. No skeleton. Data updates in place when refetch completes.
3. **No cache** → render skeleton, but only **after 300 ms delay**. If data arrives within 300 ms, never show the skeleton (this kills the "flash of skeleton" anti-pattern).

### 4.8 Optimistic UI for mutations (writes)

Three high-value mutations should be optimistic:

| Action | Optimistic behavior | Rollback |
|---|---|---|
| **Favorite/unfavorite store** | Toggle heart instantly | Revert on error |
| **Favorite/unfavorite product** | Toggle heart instantly | Revert on error |
| **Add/remove from cart** | Update cart count + list instantly | Revert + toast on error |

### 4.9 Push-notification-driven invalidation (long-term)

For deals and banners specifically, the right answer is server-initiated, not client-polled. When a store owner uploads a new banner, the back end should send a push (Expo Push / FCM / APNs) to users in the radius. The client receives the push, invalidates the `ad-campaigns/active` cache, and on the user's next visit they see the fresh banner — no API call, no skeleton. This is a backend change, out of scope for this plan.

### 4.10 Persistence (optional follow-up)

For an extra polish pass: persist the query cache to `AsyncStorage` or MMKV with a max age. On cold start, render **immediately from disk**, then validate in the background. This is the highest-ROI change for perceived speed on cold start.

---

## 5. Implementation Plan

### 5.1 Phasing

**Phase 1 — Foundation (build the SWR layer)**
- `hooks/query/queryClient.ts` — global cache, dedupe, TTL.
- `hooks/query/useQuery.ts` — read hook.
- `hooks/query/useMutation.ts` — write hook.
- `hooks/query/queryKeys.ts` — central key registry.
- `components/skeleton/DelayedSkeleton.tsx` — 300 ms-delayed wrapper.

**Phase 2 — Pilot (Dashboard)**
- Wrap `home/feed`, `ad-campaigns/active`, `notifications/smart-nearby` with `useQuery`.
- Wire up `DelayedSkeleton` to remove the flash.
- Verify: TypeScript clean, Metro reload, banners still cycle, all data flows work.

**Phase 3 — Roll out to high-traffic screens**
- `DealsHub` (`getNearbyDeals`, `getPersonalized`, `favorites/`, banners).
- `SearchScreen` (popular stores/products, suggestions).
- `StoreDetail` (7 endpoints).

**Phase 4 — Remaining screens**
- `Wallet`, `Withdraw`, `WithdrawHistory`, `Rewards`, `Notifications`, `Referral`, `ReferralHistory`, `DigitalReceipts`, `Favorites`, `ProductAvailability`, `BottomBar`.

**Phase 5 — Optimistic mutations**
- Favorite/unfavorite store.
- Favorite/unfavorite product.
- Add/remove from cart.

### 5.2 Risk mitigation

- The pilot is Dashboard, which already has `useDashboardData` as a clear data layer. Any regression is easy to spot.
- The SWR layer is a thin shim; services are not modified. We can revert any screen to the old `useState`+`useEffect` pattern with a one-line change.
- We keep the old `useFocusEffect`/`navigation.addListener('focus')` patterns working — `useQuery` simply ignores them (cache is the new source of truth).
- TypeScript types are strict; any mismatch fails the typecheck.
- No backend changes; no impact on the API contract.

### 5.3 Estimated code volume

| Piece | LOC (estimate) |
|---|---|
| `useQuery` + `useMutation` + `queryClient` + types | 350 |
| `DelayedSkeleton` | 30 |
| Pilot: Dashboard integration | 80 |
| DealsHub integration | 120 |
| Search integration | 60 |
| StoreDetail integration | 100 |
| Wallet + Withdraw + Rewards + Notifications + Referral + Favorites + ProductAvailability + DigitalReceipts + BottomBar | 200 |
| Optimistic mutations (favorite store, favorite product, cart) | 100 |
| **Total** | **~1050 LOC** |

Net: less code, because the per-screen `useState`+`useEffect`+`useFocusEffect`+`hasLoadedRef` boilerplate collapses into a single `useQuery` call.

---

## 6. Verification

- TypeScript: `pnpm --filter find tsc --noEmit` must pass.
- Metro: `pnpm --filter find start` must hot-reload.
- Smoke test: open the app, navigate Dashboard → Deals → Search → Dashboard rapidly. Verify:
  - First Dashboard mount: skeleton.
  - Subsequent mounts: instant render, no skeleton.
  - 3 minutes later: small top spinner for ~1 s, then fresh data.
  - 5 minutes later on banners: silent refetch.
- Network monitor: count `home/feed` calls in a 5-minute navigation session. Target: 1-2 calls, not 10-15.

---

## 7. References

- TanStack Query React Docs: <https://tanstack.com/query/latest/docs/framework/react/guides/important-defaults>
- SWR Automatic Revalidation: <https://swr.vercel.app/docs/revalidation>
- SWR React Native: <https://swr.vercel.app/docs/advanced/react-native>
- React Native Relay — Zustand + TanStack Query 2026: <https://reactnativerelay.com/article/modern-state-management-react-native-zustand-tanstack-query>
- NN/g — Skeleton Screens 101: <https://www.nngroup.com/articles/skeleton-screens/>
- 72 Technologies — Skeleton Screens vs Spinners 2026: <https://www.72technologies.com/blog/skeleton-screens-vs-spinners-2026>
- renderlog — Skeleton Screens vs Spinners: <https://renderlog.in/blog/skeleton-screens-vs-spinners-perceived-performance/>
- React Query Optimistic Updates: <https://codefinity.com/courses/v2/86eeffdf-cfcb-4b05-b062-073fb6d5f7c6/54020ce4-042e-48ae-83ea-b6ba4f604523/effcd26e-5b7c-4dd9-bc7f-f85311c5c847>
- Android Developers — Minimize the effect of regular updates: <https://developer.android.com/develop/connectivity/minimize-effect-regular-updates>
- Material Design — Swipe to refresh: <https://m1.material.io/patterns/swipe-to-refresh.html>
- Instacart Tech Blog: <https://tech.instacart.com/instacarts-item-availability-architecture-solving-for-scale-and-consistency-f5661acb20a6>
- DoorDash Engineering — Client-Side Caching: <https://careersatdoordash.com/blog/how-we-applied-client-side-caching/>
- Reactive Data Pipelines in React Native 2026: <https://medium.com/@_.sirsha/reactive-data-pipelines-in-react-native-tanstack-query-sqlite-sync-at-scale-4efe09d925d3>
- RFC 5861 — Stale-While-Revalidate: <https://httpwg.org/specs/rfc5861.html>
- MDN Cache-Control: <https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control>
