# FYNGO — Backend Integration Documentation

**Project:** Find App (React Native / Expo) ↔ `service-backend` (NestJS)
**Last updated:** 2026-06-12
**Purpose:** Document every backend endpoint the Find app uses, the request/response shapes, where in the source the call is made, the mapper that normalizes the response, any known gaps, and concrete improvement suggestions.

> **Companion docs:**
> - `FYNGO_DOCS_INDEX.md`
> - `FYNGO_SCREENS_FRONTEND.md`
> - `FYNGO_SECURITY_PRODUCTION.md`
> - `FYNGO_TESTING_QA.md`

---

## 1. Mobile-side service map

Every backend integration lives in `apps/find/services/`. Each file exports a class (or singleton) that wraps one backend resource. All HTTP goes through `apiConfig.ts` (axios with/without auth).

### 1.1 API client — `services/apiConfig.ts`

| Concern | Implementation |
|---------|----------------|
| Base URL | `https://api.adipelli.com/api/v1/` in prod; `EXPO_PUBLIC_API_BASE_URL` (or `EXPO_PUBLIC_API_BASE_URLS` comma list) in dev. |
| Auth header | `Authorization: Bearer <token>` injected by the request interceptor. |
| Token storage | `AsyncStorage` key `AUTHINFO_KEY = "authInfo"` (read by both interceptors). |
| 401 handling | Clears session, removes `authInfo` from storage, calls `session.triggerInvalidation()`. `App.tsx` listens to invalidation and resets the stack to `sign-in`. **Suppressed** for `DELETE /session` and product lookups (optional 404/401). |
| Network error | Throttled global toast (max once per 8 s). `error.isNetworkError = true` and `error.userFriendlyMessage` are set. |
| Other 4xx/5xx | Sets `error.userFriendlyMessage` from `utils/apiErrorMessage.ts`. Suppressed for 403 customer/owner-only messages, product lookups, and session conflict 409. |
| Fallback | On `AxiosError` with no `response` (network), retries with the next candidate base URL. |

**`apiWithAuth`** — uses interceptors above. Use for every authenticated call.
**`apiWithoutAuth`** — uses response interceptor only. Use for sign-in, sign-up, OTP, public location autocomplete.

### 1.2 Service registry — `services/index.ts`

| Service (exported) | Mount path | Class / file | Used by |
|--------------------|------------|--------------|---------|
| `userService` | `users` | `User` (`user.ts`) | Auth, Profile, Account sheets |
| `authService` | `auth` | `Auth` (`auth.ts`) | Sign In, Sign Up, Google OAuth |
| `sessionService` | `session` | `SessionService` (`sessionService.ts`) | Cold-start session check |
| `productService` | `products` | `Product` (`product.ts`) | Top Deals Detail, Station Profile |
| `searchService` | `search` | `Search` (`search.ts`) | Search, Scan, Top Deals Detail (fallback) |
| `storeService` | `stores` | `Store` (`store.ts`) | Home feed, Station Profile, Location, Navigation |
| `inventoryService` | `inventories` | `Inventory` (`inventory.ts`) | Station Profile, Product Availability |
| `categoryService` | `categories` | `CategoryService` (`category.ts`) | Home categories, Interest Selection |
| `locationService` | `location` | `LocationService` (`location.ts`) | Location select, Map picker, Recent locations, Directions |
| `favoriteService` | `favorites` | `FavoriteService` (`favorite.ts`) | Favorites, Home product heart |
| `reviewService` | `reviews` | `Review` (`review.ts`) | Store Detail, Ratings & Reviews |
| `notificationService` | `notifications` | `Notification` (`notification.ts`) | Notifications screen, badge count |
| `adCampaignService` | `ad-campaigns` | `AdCampaign` (`adCampaign.ts`) | Home banners, Station Profile ads |
| `streakService` | `streak` | `StreakService` (`streak.ts`) | Coffee Streak |
| `storeProductConfigService` | `store-product-configs` | `StoreProductConfigService` (`storeProductConfig.ts`) | Top Deals Detail |
| `dealsHubService` | `deals-hub` | `DealsHubService` (`dealsHub.ts`) | Deals Hub |
| `homeService` | `home` | `HomeService` (`home.ts`) | Dashboard Home feed |
| `passwordResetService` | `password-reset` | `PasswordReset` (`passwordReset.ts`) | Forgot Password flow |
| `referralService` | `referral` | `ReferralService` (`referral.ts`) | Referral, Referral History |
| `walletService` | `wallet` | `WalletService` (`wallet.ts`) | Wallet, Withdraw, Withdraw History |
| `taskCustomerService` | `tasks` | `taskCustomerService` (`task.ts`) | Rewards (wallet + tasks) |
| `purchaseRewardsService` | `purchases` | `purchaseRewardsService` (`purchaseRewards.ts`) | Receipt scan, Digital Receipts |
| `cartService` | (cart) | `Cart` (`cart.ts`) | Cart / store-detail (legacy) |
| `organizationService` | (org) | `Organization` (`organization.ts`) | Stations, organizations |
| `eventService` | (events) | `Event` (`event.ts`) | Event streaming (SSE) |
| `ageRestrictionService` | (utils) | `ageRestriction.ts` | Age verification |
| `session` | n/a | `Session` (`sessionManager.ts`) | App-wide session store |
| `pushNotificationService` | n/a | `pushNotification.ts` | Push token registration |
| `cache` | n/a | `cache.ts` | In-memory key/value cache |

