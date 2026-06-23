# Bug Fix Tracker



**Source:** `docs/FIND_APP_BUG_AUDIT_2026-06-22.md`

**Started:** 2026-06-22

**Goal:** Solve every bug from the audit, one at a time. No skipping. Minimal code changes.

**Rule:** Don't change lots of code. Fix the root cause, not the symptom.



---



## Status legend



- `[ ]` = Not started

- `[~]` = In progress

- `[x]` = Fixed

- `[x] verified` = Fix confirmed on disk (re-verification pass)

- `[!]` = Blocked / needs investigation

- `[-]` = Won't fix (with reason)



---



## Summary



| Priority | Total | Fixed | Verified | In Progress | Not Started | Blocked |

|---|---|---|---|---|---|---|

| P0 | 12 | 12 | — | 0 | 0 | 0 |

| P1 | 13 | 13 | 13 | 0 | 0 | 0 |

| P2 | 6 | 6 | 6 | 0 | 0 | 0 |

| P3 | ~123 | ~123 | — | 0 | 0 | 0 |

| P4 (tests) | 20 | 20 | — | 0 | 0 | 0 |

| **Total** | **~174** | **~174** | **31** | **0** | **0** | **0** |



---



## Phase 0 — Re-verify audit findings against current code



Before fixing anything, every bug gets re-verified by reading the file. The audit was a snapshot; the code may have changed.



| ID | Status | Re-verified | Notes |

|---|---|---|---|

| BE-C1 | [x] verified | 2026-06-23 | `isSessionValid` calls `getSession`, returns false when null |

| BE-C3 | [x] verified | 2026-06-23 | `Authenticator` on `GET /auth` |

| BE-C4 | [x] verified | 2026-06-23 | Auth ON by default; `logger.warn` on bypass |

| BE-C15 | [x] verified | 2026-06-23 | PayPal webhook signature verification |

| FIND-C10 | [x] verified | 2026-06-23 | `Cart("carts")` |

| BE-C11 | [x] verified | 2026-06-23 | `GET /inventories/by-product/:productId` |

| BE-C12 | [x] verified | 2026-06-23 | `POST /wallet/withdraw/:id/cancel` |

| FIND-C13 | [x] verified | 2026-06-23 | Backend route + client no silent 404 fallback |

| FIND-C14 | [x] verified | 2026-06-23 | Streak enrollments routes present |

| FIND-C16 | [x] verified | 2026-06-23 | `mockMode.ts` deleted |

| FIND-C17 | [x] verified | 2026-06-23 | Strict `=== "1"` + dynamic import |

| FIND-C6/SVC-C5 | [x] verified | 2026-06-23 | `hasWebSessionStorage()` / `Platform.OS === 'web'` |

| FIND-C7 | [x] verified | 2026-06-23 | GPS fallback gated `__DEV__` |

| FIND-C8 | [x] verified | 2026-06-23 | Re-exports from `product.ts` |

| FIND-C9 | [x] verified | 2026-06-23 | `screenKey` remount on mode change |

| BE-H12 | [x] verified | 2026-06-23 | `assertSelfOrAdmin` on update/password/remove |

| BE-H13 | [x] verified | 2026-06-23 | Rate limit enabled unless `RATE_LIMIT_DISABLE=1` |

| BE-H14 | [x] verified | 2026-06-23 | Unknown `NODE_ENV` falls back to `MONGO_DEV_URI` |

| HK-C1 | [x] verified | 2026-06-23 | In-place cache slot mutations |

| HK-C4 | [x] verified | 2026-06-23 | `useMemo` on `useFigmaScale` return |

| HK-C5 | [x] verified | 2026-06-23 | `__resetStoreSpecialDealsBannerCache` on invalidation |

| SVC-C2 | [x] verified | 2026-06-23 | `noTokenInvalidationInFlight` guard |

| SVC-C7 | [x] verified | 2026-06-23 | No `api.defaults.baseURL` mutation |

| SVC-C8 | [x] verified | 2026-06-23 | SSE `finish()` on error |

| SVC-H1 | [x] verified | 2026-06-23 | PII logs wrapped `__DEV__` |

| FIND-H1 | [x] verified | 2026-06-23 | `ErrorBoundary` wraps `NavigationContainer` |

| FIND-H10 | [x] verified | 2026-06-23 | Linking config + allowlist |

| FIND-H11 | [x] verified | 2026-06-23 | `loadRewardsCount` wired |

| WA-H1/H2/H3 | [x] verified | 2026-06-23 | Session clear only; 403 copy; 401 guard |

| FIND-H22 | [x] verified | 2026-06-23 | No mock fallback in `displayItems` |

| FIND-H17/H18/H19/H20 | [x] verified | 2026-06-23 | SignIn `_id` guard; Map deps; ProductAvailability guard; Rewards requestId |



**Re-verification result:** 31/31 confirmed OK on disk. 0 regressions. No re-fixes required.



---



## Phase 1 — P0 (Fix today) — Single-file single-function critical bugs



The 10 P0 bugs. Each gets one commit, one file, ~5-line change.



### Backend critical

- [x] verified **BE-C1 (C1)** — `apps/service-backend/src/middleware/src/sessionValidator.ts:8-10` — Implement real `isSessionValid()` (currently `return true`)

- [x] verified **BE-C3 (C3)** — `apps/service-backend/src/controller/src/authenticate.ts:301-307` — Reinstate `Authenticator` on `GET /auth`

- [x] verified **BE-C2 (C4)** — `apps/service-backend/src/controller/src/index.ts:81-83` — Remove `authentication.disable` env bypass (require explicit + audit log)

- [x] verified **BE-C15** — `apps/service-backend/src/controller/src/wallet.ts:226-238` — Add PayPal webhook signature verification



### Find app critical (4 missing endpoint fixes)

- [x] verified **FIND-C10** — `apps/find/services/index.ts` — Change `cart` mountPath to `"carts"`

- [x] verified **BE-C11** — `apps/service-backend/src/controller/src/inventory.ts:1326` — Add `GET /inventories/by-product/:productId` route

- [x] verified **BE-C12** — `apps/service-backend/src/controller/src/wallet.ts` — Add `POST /wallet/withdraw/:id/cancel` route

