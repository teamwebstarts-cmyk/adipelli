# FYNGO UI Migration — Master Documentation Index

**Project:** Find App (React Native / Expo) → FYNGO UI redesign
**Last updated:** 2026-06-23
**Scope:** Complete pixel-perfect, production-grade migration of every screen, every flow, every service from the legacy green `Find` design to the new orange `FYNGO` design without regressing backend logic, navigation contracts, or session handling.

---

## 1. How to read this documentation

The documentation is split into **5 documents**, each focused on a different concern. They are designed to be read together but each stands alone.

| File | Audience | Purpose |
|------|----------|---------|
| `FYNGO_DOCS_INDEX.md` (this file) | Everyone | High-level map of every screen, every flow, every component, every service, and where the legacy/FYNGO boundary currently lives. Start here. |
| `FYNGO_SCREENS_FRONTEND.md` | Frontend engineers, designers, QA | Per-screen deep dive: layout, components used, props, navigation edges, mock data, TODOs, FYNGO parity status, suggestions. |
| `FYNGO_BACKEND_INTEGRATION.md` | Backend engineers, frontend engineers | For every screen, the exact backend endpoints called, request/response shapes, mapper functions, gaps, missing APIs, error handling. |
| `FYNGO_SECURITY_PRODUCTION.md` | Tech leads, security review, release managers | Production-readiness review: auth, tokens, PII, deep links, error leak, secret handling, OWASP top 10, performance, reliability. |
| `FYNGO_TESTING_QA.md` | QA, frontend engineers | Test matrix, manual test flows, what to test on a real device, known flaky areas, regression checklist. |

Related existing docs (kept for reference):

| File | What it covers |
|------|---------------|
| `FYNGO_UI_MIGRATION.md` | Original migration plan, screen-by-screen for Phases 1–9, progress tracker |
| `FYNGO_PROFILE_REWARDS_AUDIT.md` | Detailed Profile + Rewards FYNGO parity audit |
| `BACKEND_GAPS_FYNGO_UI.md` | Per-section API gap tracker |
| `FYNGO_PHASE_PROFILE_REWARDS_PLAN.md` | Phased plan for Profile, Rewards, Station, Product Availability |
| `FIND_COINS_FLOW.md` | Coins/rewards earn → display → cash out; three balance types; known bugs and pending fixes |
| `FIND_AUTHENTICATION_FLOW.md` | Login → session → app access; timing, 409 conflict, force-login bug, Hindi quick reference |
| `FIND_LOCATION_FLOW.md` | Permission timing, Select/Map → Home sync, duplicate popups, hydration race, Bhopal fallback |

---

## 2. Design system snapshot (FYNGO)

The migration target is the FYNGO design system. The full token spec lives in `apps/fingo-ui/theme/figmaTheme.ts` and is mirrored in `apps/find/theme/figmaTheme.ts` for production use.

### Color tokens

| Token | Value | Use |
|-------|-------|-----|
| `primary` | `#fe5200` | CTAs, brand accents, progress bar fill, tab bar active icon |
| `primaryAlt` | `#ff6b00` | Gradient variant, hover/pressed |
| `screenBg` | `#ffffff` | Default screen background |
| `surfaceGray` | `#f5f5f5` / `#f8f8f8` | Section backgrounds, skeleton base |
| `textPrimary` | `#1a1a1a` / `#000000` | Body & heading text |
| `textSecondary` | `#666666` / `#888888` | Subtitle, helper text |
| `placeholder` | `#aaaaaa` | Input placeholders |
| `success` | `#4caf50` | Success states (scanned, completed) |
| `error` | `#ff3b30` | Form errors, scan errors |
| `borderGray` | `#e0e0e0` / `#eeeeee` | Dividers, input borders |
| `overlayDark` | `rgba(0,0,0,0.4)` | Modal backdrop, scan frame backdrop |
| `timerGray` | `#999999` | Countdown timer text |

### Typography

`General Sans` font family (loaded via `useFigmaFonts()` → `FigmaFontGate`). Token map (`apps/find/theme/fonts.ts`):

| Token | Family | Use |
|-------|--------|-----|
| `FIGMA_FONT.regular` | General Sans Regular | Body text, helper text |
| `FIGMA_FONT.medium` | General Sans Medium | Labels, card titles, button labels |
| `FIGMA_FONT.semibold` | General Sans SemiBold | Section headings, screen titles |
| `FIGMA_FONT.bold` | General Sans Bold | Hero numbers, modal headlines |