> **Mount-path note:** `inventoryService` is mounted at `inventories` to match the backend's router prefix (`/inventory` per the source). All other mounts use the same name in URL and the service registry.

---

## 2. Endpoint catalogue

For every endpoint, this section lists the mobile call site, the request shape, the response shape, and notes.

### 2.1 Auth & session

#### `POST /auth` — sign in (local or Google)

- **Service:** `authService.authenticate(authType, credentials)`
- **Called from:** `screens/Auth/SignIn/index.tsx`, `screens/Auth/SignUp/index.tsx` (auto-login after signup), Google SSO.
- **Request:**
  ```json
  // Local
  { "authType": "local", "username": "<email or phone>", "password": "..." }
  // Google
  { "authType": "google", "idToken": "...", "clientApp": "find" }
  ```
- **Response:** `{ authToken: string, user: IUser }`
- **Side effects:** `authService.authenticate` returns the token; mobile then calls `sessionService.start({ authToken, force? })` to bind the session.
- **Errors:**
  - `401` invalid credentials
  - `409` `code: 'SESSION_CONFLICT'` — another device is signed in. Mobile shows `CustomAlert` with "Use other device" / "Continue here".

#### `POST /session` — start session

- **Service:** `sessionService.start({ authToken, force })`
- **Called from:** post-auth, on cold start (`App.tsx`), `force = true` for "Continue here" on session conflict.
- **Response:** persists token in `AsyncStorage.authInfo`.

#### `DELETE /session` — end session

- **Service:** `sessionService.end()`
- **Called from:** Profile → Log out, 401 cleanup.
- **Side effect:** Mobile clears `authInfo` from `AsyncStorage` and clears in-memory user cache.

#### `GET /session` — check active session

- **Service:** `session.hasActiveSession(force?)` → `sessionService.check()` (via cache for 2 s).
- **Called from:** `App.tsx` on cold start.

#### `POST /password-reset/forgot-password` — request OTP

- **Service:** `passwordResetService.sendOTP({ email })`
- **Response:** `{ message, email, expiresIn }`

#### `POST /password-reset/reset-password` — set new password

- **Service:** `passwordResetService.resetPassword({ email, otp, password })`

#### `POST /users/send-verification-code` — sign-up email OTP

- **Service:** `userService.sendVerificationCode(email)`

#### `POST /users/verify-email` — verify sign-up OTP

- **Service:** `userService.verifyEmail({ email, otp })`

#### `POST /users/send-verification-code-for-deletion` — account deletion email OTP

- **Service:** `userService.sendVerificationCodeForDeletion()` (authenticated)

#### `POST /users/send-phone-verification-code-for-deletion` — account deletion phone OTP

- **Service:** `userService.sendPhoneVerificationCodeForDeletion()`

#### `POST /users/send-phone-verification-code` — phone OTP

#### `POST /users/verify-phone` — verify phone OTP

#### `POST /users` — create user (sign-up step 2)