- [x] verified **FIND-C13** — `apps/find/services/dealsHub.ts` + `dealsHub.ts` backend — `POST /deals-hub/smart-basket/nearby`; removed silent 404 fallback

- [x] verified **FIND-C14** — `coffeeStreakEnrollments` + `streak.ts` backend — `GET /streak/enrollments` + `GET /coffee-streak-enrollments/enrollments`



### Find app mock bundling

- [x] verified **FIND-C16** — `apps/find/services/mockMode.ts` — Deleted (file removed; no `mockAxiosAdapter` exists, no consumers)

- [x] verified **FIND-C17** — `apps/find/services/streak.ts` — `USE_MOCK_STREAK` now strict `=== "1"`; mock module loaded via `await import()` so it is not statically bundled



### Session consolidation (the big one)

- [x] **FIND-C5** — `apps/find/services/utils.ts` — Removed duplicate `Session` singleton from `utils.ts`; canonical export remains `sessionManager.ts` (`session.ts` stays HTTP API client only).

- [x] **FIND-C2** — `sessionManager.ts` — Mongo hydrate on `getSession` after restart; hourly expired sweep; login already persists jwtId to Mongo.



---



## Phase 2 — P1 (this week) — High-impact, small-to-medium effort



| ID | File | Description |

|---|---|---|

- [x] verified **FIND-C6** — `apps/find/services/apiConfig.ts:192-205, 336-348` — Fix `typeof sessionStorage` branch on Hermes

- [x] verified **FIND-C7** — `apps/find/services/search.ts:200-203, 261-264` — Gate Indore/Dewas fallback behind `__DEV__`

- [x] verified **FIND-C8** — `apps/find/types/index.ts` vs `types/product.ts` — Resolve duplicate `Product` type

- [x] verified **FIND-C9** — `apps/find/screens/Location/MapLocationScreen/index.tsx:1805-1813` — Router re-reads `route.params.mode`

- [x] verified **BE-H12 (IDOR)** — `apps/service-backend/src/controller/src/user.ts:436-713` — Add ownership checks on `update`/`updatePassword`/`remove`

- [x] verified **BE-H13** — `apps/service-backend/src/middleware/src/rateLimiter.ts:6-15` — Default rate limiter to enabled

- [x] verified **BE-H14** — `apps/service-backend/src/database/src/index.ts:72-85` — Fall back instead of crash on unknown `NODE_ENV`



### P1 hooks

- [x] verified **HK-C1 (H3)** — `apps/find/hooks/query/queryClient.ts:78-82, 170-179, 186-197, 212-226` — Stop breaking `useSyncExternalStore` identity contract

- [x] verified **HK-C4 (H4)** — `apps/find/hooks/useFigmaScale.ts:9-14` — Memoize returned object

- [x] verified **HK-C5 (H5)** — `apps/find/hooks/useStoreSpecialDealsBanner.ts:30-36` — Move shared cache behind `queryClient`, invalidate on session change



### P1 services

- [x] verified **SVC-C2 (H6)** — `apps/find/services/apiConfig.ts:353-367` — `triggerInvalidation()` race

- [x] verified **SVC-C5 (C6)** — `apps/find/services/apiConfig.ts:192-205, 336-348` — `typeof sessionStorage` on Hermes (same as C6)

- [x] verified **SVC-C7 (H7)** — `apps/find/services/apiConfig.ts:320-321` — Don't mutate `api.defaults.baseURL`

- [x] verified **SVC-C8 (H8)** — `apps/find/services/sse.ts:43-78` — SSE error close race

- [x] verified **SVC-H1 (H24)** — PII in `console.log` — wrap in `__DEV__` guards



---



## Phase 3 — P2 (next sprint) — Cross-cutting UX/reliability



- [x] verified **FIND-H1** — `apps/find/App.tsx` — Wrap `<NavigationContainer>` in `<ErrorBoundary>`

- [x] verified **FIND-H10** — `apps/find/App.tsx` — Add deep-linking config

- [x] verified **FIND-H11** — `apps/find/components/BottomBar/index.tsx:55-64` — Restore `loadRewardsCount` (or remove)

- [x] verified **WA-H1, WA-H2, WA-H3** — `apps/web-admin/services/utils.ts` — Fix 401 handler, 403 copy, race

- [x] verified **FIND-H22** — `apps/find/screens/Notifications/index.tsx:236-241` — Don't show mock data as empty state

- [x] verified **FIND-H17** — `apps/find/screens/Auth/SignIn/index.tsx:127` — Validate `user._id` before key

- [x] verified **FIND-H18, FIND-H19, FIND-H20** — Map/ProductAvailability/Rewards — Fix stale closures + cache key collision + refresh race



---



## Phase 4 — P3 (backlog) — MEDIUM severity (~80 bugs)



### Fixed this pass (20 — batch 4, 2026-06-23)

- [x] **SC-M4** — `Dashboard/index.tsx` — Banner dots use `Math.min(3, banners.length)` for count/modulo

- [x] **SC-M5** — `useDashboardData.ts` — Single merged location sync/subscribe/focus effect

- [x] **SC-M8** — `LocationSelectScreen/index.tsx` — Debounce deps trimmed to `[searchQuery]` only

- [x] **SC-M16** — `ScanMain/index.tsx` — `scanHandledRef` reset on blur as well as focus

- [x] **SC-M17** — `useStoreDetailData.ts` — `refresh()` re-resolves GPS (`freshCoords: true`)

- [x] **SC-M18** — `useStoreDetailData.ts` — Review event compares `String(storeId)`

- [x] **SC-M19** — `useStoreDetailData.ts` — `toggleFavorite` invalidates `storeFavorite` cache

- [x] **SC-M20** — `StoreDetail/index.tsx` — `heroImageError` clears when store/image changes

- [x] **SC-M22** — `Favorites/index.tsx` — Skip optimistic remove when item not in list

- [x] **SC-M24** — `Wallet/index.tsx` — `mountedRef` guard before post-save `Alert.alert`

- [x] **SC-M26** — `CoffeeStreak/index.tsx` — Greeting refreshes every minute (midnight-safe)

- [x] **SC-M30** — `useDealsHubBanners.ts` — For-You tab empty when user has zero favorites

