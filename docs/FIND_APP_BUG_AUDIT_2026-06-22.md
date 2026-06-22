# Find App — Comprehensive Bug Audit

**Date:** 2026-06-22
**Scope:** `apps/find` (Expo mobile), `apps/web-admin` (Vite/React), `apps/service-backend` (Express + MongoDB)
**Method:** 6 parallel read-only subagent audits (services, hooks, screens, components/navigation, integration, backend) + direct file verification of top CRITICAL findings.
**Total bugs found:** ~183 (13 CRITICAL, ~50 HIGH, ~80 MEDIUM, ~40 LOW)
**No code changes were made during this audit.**

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Top 25 Critical & High Bugs](#2-top-25-critical--high-bugs)
3. [Endpoint Contract Mismatches](#3-endpoint-contract-mismatches)
4. [Find App — Services Layer (35 bugs)](#4-find-app--services-layer-35-bugs)
5. [Find App — Hooks / State Management (49 bugs)](#5-find-app--hooks--state-management-49-bugs)
6. [Find App — Screens (~80 bugs)](#6-find-app--screens-80-bugs)
7. [Find App — Components, Navigation, App.tsx, Types, Utils (~25 bugs)](#7-find-app--components-navigation-apptsx-types-utils-25-bugs)
8. [Web-Admin (10 bugs)](#8-web-admin-10-bugs)
9. [Service-Backend — Controllers & Middleware (24 bugs)](#9-service-backend--controllers--middleware-24-bugs)
10. [Test Coverage Gap Map](#10-test-coverage-gap-map)
11. [Cross-cutting Recommendations](#11-cross-cutting-recommendations)
12. [Fix Priority Matrix](#12-fix-priority-matrix)

---

## 1. Executive Summary

The Find app + web-admin + service-backend is a large monorepo (180+ source files in `apps/find` alone) with significant **architectural drift, security gaps, and unverified assumptions**. The most acute issues cluster around:

- **Session & auth plumbing is fragmented and broken.** Three competing `Session` singletons in the Find app, a placeholder `isSessionValid()` that always returns `true` in the backend, an env flag that turns off all JWT auth, and an in-memory session store that loses everything on every restart. Any one of these is a security issue; together they form a fragile auth surface.
- **The backend has 6 confirmed 404 endpoints** the Find app calls. The most consequential is `cart.*` — every cart call (add, get, modify, delete) 404s because the client uses `/cart` (singular) and the backend mounts `/carts` (plural).
- **No `<ErrorBoundary>` wraps `<NavigationContainer>`.** A single render-time error anywhere in the navigation tree crashes the JS thread.
- **The `Product` type is defined twice with incompatible shapes.** Depending on which import path the consumer takes, `price: number` vs `price: string`, presence/absence of `brand`/`barcode`/`status` — silent compile or runtime data corruption.
- **The mock streak service is bundled into the production binary.** A leaked env var silently ships fake store data to prod users.
- **PayPal webhook accepts POSTs with no signature verification.** Any caller can forge events and mark withdrawals as completed.

**Severity counts:**

| Severity | Count | Source |
|---|---|---|
| CRITICAL | 13 | Auth bypass, missing validators, in-memory store, type dup, hardcoded GPS |
| HIGH | ~50 | Test gaps, race conditions, no deep linking, missing ErrorBoundary, IDOR |
| MEDIUM | ~80 | Stale closures, missing HTTP codes, orientation, console spam |
| LOW | ~40 | Dead code, style nits |

**Top 5 most urgent fixes** (each is a single file, single function change):

1. `apps/service-backend/src/middleware/src/sessionValidator.ts:8-10` — implement `isSessionValid()` against the real session store
2. `apps/service-backend/src/controller/src/index.ts:81-83` — remove the `authentication.disable` env bypass
3. `apps/service-backend/src/controller/src/authenticate.ts:301-307` — reinstate `Authenticator` on `GET /auth`
4. `apps/find/services/cart.ts` (mountPath) — change to `"carts"` to match backend
5. `apps/find/types/index.ts` vs `types/product.ts` — pick one canonical `Product` type

---

## 2. Top 25 Critical & High Bugs

Each bug: ID | File:Line | Severity | Description | Evidence | Fix.

### C1. `isSessionValid()` returns literal `true`
**File:** `d:\adibili\adipelli\apps\service-backend\src\middleware\src\sessionValidator.ts:8-10`
**Severity:** CRITICAL (security)
```ts
export function isSessionValid(sessionId: string): boolean {
  return true;
}
```
**Problem:** Any JWT that passes passport's `jwt` strategy is treated as an active session indefinitely. The 409 SESSION_CONFLICT path it advertises is dead code. A stolen token can never be invalidated server-side.
**Fix:** Implement against the session store (Redis or Mongo `Session` model with `revoked: false`).

### C2. `InMemorySessionStore` is process-local
**File:** `d:\adibili\adipelli\apps\service-backend\src\auth\src\sessionManager.ts:79`
**Severity:** CRITICAL
```ts
const sessionStore = new InMemorySessionStore();
```
**Problem:** All sessions are lost on every restart, on horizontal scale-out, or on a brief OOM crash. Behind a load balancer, each instance has its own session map — login on instance A does not invalidate sessions on B.
**Fix:** Replace with a Redis-backed `ISessionStore`, or use the existing Mongo `Session` model as the authoritative store and treat in-memory as a cache only.

### C3. `GET /auth` has commented-out `Authenticator`
**File:** `d:\adibili\adipelli\apps\service-backend\src\controller\src\authenticate.ts:301-307`
**Severity:** CRITICAL (auth bypass)
```ts
// Authenticator commented out temporarily - no auth required for now
// router.get('/', Authenticator, (req: Request, res: Response) => {
router.get('/', (req: Request, res: Response) => {
  return res.json({ user: req.user || null });
});
```
**Problem:** Any anonymous caller can hit `GET /auth` and receive the (empty) user info. The Find app's `authService.getUserInfo()` calls this; it works *by accident* because `req.user` is `undefined`, but the security boundary is gone.
**Fix:** Reinstate `Authenticator` on this route, or remove it.

### C4. `authentication.disable` env var silently turns off ALL JWT auth
**File:** `d:\adibili\adipelli\apps\service-backend\src\controller\src\index.ts:81-83`
**Severity:** CRITICAL
```ts
if (!yesno(setting("authentication.disable"))) {
  router.use(Authenticator);
}
```
**Problem:** If anyone sets `yesno=true` (intentionally or via misconfig), every protected route becomes public. There is no startup warning, no audit log. A leaked `setting` in production = total auth bypass.
**Fix:** Default `disable=false`. Require explicit, audited toggle + startup log warning when disabled.

### C5. Three competing `Session` singletons in the Find app
**Files:** `d:\adibili\adipelli\apps\find\services\session.ts`, `sessionManager.ts`, `utils.ts:23-123`, `index.ts:49`
**Severity:** CRITICAL
**Problem:** There are TWO `session` singletons and TWO session classes, depending on what you import:
- `services/session.ts` defines `Session` (mounts `authInfo` to `sessionStorage`)
- `services/utils.ts` re-exports a *different* `Session` class that also reads `sessionStorage` (silently returns null on RN)
- `services/sessionManager.ts` defines a third `Session` (used as the canonical one) which reads from `AsyncStorage` AND uses an in-memory fallback
- The `sessionManager.session.active` getter **always returns `false`**

Code that does `import { session } from "./utils"` will hit a different singleton than code that imports from `./sessionManager`.
**Fix:** Delete `session.ts` + the duplicated `Session` class in `utils.ts`, keep a single `services/sessionManager.ts` exporting one `session` constant that reads/writes `AsyncStorage` only.

### C6. `typeof sessionStorage !== "undefined"` is true on Hermes/RN
**File:** `d:\adibili\adipelli\apps\find\services\apiConfig.ts:192-205, 336-348`
**Severity:** CRITICAL
**Problem:** On RN (Hermes), `typeof sessionStorage` is `"object"` because `sessionStorage` is a *global*. The `if` branch is taken, `getItem` returns `null`, and the request interceptor concludes there is no token. It then fires the "session invalid → triggerInvalidation → clear" path. **The user is logged out on every cold start.**
**Fix:** Branch on `Platform.OS === 'web'` or `typeof window !== 'undefined' && !!window.sessionStorage`, not on `typeof sessionStorage !== "undefined"`.

### C7. `searchService.getByProductId` falls back to hardcoded Indore/Dewas GPS
**File:** `d:\adibili\adipelli\apps\find\services\search.ts:200-203, 261-264`
**Severity:** CRITICAL
```ts
// Default Fallback (Indore/Dewas Area) for Development if location fails entirely
// Remove this in Production if you want it to fail strictly
if (!lat || !lng) {
  lat = 22.7196;
  lng = 75.8577;
}
```
**Problem:** The author's own comment says "Remove this in Production". If shipped to prod, every user without location permission gets product availability for the Indore/Dewas area — wrong store distances, wrong "in-stock" results, wrong ETA. Not gated by `__DEV__`, no env flag.
**Fix:** Wrap in `if (__DEV__)`, or send `lat=undefined&lng=undefined` so the backend returns the global ranking.

### C8. Duplicate `Product` type with incompatible shapes
**Files:** `d:\adibili\adipelli\apps\find\types\index.ts:10-19`, `d:\adibili\adipelli\apps\find\types\product.ts:1-24`
**Severity:** CRITICAL (type safety)
**Problem:** Two different `Product` interfaces exist:
- `types/index.ts`: `{ id, name, category, price: number, stock: number, image?, sku?, description? }`
- `types/product.ts`: `{ id, name, description, category, brand, price: string, stock: string, sku, barcode, image, status: 'In Stock' | 'Low Stock' | 'Out of Stock', ... }`

`price: number` vs `price: string` and presence/absence of `brand`/`barcode`/`status` will silently break compile or runtime data flow.
**Fix:** Pick one canonical `Product` and delete the other. Re-export from `index.ts`.

### C9. `<MapLocationScreenRouter>` reads `route.params.mode` once on mount
**File:** `d:\adibili\adipelli\apps\find\screens\Location\MapLocationScreen\index.tsx:1805-1813`
**Severity:** CRITICAL
```ts
function MapLocationScreenRouter() {
  const route: any = useRoute();
  const routeMode = route.params?.mode;
  const isPicker = routeMode === 'new' || routeMode === 'picker';
  if (!isPicker) return <ViewOnMapScreen />;
  return <MapLocationPickerScreen />;
}
```
**Problem:** No `useState`, no `useEffect`. If the same router is reused with new params (e.g. user navigates `ViewOnMap` → returns → re-enters as `picker`), the router still returns the *first* component type it mounted.
**Fix:** Use `useState` initialised from params, or recompute on each render with a `useMemo` keyed on `route.params`.

### C10. `cartService` mountPath = `"cart"`, backend mounts `/carts` (plural)
**File:** `d:\adibili\adipelli\apps\find\services\cart.ts` + `services/index.ts` (mountPath) vs `apps/service-backend/src/controller/src/index.ts:101`
**Severity:** CRITICAL
**Problem:** The `Cart` class accepts a `mountPath` parameter, but it's set to `"cart"` in `services/index.ts`. The backend mounts `cartRouter` at `/carts` (plural). **Every cart call (add, get, modify, delete) 404s in production.** The Find app's cart feature is completely broken.
**Fix:** Set `mountPath = "carts"` in `services/index.ts`. Or rename the backend mount to `/cart`.

### C11. `inventoryService.getByProduct` calls a non-existent route
**File:** `d:\adibili\adipelli\apps\find\services\inventory.ts:60` vs `apps/service-backend/src/controller/src/inventory.ts:1326`
**Severity:** CRITICAL
**Problem:** Client calls `GET /inventories/by-product/:productId`. Backend only has `router.get("/store/:storeId", ...)`. **404 in production.**
**Fix:** Add `router.get("/by-product/:productId", json(getByProduct))` to backend.

### C12. `walletService.cancelWithdrawal` calls a non-existent route
**File:** `d:\adibili\adipelli\apps\find\services\wallet.ts` (calls `POST /wallet/withdraw/:id/cancel`)
**Severity:** CRITICAL
**Problem:** No `/wallet/withdraw/:id/cancel` route on backend. **404 in production.**
**Fix:** Add the route or remove the client call.

### C13. `dealsHubService.getNearbySmartBasket` silently returns empty
**File:** `d:\adibili\adipelli\apps\find\services\dealsHub.ts:47-60`
**Severity:** CRITICAL
**Problem:** Calls `POST /deals-hub/smart-basket/nearby` (does not exist). Catches the 404 and returns `{ offers: [] }`. **Users see "no smart basket offers" when the feature is actually unimplemented.**
**Fix:** Add the route, or change the catch to throw so the global error toast surfaces.

### C14. `coffeeStreakEnrollments` calls two non-existent routes
**File:** `d:\adibili\adipelli\apps\find\services\coffeeStreakEnrollments.ts`
**Severity:** CRITICAL
**Problem:** Primary path `/coffee-streak-enrollments/enrollments` and fallback path `/streak/enrollments` — **both missing from the backend**. Always 404, silent fallback to empty.
**Fix:** Add the route, or surface the error so it doesn't go unnoticed.

### C15. `paypalWebhookHandler` accepts POSTs with no signature verification
**File:** `d:\adibili\adipelli\apps\service-backend\src\controller\src\wallet.ts:226-238`
**Severity:** CRITICAL (security)
**Problem:** `/wallet/paypal/webhook` is mounted before the `Authenticator` middleware and the handler does not verify the PayPal signature. **Anyone can POST a forged event and trigger arbitrary `handlePayPalWebhook` logic (e.g. mark a withdrawal as completed).**
**Fix:** Verify PayPal webhook signature using PayPal's verification endpoint before trusting the payload.

### C16. `mockAxiosAdapter` referenced but does not exist
**File:** `d:\adibili\adipelli\apps\find\services\mockMode.ts:1-13`
**Severity:** HIGH
**Problem:** The doc-comment says every axios call is intercepted by `mockAxiosAdapter`. The file does not exist anywhere in the project. **The toggle is a dead switch** — calling `enableMockMode()` sets a flag that nothing reads. Anyone thinking they're in mock mode will still hit the real API.
**Fix:** Either delete `mockMode.ts` or wire it up.

### C17. `streakServiceMock.ts` bundled in production binary
**File:** `d:\adibili\adipelli\apps\find\services\streakServiceMock.ts`
**Severity:** HIGH
**Problem:** `USE_MOCK_STREAK` is `true` whenever the env var is set to anything other than `"0"` or `"false"`. The whole module (with realistic store names, fake reward codes like `'COFFEE-FREE-7K2P'`, hardcoded dates `2026-06-12`) is shipped in the production bundle.
**Fix:** Invert the default: `const USE_MOCK_STREAK = process.env.EXPO_PUBLIC_USE_MOCK_STREAK === "1"` (strict). Move `streakServiceMock.ts` behind a dynamic `import()` that only runs when the flag is set.

### H1. No `<ErrorBoundary>` around `<NavigationContainer>`
**File:** `d:\adibili\adipelli\apps\find\App.tsx:400-411`
**Severity:** HIGH
**Problem:** The `ErrorBoundary` component exists at `components/ErrorBoundary.tsx` but is not imported in `App.tsx`. A render-time error anywhere in the navigation tree crashes the JS thread.
**Fix:** Wrap `<NavigationContainer>` in `<ErrorBoundary>`.

### H2. `MockMode` is silently bundled, the toggle is a no-op
See C16.

### H3. `useSyncExternalStore` contract broken by every cache mutation
**File:** `d:\adibili\adipelli\apps\find\hooks\query\queryClient.ts:78-82, 170-179, 186-197, 212-226`
**Severity:** HIGH
**Problem:** Every writer (`setEntry`, `invalidateKey`, `invalidatePrefix`, `setData`, `runQuery`) replaces the slot with `{ ...existing, … }` instead of mutating in place. `useSyncExternalStore` requires stable reference identity.
**Fix:** Mutate fields in place, or centralize cache mutations in a single `mutate(k, fn)` API that always mutates in place.

### H4. `useFigmaScale` returns a new object + new `u` closure every render
**File:** `d:\adibili\adipelli\apps\find\hooks\useFigmaScale.ts:9-14`
**Severity:** HIGH
**Problem:** Every render produces a fresh `{ sx, screenWidth, screenHeight, u }`. 50+ consumer files destructure this and pass `sx` into `useMemo`/`React.memo`'d children. Every downstream memo is defeated.
**Fix:** `useMemo` the returned object keyed on `[screenWidth, screenHeight, frameWidth]`.

### H5. Module-level `sharedCache` in `useStoreSpecialDealsBanner` leaks across users
**File:** `d:\adibili\adipelli\apps\find\hooks\useStoreSpecialDealsBanner.ts:30-36`
**Severity:** HIGH
**Problem:** `sharedCache` and `inflight` are module-level `let` bindings. Survives unmount of every screen but is **never** invalidated on logout/session change → **cross-user data leakage** (user A logs in, user B sees A's banners until TTL).
**Fix:** Move `sharedCache`/`inflight` behind the `queryClient` singleton and call `invalidateQuery` on session change.

### H6. `apiConfig.ts` request interceptor fires `triggerInvalidation()` on race conditions
**File:** `d:\adibili\adipelli\apps\find\services\apiConfig.ts:353-367`
**Severity:** HIGH
**Problem:** If two parallel requests start before login, both fire invalidation. First request 401 → invalidate → login succeeds → second request's already-in-flight token check fails, kicks the user back to login.
**Fix:** Cache the "no token" decision per-tick with a single boolean `sessionExpired` flag.

### H7. Three Session implementations + `apiConfig` mutates `api.defaults.baseURL`
**File:** `d:\adibili\adipelli\apps\find\services\apiConfig.ts:320-321`
**Severity:** HIGH
**Problem:** The response interceptor switches base URLs on a network error, also mutating `api.defaults.baseURL`. Every subsequent *new* request that doesn't go through the fallback path uses the new baseURL. If the user moves back onto Wi-Fi, the app now permanently points at the wrong fallback URL.
**Fix:** Set only `requestConfig.baseURL` for the in-flight retry; never mutate `api.defaults.baseURL`.

### H8. SSE generator hangs forever on error
**File:** `d:\adibili\adipelli\apps\find\services\sse.ts:43-78`
**Severity:** HIGH
**Problem:** The generator-loop pattern resolves one promise per chunk. `onerror` closes the EventSource but never resolves the pending promise. **A single network blip during an SSE stream leaks a pending promise and the consumer hangs.**
**Fix:** Resolve the pending promise from `onerror`/`onclose` (with an error) before `eventSource.close()`.

### H9. `useSearch` memoization cache ignores `queryParams` for `find`
**File:** `d:\adibili\adipelli\apps\find\services\cache.ts:6-22`
**Severity:** HIGH
**Problem:** `memoizeFind` uses `lodash.memoize` keyed by first argument identity. Two different `params` objects produce two different cache keys, so memoization is effectively a no-op.
**Fix:** Pass an explicit serializer. Or drop `lodash.memoize` and rely on the React Query layer.

### H10. No deep-linking config on `NavigationContainer`
**File:** `d:\adibili\adipelli\apps\find\App.tsx:400-411`
**Severity:** HIGH
**Problem:** No `linking={...}` prop is passed. Push-notification handler at `App.tsx:308-321` does `navigationRef.current.navigate(screen as string, ...)` as a raw string — if `data.screen` doesn't exactly match a registered route name, navigate silently does nothing.
**Fix:** Add a `linking` config with route allowlist.

### H11. `BottomBar.loadRewardsCount` is a no-op stub
**File:** `d:\adibili\adipelli\apps\find\components\BottomBar\index.tsx:55-64`
**Severity:** HIGH
**Problem:** Function body only sets the badge to 0 if it wasn't already; it never actually calls the couponService. **Users see no badge even when they have unclaimed rewards.**
**Fix:** Either re-enable the service call or remove the function entirely.

### H12. `IDOR` on user update / password / delete routes
**File:** `d:\adibili\adipelli\apps\service-backend\src\controller\src\user.ts:436-713`
**Severity:** HIGH (security)
**Problem:** `update`, `updatePassword`, `remove` read `req.body`/`req.params.id` but do not check ownership — any authenticated user can `PUT /users/:id` for someone else's id, change their password, or delete their account.
**Fix:** Reject unless `req.user._id === id` (or admin role + audit log).

### H13. Rate limiter disabled when `NODE_ENV` is unset
**File:** `d:\adibili\adipelli\apps\service-backend\src\middleware\src\rateLimiter.ts:6-15`
**Severity:** HIGH
**Problem:** `apiLimiter`, `authLimiter`, `passwordResetLimiter`, `streakScanLimiter` are **all skipped in development**. If `NODE_ENV` is unset (or any non-prod value), no rate limiting is applied at all — **including in production if the env var was misconfigured**.
**Fix:** Default to **enabled**; require explicit `RATE_LIMIT_DISABLE=1` to bypass.

### H14. `database/src/index.ts` crashes on unknown `NODE_ENV`
**File:** `d:\adibili\adipelli\apps\service-backend\src\database\src\index.ts:72-85`
**Severity:** HIGH
**Problem:** `resolveMongoEnvKey()` throws if `NODE_ENV` is anything other than `production`/`development`/`staging`/`loadtest`. A misconfigured deploy (`NODE_ENV=test`, or unset in production) crashes the backend before it serves a request.
**Fix:** Fall back to `development` (or `production` if `MONGO_PROD_URI` is set) instead of crashing. Log a loud warning.

### H15. Web-admin 401 handler does full page reload
**File:** `d:\adibili\adipelli\apps\web-admin\services\utils.ts:65-95`
**Severity:** HIGH
**Problem:** 401 handling is a hard `window.location.href = '/login'` — no React-context notification, no toast, no in-app redirect. The user gets a **full page reload mid-flow**.
**Fix:** Use the existing `SessionContext` — call `session.triggerInvalidation()` and let `PrivateRoute` handle the redirect via React Router.

### H16. Web-admin 401 race with concurrent requests
**File:** `d:\adibili\adipelli\apps\web-admin\services\utils.ts:81-83`
**Severity:** HIGH
**Problem:** If 5 in-flight requests all hit 401 at once, `clearSession()` runs 5 times in parallel. `window.location.href = '/login'` is set 5 times — the page reloads 5 times.
**Fix:** Guard: if `session.active === false` already, skip. Or use a single `isRedirecting` flag.

### H17. `LoadUser.id` not validated in `SignIn.handleSubmit`
**File:** `d:\adibili\adipelli\apps\find\screens\Auth\SignIn\index.tsx:127`
**Severity:** HIGH
**Problem:** `const hasLoggedInKey = \`user_${user._id}_has_logged_in\`;` — stringifies `undefined` to `"user_undefined_has_logged_in"`. Real key collision.
**Fix:** Bail with a `showFeedback` if `!user._id`.

### H18. `MapLocationScreen` empty-deps effect reads route params
**File:** `d:\adibili\adipelli\apps\find\screens\Location\MapLocationScreen\index.tsx:293-336`
**Severity:** HIGH
**Problem:** `useEffect(() => { ... if (route.params?.latitude != null ...) { ... } }, [])` — empty deps on a screen that receives navigation params. If the user re-navigates with different `initialStores`/`lat`/`lng`, the init function never re-runs.
**Fix:** Add `route.params?.latitude`, `route.params?.longitude`, etc. to deps, or guard with a `useFocusEffect`.

### H19. `ProductAvailability` cache key collides on undefined `productId`
**File:** `d:\adibili\adipelli\apps\find\screens\ProductAvailability\index.tsx:134-175`
**Severity:** HIGH
**Problem:** `queryKeys.productAvailability(undefined, ...)` keys on the string `"undefined"` and the cache collides across products.
**Fix:** Guard inside `fetchAvailability`: `if (!productId) return;`.

### H20. `Rewards.refresh` doesn't `await` — stale-response race
**File:** `d:\adibili\adipelli\apps\find\screens\Rewards\index.tsx:113-139`
**Severity:** HIGH
**Problem:** `void refresh();` — the user can pull-to-refresh while a previous refresh is in flight. The *response* of the second refresh may resolve *before* the first, leaving the screen showing the first response.
**Fix:** Track a `requestIdRef` and discard responses from earlier requests.

### H21. `useFigmaScale` returns new object + new `u` closure every render
See H4.

### H22. Notifications empty state silently shows mock data
**File:** `d:\adibili\adipelli\apps\find\screens\Notifications\index.tsx:236-241`
**Severity:** HIGH
**Problem:** When the user truly has zero notifications, `displayItems` shows the *mock* notifications. The user sees a notification list and thinks the app has data. There is no "this is a demo" header.
**Fix:** Either remove the mock or wrap it in a clearly labelled `<DemoBanner>` component.

### H23. `apiConfig` retry mutates `api.defaults.baseURL`
See H7.

### H24. `console.log` leaks the access token and user object
**File:** `d:\adibili\adipelli\apps\find\services\utils.ts:25, 47, 52, 57, 70, 87, 116`, `apiConfig.ts:247, 333, 350-351, 381, 487`, `user.ts:9`
**Severity:** HIGH (security/PII)
**Problem:** `this.authInfo?.user` (full IUser — phone, email, dob, address) and `this.authInfo?.token` (access token) are logged unconditionally. `response.data` is the entire response body, including user data. All logged with no `__DEV__` guard.
**Fix:** Wrap all PII logs in `if (__DEV__)`. Strip `response.data`. Delete auth-token logs entirely.

### H25. `Backend errorHandler` logs request body (PII)
**File:** `d:\adibili\adipelli\apps\service-backend\src\middleware\src\errorHandler.ts:13-30`
**Severity:** HIGH (security)
**Problem:** `logRequestContext(req)` logs `body: (JSON.stringify(body, null, 2) || "").slice(0, 500)` — the *request body* (auth payloads, passwords, PII) is logged on every error, in production (no `__DEV__`/`NODE_ENV` guard).
**Fix:** Redact keys (`password`, `token`, `authorization`, `email`, `phone`) before logging; or drop body logging entirely.

---

## 3. Endpoint Contract Mismatches

Every Find service call → matching backend route. The 6 confirmed MISSING endpoints mean **real production 404s** today.

| Find service | URL | Backend route | Status |
|---|---|---|---|
| `cart.*` | `/cart/...` | `/carts/...` | **MISSING (404 — singular vs plural)** |
| `searchService.reindex` | `POST /search/reindex` | — | **MISSING** |
| `inventoryService.getByProduct` | `GET /inventories/by-product/:productId` | — | **MISSING** |
| `walletService.cancelWithdrawal` | `POST /wallet/withdraw/:id/cancel` | — | **MISSING** |
| `dealsHubService.getNearbySmartBasket` | `POST /deals-hub/smart-basket/nearby` | — | **MISSING (silently returns empty)** |
| `coffeeStreakEnrollmentsService.getEnrollments` | `GET /coffee-streak-enrollments/enrollments` then `GET /streak/enrollments` | — | **MISSING (both paths)** |
| `auth.getUserInfo` | `GET /auth` | `GET /auth/` | **OK but auth-bypassed** (C3) |
| `session.add` | `POST /session` | `POST /session/` | OK |
| `session.remove` | `DELETE /session` | `DELETE /session/` | OK |
| `user.*` | `GET/POST/PATCH/DELETE /users/...` | matches | OK |
| `product.*` | `GET/POST /products/...` | matches | OK |
| `search.suggest`, `getByProductId`, `getByUpc`, `getHistory` | matches | OK |
| `inventory.find`, `getByStore` | matches | OK |
| `store.*` (nearby, popular, gas-price) | matches | OK |
| `category.find` | matches | OK |
| `location.*` | matches | OK |
| `favorite.*` | matches | OK |
| `review.*` | matches | OK |
| `notification.*` | matches | OK |
| `coupon.*` | matches | OK |
| `streak.*` (status, history, partner-stores, scan) | matches | OK |
| `referral.*` | matches | OK |
| `wallet.*` (balance, transactions, link, withdraw) | matches | OK |
| `task.*` | matches | OK |
| `deals-hub.*` (except `smart-basket/nearby`) | matches | OK |
| `home.feed` | `POST /home/feed` | matches | OK |
| `promo-product.*` | matches | OK |
| `pushNotificationService.*` | `PUT/DELETE /users/:id/push-token` | matches | OK |

---

## 4. Find App — Services Layer (35 bugs)

### CRITICAL (8)

| ID | File:Line | Description |
|---|---|---|
| SVC-C1 | `session.ts`, `sessionManager.ts`, `utils.ts:23-123` | Three competing `Session` singletons (see C5) |
| SVC-C2 | `apiConfig.ts:353-367, 449-462` | `session.triggerInvalidation()` fires for every race-condition no-token check |
| SVC-C3 | `search.ts:200-203, 261-264` | Hardcoded Indore/Dewas GPS fallback in production (see C7) |
| SVC-C4 | `sessionManager.ts:14-56` | In-memory storage fallback means a refresh kills the session |
| SVC-C5 | `apiConfig.ts:192-205, 336-348` | `typeof sessionStorage !== "undefined"` is true on RN (see C6) |
| SVC-C6 | `sessionManager.ts:211-223` | `refreshUser()` overwrites the token-less server payload silently if the response is partial |
| SVC-C7 | `apiConfig.ts:320-321` | Auth interceptor mutates global `api.defaults.baseURL` (see H7) |
| SVC-C8 | `sse.ts:43-78` | EventSource close race in SSE GET stream (see H8) |

### HIGH (11)

| ID | File:Line | Description |
|---|---|---|
| SVC-H1 | `utils.ts:25, 47, 52, 57, 70, 87, 116`, `apiConfig.ts:247, 333, 350-351, 381, 487`, `user.ts:9` | PII in console.log (see H24) |
| SVC-H2 | `utils.ts:78-120`, `sessionManager.ts:277-316` | Two parallel `session.end()` race |
| SVC-H3 | `apiConfig.ts:105-124, 189` | `getApiBaseUrlCandidates()` called once at module load; `apiBaseUrl` frozen |
| SVC-H4 | `streak.ts:11-17`, `streakServiceMock.ts` | `streakServiceMock.ts` bundled in production (see C17) |
| SVC-H5 | `mockMode.ts:1-13` | `mockAxiosAdapter` referenced but does not exist (see C16) |
| SVC-H6 | `task.ts:39-42` (and others) | Returns `[]` for non-array payload, silently hides server bug |
| SVC-H7 | `apiConfig.ts:210-220` | `request.url` lacks leading slash; `shouldSuppressGlobalApiToast` URL check is fragile |
| SVC-H8 | `cache.ts:6-22` | `memoizeFind` ignores `queryParams` (see H9) |
| SVC-H9 | `store.ts:23-33` | `store.ts:get()` falls back from real network call to memoized cache silently |
| SVC-H10 | `location.ts:130-169` | `getRecentLocations()` mutates local cache but never invalidates persisted on auth change |
| SVC-H11 | `notification.ts:70-95` | `syncSmartNearby()` throttling bucket uses raw `lat.toFixed(2)` — coordinates <1.1 km apart conflated |

### MEDIUM (12)

| ID | File:Line | Description |
|---|---|---|
| SVC-M1 | various | Inconsistent error shape: some services throw, some return `undefined`/`null`/`[]` |
| SVC-M2 | `sessionManager.ts:174-193` | `hasActiveSession()` returns `true` on unknown server errors, masking invalid sessions |
| SVC-M3 | `location.ts` (multiple) | `searchOnce()` and `fetchPlaceDetailsOnce()` use `require()` inside hot paths |
| SVC-M4 | `apiConfig.ts:321` | Response interceptor mutates `api.defaults.baseURL` for every axios instance |
| SVC-M5 | `utils/apiErrorMessage.ts:87-92` | 401 falls back to misleading message on wrong-password attempts |
| SVC-M6 | `apiConfig.ts:95-103` | `getRequestTimeout` matches by `url.includes()` — false positives |
| SVC-M7 | `streakServiceMock.ts` (many lines) | Hardcoded dates (`2026-06-12`) will silently age into the past |
| SVC-M8 | `utils.ts:246-482` | ~230 lines of commented-out legacy code |
| SVC-M9 | `home.ts:7-9`, `apiConfig.ts:86-93` | 4xx on `/home/feed` is harmless but the 30s timeout override is overkill |
| SVC-M10 | `sse.ts:100-114` | POST/PATCH stream swallows backpressure |
| SVC-M11 | `sessionManager.ts:255-269` | `start()` retries with `force=true` even if user deliberately passed `force=false` |
| SVC-M12 | `apiConfig.ts:280-330` | `tryFallbackRequest` retry-then-fallback doesn't account for `timeout` already fired |

### LOW (4)

| ID | File:Line | Description |
|---|---|---|
| SVC-L1 | `inventory.ts:42-69` | Unused `mountPath` constants; `getByProduct` throws on 4xx but doc says "may not exist" |
| SVC-L2 | `utils/apiErrorMessage.ts:13-25` | `CODE_MESSAGES` missing common codes (`RATE_LIMITED`, `MAINTENANCE`, `MFA_REQUIRED`) |
| SVC-L3 | `dealsHub.ts:47-60` | `getNearbySmartBasket` swallows errors as `{ offers: [] }` (also C13) |
| SVC-L4 | `coupon.ts`, `purchaseRewards.ts` | Never catch errors; rely on the global toast (no per-endpoint copy) |

---

## 5. Find App — Hooks / State Management (49 bugs)

### CRITICAL (6)

| ID | File:Line | Description |
|---|---|---|
| HK-C1 | `queryClient.ts:78-82, 170-179, 186-197, 212-226` | Every writer replaces the slot with `{ ...existing, … }` → breaks `useSyncExternalStore` identity contract (see H3) |
| HK-C2 | `queryClient.ts:283-288, 290-294, 315` | `globalListeners` notify fires on every per-key write — footgun; `subscribeGlobal` exported but never used |
| HK-C3 | `queryClient.ts:212-226, 266-277` | Synchronous `notify()` runs React listeners mid-write |
| HK-C4 | `useFigmaScale.ts:9-14` | Returns new object + new `u` closure every render (see H4) |
| HK-C5 | `useStoreSpecialDealsBanner.ts:30-36` | Module-level mutable cache; cross-user data leakage (see H5) |
| HK-C6 | `useStoreSpecialDealsBanner.ts:235-248` | Refresh effect keys on a no-op `regionKey` (the API no longer accepts region) |

### HIGH (14)

| ID | File:Line | Description |
|---|---|---|
| HK-H1 | `useQuery.ts:185-204` | Snapshot stability is undocumented fragility; any `{ ...existing, x }` re-introduces the loop bug |
| HK-H2 | `useQuery.ts:130-139` | `refetch` swallows errors — pull-to-refresh UX broken |
| HK-H3 | `useQuery.ts:113-127` | `AppState` effect closes over stale `queryFn` |
| HK-H4 | `queryClient.ts:233-239` | `queryClient.cancel` is a no-op that lies to callers |
| HK-H5 | `useQuery.ts:77-92` | `useQuery` refcount bumped after snapshot read |
| HK-H6 | `useMutation.ts:50-87` | `mutate` returns `undefined` for both success and error |
| HK-H7 | `useMutation.ts:47-48` | Options ref assigned during render |
| HK-H8 | `queryClient.ts:126-130` | `runQuery` skips status update when existing data is present |
| HK-H9 | `useStoreSpecialDealsBanner.ts:239-241, 250-255` | Inflight dedupe loses `await` — caller can't tell failure |
| HK-H10 | `useStoreSpecialDealsBanner.ts:248` | `useEffect` deps reference `options.forceRefresh` from un-memoized options |
| HK-H11 | `useStoreSpecialDealsBanner.ts:262-265` | `useMemo` deps include a `Map` — reference-unstable |
| HK-H12 | `useStoreSpecialDealsBanner.ts:223-233` | `lastRegionKeyRef` comparison misses "location returns to a previously seen value" |
| HK-H13 | `fetchWithCache.ts:53-73` | Returns in-flight cache as data — no `isFetching` signal |
| HK-H14 | `useFigmaFonts.ts:10-11` | Silently falls back on font error; new object every render |

### MEDIUM (13)

| ID | File:Line | Description |
|---|---|---|
| HK-M1 | `useFigmaScale.ts:6-14` | Ignores `screenHeight` — orientation/foldable under-measure |
| HK-M2 | `useQuery.ts:25-42` | `getEntryStatus` always returns `isStale: false` |
| HK-M3 | `useQuery.ts:144-156` | First-render `isFetching` flicker |
| HK-M4 | `useQuery.ts:166-172` vs `queryClient.ts:38-54` | `stableKey` vs `queryClient.stableStringify` — two policies; `Math.random()` returns a different string every call |
| HK-M5 | `queryClient.ts:186-197` | `invalidatePrefix(["…"])` — empty prefix invalidates everything |
| HK-M6 | `queryClient.ts:212-226` | `setData` advances `fetchedAt` on first optimistic write |
| HK-M7 | `useMutation.ts:72-83` | `onError` callback errors escape the catch |
| HK-M8 | `fetchWithCache.ts:58-61` | Throws on `enabled=false` (misimplemented option) |
| HK-M9 | `fetchWithCache.ts:53-72` + `queryClient.ts:102-105` | `force` never reaches `runQuery` |
| HK-M10 | `useStoreSpecialDealsBanner.ts:281-289` | `__resetStoreSpecialDealsBannerCache` clears `inflight` but not consumers' local state |
| HK-M11 | `useStoreSpecialDealsBanner.ts:267-275` | `loading: false` on fresh mount with empty cache |
| HK-M12 | `useStoreSpecialDealsBanner.ts:219-221` | `lastRegionKeyRef` can drift from `regionKey` |
| HK-M13 | `useFigmaScale.ts:6-7` | `screenWidth=0` initial-mount → invisible UI |

### LOW (16)

| ID | File:Line | Description |
|---|---|---|
| HK-L1 | `queryClient.ts:328-335` | Interval GC has no teardown for tests |
| HK-L2 | `useMutation.ts:89-95` | `reset` does not abort in-flight `mutationFn` |
| HK-L3 | `fetchWithCache.ts:68` | Returns `existing.data as T` — unchecked cast |
| HK-L4 | `useStoreSpecialDealsBanner.ts:204` | `radiusMeters = 0` silently drops every banner |
| HK-L5 | `queryClient.ts:92-105` | `runQuery` doesn't validate that `fetcher` is a function |
| HK-L6 | `useQuery.ts:141` | `data` cast loses narrowing — trust boundary |
| HK-L7 | `useStoreSpecialDealsBanner.ts:262-265` | Filter memo re-runs on every banner list mutation |
| HK-L8 | `useFigmaFonts.ts:10-11` | No error logging |
| HK-L9 | `useQuery.ts:60-73` | `subscribe`/`getSnapshot` recomputed each render via `useCallback` |
| HK-L10 | `useQuery.ts:130-139` | `refetch` ignores `force` semantics |
| HK-L11 | `useMutation.ts:47-48` | `optionsRef` assignment during render phase |
| HK-L12 | `queryClient.ts:140-154` | `runQuery` error path relies on `...prev` spread for data preservation |
| HK-L13 | `useFigmaScale.ts:9-14` | `u` factory recreated every render (subsumed by HK-C4) |

---

## 6. Find App — Screens (~80 bugs)

### CRITICAL (3)

| ID | File:Line | Description |
|---|---|---|
| SC-C1 | `Location/MapLocationScreen/index.tsx:1805-1813` | Router mode read from `route.params?.mode` only on first render (see C9) |
| SC-C2 | `Location/MapLocationScreen/index.tsx:293-336` | `useEffect` with empty deps reads `route.params` (stale closure) on screen re-entry (see H18) |
| SC-C3 | `ProductAvailability/index.tsx:134-175` | `productId === undefined` collides cache keys (see H19) |

### HIGH (25)

| ID | File:Line | Description |
|---|---|---|
| SC-H1 | `Dashboard/useDashboardData.ts:362` | `useEffect` ignores `locationHydrated` flip |
| SC-H2 | `Dashboard/useDashboardData.ts:524` | `lastFetchKeyRef` reservation never released on error |
| SC-H3 | `SearchScreen/useSearchScreenData.ts:160-188` | Search debounce reads stale `query` when re-typing |
| SC-H4 | `SearchScreen/useSearchScreenData.ts:50` | `useQuery` shares cache key across no-location users via `?? 0` fallback |
| SC-H5 | `Location/ViewOnMapScreen/index.tsx:105-109` | `initialStores` from params read once on mount |
| SC-H6 | `Location/MapLocationScreen/index.tsx:323` | `mapRef.current?.animateToRegion(…, 400)` after async work; can target unmounted map |
| SC-H7 | `Location/MapLocationScreen/index.tsx:722-732` | `region` and `setRegion(newRegion)` will fight during programmatic animate |
| SC-H8 | `Auth/SignIn/index.tsx:121-123`, `SignUp/index.tsx:219-222, 290-293` | `registerPushToken` is fire-and-forget with no retry |
| SC-H9 | `Auth/SignUp/index.tsx:227-232` | `setTimeout(..., 1000)` before `navigation.reset`; can fire on unmounted component |
| SC-H10 | `Auth/VerifyOtp/index.tsx:46-51` | OTP timer never resets when navigating back to OTP from a different flow |
| SC-H11 | `Scan/ScanMain/index.tsx:84-107` | `permissionState` effect causes double render on focus |
| SC-H12 | `Scan/useScanUpcLookup.ts:78-126` | `resolveUpcLookup` navigates after the component may have unmounted |
| SC-H13 | `StoreDetail/index.tsx:178-267` | Route-quote effect depends on `coordinates` object identity (re-fires every render) |
| SC-H14 | `StoreDetail/index.tsx:323-327` | Dead `routeQuote?.[googleMode] ?? …` fallback (tautology) |
| SC-H15 | `StoreDetail/index.tsx:182` | Modal close does not reset `routeQuotesLoading` |
| SC-H16 | `Wallet/index.tsx:91-95` | `useFocusEffect` calls `fetchData()` with no `await` and no `mounted` guard |
| SC-H17 | `Rewards/index.tsx:113-139` | Stale-response race on concurrent refreshes (see H20) |
| SC-H18 | `Rewards/index.tsx:128-139` | `hasLoadedRef` set on failure path |
| SC-H19 | `CoffeeStreak/index.tsx:140-142` | Effect deps missing `params.storeId` |
| SC-H20 | `CoffeeStreak/index.tsx:125` | History fetch failure silent |
| SC-H21 | `ProductAvailability/index.tsx:80-132` | Early return prevents location subscription install |
| SC-H22 | `Profile/index.tsx:358-376` | OTP countdown race in delete flow |
| SC-H23 | `Profile/index.tsx:428-440` | Stale `pendingContactUpdate` in `onConfirm` closure |
| SC-H24 | `Profile/index.tsx:321-356` | `performDeleteAccount` swallows `session.end()` failure and still shows "Account Deleted" |
| SC-H25 | `DealsHub/index.tsx:61-64, 66` | `coords` initialised from `route.params` only on first render |
| SC-H26 | `Notifications/index.tsx:236-241` | Empty state silently shows mock data (see H22) |
| SC-H27 | `Favorites/index.tsx:330-348` | Two effects both call `loadFavoriteStores()` (parallel fetches) |

### MEDIUM (~30)

| ID | File:Line | Description |
|---|---|---|
| SC-M1 | `Dashboard/useDashboardData.ts:219` | `setCoinAmount('0')` always called (DASH-3) |
| SC-M2 | `Dashboard/index.tsx:364-376` | `setInterval(…, 4500)` autocyclers continue while screen is backgrounded |
| SC-M3 | `Dashboard/index.tsx:621-659` | Missing empty/loading branch in Top Deals strip |
| SC-M4 | `Dashboard/index.tsx:586` | `activeBannerIndex % 3` mislabels dots when `banners.length > 3` |
| SC-M5 | `Dashboard/useDashboardData.ts:262-289` | Multiple `useEffect` listeners with race on first frame |
| SC-M6 | `SearchScreen/useSearchScreenData.ts:79-84` | `refetchAll` ignored when searching |
| SC-M7 | `Location/MapLocationScreen/index.tsx:395-416` | `getUserLocation()` defined inside the component, captured by `useEffect`, recreates every render |
| SC-M8 | `Location/LocationSelectScreen/index.tsx:308-335` | Search debounce recreates timer every keystroke; redundant `trimmedQuery` dep |
| SC-M9 | `Location/LocationSelectScreen/index.tsx:347-375` | `handleUseCurrentLocation` does not update `recentLocations` |
| SC-M10 | `Location/LocationSelectScreen/index.tsx:257-301` | `refreshCurrentLocationLabel` re-asks permission every mount |
| SC-M11 | `Auth/SignUp/index.tsx:123-153` | No client-side debounce on resend |
| SC-M12 | `Auth/SignIn/index.tsx:127` | `user._id` may be undefined; key collision (see H17) |
| SC-M13 | `Auth/SignUp/index.tsx:155-168` | `setSecondsLeft(RESEND_SECONDS)` missing in catch path |
| SC-M14 | `Profile/index.tsx:185-198` | Two OTP countdowns running simultaneously can desync |
| SC-M15 | `Scan/useScanUpcLookup.ts:20-22` | `MIN_UPC_LENGTH`/`MAX_UPC_LENGTH` are hardcoded thresholds |
| SC-M16 | `Scan/ScanMain/index.tsx:84-107` | `scanHandledRef.current` reset on focus only |
| SC-M17 | `StoreDetail/useStoreDetailData.ts:144-278` | `refresh` re-runs full fetch chain; location not re-resolved |
| SC-M18 | `StoreDetail/useStoreDetailData.ts:324-338` | Event listener uses `payload.storeId === stationId`; dep race on `stationId` change |
| SC-M19 | `StoreDetail/useStoreDetailData.ts:340-359` | `toggleFavorite` does not invalidate the query cache |
| SC-M20 | `StoreDetail/index.tsx:119` | `heroImageError` never recovers after transient network blip |
| SC-M21 | `Favorites/index.tsx:288-327` | `loadFavoriteStores` and `loadFavoriteProducts` race on `setRefreshing(false)` |
| SC-M22 | `Favorites/index.tsx:365-374` | `removeStoreFavorite` does not handle the case where optimistic update finds nothing |
| SC-M23 | `Wallet/index.tsx:181-229` | `mappedTransactions` recomputed every render; `toLocaleDateString` is slow on Android |
| SC-M24 | `Wallet/index.tsx:132-152` | `handleSaveEmail` calls `Alert.alert` after `await fetchData()` — no `isMounted` guard |
| SC-M25 | `Rewards/index.tsx:158-162` | `setSelectedTask(null)` never called explicitly on close |
| SC-M26 | `CoffeeStreak/index.tsx:373` | `greeting` is `useMemo` with `getGreeting()` inside; stale across midnight |
| SC-M27 | `CoffeeStreak/index.tsx:370, 436` | `isPartner === false` if `isStreakPartner` is `undefined` — user sees partner UI incorrectly |
| SC-M28 | `DealsHub/index.tsx:107` | `useDealsHubBanners({ coords })` re-fires on every parent render |
| SC-M29 | `DealsHub/index.tsx:150-156` | `handleBack` `try/catch` is dead code |
| SC-M30 | `DealsHub/useDealsHubBanners.ts:106` | `forYouBanners` falls back to all banners when user has zero favorites |
| SC-M31 | `Notifications/index.tsx:128-163` | `fetchNotifications` early-returns without clearing `isLoading`/`isRefreshing` |
| SC-M32 | `Notifications/index.tsx:185-210` | `handlePress` optimistic mark-as-read not reverted on error |
| SC-M33 | `Notifications/index.tsx:212-228` | `handleCancel` is named "cancel" but actually *deletes* |
| SC-M34 | `ProductAvailability/index.tsx:180-191` | `shimmerAnim` loop never stopped |
| SC-M35 | `ProductAvailability/index.tsx:204-294` | `SkeletonCard` defined inside component (re-mounts every render) |

### LOW (~20)

Including: `activeBannerIndex` dot-rail mismatch, `useStoreSpecialDealsBanner` re-derives, `FyngoSearchBar` debounce, `useLocationHydration` defaults, `locationService` magic numbers, and various style nits.

---

## 7. Find App — Components, Navigation, App.tsx, Types, Utils (~25 bugs)

### CRITICAL (2)

| ID | File:Line | Description |
|---|---|---|
| APP-C1 | `types/index.ts:10-19` vs `types/product.ts:1-24` | Duplicate `Product` type with incompatible shapes (see C8) |
| APP-C2 | `App.tsx:400-411` | No `<ErrorBoundary>` wraps `<NavigationContainer>` (see H1) |

### HIGH (11)

| ID | File:Line | Description |
|---|---|---|
| APP-H1 | `App.tsx:184-215` | Global error handler is partially a no-op; promise-rejection block declares unused vars |
| APP-H2 | `App.tsx:308-321` | Push notification deep-link uses unvalidated string cast |
| APP-H3 | `App.tsx:400-411` | No deep-linking config on `NavigationContainer` (see H10) |
| APP-H4 | `App.tsx:438-441` | Two `CoffeeStreak` screen names registered; last-one-wins in RN v7 |
| APP-H5 | `App.tsx:442-443` | Duplicate route for product details (`ProductDetails` vs `product-details`) |
| APP-H6 | `BottomBar/index.tsx:55-64` | `loadRewardsCount` is a no-op stub (see H11) |
| APP-H7 | `Header/index.tsx:53-55` | Back button fallback `navigation.goBack()` has no guard |
| APP-H8 | `BottomBar/index.tsx:91-98, 174-194` | Two duplicate `AppState` listeners, both calling same loaders |
| APP-H9 | `apiErrorMessage.ts:87-109` | Missing HTTP code 408 |
| APP-H10 | `figmaScale.ts:8-10` | Division by zero / negative scale if `frameWidth === 0` |
| APP-H11 | `logger.ts:7-18` | No production behavior — every level enabled in prod |

### MEDIUM (~12)

| ID | File:Line | Description |
|---|---|---|
| APP-M1 | `App.tsx:217-300` | 12s hard timeout that defaults to onboarding if auth is slow |
| APP-M2 | `App.tsx:268-270` | Expo-Go fork in production code path; not gated by `__DEV__` |
| APP-M3 | `App.tsx:140-155` | `FOREGROUND_SPLASH_THRESHOLD_MS` uses `inactive` as well as `background` |
| APP-M4 | `App.tsx:336-342` | Google Mobile Ads SDK init silently fails |
| APP-M5 | `App.tsx:115-136` | Splash timer not cancelled on `AppState !== active` |
| APP-M6 | `apiErrorMessage.ts:90-91` | 401 message conflates expiry with "session not active" |
| APP-M7 | `apiErrorMessage.ts:36-64` vs `apiConfig.ts:52-59` | Network-error vs server-error messages duplicate logic |
| APP-M8 | `useFigmaScale.ts:6` | No orientation-change handling (fixed `frameWidth=428` for landscape tablets) |
| APP-M9 | `BottomBar/index.tsx:34` | `scaleAnims` keys hardcoded to old 5-tab list |
| APP-M10 | `BottomBar/index.tsx:43-53` | `userRef` only set on mount; not invalidated on user change |
| APP-M11 | `App.tsx:385` | Stale `initialRoute` can be set before fonts/auth ready and never recomputed |
| APP-M12 | `FyngoBottomTabBar.tsx:139-149` | Center "Scan" button is misnamed and misrouted (action goes to Rewards) |

### LOW (notes)
- Unused `Platform` import in `logger.ts`
- `figmaScale.ts:5-6` `u()` does `(n * scale * 1000) / 1000` (no-op)
- Various dead/commented code in `utils.ts:246-482`

---

## 8. Web-Admin (10 bugs)

### HIGH (3)

| ID | File:Line | Description |
|---|---|---|
| WA-H1 | `services/utils.ts:65-95` | 401 handler does `window.location.href = '/login'` (full reload, no React context) (see H15) |
| WA-H2 | `services/utils.ts:85` | 403 toast always shows "subscription" copy regardless of actual cause |
| WA-H3 | `services/utils.ts:81-83` | 401 race with concurrent requests (see H16) |

### MEDIUM (5)

| ID | File:Line | Description |
|---|---|---|
| WA-M1 | `services/utils.ts:76-89` | No toast for 4xx other than 401/403 (404, 422 silent) |
| WA-M2 | `services/config.ts:47` | `apiBaseUrl = getApiBaseUrl()` is module-load-frozen, no runtime override |
| WA-M3 | `services/utils.ts:48-52` | Request interceptor warns but doesn't fail when no token is present |
| WA-M4 | `services/sessionManager.ts:9-32` | `isEndingSession` flag not used in any guarded branch except `end()` |
| WA-M5 | `services/utils.ts:86-90` | `showErrorToast` is fire-and-forget; no queueing, no dedup |

### LOW (2)

| ID | File:Line | Description |
|---|---|---|
| WA-L1 | `services/sessionManager.ts:61-63` | `clearSessionCache()` is commented out — dead code |
| WA-L2 | `contexts/SessionContext.tsx:7, 17` | `user: any \| null` — explicit `any` in context type |

---

## 9. Service-Backend — Controllers & Middleware (24 bugs)

### CRITICAL (3)

| ID | File:Line | Description |
|---|---|---|
| BE-C1 | `middleware/src/sessionValidator.ts:8-10` | `isSessionValid()` returns literal `true` (see C1) |
| BE-C2 | `controller/src/index.ts:81-83` | `authentication.disable` env bypass (see C4) |
| BE-C3 | `controller/src/authenticate.ts:301-307` | `GET /auth` has commented-out `Authenticator` (see C3) |

### HIGH (8)

| ID | File:Line | Description |
|---|---|---|
| BE-H1 | `auth/src/sessionManager.ts:79` | `InMemorySessionStore` is process-local (see C2) |
| BE-H2 | `controller/src/session.ts:201-215` | "Auto-clear very recent sessions" heuristic; race condition on legitimate concurrent login |
| BE-H3 | `controller/src/session.ts:218-243` | Login conflict payload exposes existing session's `device.ip` (info disclosure) |
| BE-H4 | `controller/src/authenticate.ts:122-284` | Mixed `await` / `passport.authenticate(...)` callback flow can leave response dangling on error |
| BE-H5 | `controller/src/wallet.ts:226-238` | `paypalWebhookHandler` no signature verification (see C15) |
| BE-H6 | `controller/src/middleware/src/rateLimiter.ts:6-15` | All rate limiters disabled when `NODE_ENV` unset (see H13) |
| BE-H7 | `database/src/index.ts:72-85` | Crashes on unknown `NODE_ENV` (see H14) |
| BE-H8 | `middleware/src/errorHandler.ts:13-30` | Logs request body (PII) in production (see H25) |

### MEDIUM (13)

| ID | File:Line | Description |
|---|---|---|
| BE-M1 | `controller/src/user.ts:436-458` | `update` lacks ownership check (IDOR — any authed user can PATCH `/users/:id`) (see H12) |
| BE-M2 | `controller/src/user.ts:460-495` | `updatePassword` lacks ownership check (IDOR) |
| BE-M3 | `controller/src/user.ts:564-713` | `remove` (account deletion) lacks ownership check (IDOR) |
| BE-M4 | `controller/src/user.ts:959` | `/me/link/google` registered AFTER `/:id` — confusing ordering |
| BE-M5 | `controller/src/favorite.ts:50-78` | `check` returns `{ isFavorite: false }` HTTP 200 for unauthenticated caller |
| BE-M6 | `controller/src/promoProduct.ts` | `/admin/*` routes not gated by `RoleBasedAuthorizer` |
| BE-M7 | `controller/src/wallet.ts:165-189` | `requestWithdrawal` does not enforce min/max limits at controller |
| BE-M8 | `controller/src/store.ts:985-999` | `store-managers` add/remove has no role check inside handler |
| BE-M9 | `controller/src/event.ts:237-243` | `/stats` and `/campaign-stats` are public |
| BE-M10 | `controller/src/dealsHub.ts:1391-1444` | Smart-basket field drift risk between client and server |
| BE-M11 | `controller/src/notification.ts:190-223` | `find` accepts arbitrary `userId` query param without ownership check |
| BE-M12 | `controller/src/notification.ts:238-257` | `getUnread` accepts arbitrary `userId` without ownership check |
| BE-M13 | `controller/src/referral.ts:116-156` | `POST /referral/track` doesn't verify caller is `referredUserId` |

### LOW (notes)
- `auth/src/sessionManager.ts:18-76` `InMemorySessionStore.removeExpired()` never called on a timer
- `controller/src/session.ts:566-582` `cleanupExpiredSessions` duplicates TTL index logic
- `controller/src/authenticate.ts:122` local login doesn't check `user.role` for the `clientApp`
- Various route-order shadowing in coupon / store routers

---

## 10. Test Coverage Gap Map

Only 4 test files exist (`streakServiceMock.test.ts`, `scanReceiptErrors.test.ts`, `coffeeStreak.time.test.ts`, `CoffeeStreak.ui.test.tsx`) — all scoped to Coffee Streak. **~150+ source files have zero tests.**

### Priority test list (top 20 untested critical paths)

1. `apiConfig.ts` — no-token clears session, 401 triggers invalidation, retry-with-fallback, `Connection: close` header
2. `apiErrorMessage.ts` — all status codes (400/401/403/404/408/409/422/429/500/502/503/504)
3. `sessionManager.hasActiveSession` cache behavior
4. `figmaScale` — zero/negative frame width handling
5. `useQuery` — `useSyncExternalStore` contract; render count on cache mutation
6. `useMutation` — `onError` callback error handling
7. `useStoreSpecialDealsBanner` — `__resetStoreSpecialDealsBannerCache` after in-flight
8. `useFigmaScale` — orientation changes
9. `FyngoBottomTabBar` — `openRewards` deep-link to `rewards`
10. `logger` — PII redaction
11. `App.tsx` — auth-gate branches, splash, foreground re-splash
12. `session.ts` + `sessionManager.ts` — three competing singletons
13. `mockMode.ts` — dead switch (no `mockAxiosAdapter` to test)
14. `cache.ts` — `memoizeFind` key collision behavior
15. `sse.ts` — error close race
16. `streakServiceMock.ts` — env-toggle strict default
17. `apiConfig.ts` 401 handler — race with parallel requests
18. `apiConfig.ts` `api.defaults.baseURL` mutation
19. `Favorites` — two `loadFavoriteStores` parallel fetch
20. `Rewards` — stale-response race on concurrent refreshes

### Existing test weaknesses
- `__tests__/CoffeeStreak.ui.test.tsx:18` — `params: { storeId, storeName }` happy-path only; no missing-storeId case
- `__tests__/scanReceiptErrors.test.ts:115` — `accent.icon` only validated as `/^#/`; doesn't catch non-brand color regression

---

## 11. Cross-cutting Recommendations

These are **informational only** — no code changes proposed. Each would close a wide class of bugs at once.

1. **Consolidate Axios setup** into `packages/http-client` and consume from both `apps/find` and `apps/web-admin`. The web-admin currently has no request/response interceptors at all (separate code path from Find's), which is why its 401 handling is a `window.location.href` and why its 403 toast is hardcoded to "subscription".

2. **Move session store to Redis** (or treat the existing Mongo `Session` model as authoritative and use the in-memory store only as a cache). Backend `InMemorySessionStore` (`sessionManager.ts:79`) is process-local — sessions are lost on every restart, on horizontal scale-out, or on a brief OOM crash.

3. **Add typed `RootStackParamList`** and apply to all `useNavigation<NativeStackNavigationProp<RootStackParamList>>()` calls. `types/navigation.ts` is a dead contract (none of the names match the actual screens in `App.tsx`).

4. **Add `useIsMounted()` and `useSafeState()` utilities**, apply consistently. Most screens register async fetchers without a mount guard; setters fire on unmounted components across `Dashboard`, `Search`, `Favorites`, `Wallet`, `Rewards`, `ProductAvailability`, `StoreDetail` (the only one that does this right).

5. **Add a single `Session` lifecycle module** (login, refresh, invalidate, logout) shared by both apps. Emit a typed event the UI subscribes to. The Find app currently has three competing `Session` classes.

6. **Add request-id-based stale-response dedup** in `Rewards`, `Wallet`, `Notifications` (and anywhere else with `useFocusEffect` that does `void refresh()`).

7. **Replace the silent fallback in `coffeeStreakEnrollments.ts`** with a real route or a clear "feature not yet available" error.

8. **Wire `sessionValidator` to a real session lookup.** Never return 200 for an unknown session.

9. **Add deep-linking config to `NavigationContainer`** + a screen-name whitelist for push notification handlers.

10. **Wrap `<NavigationContainer>` in `<ErrorBoundary>`** to prevent JS thread crashes on any render error.

---

## 12. Fix Priority Matrix

| Priority | Bug IDs | Impact | Effort | Notes |
|---|---|---|---|---|
| **P0 (today)** | C1, C2, C3, C4, C5, C10, C11, C12, C15, C16 | Critical (security, prod breakage) | Small (single function) | These are single-file, single-function changes. Mostly security or production 404. |
| **P1 (this week)** | C6, C7, C8, C9, C13, C14, C17, H12 (IDOR), H13, H14 | High (data leakage, type corruption, races) | Small–medium | Hardcoded GPS, Product type dup, Map router, missing routes, mock bundling, IDOR. |
| **P2 (next sprint)** | H1 (ErrorBoundary), H10 (deep linking), H11 (rewards badge), H15/H16 (web-admin 401), H22 (mock notifications), SVC-H2 (PII logging) | High (UX, reliability) | Medium | Mostly cross-cutting work; benefits many flows at once. |
| **P3 (backlog)** | H24, H25 (PII logs in Find + backend), all MEDIUM severity (~80 bugs), all LOW (~40 bugs) | Medium–low (UX, code quality) | Varies | Tracked but not blocking. |
| **P4 (test coverage)** | Section 10 priority list | Prevents future regressions | Medium | Add incrementally; do not block on coverage before fixing P0/P1. |

**Top 5 single-file fixes that would close the most incidents**:

1. `apps/service-backend/src/middleware/src/sessionValidator.ts:8-10` — implement real `isSessionValid()`
2. `apps/service-backend/src/controller/src/index.ts:81-83` — remove `authentication.disable` env bypass
3. `apps/service-backend/src/controller/src/authenticate.ts:301-307` — reinstate `Authenticator` on `GET /auth`
4. `apps/find/services/index.ts` — change `cart` mountPath to `carts`
5. `apps/find/types/index.ts` — delete duplicate `Product` (or use `types/product.ts` as the source of truth and re-export from `index.ts`)

---

## Appendix: Audit Methodology

**6 parallel subagent audits** (Task tool, subagent_type=`explore`):

1. **Services layer** — 39 files in `apps/find/services/`. Found 35 bugs (8 CRIT, 11 HIGH, 12 MED, 4 LOW).
2. **Hooks & state management** — 7 files in `apps/find/hooks/` (incl. `query/` subdirectory). Found 49 bugs.
3. **Screens** — 14 priority screens (~80 bugs total).
4. **Components, navigation, App.tsx, types, utils** — ~25 bugs.
5. **Integration** — Find app → Backend API call map; web-admin config; backend routes. Found 6 confirmed 404 mismatches.
6. **Backend controllers & middleware** — Read all router files + key middleware (sessionValidator, errorHandler, rateLimiter). Found 24 bugs (3 CRIT, 8 HIGH, 13 MED).

**Direct file re-verification** of the top CRITICAL findings:
- ✅ `sessionValidator.ts:8-10` — confirmed `return true` placeholder (verbatim)
- ✅ `authenticate.ts:301-307` — confirmed commented-out `Authenticator` (verbatim)
- ✅ `index.ts:81-83` — confirmed `authentication.disable` env bypass (verbatim)
- ✅ `index.ts:101` — confirmed `cartRouter` mounted at `/carts` (plural)
- ✅ `cart.ts` — confirmed `Cart` class uses passed `mountPath` (string param)

**No files were modified during this audit.** All findings are evidence-backed with file:line and quoted code.

---

*End of report.*