### Spacing

8-pt grid: `xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48`.

### Border radius

`button: 12, card: 16, input: 12, bottomSheet: 24 top, screenFrame: 25`.

### Shadows

```ts
const FIGMA_SHADOWS = {
  card: {
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08, shadowRadius: 8, elevation: 4,
  },
  primaryButtonGlow: {
    shadowColor: '#fe5200', shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.30, shadowRadius: 12, elevation: 6,
  },
};
```

### Sizing

All FYNGO screens are designed at a 428 × 926 frame (iPhone 14 Pro Max). A scaling utility `useFigmaScale(frameWidth)` returns a function `u(value, sx?)` that multiplies the Figma value by the device's scale factor against the design width. Every screen in the migration uses this — never raw 428 px numbers.

---

## 3. App-wide architecture

```
┌──────────────────────────────────────────────────────────────────────┐
│  App.tsx — root entry, splash, font gate, global network-error toast│
│    ├─ SafeAreaProvider                                              │
│    ├─ FigmaFontGate (blocks render until General Sans loads)        │
│    ├─ Global ErrorHandler (ErrorUtils.setGlobalHandler)             │
│    └─ NavigationContainer (createNativeStackNavigator)               │
│         ├─ Auth flow (Onboarding → SignIn → SignUp → OTP → ...)     │
│         ├─ Onboarding (AgeVerification → InterestSelection)          │
│         ├─ AppTabs (FyngoBottomTabBar)                               │
│         │    ├─ home       → screens/Dashboard                       │
│         │    ├─ deals      → screens/DealsHub                        │
│         │    ├─ scan       → ScanTabPlaceholder (opens upc-scanner)  │
│         │    ├─ rewards    → screens/Rewards                         │
│         │    └─ profile    → screens/Profile                         │
│         └─ Detail stack screens (StoreDetail, TopDealsDetail, …)     │
└──────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────┐
│  Services (apps/find/services) — one class per resource              │
│    ├─ auth, user, passwordReset, session, sessionManager             │
│    ├─ product, search, inventory, store, storeProductConfig         │
│    ├─ home, dealsHub, adCampaign, category, location                 │
│    ├─ notification, favorite, review, referral, wallet              │
│    ├─ streak, task, purchaseRewards                                  │
│    ├─ pushNotification, sse, cart, organization, event               │
│    ├─ apiConfig (axios + interceptors, with/without auth)            │
│    └─ utils (imageUrl resolver, error helpers)                       │
└──────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────┐
│  Components (apps/find/components)                                    │
│    ├─ common/ (FyngoEmptyState, FyngoScreenHeader,                   │
│    │           ProductCardShadowShell)                                │
│    ├─ product/ (ProductCard, ProductCardCarousel,                    │
│    │            ShopProductCard, shopProductCardGrid)                 │
│    ├─ scan/ (FyngoProductScanner)                                    │
│    ├─ search/ (FyngoSearchBar, SearchSectionTitle)                   │
│    ├─ scan-receipt-banner/ (FyngoScanReceiptBanner)                  │
│    ├─ skeleton/ (FyngoShimmer, RewardsScreenSkeleton,                │
│    │             ProfileScreenSkeleton, FyngoScreenSkeletons)        │
│    ├─ product-detail/ (ProductDetailBadges, PointsProgress, …)       │
│    ├─ trending-product/ (TrendingProductCard)                        │
│    ├─ navigation/ (FyngoBottomTabBar, bottomNavAssets)               │
│    ├─ BottomBar/, StandaloneBottomBar/                               │
│    ├─ Header/ (legacy)                                               │
│    ├─ Toast, CustomAlert, ErrorBoundary, SplashScreen                │
│    └─ FigmaFontGate                                                  │
└──────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────┐
│  Screens (apps/find/screens) — 28 top-level screen folders            │
│    Auth (SignIn/SignUp/Forgot/VerifyOtp/CreatePassword/Success)      │
│    Onboarding (index/AgeVerification/InterestSelection)               │
│    Dashboard (home — Feed-based)                                      │
│    Location (LocationSelect/MapLocation/Navigation/ViewOnMap)         │
│    SearchScreen, TopDealsList, TopDealsDetail                         │
│    StoreDetail (index/RouteNavigation/RatingsReviews)                │
│    Scan (ScanMain/ScanSuccess/ScanError), ScanTabPlaceholder          │
│    Rewards (index/HowItWorks/LockedTier/ReceiptScan)                  │
│    DigitalReceipts (index/ReceiptDetails)                            │
│    Profile, Notification, HelpCenter, ContactSupport,                 │
│    TermsAndConditions, PrivacyPolicy, Referral, ReferralHistory,      │
│    Wallet, Withdraw, WithdrawHistory, Favorites,                      │
│    CoffeeStreak, ScanReceipt, ProductAvailability,                    │
│    StattionProfile, Sync (legacy demo)                                │
└──────────────────────────────────────────────────────────────────────┘
```