- **Service:** `userService.add(userDetails, referralCode?)`
- **Body:** `{ name, email, phone, password, role: 'customer', ... }`

#### `DELETE /users/:id` — delete account

- **Service:** `userService.deleteAccount(id)` (auth + OTP precondition)

#### `PUT /users/:userId/password` — change password

- **Service:** `userService.updatePassword(userId, { currentPassword, newPassword })`

#### `POST /users/update-email` — change email (after OTP)

- **Service:** `userService.updateEmail({ newEmail, otp })`

#### `GET /users/:id/recent-locations` — get saved recent locations

- **Service:** `userService.getRecentLocations(id)`

#### `POST /users/:id/recent-locations` — add recent location

- **Service:** `userService.addRecentLocation(id, location)`

#### `DELETE /users/:id/recent-locations/:locationId` — remove recent location

### 2.2 Home & discovery

#### `POST /home/feed` — aggregated home payload

- **Service:** `homeService.getFeed(body)` → consumed by `useDashboardData.ts`
- **Body:**
  ```ts
  { lat, lng, radius, storeLimit, dealLimit, storeFilter, categoryId }
  ```
- **Response sections:** `rewardsSummary`, `categories`, `banners`, `topDeals`, `stores`, `storeFilters`
- **Mapper:** `screens/Dashboard/homeDataMappers.ts` (Product image, deal badge, store card, etc.)
- **Status:** ✅ Wired (Phase 2).

### 2.3 Products, stores, inventory

#### `GET /products` — list products (legacy)

- **Service:** `productService.find()`

#### `GET /products/:id` — get product (with fallback to `productId`)

- **Service:** `productService.resolveByIdOrProductId(id)` (tries `_id`, then `productId`)
- **Called from:** `TopDealsDetail`.

#### `GET /search/getByProductId/:productId` — find a product by alternate id

- **Service:** `searchService.getByProductId(productId)`
- **Called from:** `TopDealsDetail` as a fallback if `productService.resolveByIdOrProductId` returns null. Also called from `ProductAvailability` and `ScanSuccess`.

#### `GET /search/suggest` — search suggest

- **Service:** `searchService.suggest({ q, limit? })`
- **Called from:** `SearchScreen`.

#### `GET /search/popular` — popular stores + products

- **Service:** `searchService.popular({ type })`

#### `GET /stores/:id` — get a store

- **Service:** `storeService.get(id)` (or `findById` — verify in source).
- **Called from:** `StoreDetail`.

#### `POST /stores/nearby-stores` — nearby stores (extended)

- **Service:** `storeService.nearbyStores({ lat, lng, radius, categoryIds?, categoryNames?, storeTypes?, storeFilter? })`
- **Body:** Phase 2 extension for store filter / category filtering.
- **Called from:** Home feed, deals hub.

#### `GET /inventories/store/:storeId` — store inventory

- **Service:** `inventoryService.byStore(storeId)`
- **Called from:** `StoreDetail`.

#### `GET /inventories/product/:productId/nearby` — find product nearby

- **Service:** `inventoryService.nearby({ productId, lat, lng })`
- **Called from:** `ProductAvailability`.

#### `GET /store-product-configs/:storeId/:productId` — store-specific product config

- **Service:** `storeProductConfigService.get(storeId, productId)`
- **Called from:** `TopDealsDetail`.
- **Fields used:** `productPrice`, `dealPrice`, `dealDescription`, `productDescription`, `minSpend`, `couponName`, `couponType`, `couponValue`, etc.

### 2.4 Location

#### `GET /location/autocomplete` — place autocomplete

- **Service:** `locationService.searchOnce(query)`

#### `GET /location/place-details` — place details

- **Service:** `fetchPlaceDetailsOnce(placeId)`

#### `GET /location/directions` — directions between two points

- **Service:** `locationService.directions({ origin, dest, mode? })`
- **Called from:** `NavigationScreen`, `RouteNavigation`.

### 2.5 Categories

#### `GET /categories` — list categories

- **Service:** `categoryService.list()`
- **Called from:** Interest Selection, Home (via feed).

### 2.6 Favorites

#### `GET /favorites` — list favorite stores (and product totals)

- **Service:** `favoriteService.list({ type?: 'stores' | 'products' })`