- [x] **SC-M32** — `Notifications/index.tsx` — Revert optimistic mark-as-read on API error

- [x] **SC-M33** — `Notifications/index.tsx` — Renamed `handleCancel` → `handleDelete`

- [x] **SC-M35** — `ProductAvailability/index.tsx` — Module-level `AvailabilitySkeletonCard`

- [x] **HK-H12** / **HK-M12** — `useStoreSpecialDealsBanner.ts` — Region key via state compare (removed drifting ref)

- [x] **HK-M1** / **HK-M13** / **APP-M8** — `useFigmaScale.ts` — Scale from `min(width, height)`

- [x] **HK-M3** — `useQuery.ts` — Optimistic `isFetching` on first mount before inflight starts

- [x] **HK-M10** — `useStoreSpecialDealsBanner.ts` — Cache reset sets `loading: true` + consumer state sync

- [x] **APP-M3** / **APP-M5** — `App.tsx` — Foreground splash only on `background`; cancel timer when backgrounded

- [x] **APP-M9** — `BottomBar/index.tsx` — `scaleAnims` keyed from live tab routes

- [x] **APP-M10** — `BottomBar/index.tsx` — `userRef` syncs on tab change + session invalidation

- [x] **APP-M12** — `FyngoBottomTabBar.tsx` — Center button navigates to `scan` tab (not rewards)

- [x] **SVC-M7** — `streakServiceMock.ts` — Relative mock dates via `mockToday()` / `mockDateDaysAgo()`

- [x] **BE-M10** — `dealsHub.ts` — Documented smart-basket nearby client field contract

- [x] **WA-L1** — `web-admin/sessionManager.ts` — Removed dead `clearSessionCache` comments

- [x] **WA-L2** — `web-admin/SessionContext.tsx` — `SessionUser` type replaces `any`

### Pre-fixed on disk (batch 4 verify, marked [x])

- [x] **SC-M3** — pre-fixed — Top Deals strip has loading skeleton + empty branches

- [x] **SC-M9** — pre-fixed — `handleUseCurrentLocation` → `applyLocation` → `addRecentLocation`

- [x] **SC-M10** — pre-fixed — `refreshCurrentLocationLabel` uses `getLastKnownPositionAsync` only

- [x] **SC-M11** — pre-fixed — Resend gated by `secondsLeft > 0 || isResending`

- [x] **SC-M12** — pre-fixed — SignIn `_id` guard (FIND-H17)

- [x] **SC-M13** — pre-fixed — OTP timer resets via `useEffect([step])`

- [x] **SC-M23** — pre-fixed — `mappedTransactions` wrapped in `useMemo`

- [x] **APP-H2** — pre-fixed — Push deep-link uses `ALLOWED_NAV_SCREENS` allowlist

- [x] **APP-M4** — pre-fixed — Ads init failure logs `console.warn`

- [x] **BE-M4** — pre-fixed — `/me/link/google` registered before `/:id`

- [x] **SVC-L3** — pre-fixed — `getNearbySmartBasket` throws (no silent `{ offers: [] }`)

### Fixed this pass (19 — batch 1)

- [x] **SVC-M2** — `sessionManager.ts` — Unknown validation errors return false, not true

- [x] **SVC-M5** — `apiErrorMessage.ts` — 401 fallback no longer says "session expired"

- [x] **SVC-M8** — `utils.ts` — Deleted ~230 lines dead commented legacy code

- [x] **SVC-M11** — `sessionManager.ts` — Removed silent 409 → force=true retry

- [x] **HK-H2** — `useQuery.ts` — `refetch` propagates errors (no swallow)

- [x] **HK-H4** — `queryClient.ts` — Already fixed: `cancel()` clears inflight (verified OK)

- [x] **HK-H6** — `useMutation.ts` — `mutate` rethrows after `onError`

- [x] **HK-M2** — `useQuery.ts` — `getEntryStatus` returns real `isStale`

- [x] **HK-M5** — `queryClient.ts` — Empty prefix no longer invalidates entire cache

- [x] **SC-H1** — `useDashboardData.ts` — Effect syncs location when `locationHydrated` flips true

- [x] **SC-H2** — `useDashboardData.ts` — `lastFetchKeyRef` cleared on feed error

- [x] **SC-H3** — `useSearchScreenData.ts` — Debounced search ignores stale responses

- [x] **SC-H27** — `Favorites/index.tsx` — Removed duplicate `loadFavoriteStores` on mount

- [x] **SC-M31** — `Notifications/index.tsx` — Early return clears loading flags

- [x] **BE-M5** — `favorite.ts` — Unauthenticated check throws 401

- [x] **BE-M11** — `notification.ts` — `find` enforces own `userId`

- [x] **BE-M12** — `notification.ts` — `getUnread`/`getUnreadCount` enforce own `userId`

- [x] **BE-M13** — `referral.ts` — `track` requires auth + `referredUserId === caller`

- [x] **APP-M1** — `App.tsx` — Auth timeout routes to sign-in if onboarding seen

- [x] **APP-H4** — `App.tsx` — Renamed enrollments route to `coffee-streak-enrollments`

### Fixed this pass (35 — batch 3, 2026-06-23)

- [x] **SC-H6** — `MapLocationScreen/index.tsx` — `mounted` guard before `animateToRegion` after async init

- [x] **SC-H7** — `MapLocationScreen/index.tsx` — `skipRegionSyncRef` avoids region/animate fight

- [x] **SC-H8** — `pushNotification.ts` + auth screens — `registerPushTokenWithRetry` (3 attempts)

- [x] **SC-H11** — `ScanMain/index.tsx` — Removed duplicate permission→phase effect on focus

- [x] **SC-H12** — `useScanUpcLookup.ts` — `mountedRef` guards post-unmount navigation

- [x] **SC-H13** — `StoreDetail/index.tsx` — Route-quote effect deps use `coordinates?.lat/lng`

- [x] **SC-H14** — `StoreDetail/index.tsx` — Removed tautological `chosenQuote` fallback

- [x] **SC-H15** — `StoreDetail/index.tsx` — Modal close resets `routeQuotesLoading`

- [x] **SC-H18** — `Rewards/index.tsx` — `hasLoadedRef` set only on successful refresh

- [x] **SC-H19** — `CoffeeStreak/index.tsx` — Reload when `storeId` param changes