---

## 4. Screen inventory — FYNGO parity status at a glance

Legend: ✅ Migrated · 🟡 In progress / mixed · ❌ Not started / legacy green · 🛠 Demo / dead code

| # | Screen | Route | UI State | Backend Wired | Notes |
|---|--------|-------|----------|---------------|-------|
| 1 | Onboarding (3 slides) | `Onboarding` | ❌ Green | ⚪ None | Re-style to FYNGO; see §5 below |
| 2 | Age Verification | `AgeVerification` | ❌ Green | `userService.updateAge` | Pre-main flow |
| 3 | Interest Selection | `InterestSelection` | ❌ Green | `userService.updateInterests` | Pre-main flow |
| 4 | Sign In | `sign-in` | ✅ FYNGO | `authService.authenticate` + Google | Done in Phase 1 |
| 5 | Sign Up | `sign-up` | ✅ FYNGO (inline OTP) | `sendVerificationCode` → `verifyEmail` → `users.add` | Inline OTP step |
| 6 | Forgot Password | `forget-password` | ✅ FYNGO | `passwordReset.sendOTP` | |
| 7 | Verify OTP | `verify-otp` | ✅ FYNGO | Client-only validation | |
| 8 | Create New Password | `create-new-password` | ✅ FYNGO | `passwordReset.resetPassword` | |
| 9 | Password Reset Success | `password-changed-success` | ✅ FYNGO | ⚪ None | |
| 10 | Home / Dashboard | `home` (tab) | ✅ FYNGO | `homeService.getFeed()` | Done in Phase 2 |
| 11 | Location Select | `location-select` | ✅ FYNGO | `locationService` + recent locations | |
| 12 | Map Location Picker | `map-location` | ✅ FYNGO | Client GPS + reverse geocode | |
| 13 | View On Map (stores) | `navigation-screen` | 🟡 Mixed | `locationService.directions` | Stores sheet still green |
| 14 | Navigation | `navigation-screen` | 🟡 Mixed | `locationService.directions` | Same component |
| 15 | Search | `search-screen` | ✅ FYNGO | `searchService.suggest`, `.popular` | |
| 16 | Top Deals List | `top-deals-list` | ✅ FYNGO | `homeService.getFeed` (dealLimit 24) | |
| 17 | Top Deals Detail | `top-deals-detail`, `ProductDetails`, `product-details` | ✅ FYNGO | `productService`, `storeProductConfigService`, `searchService` | Recently refactored |
| 18 | Store / Station Profile | `station-profile` | 🟡 Green chrome + FYNGO components | `storeService.get`, `inventoryService`, `reviewService`, `favoriteService`, `adCampaignService` | |
| 19 | Store Detail → Route Navigation | `route-navigation` | ❌ Green | `storeService`, `routeNavigationData` | |
| 20 | Store Detail → Ratings & Reviews | `ratings-reviews` | ❌ Green | `reviewService` | |
| 21 | Favorites | `favorites` | ✅ FYNGO | `favoriteService.list` + `favorites/products` | |
| 22 | Scan Tab (placeholder) | `scan` (tab) | ⚪ Opens scanner | ⚪ None | Just a launcher |
| 23 | Scan Main (UPC) | `upc-scanner` | 🟡 Mixed | `useScanUpcLookup` → `searchService` | Custom camera + barcodes |
| 24 | Scan Success | `scan-success` | 🟡 Mixed | From `upc-scanner` | |
| 25 | Scan Error | `scan-error` | 🟡 Mixed | From `upc-scanner` | |
| 26 | Product Availability | `product-availability` | ❌ Green | `searchService`, `inventoryService` | |
| 27 | Coffee Streak | `coffee-streak` | 🟡 Mixed | `streakService` | Has dev panel |
| 28 | Scan Receipt (streak) | `scan-receipt` | 🟡 Mixed | `streakService.scanReceipt` | |
| 29 | Coffee Streak Dev Panel | `coffee-streak-dev` | 🛠 Demo | `streakServiceMock` | Dev-only |
| 30 | Rewards (Play tab) | `rewards` (tab) | ✅ FYNGO | `taskCustomerService` (wallet + tasks) | |
| 31 | Rewards How It Works | `rewards-how-it-works` | ❌ Green | ⚪ Static copy | |
| 32 | Rewards Locked Tier | `rewards-locked-tier` | ❌ Green | ⚪ Static copy | |
| 33 | Rewards Receipt Scan | `rewards-receipt-scan` | 🟡 Functional, green UI | `purchaseRewardsService.fromReceiptRewards` | |
| 34 | Digital Receipts | `digital-receipts` | ❌ Green | `purchaseRewardsService.myDigitalReceipts` | |
| 35 | Receipt Details | `receipt-details` | ❌ Green | `purchaseRewardsService.customerReceipt` | |
| 36 | Profile / Settings | `profile` (tab) | ✅ FYNGO | `session.getUser`, `userService.*` | Done in Phase 8 |
| 37 | Notifications | `alerts` | ✅ FYNGO | `notificationService` | Done in Phase 10 |
| 38 | Help Center | `HelpCenter` | ✅ FYNGO | ⚪ Static copy | Done in Phase 11 |
| 39 | Contact Support | `ContactSupport` | ✅ FYNGO | ⚪ Static copy | Done in Phase 11 |
| 40 | Terms & Conditions | `TermsAndConditions` | ✅ FYNGO | ⚪ Static copy | Done in Phase 11 |
| 41 | Privacy Policy | `PrivacyPolicy` | ✅ FYNGO | ⚪ Static copy | Done in Phase 11 |
| 42 | Referral (Invite & Earn) | `referral` | ✅ FYNGO | `referralService.getStats`, `.getMyReferrals` | Done in Phase 12 |
| 43 | Referral History | `ReferralHistory` | ✅ FYNGO | `referralService.getMyReferrals` | Done in Phase 12 |
| 44 | Wallet | `wallet` | ✅ FYNGO | `walletService.*` | Done in Phase 9 |
| 45 | Withdraw | `Withdraw` | ✅ FYNGO | `walletService.requestWithdrawal` | Done in Phase 9 |
| 46 | Withdraw History | `WithdrawHistory` | ✅ FYNGO | `walletService.getWithdrawals` | Done in Phase 9 |
| 47 | Sync | n/a (not in stack) | 🛠 Dead demo | ⚪ None | `Sync/index.tsx` is an offline-sync demo; not routed in `App.tsx` |
| 48 | StattionProfile | n/a (not in stack) | 🛠 Dead-ish | `storeService` | Old green station profile; `station-profile` is the routed one |