#### `GET /favorites/products` — list favorite products

- **Service:** `favoriteService.productsList()`

#### `POST /favorites/stores/:storeId` — add/remove store favorite

- **Service:** `favoriteService.toggleStore(storeId)`

#### `POST /favorites/products/toggle` — toggle product favorite

- **Service:** `favoriteService.toggleProduct(productId)`
- **Called from:** Home product heart, Favorites tab.

#### `GET /favorites/products/check/:productId` — check product favorite

- **Service:** `favoriteService.checkProduct(productId)`

### 2.7 Reviews

#### `GET /reviews` — list reviews for a store

- **Service:** `reviewService.list({ storeId, page })`

#### `POST /reviews` — create review

- **Service:** `reviewService.create({ storeId, rating, comment, ... })`
- **Cross-screen sync:** `storeReviewEvents.ts` event bus.

### 2.8 Notifications

#### `GET /notifications` — list notifications for the user

- **Service:** `notificationService.find()`

#### `POST /notifications/:id/read` — mark as read

- **Service:** `notificationService.markAsRead(id)`

#### `POST /notifications/register-device` — register push token

- **Service:** `pushNotificationService.registerPushToken(userId)` (also POSTs to backend from `pushNotification.ts`).

### 2.9 Rewards

#### `GET /tasks/wallet` — customer wallet

- **Service:** `taskCustomerService.getWallet()`
- **Response:** `RewardsWallet { bronze, silver, gold, totalCashback, monthSpend, unlockSilver, unlockGold }`
- **Called from:** `Rewards/index.tsx`.

#### `GET /tasks/customer-available` — list available tasks

- **Service:** `taskCustomerService.listAllAvailable()`
- **Response:** `TaskWithProgress[]` with `progress.progressValue / progressTarget / progressPercent`.
- **Mapper:** `rewardsDataMappers.ts` (`isCustomerTaskFullyDone`, `taskProgressPercent`, `taskProgressValues`, `buildTierModalContent`).

#### `POST /purchases/from-receipt-rewards` — submit scanned receipt

- **Service:** `purchaseRewardsService.fromReceiptRewards({ imageBase64, mimeType, rewardsTier })`
- **Response:** `{ summary: { cashbackCredited: number, ... } }`
- **Called from:** `ReceiptScanModal`, `RewardsReceiptScanScreen`.

#### `GET /purchases/my-digital-receipts` — list scanned receipts

- **Service:** `purchaseRewardsService.myDigitalReceipts()`

#### `GET /purchases/customer-receipt/:id` — receipt detail

- **Service:** `purchaseRewardsService.customerReceipt(id)`

### 2.10 Streak

#### `GET /streak/status` — current streak

- **Service:** `streakService.status()`

#### `GET /streak/history` — past streaks

- **Service:** `streakService.history()`

#### `POST /streak/scan` — submit streak scan

- **Service:** `streakService.scanReceipt({ imageBase64, mimeType, ... })`

### 2.11 Deals hub

#### `POST /deals-hub/home-top-deals` — top deals (legacy)

- **Service:** `dealsHubService.getHub({ location })`
- **Newer alternative:** `homeService.getFeed` returns the same shape under `topDeals`.

### 2.12 Wallet

#### `GET /wallet/balance` — wallet balance + PayPal status

- **Service:** `walletService.getBalance()`

#### `GET /wallet/transactions` — transaction history

- **Service:** `walletService.getTransactions({ page, limit })`

#### `GET /wallet/paypal/status` — PayPal link status

- **Service:** `walletService.getPayPalStatus()`

#### `POST /wallet/paypal/link` — link PayPal email

- **Service:** `walletService.linkPayPalEmail({ email })`

#### `DELETE /wallet/paypal/link` — disconnect PayPal

- **Service:** `walletService.disconnectPayPal()`

#### `POST /wallet/withdraw` — request withdrawal

- **Service:** `walletService.requestWithdrawal({ amount })`

#### `GET /wallet/withdrawals` — withdrawal history

- **Service:** `walletService.getWithdrawals({ page })`

### 2.13 Referral

#### `GET /referral/stats` — referral stats

- **Service:** `referralService.getStats()`