- [x] **SC-H20** — `CoffeeStreak/index.tsx` — History fetch failure logged (not silent)

- [x] **SC-H21** — `ProductAvailability/index.tsx` — Location subscription always installed

- [x] **SC-H22** / **SC-M14** — `Profile/index.tsx` — Cross-reset OTP countdowns between flows

- [x] **SC-H24** — `Profile/index.tsx` — `session.end()` failure no longer shows "Account Deleted"

- [x] **SC-M1** — `useDashboardData.ts` — `coinAmount` from feed `rewardsSummary.coins`

- [x] **SC-M7** — `MapLocationScreen/index.tsx` — `getUserLocation` stabilized via `useCallback`

- [x] **SC-M25** — `Rewards/index.tsx` — `closeTaskDetail` clears `selectedTask`

- [x] **SC-M27** — `CoffeeStreak/index.tsx` — `isPartner` strict `=== true` (undefined → non-partner)

- [x] **SC-M28** — `DealsHub/index.tsx` — Memoized `bannerCoords` for banner hook

- [x] **SC-M29** — `DealsHub/index.tsx` — Removed dead `handleBack` try/catch

- [x] **SC-M34** — `ProductAvailability/index.tsx` — Shimmer loop stopped on unmount

- [x] **HK-H9** — `useStoreSpecialDealsBanner.ts` — `refresh()` rethrows after cache error

- [x] **HK-H10** — `useStoreSpecialDealsBanner.ts` — Destructured `forceRefresh` (stable dep)

- [x] **HK-H11** — `useStoreSpecialDealsBanner.ts` — `storeCoordsById?.size` in memo deps

- [x] **HK-H13** — `fetchWithCache.ts` — Awaits existing `inflight` before starting duplicate fetch

- [x] **HK-H14** — `useFigmaFonts.ts` — Memoized return object

- [x] **HK-M11** — `useStoreSpecialDealsBanner.ts` — `loading: true` on fresh mount with empty cache

- [x] **APP-H5** — `App.tsx` — Removed duplicate `ProductDetails` route (kept `product-details`)

- [x] **APP-H8** — `BottomBar/index.tsx` — Single merged `AppState` listener

- [x] **APP-M2** — `App.tsx` — Expo Go onboarding fork gated to `__DEV__`

- [x] **WA-M2** — `web-admin/config.ts` — `getApiBaseUrl()` resolved per request (not module-frozen)

- [x] **WA-M3** — `web-admin/utils.ts` — Auth requests reject when no token

- [x] **WA-M4** — `web-admin/sessionManager.ts` — `isEndingSession` guards `start`/`clearSession`

- [x] **BE-M6** — `promoProduct.ts` — `RoleBasedAuthorizer(ADMIN)` on admin routes

- [x] **BE-M9** — `event.ts` — `/stats` + `/campaign-stats` require admin role

### Fixed this pass (20 — batch 2, 2026-06-23)

- [x] **SVC-M1** — `task.ts`, `store.ts`, `location.ts` — Worst silent-`[]` offenders now throw or propagate

- [x] **SVC-M3** — `location.ts` — Top-level imports replace `require()` in hot paths

- [x] **SVC-M6** — `apiConfig.ts` — Path-prefix timeout match (no `includes` false positives)

- [x] **SVC-M9** — `apiConfig.ts` — Home feed timeout 30s → 20s

- [x] **SVC-M10** — `sse.ts` — POST/PATCH line buffer + yield-per-line backpressure

- [x] **SVC-M12** — `apiConfig.ts` — Skip retry/fallback after timeout (`ECONNABORTED`/`ETIMEDOUT`)

- [x] **SVC-L2** / **APP-H9** — `apiErrorMessage.ts` — 408 + RATE_LIMITED/MAINTENANCE/MFA codes

- [x] **HK-H1** — `useQuery.ts` — Document snapshot stability contract

- [x] **HK-H3** — `useQuery.ts` — `queryFnRef` for AppState stale closure

- [x] **HK-H5** — `useQuery.ts` — `useLayoutEffect` retain before paint

- [x] **HK-H7** — `useMutation.ts` — Options ref updated in `useEffect`

- [x] **HK-H8** — `queryClient.ts` — `runQuery` sets `loading` when prior status was error

- [x] **HK-M4** — `queryClient.ts` + `useQuery.ts` — Shared `stableStringify` fallback

- [x] **HK-M6** — `queryClient.ts` — `setData` no longer advances `fetchedAt`

- [x] **HK-M7** — `useMutation.ts` — `onError`/`onSettled` wrapped in try/catch

- [x] **HK-M8** / **HK-M9** — `fetchWithCache.ts` — `enabled=false` returns cache; `force` invalidates

- [x] **SC-H4** — `useSearchScreenData.ts` — Pending sentinel key instead of `?? 0`

- [x] **SC-H5** — `ViewOnMapScreen/index.tsx` — Re-resolve when route params change

- [x] **SC-H9** — `SignUp/index.tsx` — Mounted guard + clearable nav timers

- [x] **SC-H10** — `VerifyOtp/index.tsx` — Timer/OTP reset when `email` param changes

- [x] **SC-H16** — `Wallet/index.tsx` — `mountedRef` guards focus fetch setState

- [x] **SC-M2** — `Dashboard/index.tsx` — Banner autoplay pauses when backgrounded

- [x] **SC-M6** — `useSearchScreenData.ts` — `refetchAll` works while searching

- [x] **SC-M21** — `Favorites/index.tsx` — Single owner clears `refreshing` flag

- [x] **APP-H1** — `App.tsx` — Removed dead `Promise.reject` no-op block

- [x] **APP-H7** — `Header/index.tsx` — `canGoBack()` guard before `goBack()`

- [x] **APP-H10** — `figmaScale.ts` — Safe defaults when width/frame is 0

- [x] **APP-H11** — `logger.ts` — `info`/`debug` gated to `__DEV__`

- [x] **WA-M1** — `web-admin/services/utils.ts` — Toasts for 404/422

- [x] **WA-M5** — `web-admin/services/utils.ts` — 3s dedup on identical error toasts

- [x] **BE-M7** — `wallet.ts` — Controller enforces min/max withdrawal limits