**Tally at 2026-06-12:**

| Status | Count | % |
|--------|------:|--:|
| ✅ Migrated | 23 | 48% |
| 🟡 In progress / mixed | 9 | 19% |
| ❌ Not started (legacy green) | 11 | 23% |
| 🛠 Dead / demo | 3 | 6% |
| Other (gate / launcher) | 2 | 4% |
| **Total tracked** | **48** | 100% |

---

## 5. Critical legacy-green screens to migrate next

In order of user impact:

1. **Sync screen** — Not routed. Can be deleted. (`apps/find/screens/Sync/index.tsx`)
2. **StattionProfile** — Not routed. Can be deleted. (`apps/find/screens/StattionProfile/index.tsx`)
3. **Onboarding 3-slide screen** — Routed as `Onboarding`. Currently shown to every first-time user. Replace with FYNGO splash-style onboarding.
4. **AgeVerification / InterestSelection** — Routed. Legacy green. Re-skin to FYNGO.
5. **StoreDetail (`station-profile`)** — Routed from home/search. Has FYNGO components but legacy chrome. Re-skin header + ratings + modals.
6. **Rewards sub-screens** — How It Works, Locked Tier, Receipt Scan, Digital Receipts, Receipt Details. Re-skin to FYNGO orange.
7. **Product Availability** — Routed from scan success and Top Deals Detail "Find in stores". Was removed from Top Deals Detail per latest request.
8. **Scan flow** — Scan Main / Success / Error screens. Re-skin to FYNGO.

---

## 6. Navigation map (every route)