#### `GET /referral/my-referrals` — referral history

- **Service:** `referralService.getMyReferrals({ page, limit })`

#### `GET /referral/can-claim` — eligibility

#### `POST /referral/claim` — claim reward

### 2.14 Ad campaigns

#### `GET /ad-campaigns/active` — active campaigns

- **Service:** `adCampaignService.active()`

#### `GET /ad-campaigns/store/:storeId` — store-specific ads

### 2.15 SSE / event stream

#### `GET /events` (SSE) — server-sent events

- **Service:** `sseService.connect()` → `services/sse.ts`
- **Used for:** real-time updates (e.g., wallet credit, receipt scan completion). Falls back to polling if SSE is not available.

---

## 3. Per-screen API map

For each screen, the exact backend calls and mappers:

| Screen | Calls | Mappers |
|--------|-------|---------|
| Sign In | `authService.authenticate` → `sessionService.start` | None |
| Sign Up | `userService.sendVerificationCode` → `userService.verifyEmail` → `userService.add` → `authService.authenticate` → `sessionService.start` | None |
| Forgot Password | `passwordResetService.sendOTP` | None |
| Verify OTP | Client-only | None |
| Create New Password | `passwordResetService.resetPassword` | None |
| Password Reset Success | None | None |
| Onboarding (3 slides) | None | None |
| AgeVerification | `userService.updateAge` (or set `onboardingCompleted`) | None |
| InterestSelection | `userService.updateInterests`, `categoryService.list` | None |
| Dashboard (Home) | `homeService.getFeed`, `favoriteService.toggleProduct`, `favoriteService.checkProduct` | `homeDataMappers.ts` |
| Location Select | `locationService.searchOnce`, `locationService.getRecent`/`addRecentLocation`/`removeRecentLocation` | None |
| Map Picker | Client GPS + reverse geocode | None |
| View On Map / Navigation | `locationService.directions` | `viewOnMapMappers.ts` |
| Search | `searchService.suggest`, `searchService.popular` | `searchDataMappers.ts` |
| Top Deals List | `homeService.getFeed` (`dealLimit: 24`) | `homeDataMappers.ts` |
| Top Deals Detail | `productService.resolveByIdOrProductId`, `searchService.getByProductId` (fallback), `storeProductConfigService.get`, `favoriteService.checkProduct` + `toggleProduct` | `productDetailMappers.ts` (`mapDealRouteToProductDetail`) |
| Store Profile | `storeService.get`, `inventoryService.byStore`, `reviewService.list`, `adCampaignService.forStore`, `favoriteService.*` | `storeDetailMappers.ts` |
| Route Navigation | `locationService.directions` | `storeDetailRouteHelpers.ts`, `routeNavigationData.ts` |
| Ratings & Reviews | `reviewService.list`, `reviewService.create` | None |
| Favorites | `favoriteService.list` (stores), `favoriteService.productsList` (products), `favoriteService.toggle*` | None |
| Scan Main (UPC) | `searchService.byUPC` (via `useScanUpcLookup`) | `useScanUpcLookup.ts` |
| Scan Success | None (receives data from scanner) | None |
| Scan Error | None | None |
| Product Availability | `searchService.getByProductId`, `inventoryService.nearby` | None |
| Coffee Streak | `streakService.status`, `streakService.history` | `coffeeStreakAdapter.ts` |
| Scan Receipt (streak) | `streakService.scanReceipt` | None |
| Rewards (Play tab) | `taskCustomerService.getWallet`, `taskCustomerService.listAllAvailable` | `rewardsDataMappers.ts` |
| Rewards How It Works | None | None |
| Locked Tier | None | None |
| Rewards Receipt Scan | `purchaseRewardsService.fromReceiptRewards` | None |
| Digital Receipts | `purchaseRewardsService.myDigitalReceipts` | None |
| Receipt Details | `purchaseRewardsService.customerReceipt` | `receiptShareUtils.ts` (utility) |
| Profile | `session.getUser`, `userService.verifyEmail/verifyPhone`, `userService.deleteAccount`, `userService.sendVerificationCode`, `userService.updateEmail`, `userService.updatePassword` | None |
| Notifications | `notificationService.find`, `notificationService.markAsRead` | None |
| Help / Contact / Terms / Privacy | None (static) | None |
| Referral | `referralService.getStats`, `referralService.getMyReferrals`, `referralService.canClaim`, `referralService.claim` | None |
| Referral History | `referralService.getMyReferrals` | None |
| Wallet | `walletService.getBalance`, `walletService.getTransactions`, `walletService.linkPayPalEmail`, `walletService.disconnectPayPal`, `walletService.getPayPalStatus` | None |
| Withdraw | `walletService.getBalance`, `walletService.requestWithdrawal` | None |
| Withdraw History | `walletService.getWithdrawals` | None |
| Sync | None (offline demo) | None |
| StattionProfile | Not routed — dead code | None |