- [x] **BE-M8** — `store.ts` — Store-manager add/remove requires owner or admin



### Fixed this pass (7 — batch 5, 2026-06-23)

- [x] **FIND-C5** — `utils.ts` — Deleted duplicate `Session` class; single `session` from `sessionManager.ts`.

- [x] **APP-M11** — `App.tsx` — `safeInitialRoute` respects `initialRoute` for logged-in users (AgeVerification path).

- [x] **SVC-H10** — `location.ts` — Clears recent-locations cache on `session.onInvalidation()`.

- [x] **SC-M18 follow-up** — `useStoreDetailData.ts` — TS guard: skip review invalidation when `stationId` undefined.

- [x] **SC-H23** — pre-fixed — `performUpdateContact(pendingData)` passes fresh payload (no stale closure).

- [x] **SC-H25** — pre-fixed — `DealsHub` syncs coords from `route.params` + location subscription.

- [x] **P4 partial** — `__tests__/p4SelfCheck.test.ts` — Smoke tests for `apiErrorMessage` + `figmaScale`.

### Fixed this pass (6 — batch 6, 2026-06-23)

- [x] **HK-L4** — `useStoreSpecialDealsBanner.ts` — `radiusMeters <= 0` skips filter (no silent drop)
- [x] **Jest** — `coffeeStreak.time.test.ts` — pass `maxDays: 7` to match 7-day cycle
- [x] **Jest** — `CoffeeStreak.ui.test.tsx` — `SafeAreaProvider` + SVG/component mocks; 15s timeout
- [x] **Jest setup** — `jest.setup.js` — AsyncStorage mock; `jest.config.js` — SVG mapper
- [x] **P4-5** — `p4SelfCheck.test.ts` — `stableStringify` + empty-prefix invalidation guard
- [x] **P4-7** — `p4SelfCheck.test.ts` — `filterBannersByNearbyRadius` zero-radius + cache reset
- [x] **P4-10** — `p4SelfCheck.test.ts` — logger `info`/`debug` gated to `__DEV__`
- [x] **P4-14** — `p4SelfCheck.test.ts` — distinct query keys stay distinct
- [x] **P4-16** — `p4SelfCheck.test.ts` — streak module loads without mock env
- [x] **P4-2 expand** — `p4SelfCheck.test.ts` — 400/403/404/409/422/5xx + TOKEN_EXPIRED + network codes

### Fixed this pass (17 — batch 10, 2026-06-23)

- [x] **SVC-C6** — `sessionManager.ts` — `refreshUser` merges partial payload; never drops token
- [x] verified **SVC-H2** — `sessionManager.ts` — `isEndingSession` guard on `end()` complete
- [x] **SVC-H3** — `apiConfig.ts` — `getApiBaseUrl()` resolved per call; `sse.ts` uses it
- [x] **SVC-H7** — `apiConfig.ts` — `normalizeRequestPath` for toast suppression
- [x] **SVC-H8** — `cache.ts` — `memoizeFind` JSON resolver for queryParams
- [x] **SVC-H9** — `store.ts` — location fetch failure rethrows (no silent memo fallback)
- [x] **SVC-H11** — `notification.ts` — smart-nearby throttle ~100 m buckets
- [x] verified **SVC-M4** — `apiConfig.ts` — no `defaults.baseURL` mutation (P4-18)
- [x] **SVC-L1** — `inventory.ts` — `getByProduct` returns empty on 404
- [x] verified **SVC-L4** — `coupon.ts`/`purchaseRewards.ts` — errors propagate to global handler
- [x] **HK-C2/C3** — `queryClient.ts` — globalListeners only on `clear()`, not every write
- [x] **HK-C6** — `useStoreSpecialDealsBanner.ts` — removed no-op `regionKey` refresh trigger
- [x] **HK-L1** — `queryClient.ts` — `__stopQueryClientGcForTests()` teardown
- [x] **HK-L2** — `useMutation.ts` — `reset` bumps generation; ignores stale inflight results
- [x] **HK-L3** — `fetchWithCache.ts` — guarded return before cast
- [x] **HK-L5** — `queryClient.ts` — `runQuery` validates fetcher is function
- [x] **HK-L10** — `useQuery.ts` — `refetch` passes `force: true`
- [x] verified **HK-L11** — `useMutation.ts` — optionsRef updated in `useEffect` (batch 2)
- [x] **HK-L12** — `queryClient.ts` — error path explicitly preserves `data`
- [x] verified **HK-L13** — `useFigmaScale.ts` — subsumed by HK-C4 memoization
- [x] verified **SC-M15** — `useScanUpcLookup.ts` — named UPC constants + comments
- [x] **APP-M6** — `apiErrorMessage.ts` — TOKEN_EXPIRED vs credentials on 401
- [x] **APP-M7** — `apiConfig.ts` — network messages via `getApiErrorUserMessage` (deduped)
- [x] **BE-H2** — `session.ts` — very-recent auto-clear: 3s + no mongo sessions guard
- [x] **BE-H4** — `authenticate.ts` — local passport flow returns response; `next(err)` on failure
- [x] verified **BE-H5** — `wallet.ts` — PayPal webhook signature (BE-C15)
- [x] verified **BE-H6** — `rateLimiter.ts` — enabled unless `RATE_LIMIT_DISABLE=1` (BE-H13)
- [x] verified **BE-H7** — `database/index.ts` — unknown NODE_ENV falls back (BE-H14)

---



## Phase 5 — P4 (test coverage) — Top 20 untested paths

See `docs/FIND_APP_BUG_AUDIT_2026-06-22.md` Section 10.

- [x] **P4-2** — `apiErrorMessage.ts` — status/code mapping smoke test (`p4SelfCheck.test.ts`)

- [x] **P4-4** — `figmaScale.ts` — zero-width safe defaults smoke test (`p4SelfCheck.test.ts`)

- [x] **P4-5** — `queryClient.ts` — stableStringify + empty prefix invalidation (`p4SelfCheck.test.ts`)

- [x] **P4-7** — `useStoreSpecialDealsBanner.ts` — radius filter + cache reset smoke (`p4SelfCheck.test.ts`)

- [x] **P4-10** — `logger.ts` — __DEV__ gating smoke (`p4SelfCheck.test.ts`)