The full route registry lives in `App.tsx` (root stack) and `AppTabs.tsx` (bottom tabs).

### Root stack routes (kebab-case, per `packages/shared-types/src/navigation.ts`)

| Route | Component | Auth required | Notes |
|-------|-----------|:-:|-------|
| `Onboarding` | `screens/Onboarding/index.tsx` | No | 3-slide intro |
| `sign-in` | `screens/Auth/SignIn/index.tsx` | No | Google OAuth supported |
| `sign-up` | `screens/Auth/SignUp/index.tsx` | No | Inline OTP step |
| `forget-password` | `screens/Auth/ForgotPassword/index.tsx` | No | |
| `verify-otp` | `screens/Auth/VerifyOtp/index.tsx` | No | For password reset |
| `create-new-password` | `screens/Auth/CreateNewPassword/index.tsx` | No | |
| `password-changed-success` | `screens/Auth/PasswordResetSuccess/index.tsx` | No | |
| `AgeVerification` | `screens/Onboarding/AgeVerification.tsx` | Yes | Pre-main |
| `InterestSelection` | `screens/Onboarding/InterestSelection.tsx` | Yes | Pre-main |
| `AppTabs` | `AppTabs.tsx` | Yes | Bottom tabs |
| `station-profile` | `screens/StoreDetail/index.tsx` | Yes | Store detail |
| `route-navigation` | `screens/StoreDetail/RouteNavigation/index.tsx` | Yes | Route preview |
| `ratings-reviews` | `screens/StoreDetail/RatingsReviews/index.tsx` | Yes | |
| `coffee-streak` | `screens/CoffeeStreak/index.tsx` | Yes | |
| `coffee-streak-dev` | `screens/CoffeeStreak/CoffeeStreakDevPanel.tsx` | Yes | Dev only |
| `ProductDetails` | `screens/TopDealsDetail/index.tsx` | Yes | Alias for `product-details` |
| `product-details` | `screens/TopDealsDetail/index.tsx` | Yes | Primary product detail |
| `favorites` | `screens/Favorites/index.tsx` | Yes | |
| `product-availability` | `screens/ProductAvailability/index.tsx` | Yes | "Find in stores" |
| `location-select` | `screens/Location/LocationSelectScreen/index.tsx` | Yes | |
| `map-location` | `screens/Location/MapLocationScreen/index.tsx` | Yes | |
| `navigation-screen` | `screens/Location/NavigationScreen/index.tsx` | Yes | |
| `search-screen` | `screens/SearchScreen/index.tsx` | Yes | fade-from-bottom |
| `top-deals-list` | `screens/TopDealsList/index.tsx` | Yes | |
| `top-deals-detail` | `screens/TopDealsDetail/index.tsx` | Yes | |
| `upc-scanner` | `screens/Scan/ScanMain/index.tsx` | Yes | Camera scanner |
| `scan-success` | `screens/Scan/ScanSuccess/index.tsx` | Yes | |
| `scan-error` | `screens/Scan/ScanError/index.tsx` | Yes | |
| `scan-receipt` | `screens/CoffeeStreak/ScanReceipt.tsx` | Yes | Streak receipt |
| `rewards` | `screens/Rewards/index.tsx` | Yes | Tab alias |
| `rewards-how-it-works` | `screens/Rewards/RewardsHowItWorksScreen.tsx` | Yes | |
| `rewards-locked-tier` | `screens/Rewards/RewardsLockedTierScreen.tsx` | Yes | |
| `rewards-receipt-scan` | `screens/Rewards/RewardsReceiptScanScreen.tsx` | Yes | |
| `digital-receipts` | `screens/DigitalReceipts/index.tsx` | Yes | |
| `receipt-details` | `screens/DigitalReceipts/ReceiptDetailsScreen.tsx` | Yes | |
| `profile` | `screens/Profile/index.tsx` | Yes | Tab alias |
| `alerts` | `screens/Notifications/index.tsx` | Yes | |
| `HelpCenter` | `screens/HelpCenter/index.tsx` | Yes | |
| `ContactSupport` | `screens/ContactSupport/index.tsx` | Yes | |
| `TermsAndConditions` | `screens/TermsAndConditions/index.tsx` | Yes | |
| `PrivacyPolicy` | `screens/PrivacyPolicy/index.tsx` | Yes | |
| `referral` | `screens/Referral/index.tsx` | Yes | |
| `ReferralHistory` | `screens/ReferralHistory/index.tsx` | Yes | |
| `wallet` | `screens/Wallet/index.tsx` | Yes | |
| `Withdraw` | `screens/Withdraw/index.tsx` | Yes | |
| `WithdrawHistory` | `screens/WithdrawHistory/index.tsx` | Yes | |