---

## 4. Mappers — what they actually do

| Mapper | Purpose | Where |
|--------|---------|-------|
| `mapDealRouteToProductDetail` | Merges route params, product, store config, and deal into a single `ProductDetailData` shape with safe defaults (progressTarget=100, challenge=5/2). | `components/product-detail/productDetailMappers.ts` |
| `homeDataMappers` | Picks best product image, formats category, normalizes home feed cards. | `screens/Dashboard/homeDataMappers.ts` |
| `storeDetailMappers` | Maps `IStore` + `IInventory` into `StoreDetailData` with hours, badges, photos. | `screens/StoreDetail/storeDetailMappers.ts` |
| `searchDataMappers` | Normalizes suggest + popular results. | `screens/SearchScreen/searchDataMappers.ts` |
| `viewOnMapMappers` | Builds the store-on-map list. | `screens/Location/viewOnMapMappers.ts` |
| `rewardsDataMappers` | `isCustomerTaskFullyDone`, `taskProgressPercent`, `taskProgressValues`, `buildTierModalContent`. | `screens/Rewards/rewardsDataMappers.ts` |
| `receiptShareUtils` | Builds a shareable string for a receipt. | `screens/DigitalReceipts/receiptShareUtils.ts` |
| `storeDetailRouteHelpers` | Helpers for the route overview. | `screens/StoreDetail/storeDetailRouteHelpers.ts` |
| `storeDetailHours` | Formats opening hours for the modal. | `screens/StoreDetail/storeDetailHours.ts` |
| `storeReviewEvents` | Tiny event bus for new reviews to propagate across screens. | `screens/StoreDetail/storeReviewEvents.ts` |
| `resolveImageUrl` | Resolves a relative or GCS path to a usable URL. | `services/utils.ts` |
| `resolveProductImageUri` | Picks the best product image. | `screens/Dashboard/homeDataMappers.ts` |
| `getApiErrorUserMessage` | Friendly error message extractor. | `utils/apiErrorMessage.ts` |

---

## 5. Backend gaps

The current gaps are tracked in `BACKEND_GAPS_FYNGO_UI.md`. Summary:

| Gap | Severity | Notes |
|-----|----------|-------|
| `GET /deals-hub/home-top-deals` | Low | Covered by `/home/feed`. |
| AdMob on Home | Product decision | Not needed for v1. |
| Category "View All" screen | Low | Could be a sub-screen of Search. |
| Account sheets (Profile) | UI | `ProfileAccountSheets` exists in source; not wired. |
| Rate Us → App Store | UI | Placeholder `Alert.alert`. |
| Store Profile full FYNGO restyle | UI | Sections still legacy green. |
| Receipt scan FYNGO chrome | UI | Modal works, but sheet is not FYNGO. |
| Digital Receipts FYNGO restyle | UI | |
| Tier modals FYNGO restyle | UI | `RewardsTierDetailSheet` exists; verify usage. |
| Onboarding 3-slide FYNGO restyle | UI | |
| AgeVerification FYNGO restyle | UI | |
| InterestSelection FYNGO restyle | UI | |
| Route Navigation FYNGO restyle | UI | |
| Ratings & Reviews FYNGO restyle | UI | |
| Product Availability FYNGO restyle | UI | |
| Scan Main / Success / Error FYNGO restyle | UI | |
| In-app review prompt | Backend | None. |
| Telemetry / analytics events | New | No SDK integrated. |
| Crash reporting | New | No Sentry / equivalent. |
| `useFigmaScale` should live in shared package | Architecture | Currently duplicated in `fingo-ui` and `find`. |