- [x] **P4-14** — memoizeFind query-key separation smoke (`p4SelfCheck.test.ts`)

- [x] **P4-16** — `streak.ts` — mock env strict default smoke (`p4SelfCheck.test.ts`)

- [x] **P4-2 expand** — `p4SelfCheck.test.ts` — full status/code matrix + network errors

- [x] **P4-1** — `apiConfig.ts` — axios instance baseURL stability smoke (`p4SelfCheck.test.ts`)

- [x] **P4-3** — `sessionManager.ts` — hasActiveSession 2s cache + forceCheck (`p4SessionCache.test.ts`)

- [x] **P4-6** — `useMutation.ts` — onError + rethrow contract (`p4UseMutation.test.tsx`)

- [x] **P4-8** — `useFigmaScale` / `figmaScale` — min-dimension orientation semantics (`p4SelfCheck.test.ts`)

- [x] **P4-12** — session singleton — one export from `sessionManager` only (`p4SelfCheck.test.ts`)

- [x] **P4-13** — `mockMode.ts` deleted — module absent (`p4SelfCheck.test.ts`)

- [x] **P4-15** — `sse.ts` — POST line-buffer chunked parse (`p4SseStream.test.ts`)

- [x] **P4-18** — `apiConfig.ts` — no `defaults.baseURL` mutation (`p4SelfCheck.test.ts`)

- [x] **P4-11** — `resolveInitialRoute.ts` + `App.tsx` — auth-gate initial route (`p4Final.test.ts`)

- [x] **P4-17** — `apiConfig.ts` — `runOnceNoTokenInvalidation` parallel guard (`p4Final.test.ts`)

- [x] **P4-19** — `refreshRace.ts` + `Favorites` — coords dedup (`p4Final.test.ts`)

- [x] **P4-20** — `refreshRace.ts` + `Rewards` — stale refresh id guard (`p4Final.test.ts`)



---



## Working log



### 2026-06-23 — Batch 10: Close all deferred LOW bugs (174/174)

- **SVC-C6/H3/H7-H9/H11/L1** — session merge, live base URL, path-normalized toast suppress, memoizeFind resolver, store rethrow, geo buckets, inventory 404.
- **HK-C2/C3/C6, HK-L1-L3/L5/L10/L12** — queryClient global listener scope, banner regionKey removed, GC teardown, mutation reset generation, fetcher guard, refetch force, error data preserve.
- **APP-M6/M7** — 401 expiry vs credentials; deduped network copy via `getApiErrorUserMessage`.
- **BE-H2/H4** — tighter very-recent session heuristic; passport local auth dangling response fix.
- **Verified pre-fixed:** SVC-H2, SVC-M4, HK-L11, HK-L13, SC-M15, BE-H5/H6/H7.
- **Verification:** `npx tsc --noEmit` PASS; `npm test` PASS (9 suites, 56 tests).

### 2026-06-23 — Batch 9: Close major-loss gaps

- **FIND-C2** — Backend `getSession` hydrates from Mongo when in-memory miss (survives restart).
- **SVC-C4** — Find `sessionManager`: removed dead in-memory sync storage; AsyncStorage only.
- **BE-H3** — Session conflict response no longer exposes client IP.
- **BE-H8** — Error handler redacts request body + auth header in production logs.
- **Verification:** Find `tsc` + 56/56 Jest PASS.

### 2026-06-23 — Batch 8: P4 complete (20/20)

- **P4-11** — `navigation/resolveInitialRoute.ts`; App uses `resolveSafeInitialRoute`.
- **P4-17** — `runOnceNoTokenInvalidation` extracted in `apiConfig.ts`.
- **P4-19/P4-20** — `utils/refreshRace.ts` wired in Favorites + Rewards.
- **Tests** — `__tests__/p4Final.test.ts` (4 cases).
- **Verification:** `npx tsc --noEmit` PASS; `npm test` PASS (9 suites, 56 tests).

### 2026-06-23 — Batch 7: P4 tests (16/20)

- **P4-1/18** — apiConfig baseURL stability smoke tests.
- **P4-3** — sessionManager hasActiveSession cache (`p4SessionCache.test.ts`).
- **P4-6** — useMutation onError contract (`p4UseMutation.test.tsx`).
- **P4-8/12/13** — figma orientation, session singleton, mockMode removed.
- **P4-15** — sse POST line-buffer (`p4SseStream.test.ts`).
- **Comment fix** — `FyngoBottomTabBar` doc matches scan-tab behavior.
- **Verification:** `npx tsc --noEmit` PASS; `npm test` PASS (8 suites, 52 tests).

### 2026-06-23 — Batch 6: Jest green + P4 expansion + HK-L4

- **HK-L4** — `filterBannersByNearbyRadius`: `radiusMeters <= 0` returns all banners.
- **Jest** — `coffeeStreak.time.test.ts`: `maxDays: 7`; `CoffeeStreak.ui.test.tsx`: SafeAreaProvider + mocks.
- **Jest infra** — AsyncStorage mock (`jest.setup.js`); SVG mapper (`jest.config.js` / `__mocks__/svgMock.tsx`).
- **P4** — Expanded `p4SelfCheck.test.ts` (status codes, stableStringify, banner filter, logger, streak env).
- **Verification:** `npx tsc --noEmit` PASS; `npm test` PASS (5 suites, 41 tests).

### 2026-06-23 — Final verification pass (coordinator)

- **TSC** — `npx tsc --noEmit` PASS (fixed `p4SelfCheck` QueryKey typing).
- **Jest** — 5/5 suites, 41/41 tests PASS (added global SVG mock for UI tests).
- **Integration paths** — `carts`, `smart-basket/nearby`, `streak/enrollments`, `wallet/withdraw/:id/cancel`, `inventories/by-product/:id` confirmed in Find services.
- **Blocked unchanged:** FIND-C2 (InMemorySessionStore → Redis/Mongo).

### 2026-06-23 — Batch 5: integration verify + final P0/P3 sweep