### Tab routes (BottomTabNavigator)

| Tab route | Component | Notes |
|-----------|-----------|-------|
| `home` | `Dashboard` | FYNGO home |
| `deals` | `DealsHub` | FYNGO deals |
| `scan` | `ScanTabPlaceholder` | Center button, opens `upc-scanner` |
| `rewards` | `Rewards` | FYNGO rewards |
| `profile` | `Profile` | FYNGO profile |

---

## 7. Cross-cutting concerns

### 7.1 Session, auth, 401

- Tokens stored in `AsyncStorage` under `AUTHINFO_KEY = "authInfo"`.
- `apiConfig.makeApi(withAuth=true)` adds:
  - **Request interceptor:** Reads `authInfo`; on no token, clears session and triggers `triggerInvalidation` which navigates to `sign-in`.
  - **Response interceptor:** On 401 (not a `/session` DELETE) — clears session, triggers invalidation, navigation reset to `sign-in`. On network error — emits global toast (throttled to 8 s). On any other server error — emits a user-friendly toast (suppressed for product lookups, session conflict, 403 customer-only, etc.).
- `session.triggerInvalidation()` notifies all `onInvalidation` listeners (e.g. `App.tsx` resets the stack).
- `session.hasActiveSession(force)` hits `GET /session` and caches the result for 2 s.

### 7.2 Image / asset URL resolution

- `services/utils.ts` `resolveImageUrl(value)` — handles relative paths, GCS signed URLs, fallbacks.
- `services/utils.ts` `getImageUrl` / `getFallbackImageUrl` — used by stores, products, banners.
- `Dashboard/homeDataMappers.ts` `resolveProductImageUri` — picks best product image from `images[]` array.

### 7.3 API base URL resolution

- Prod: `https://api.adipelli.com/api/v1/`.
- Dev: env var `EXPO_PUBLIC_API_BASE_URL` (single) or `EXPO_PUBLIC_API_BASE_URLS` (comma-separated, tried in order with fallback on network error).
- Default dev: `http://192.168.1.7:8000/api/v1/` or Expo host URL on port 8000.
- `apiConfig.makeApi` retries across all candidate URLs on `AxiosError` with no `response`.

### 7.4 Push notifications

- `services/pushNotification.ts` registers Expo push token with the backend on login.
- Notification tap deep-link navigation: `data.screen` in the push payload; coupon → rewards deep link **disabled** in current code (commented in `App.tsx`).

### 7.5 Offline behaviour

- `apiConfig` network error handler surfaces a throttled global toast.
- `Sync/index.tsx` is a demo screen — not routed; uses local `Animated` pulse to fake offline sync.
- Real offline storage not yet wired (no MMKV / WatermelonDB / Apollo cache). `services/cache.ts` exists but is a thin in-memory key/value.

### 7.6 Theme / fonts

- `theme/figmaTheme.ts` — colors, spacing, radius, shadows.
- `theme/fonts.ts` — `FIGMA_FONT.*` family references and `FIGMA_TYPOGRAPHY.*` preset text styles.
- `hooks/useFigmaFonts.ts` loads `GeneralSans-*.ttf` from `assets/fonts/`; `components/FigmaFontGate.tsx` blocks render until fonts are ready.

### 7.7 Safe areas

- `SafeAreaProvider` in `App.tsx`. Every screen reads insets via `useSafeAreaInsets()`.
- Android status bar is set to translucent + transparent in `App.tsx` `useEffect`.

### 7.8 Error boundary

- `components/ErrorBoundary.tsx` wraps the whole app to prevent white-screen crashes.
- `App.tsx` also patches `ErrorUtils.setGlobalHandler` and unhandled-promise-rejection logging.

### 7.9 Logging

- `utils/logger.ts` — `logger.debug / .info / .warn / .error`; in __DEV__ these go to console, in production they are silent (per default impl).
- Heavily logged in dev: every API request, response, and error.

---

## 8. Where to find what (file map)