---

## 6. Cross-cutting concerns

### 6.1 Token storage

- **Where:** `AsyncStorage` key `"authInfo"` (a JSON blob with `{ token, user }`).
- **In-memory mirror:** `sessionManager.ts` `_memoryStorage` for web fallback.
- **Issue:** AsyncStorage is **not encrypted**. On Android with a rooted device or backup enabled, tokens are readable. The "expo-secure-store" recommendation was made in the original migration plan but not implemented.
- **Recommendation:** Migrate to `expo-secure-store` (or `react-native-keychain`) for both token + refresh token. Coexists with the current storage layer; old data can be migrated on next read.

### 6.2 Refresh tokens

- **Current state:** No refresh token logic on the mobile side. The session relies on `/session` to validate the bearer. When it expires, the user is signed out (401 → reset to `sign-in`).
- **Recommendation:** Backend should return a refresh token at sign-in; mobile should silently refresh and retry on 401. Reduces login friction.

### 6.3 Pagination

- `searchService.getMyReferrals`, `walletService.getTransactions`, `walletService.getWithdrawals`, `purchaseRewardsService.myDigitalReceipts` all support `page` but **no mobile screen currently uses `onEndReached` to load more** — pages are loaded once.
- **Recommendation:** Standardize on `react-query` `useInfiniteQuery` for every list.

### 6.4 Error surface consistency

- The global error toast shows every error as a "warning" — including 500s. There's no retry button.
- **Recommendation:** Differentiate toast variants (info / warning / error / success) and offer a "Try again" CTA on 5xx and 408/429.

### 6.5 Image URL signing

- `services/utils.ts` `resolveImageUrl` handles GCS signed URLs.
- **Risk:** If the signed URL expires and is cached client-side (e.g. in `Image` component), the user sees a broken image. Need a refresh strategy for long-lived sessions.

### 6.6 Idempotency

- No idempotency keys are used on `POST` mutations (sign-up, scan receipt, withdrawal, referral claim). Double-tap on "Submit" can cause duplicates on a slow network.
- **Recommendation:** Add idempotency keys for write endpoints, especially financial ones.

### 6.7 Time / locale

- All timestamps are ISO strings; mobile uses `toLocaleDateString(undefined, { dateStyle: 'medium' })` for display. Currency formatting is `$X.XX` (hard-coded). No `Intl.NumberFormat` or locale-aware currency formatting.

### 6.8 Cache strategy

- `services/cache.ts` is a thin in-memory KV; not used by any screen currently.
- **Recommendation:** Use a persistent cache (MMKV / AsyncStorage) with TTL to:
  - Cache the home feed for 30 s to handle pull-to-refresh storms.
  - Cache the rewards wallet for 60 s to avoid double-fetch on focus.

### 6.9 Real-time

- `services/sse.ts` is referenced in the codebase but its usage is unclear. If SSE is in place, ensure the connection is restarted on auth refresh; if not, remove the import.

---

## 7. Improvement recommendations (sorted by impact)