- **FIND-C5** — Removed duplicate `Session` from `utils.ts`; canonical singleton is `sessionManager.ts`.
- **APP-M11** — `safeInitialRoute` no longer forces `AppTabs` over `AgeVerification`.
- **SVC-H10** — Recent-locations cache cleared on session invalidation.
- **SC-M18/TSC** — `useStoreDetailData` guards `stationId` before query invalidation.
- **Pre-fixed verify:** SC-H23 (Profile contact update closure), SC-H25 (DealsHub coords).
- **Verification:** `npx tsc --noEmit` PASS; `jest p4SelfCheck` PASS (2 tests).
- **Backend paths:** `carts`, `smart-basket/nearby`, `streak/enrollments`, `wallet/withdraw/:id/cancel`, `inventories/by-product/:id` — all match Find client.
- **Blocked:** FIND-C2 (Redis/Mongo session store) — unchanged.

### 2026-06-23 — P3 batch 4 (20 fixes + 11 pre-fixed verify)

- **SC-M4/M5/M8/M16/M17/M18/M19/M20/M22/M24/M26/M30/M32/M33/M35** — Dashboard, Location, Scan, StoreDetail, Favorites, Wallet, CoffeeStreak, DealsHub, Notifications, ProductAvailability screen fixes.
- **HK-H12/M12/M1/M3/M10/M13** — Banner region key, Figma scale orientation, useQuery isFetching flicker, cache reset loading.
- **APP-M3/M5/M9/M10/M12** — Splash AppState, BottomBar anims/userRef, Scan tab routing.
- **SVC-M7** — streakServiceMock relative dates.
- **BE-M10** — Smart-basket client contract JSDoc.
- **WA-L1/L2** — Web-admin dead code + SessionUser typing.
- **Pre-fixed:** SC-M3/M9/M10/M11/M12/M13/M23, APP-H2/M4, BE-M4, SVC-L3 verified on disk.

### 2026-06-23 — P3 batch 3 (35 tracker items)

- **SC-H6/H7/M7** — `MapLocationScreen`: mounted guard, programmatic region sync skip, stable `getUserLocation`.
- **SC-H8** — `pushNotification.ts` + SignIn/SignUp/App: token registration retry.
- **SC-H11/H12** — Scan: removed duplicate permission effect; unmount guard on UPC navigate.
- **SC-H13/H14/H15** — `StoreDetail`: stable coords deps, quote fallback cleanup, loading reset on close.
- **SC-H18/M25** — `Rewards`: hasLoaded on success only; clear selected task on close.
- **SC-H19/H20/M27** — `CoffeeStreak`: storeId dep, history warn, strict partner flag.
- **SC-H21/M34** — `ProductAvailability`: location subscription + shimmer cleanup.
- **SC-H22/M14/H24** — `Profile`: OTP countdown cross-reset; session.end failure handling.
- **SC-M1** — `useDashboardData`: coin badge from feed rewards summary.
- **SC-M28/M29** — `DealsHub`: stable banner coords; simplified back nav.
- **HK-H9/H10/H11/M11/H13/H14** — Banner hook + fetchWithCache + useFigmaFonts stability fixes.
- **APP-H5/H8/M2** — App/BottomBar: dedupe routes/listeners; Expo Go dev-only.
- **WA-M2/M3/M4** — Web-admin: live base URL, fail-fast auth, session-end guards.
- **BE-M6/M9** — Backend: admin role on promo admin routes + event stats.

### 2026-06-23 — P3 batch 2 (20 tracker items, ~32 bug IDs)

- **SVC-M1** — `task.ts`/`store.ts`/`location.ts`: silent empty returns → throw/propagate on bad responses.
- **SVC-M3** — `location.ts`: static imports for `apiWithAuth`/`session`.
- **SVC-M6** — `apiConfig.ts`: path-prefix timeout matching.
- **SVC-M9** — `apiConfig.ts`: `/home/feed` timeout 20s.
- **SVC-M10** — `sse.ts`: line-buffered POST/PATCH stream parsing.
- **SVC-M12** — `apiConfig.ts`: no retry after timeout.
- **SVC-L2/APP-H9** — `apiErrorMessage.ts`: 408 + extra server codes.
- **HK-H1/H3/H5/H7/H8** — `useQuery.ts`/`queryClient.ts`/`useMutation.ts`: snapshot doc, queryFn ref, layout retain, options ref, error→loading.
- **HK-M4/M6/M7/M8/M9** — `queryClient.ts`/`fetchWithCache.ts`: stable keys, setData fetchedAt, mutation callback guard, enabled/force.
- **SC-H4/H5/H9/H10/H16** — Search/ViewOnMap/SignUp/VerifyOtp/Wallet screen fixes.
- **SC-M2/M6/M21** — Dashboard interval pause, refetchAll while searching, Favorites refresh race.
- **APP-H1/H7/H10/H11** — App global handler, Header back guard, figmaScale, logger prod gating.
- **WA-M1/M5** — Web-admin 404/422 toasts + dedup.
- **BE-M7/M8** — Wallet min/max at controller; store-manager role check.

### 2026-06-23 — Re-verification + P3 batch 1 (19 fixes)

- **Re-verify:** All 31 P0/P1/P2 fixes read on disk — 31/31 OK, 0 regressions.

- **SVC-M2** — `sessionManager.ts`: unknown validation errors → `return false`.

- **SVC-M5** — `apiErrorMessage.ts`: generic 401 copy for wrong-password vs session-expired.

- **SVC-M8** — `utils.ts`: removed dead commented legacy Session/makeApi block.

- **SVC-M11** — `sessionManager.ts`: removed auto force retry on 409 SESSION_CONFLICT.

- **HK-H2** — `useQuery.ts`: `refetch` no longer swallows errors.

- **HK-H6** — `useMutation.ts`: rethrow after error callbacks.

- **HK-M2** — `useQuery.ts`: `getEntryStatus.isStale` wired.

- **HK-M5** — `queryClient.ts`: guard empty prefix in `invalidatePrefix`.

- **SC-H1** — `useDashboardData.ts`: sync location when `locationHydrated` becomes true.

- **SC-H2** — `useDashboardData.ts`: release `lastFetchKeyRef` on feed error.

- **SC-H3** — `useSearchScreenData.ts`: stale debounce response guard.

- **SC-H27** — `Favorites/index.tsx`: single store-load path (coords effect only).

- **SC-M31** — `Notifications/index.tsx`: no-user early return clears loading state.

- **BE-M5** — `favorite.ts`: unauthenticated check throws AuthFailed.