| Topic | Location |
|-------|----------|
| Root entry, global wiring | `apps/find/App.tsx` |
| Tab navigator | `apps/find/AppTabs.tsx` |
| Theme + colors | `apps/find/theme/figmaTheme.ts` |
| Fonts | `apps/find/theme/fonts.ts` |
| Font loader / gate | `apps/find/hooks/useFigmaFonts.ts`, `apps/find/components/FigmaFontGate.tsx` |
| Scaling utility | `apps/find/hooks/useFigmaScale.ts`, `apps/find/utils/figmaScale.ts` |
| API client + interceptors | `apps/find/services/apiConfig.ts` |
| Session manager | `apps/find/services/sessionManager.ts` |
| Service registry | `apps/find/services/index.ts` |
| Bottom tab bar | `apps/find/components/navigation/FyngoBottomTabBar.tsx` |
| Common components | `apps/find/components/common/*` |
| Skeletons | `apps/find/components/skeleton/*` |
| Product cards | `apps/find/components/product/*` |
| Search bar | `apps/find/components/search/*` |
| Product detail system | `apps/find/components/product-detail/*` |
| Toast / Alert | `apps/find/components/Toast.tsx`, `components/CustomAlert.tsx` |
| Error boundary | `apps/find/components/ErrorBoundary.tsx` |
| Screens | `apps/find/screens/<FeatureName>/index.tsx` |
| Screen assets / tokens | `apps/find/screens/<FeatureName>/*Assets.ts` |
| Screen Figma UI | `apps/find/screens/<FeatureName>/*FigmaUi.tsx` |
| Screen mappers | `apps/find/screens/<FeatureName>/*Mappers.ts` |
| Screen hooks | `apps/find/screens/<FeatureName>/use*Data.ts` |
| Logger | `apps/find/utils/logger.ts` |
| Error message helper | `apps/find/utils/apiErrorMessage.ts` |
| Shared types | `packages/shared-types/src/*` |

---

## 9. Production-readiness scorecard (current)

| Pillar | Current | Target | Notes |
|--------|:-------:|:------:|-------|
| UI parity (FYNGO orange + tokens) | 🟡 60% | ✅ 100% | 23/48 fully migrated; see §4 |
| Backend integration coverage | ✅ 95% | ✅ 100% | Almost every screen has live API |
| Auth / session / 401 handling | ✅ Strong | ✅ | See `FYNGO_SECURITY_PRODUCTION.md` |
| Mock data on shipped screens | 🟡 Some | ❌ None | Coffee Streak Dev Panel, demo-only Sync screen; recent Rewards mocks removed |
| Error surfaces (toasts, alerts) | ✅ | ✅ | Global + per-screen |
| Loading / skeleton | 🟡 Mostly | ✅ 100% | Profile + Rewards have skeletons; most screens have inline spinners |
| Empty states | 🟡 Mixed | ✅ | `FyngoEmptyState` exists; deployed on Search, Favorites, Notifications; not everywhere |
| Pull-to-refresh | 🟡 Partial | ✅ | Dashboard, Rewards; not on most detail screens |
| Accessibility (a11y labels, roles) | 🟡 Partial | ✅ 100% | Newer components have it; legacy screens do not |
| Localization (i18n) | ❌ None | 🟡 At least English + Spanish | No i18n setup |
| Telemetry / analytics | ❌ None | 🟡 | No analytics SDK |
| Crash reporting (Sentry etc.) | ❌ None | 🟡 | None |
| Rate limiting on the client | ❌ None | 🟡 | Trust backend only |
| Test coverage | 🟡 Low | 🟡 | `__tests__/` exists; CoffeeStreak.ui.test.tsx only |

---

## 10. Top 10 recommendations (in priority order)