1. **Migrate token storage to `expo-secure-store`.** (Already documented; reinforced by the backend-audit subagent.)
2. **Introduce `react-query`** for all data fetching. This removes the per-screen `useEffect` + `setState` boilerplate and gives us caching, retries, and `onEndReached` pagination for free.
3. **Implement refresh token** flow on the mobile side.
4. **Use idempotency keys** for financial / destructive mutations.
5. **Add typed response parsing** (Zod) at the `apiConfig` boundary. Currently `response.data` is `any`; typed parsing will catch API contract drift early.
6. **Add `Intl.NumberFormat` for currency** (currently hard-coded `$X.XX`).
7. **Replace the global error toast** with a richer component that supports retry / dismiss / open settings.
8. **Standardize pagination** with `useInfiniteQuery`.
9. **Add Sentry** to `ErrorBoundary` and global error handler.
10. **Remove the `appOwnership === 'expo'` branch** from `App.tsx` once we have a development build pipeline (currently `Onboarding` always shows in Expo Go for QA).
11. **Audit `__DEV__` paths** for production (Coffee Streak Dev Panel route, `lastNetworkErrorLog`, the per-build `[API Request]` log noise).
12. **Consolidate `TopDealsDetail` route names** (`ProductDetails` + `product-details` + `top-deals-detail`).
13. **Add a CI guard** that fails the build on legacy green color literals.
14. **Set a default 15s axios timeout** in `makeApi()`. Override for AI endpoints (`streak.scanReceipt` 120s, `purchaseRewards.fromReceiptRewards` 180s) and any upload.
15. **Fix `getCachedCurrentLocation` lat/lng validation** (`||` → `&&`, add `!isNaN` checks).
16. **Remove the hardcoded Indore/Dewas GPS fallback in `search.ts`** (lines ~187–189, 248–250). A US user denying location shouldn't get Indian results.
17. **Fix `lodash.memoize` cache key in `cache.ts`** — use `JSON.stringify(params)` so different filter params return different cached results.
18. **Require explicit user confirmation** before auto-retrying `SESSION_CONFLICT` with `force=true` in `sessionManager.ts` (lines ~258–270). Currently the client escalates silently.
19. **Standardize mount paths** — drop leading slashes in `couponService` and `locationService` to avoid `api/v1//coupons/...`.
20. **Normalize the dead-code paths** — `Event` and `Organization` services are defined but not exported; the backend has `/companies` and `/events` routes that go unused.
21. **Move bearer token storage off `AsyncStorage` once `expo-secure-store` is wired** — also set `android:allowBackup="false"` in the production `AndroidManifest.xml`.
22. **Add correlation IDs** (UUID per request, echoed in a response header) so client and server logs can be matched.
23. **Push notification allow-list** — only `coffee-streak` is whitelisted today. Add an explicit allow-list in `App.tsx` and reject unknown screens.

---

## 8. Production readiness checklist (per endpoint)

| Endpoint | Auth | Idempotent | Retry-safe | Has client validation | Cached on client |
|----------|:----:|:----------:|:----------:|:---------------------:|:----------------:|
| `POST /auth` | No | N/A (idempotency per session conflict semantics) | N/A | ✅ | ❌ |
| `POST /session` | No | N/A | N/A | ❌ | ✅ 2s |
| `DELETE /session` | Yes | ✅ | ✅ | N/A | N/A |
| `GET /session` | Yes | ✅ | ✅ | N/A | ✅ 2s |
| `POST /users/send-verification-code` | No | ⚠️ Throttle on backend | ✅ | ✅ Email | ❌ |
| `POST /users/verify-email` | No | ⚠️ | ✅ | ✅ | ❌ |
| `POST /users` | No | ❌ | ✅ | ✅ | ❌ |
| `DELETE /users/:id` | Yes | ✅ | ✅ | ✅ | ❌ |
| `PUT /users/:userId/password` | Yes | ✅ | ✅ | ✅ | ❌ |
| `POST /home/feed` | Yes | ✅ | ✅ | N/A | ❌ |
| `GET /products/:id` | Yes | ✅ | ✅ | N/A | ❌ |
| `GET /search/getByProductId/:productId` | Yes | ✅ | ✅ | N/A | ❌ |
| `POST /stores/nearby-stores` | Yes | ✅ | ✅ | N/A | ❌ |
| `GET /inventories/store/:storeId` | Yes | ✅ | ✅ | N/A | ❌ |
| `POST /favorites/products/toggle` | Yes | ✅ (idempotent toggle) | ✅ | ❌ | ❌ |
| `GET /tasks/wallet` | Yes | ✅ | ✅ | N/A | ❌ |
| `GET /tasks/customer-available` | Yes | ✅ | ✅ | N/A | ❌ |
| `POST /purchases/from-receipt-rewards` | Yes | ❌ | ⚠️ Duplicate scan risk | ❌ | ❌ |
| `GET /wallet/balance` | Yes | ✅ | ✅ | N/A | ❌ |
| `POST /wallet/withdraw` | Yes | ❌ | ⚠️ Double-tap risk | ✅ | ❌ |
| `POST /referral/claim` | Yes | ❌ | ⚠️ | ❌ | ❌ |
| `GET /location/directions` | Yes | ✅ | ✅ | N/A | ❌ |

For each "❌" or "⚠️" entry, see §7 for the recommended fix.