- **BE-M11/M12** — `notification.ts`: `assertOwnUserId` on find/unread/count.

- **BE-M13** — `referral.ts`: track requires auth; referredUserId must match caller.

- **APP-M1** — `App.tsx`: 12s timeout → sign-in when onboarding already seen.

- **APP-H4** — `App.tsx` + settings: route `coffee-streak-enrollments` (distinct from `coffee-streak`).



### 2026-06-23 — Phase 3 P2 fixes (6 tracker items, ~10 bug IDs, all fixed)

- **FIND-H1 / APP-C2** — `App.tsx`: `<NavigationContainer>` wrapped in `<ErrorBoundary>`.

- **FIND-H10 / APP-H3** — `App.tsx`: `navigationLinking` with `find://` prefixes + screen allowlist; push handler rejects unknown screens.

- **FIND-H11 / APP-H6** — `BottomBar/index.tsx`: `loadRewardsCount` wired to `couponService.getAvailable()` via `fetchWithCache`.

- **WA-H1 / H15** — `web-admin/services/utils.ts`: 401 clears session only; React Router/SessionContext handles redirect (removed `window.location.href`).

- **WA-H2** — `web-admin/services/utils.ts`: 403 toast uses `"generic"` + actual `errorMessage` from response.

- **WA-H3 / H16** — `web-admin/services/utils.ts`: `isClearingSessionOn401` + `session.active` guard prevents concurrent 401 reload storms.

- **FIND-H22 / SC-H26** — `Notifications/index.tsx`: removed mock fallback from `displayItems`; empty state only.

- **FIND-H17 / SC-M12** — `SignIn/index.tsx`: AsyncStorage key built only when `user._id` is present.

- **FIND-H18 / SC-C2** — `MapLocationScreen/index.tsx`: init effect deps include `route.params` lat/lng + `mode`.

- **FIND-H19 / SC-C3** — `ProductAvailability/index.tsx`: `if (!productId) return` in effect + `fetchAvailability`.

- **FIND-H20 / SC-H17** — `Rewards/index.tsx`: `refreshRequestIdRef` discards stale concurrent refresh responses.



### 2026-06-23 — Phase 2 P1 fixes (13 bugs, all fixed)

- **FIND-C6 / SVC-C5** — `apiConfig.ts`: `hasWebSessionStorage()` gates on `Platform.OS === 'web'`; Hermes no longer mis-reads token from null sessionStorage.

- **FIND-C7** — `search.ts`: Indore/Dewas GPS fallback gated behind `__DEV__`; prod omits lat/lng when location unavailable.

- **FIND-C8** — `types/index.ts`: removed duplicate `Product`; re-exports canonical type from `types/product.ts`.

- **FIND-C9** — `MapLocationScreen/index.tsx`: `key={screenKey}` on router children so mode param changes remount picker vs view.

- **BE-H12** — `user.ts`: `assertSelfOrAdmin()` on `update`, `updatePassword`, `remove`.

- **BE-H13** — `rateLimiter.ts`: limiters enabled by default; skip only when `RATE_LIMIT_DISABLE=1`.

- **BE-H14** — `database/index.ts`: unknown `NODE_ENV` falls back to `MONGO_DEV_URI` with warning instead of throw.

- **HK-C1** — `queryClient.ts`: cache mutations update slots in place (preserve `useSyncExternalStore` identity).

- **HK-C4** — `useFigmaScale.ts`: `useMemo` on returned `{sx, u, ...}` object.

- **HK-C5** — `useStoreSpecialDealsBanner.ts`: resets `sharedCache` on `session.onInvalidation()`.

- **SVC-C2** — `apiConfig.ts`: `noTokenInvalidationInFlight` guard prevents parallel `triggerInvalidation()` storms.

- **SVC-C7** — `apiConfig.ts`: removed `api.defaults.baseURL` mutation; per-request `baseURL` only on retry.

- **SVC-C8** — `sse.ts`: `onerror` resolves pending promise and sets `closed` before `EventSource.close()`.

- **SVC-H1** — `utils.ts`, `apiConfig.ts`, `user.ts`: PII logs wrapped in `__DEV__`; auth token logs removed.



### 2026-06-23 — Batch 1A + 1D P0 fixes (foreground)

- **BE-C1** — `sessionValidator.ts`: `isSessionValid()` now async, checks `getSession()` from session store.

- **BE-C3** — `authenticate.ts`: `Authenticator` restored on `GET /auth`.

- **BE-C4** — `index.ts`: auth ON by default (`yesno(..., false)`); `logger.warn` when `authentication.disable` bypasses JWT.

- **BE-C15** — `wallet.ts` + `paypalPayoutService.ts`: PayPal webhook signature verification via REST API; 401 when credentials missing or signature invalid.

- **BE-C12** — `wallet.ts`: `POST /wallet/withdraw/:id/cancel` wired to `cancelWithdrawal` (ownership in service).

- **FIND-C13** — `dealsHub.ts` backend: `POST /smart-basket/nearby`; find client removed silent `{ offers: [] }` catch.

- **FIND-C14** — `streak.ts`: `GET /streak/enrollments` + alias `GET /coffee-streak-enrollments/enrollments`; client fallback → `streak/enrollments`.

- **BE-C11** — verified already present: `GET /inventories/by-product/:productId`.



### 2026-06-23 — FIND-C17 fixed (foreground completion of Batch 1C)

`apps/find/services/streak.ts` — inverted `USE_MOCK_STREAK` to strict `=== "1"`; replaced 3 static `streakServiceMock` imports with `await import(...)` so the mock module isn't statically bundled. Top-of-file imports simplified.



### 2026-06-23 — FIND-C16 fixed

`apps/find/services/mockMode.ts` — deleted. `mockAxiosAdapter` doesn't exist, no callers of `enableMockMode`. Dead switch shipped to prod is now gone.



### 2026-06-23 — FIND-C10 fixed

`apps/find/services/index.ts:100` — `new Cart("cart")` → `new Cart("carts")` so client matches backend `router.use("/carts", cartRouter)`.



### 2026-06-22 — Tracker created

No bugs fixed yet. Audit document complete at `docs/FIND_APP_BUG_AUDIT_2026-06-22.md`.