1. **Finish migrating the 11 remaining legacy-green screens** (Onboarding, AgeVerification, InterestSelection, StoreDetail, RouteNavigation, RatingsReviews, RewardsHowItWorks, RewardsLockedTier, RewardsReceiptScan, DigitalReceipts, ReceiptDetails, ProductAvailability, Scan Main/Success/Error). The infra is already in place.
2. **Delete dead code**: `screens/Sync/index.tsx` and `screens/StattionProfile/index.tsx` are not routed anywhere and ship the legacy green UI on the binary. Remove them.
3. **Wrap every API call with a typed response** (currently the `api` interceptor unwraps to `response.data`, but the response data shape is `any`). Add Zod (or similar) parsing at the boundary for safety.
4. **Add Sentry / equivalent crash reporting** — `ErrorBoundary` exists but errors are only `console.error`d.
5. **Introduce a `react-query` (or SWR) data layer** for all `useEffect` + `setState` data fetching. Currently each screen hand-rolls the same loading/error/refresh pattern. The Rewards + Top Deals Detail + Dashboard use the same boilerplate.
6. **Move the global error toast to `react-native` `Toaster` of choice** and standardize toast variants (success / warning / info) — currently it shows a warning toast for every error.
7. **Audit and remove the remaining `__DEV__`-gated code paths** for production builds (dev panel for coffee streak, `lastNetworkErrorLog` throttling, mocked dev API base URL candidates).
8. **Tighten secret handling** — `EXPO_PUBLIC_GOOGLE_*_CLIENT_ID_FIND` and `EXPO_PUBLIC_API_BASE_URLS` are prefixed with `EXPO_PUBLIC_`, meaning they are inlined into the JS bundle. Confirm no secret leaked to client.
9. **Implement an in-app review prompt** for the "Rate Us" Profile row (currently shows an `Alert.alert` placeholder).
10. **Add a CI / pre-build guard** that fails the build if any file in `apps/find/screens/**/*.tsx` references the legacy colors `#166534`, `#14532d`, `#EC4899`, `#DB2777`, `#10B981`, `#059669`, `#F8FAFC`. This is the single most effective way to prevent regressions.

---

## 11. How to contribute (next agent workflow)

When picking up a screen to migrate, the expected sequence is:

1. **Read this index**, then read `FYNGO_SCREENS_FRONTEND.md` for the specific screen entry.
2. **Read the existing Find screen** in `apps/find/screens/<Feature>/index.tsx` to understand the live API calls and navigation. **Do not change the data layer.**
3. **Read the matching Fyngo UI reference** in `apps/fingo-ui/screens/<Same>/` to copy layout, assets, layout tokens.
4. **Use `useFigmaScale`**, `useFigmaFonts`, `FIGMA_FONT`, `FIGMA_COLORS`, and `FIGMA_SHADOWS` from `theme/figmaTheme.ts`. **Do not** invent colors.
5. **Wire FYNGO CTAs to the existing Find handlers**. **Do not** copy Fyngo UI's mock `navigation`.
6. **Reuse existing components** (`FyngoEmptyState`, `FyngoScreenHeader`, `ProductCard`, `FyngoSearchBar`, `FyngoScanReceiptBanner`, `ProductCardShadowShell`) instead of building new ones.
7. **Test on a real device**: not just Expo Go. Barcode scanner, push notifications, deep links, location, and camera features all require a development build.
8. **Update `FYNGO_SCREENS_FRONTEND.md`** status from ❌ to ✅ for the screen, and note any deviations.

---

## 12. Document set

| File | Purpose |
|------|---------|
| `FYNGO_DOCS_INDEX.md` | This file — start here |
| `FYNGO_SCREENS_FRONTEND.md` | Per-screen deep dive, frontend |
| `FYNGO_BACKEND_INTEGRATION.md` | Per-screen API + mapper documentation |
| `FYNGO_SECURITY_PRODUCTION.md` | Security, auth, production-readiness review |
| `FYNGO_TESTING_QA.md` | Manual + automated test matrix |

---

## 13. Source audits

This documentation was produced from direct reading of the source tree plus two deep subagent audits:

- **Screen audit** — [read 60+ files across auth, onboarding, tabs, stack, location, rewards, settings, and misc screens; per-screen UI/backend/mock status and FYNGO parity](59c59ee7-fef4-4148-9538-7d0df9ba2914). Surfaced the four corrections integrated into `FYNGO_SCREENS_FRONTEND.md` (Rewards sub-screens are FYNGO; `ScanReceipt` is fully legacy green; `MapLocationScreen` is mixed; `ScanTabPlaceholder` is empty stub).
- **Backend + security audit** — [read every `services/` file plus `service-backend` controllers, middleware, auth, and `.env`; produced 16 Critical, 15 High, 20 Medium, 15 Low findings](8a4c47fc-dc07-4a7b-b2ac-1c591dbb1b5f). Surfaced the `.env` secret leak, `errorHandler` logging `Authorization` headers, broken Google OAuth callback routes, in-memory session store scaling limit, and 12 other items integrated into `FYNGO_SECURITY_PRODUCTION.md` §13 and `FYNGO_BACKEND_INTEGRATION.md` §7.
