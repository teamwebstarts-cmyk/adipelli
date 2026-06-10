# FYNGO UI → Find App Migration

**Status:** Phase 1 (Auth) ✅ · Phase 2 (Home) ✅ UI + Backend  
**Last updated:** 2026-06-08  
**Audience:** AI agents and engineers migrating `apps/fingo-ui` into `apps/find`

---

## 1. Mission

Replace the **Find** customer app frontend (`apps/find`) with the **pixel-perfect FYNGO UI** built in `apps/fingo-ui`, **without breaking backend logic, navigation contracts, or session handling**.

| Do | Do not |
|----|--------|
| Swap layouts, styles, assets, components | Change API endpoints or request shapes |
| Keep existing handlers (`authService`, `session`, etc.) | Remove role checks, Google OAuth, or session conflict flows |
| Preserve route names in `@adipeli/shared-types` | Rename stack routes (`sign-in`, `verify-otp`, …) without updating types |
| Port Figma tokens, fonts, SVG assets | Rewrite backend auth in the Find app |

**Source of truth for visuals:** `apps/fingo-ui` (Figma-derived).  
**Source of truth for behavior:** `apps/find` (production app).

---

## 2. Two apps at a glance

```
┌─────────────────────────────────────┐     ┌─────────────────────────────────────┐
│  apps/fingo-ui  (FYNGO UI shell)    │     │  apps/find  (Production Find app) │
├─────────────────────────────────────┤     ├─────────────────────────────────────┤
│  Orange #fe5200, General Sans       │     │  Green #166534, mint gradient      │
│  Hero image + white card slide-up   │     │  Mint bg + bokeh + white form card │
│  useFigmaScale() 428×926            │     │  Fixed RN styles                   │
│  UI only — mock navigation          │     │  axios + sessionManager + APIs     │
│  AuthNavigator (PascalCase routes)  │     │  Root stack (kebab-case routes)    │
│  34 Figma screens (many done)       │     │  Full product (deals, map, profile)│
└─────────────────────────────────────┘     └─────────────────────────────────────┘
                    │                                        │
                    └────────── MIGRATE UI INTO ─────────────┘
```

### Find app (`apps/find`)

| Item | Detail |
|------|--------|
| Entry | `App.tsx` → root stack |
| Auth routes | `sign-in`, `sign-up`, `forget-password`, `verify-otp`, `create-new-password` |
| Session | `services/sessionManager.ts` (no React Context) |
| Auth API | `services/auth.ts`, `user.ts`, `passwordReset.ts` |
| Shared nav types | `packages/shared-types/src/navigation.ts` |
| Current auth UI | `screens/Auth/*` + `authTheme.tsx` (mint/green) |

### Fingo UI (`apps/fingo-ui`)

| Item | Detail |
|------|--------|
| Entry | `App.tsx` → `AppNavigator` → `AuthNavigator` |
| Auth routes | `SignIn`, `SignUp`, `ForgotPassword`, `VerifyOTP`, `CreatePassword`, `PasswordResetSuccess` |
| Data | Local `useState` only; Sign In resets to `Main` |
| Auth UI module | `screens/Auth/AuthLayout.tsx`, `authFigmaUi.tsx`, `*Assets.ts` |
| Scaling | `hooks/useFigmaScale.ts`, `theme/figmaTheme.ts`, `theme/fonts.ts` |

---

## 3. Migration strategy (safe, screen-by-screen)

### Pattern: **UI shell swap, logic preserved**

For each Find auth screen:

1. **Inventory** — List Fingo UI files (screen, assets, layout constants).
2. **Copy infrastructure** — Fonts, `useFigmaScale`, `figmaTheme`, SVG transformer config (once per phase).
3. **Port shared auth UI** — `AuthLayout`, `authFigmaUi`, asset registries into `apps/find` (or shared package — see §8).
4. **Replace JSX** — Keep Find screen file path and exports; swap render tree to FYNGO layout.
5. **Wire handlers** — Map FYNGO CTAs to existing Find functions (do not copy Fingo mock navigators).
6. **Map navigation** — Fingo route names → Find `RootStackParamList` names (table below).
7. **Verify** — Login, sign-up OTP, forgot password, Google SSO, session conflict, 401 logout.

```text
┌──────────────────┐
│  FYNGO UI layer  │  AuthLayout, authFigmaUi, assets, useFigmaScale
├──────────────────┤
│  Adapter layer   │  Thin glue: loading states, errors, navigation params
├──────────────────┤
│  Find logic      │  UNCHANGED: session, authService, handlers, toasts
└──────────────────┘
```

---

## 4. Phase 1 — Authentication screens only

### 4.1 Screen mapping

| FYNGO UI (fingo-ui) | Find app (keep route) | Find file to modify | Backend / behavior to preserve |
|---------------------|----------------------|---------------------|--------------------------------|
| `SignIn` | `sign-in` | `screens/Auth/SignIn/index.tsx` | `authService.authenticate` → `session.start`, Google OAuth, session conflict `CustomAlert`, success modal → `AgeVerification` / `AppTabs`, `UserRole.CUSTOMER` |
| `SignUp` | `sign-up` | `screens/Auth/SignUp/index.tsx` | `sendVerificationCode` → inline OTP step → `verifyEmail` → `users.add` → auto-login; Google sign-up |
| `ForgotPassword` | `forget-password` | `screens/Auth/ForgotPassword/index.tsx` | `passwordReset.sendOTP` → navigate `verify-otp` with `{ email }` |
| `VerifyOTP` | `verify-otp` | `screens/Auth/VerifyOtp/index.tsx` | Client OTP validation → `create-new-password` with `{ email, otp }`; resend OTP |
| `CreatePassword` | `create-new-password` | `screens/Auth/CreateNewPassword/index.tsx` | `passwordReset.resetPassword` → toast → `sign-in` |
| `PasswordResetSuccess` | *(missing today)* | **New screen recommended** | FYNGO has dedicated success screen; Find uses toast only. Add route `password-changed-success` (already in shared types) or keep toast — **product decision** |
| `Splash` | N/A (Find uses `SplashScreen` + `Onboarding`) | Out of Phase 1 | — |

**Sign-up OTP note:** Find uses an **internal step** inside `SignUp/index.tsx`. FYNGO uses a **separate** `VerifyOTP` screen. For pixel parity with Figma sign-up flow, either split Find sign-up into a second route or style the inline OTP step to match FYNGO `VerifyOTP` — **product decision** (default: keep Find flow, apply FYNGO visuals to inline OTP).

### 4.2 Navigation name adapter

| Fingo UI `navigation.navigate` | Find equivalent |
|-------------------------------|-----------------|
| `ForgotPassword` | `forget-password` |
| `VerifyOTP` | `verify-otp` + `{ email }` |
| `CreatePassword` | `create-new-password` + `{ email, otp }` |
| `PasswordResetSuccess` | `password-changed-success` (if implemented) or `sign-in` |
| `SignUp` | `sign-up` |
| `SignIn` | `sign-in` |
| Reset to main app | `AppTabs` or `AgeVerification` (not `Main`) |

### 4.3 Files to port from `fingo-ui` (auth phase)

**Core module (copy or shared package):**

```text
hooks/useFigmaScale.ts
hooks/useFigmaFonts.ts
utils/figmaScale.ts
theme/figmaTheme.ts
theme/fonts.ts
screens/Auth/AuthLayout.tsx
screens/Auth/authFigmaUi.tsx
screens/Auth/authAssets.ts
screens/Auth/signInAssets.ts
screens/Auth/signUpAssets.ts
screens/Auth/forgotPasswordAssets.ts
screens/Auth/verifyOtpAssets.ts
screens/Auth/passwordResetSuccessAssets.ts
assets/fonts/GeneralSans-*.ttf
assets/icons/auth/**
assets/images/auth/**
assets/images/background image this was commen on all screen.png
```

**Find files to keep (logic only):**

```text
services/auth.ts
services/sessionManager.ts
services/session.ts
services/passwordReset.ts
services/user.ts
services/apiConfig.ts
utils/googleAuth.ts
components/Toast.tsx
components/CustomAlert.tsx
screens/Auth/AuthKeyboardAwareScrollView.tsx  → may merge with AuthLayout keyboard behavior
```

**Find files to deprecate after migration:**

```text
screens/Auth/authTheme.tsx      (mint theme)
screens/Auth/styles.ts          (green card styles)
screens/Auth/index.tsx          (legacy monolith — already unused)
```

### 4.4 Dependencies to add to `apps/find`

From `fingo-ui/package.json` (auth-related):

- `react-native-svg` + `react-native-svg-transformer` (SVG icons)
- `expo-font` (General Sans — may already exist)
- Ensure `react-native-keyboard-aware-scroll-view` (Find already uses it)

Update `apps/find/metro.config.js` for SVG transformer if not present.

### 4.5 Per-screen acceptance criteria

- [ ] Visual match to FYNGO Figma frame (colors, spacing, fonts, mascots, icons)
- [ ] `useFigmaScale` applied; no hardcoded 428px widths without `u()`
- [ ] All existing API calls still fire on the same user actions
- [ ] Error toasts / `CustomAlert` still work (session conflict, wrong password, network)
- [ ] Google sign-in/up button triggers `authenticateWithGoogle`
- [ ] Loading states on primary CTAs during API calls
- [ ] Keyboard: fields scroll above keyboard; safe areas respected
- [ ] No new env vars; existing `EXPO_PUBLIC_GOOGLE_*_CLIENT_ID_FIND` unchanged

---

## 5. Backend integration map (do not break)

```text
Sign In
  POST /auth { authType: local, username, password }
  POST /session { authToken, force? }
  → AsyncStorage authInfo { token, user }

Sign Up
  POST /users/send-verification-code
  POST /users/verify-email
  POST /users { userDetails }
  → same auth + session as sign-in

Forgot password
  POST /password-reset/forgot-password
  → verify-otp (client) → create-new-password
  POST /password-reset/reset-password
  → sign-in + toast

Google
  POST /auth { authType: google, idToken, clientApp: 'find' }
  → session.start
```

**401 handling:** `apiConfig.ts` clears session → `session.triggerInvalidation()` → `App.tsx` resets to `sign-in`.

---

## 6. Recommended implementation order (auth)

1. **Infrastructure** — fonts, `useFigmaScale`, `figmaTheme`, metro SVG, font gate in `App.tsx`
2. **Shared auth UI** — `AuthLayout` + `authFigmaUi` + `authAssets`
3. **Sign In** — highest traffic; validates full pipeline
4. **Forgot Password** → **Verify OTP** → **Create Password** → **Password Reset Success**
5. **Sign Up** (including inline OTP styling)
6. **Regression pass** — full auth flows on device + API error paths

---

## 7. Phase 2 — Home / Dashboard

**Find entry:** `AppTabs` → tab `home` → `screens/Dashboard/index.tsx` (`CustomerHomeScreen`)  
**FYNGO reference:** `apps/fingo-ui/screens/Home/HomeScreen/index.tsx`

### Pattern (same as auth)

1. Port FYNGO layout + assets into `screens/Dashboard/figma/`
2. Extract reusable components into `apps/find/components/` (`FyngoSearchBar`, `ProductCard`, `ProductCardCarousel`)
3. Wire Find services; implement missing APIs in `apps/service-backend` per `docs/BACKEND_GAPS_FYNGO_UI.md`
4. Keep navigation route names unchanged (`location-select`, `search-screen`, `station-profile`, `map-location`, `alerts`, `product-details`)

### Home screen mapping

| FYNGO section | Find implementation | Backend source |
|---------------|---------------------|----------------|
| Full home load | `homeService.getFeed()` | `POST /home/feed` (aggregated) |
| Header (location, greeting, coins, bell) | `feed.rewardsSummary` + location | `locationService`, `session` |
| Search bar | `FyngoSearchBar` → `search-screen` | — |
| Promo banners | `feed.banners` | Ad campaigns (in feed) |
| Shop by Categories | `feed.categories` + chip filter | Category schema + `categoryId` filter |
| Top Deals | `feed.topDeals` + favorites | Deals hub enrichment in feed |
| Nearby stores + filters | `feed.stores` + `feed.storeFilters` | Nearby stores + `storeFilter` |
| Pull to refresh | `RefreshControl` | Re-fetch `/home/feed` |

### Shared components added to Find

| Component | Path |
|-----------|------|
| `FyngoSearchBar` | `components/search/` |
| `ProductCard` / `ProductCardCarousel` | `components/product/` |
| `HomeStoreCard`, `HomeCategoryChip`, etc. | `screens/Dashboard/figma/homeFigmaUi.tsx` |

### Backend gaps

See **`docs/BACKEND_GAPS_FYNGO_UI.md`** — per-section API gaps, recommended endpoints, QA warnings.

### Known differences (product / QA)

- Coin badge uses wallet cashback, not dedicated reward points API
- Category chip images fall back to Figma PNGs when API has no illustration
- Store filter chips are client-side string match on category names
- Top Deals section hidden when API returns empty
- Inline gas price edit removed from home (was on old green Dashboard)
- Wallet removed from tab bar; still reachable from Profile → Wallet (stack route `wallet`)
- AdMob banner from old home not re-added

---

## 8. Future phases (after Home)

| Phase | Area | Fingo UI location |
|-------|------|-------------------|
| 3 | Bottom tab bar | ✅ `components/navigation/FyngoBottomTabBar.tsx` |
| 4 | Location flow | ✅ `LocationSelectScreen`, `MapLocationScreen` picker |
| 4b | Search screen | ✅ `screens/SearchScreen` |
| 4c | Top Deals list + detail | ✅ `screens/TopDealsList`, `TopDealsDetail` |
| 5 | Deals / Smart Basket | `screens/Deals/` |
| 6 | Rewards | `screens/Rewards/` |
| 7 | Scan | `screens/Scan/` |
| 8 | Profile / settings | `screens/Profile/` |
| 9 | Onboarding / splash | `Splash`, Find `Onboarding/` |

---

## 9. Architecture decisions (pending product confirmation)

| # | Question | Options | Recommendation |
|---|----------|---------|----------------|
| A | Where to host shared FYNGO UI code? | (1) Copy into `apps/find` (2) `packages/fingo-ui-core` | Start with copy into `apps/find/screens/Auth/figma/`; extract package when Phase 2+ repeats patterns |
| B | Password reset success | Dedicated screen vs toast | Implement FYNGO `PasswordResetSuccess` + register `password-changed-success` route (type already exists) |
| C | Sign-up OTP | Separate route vs inline step | Keep inline step; style like FYNGO VerifyOTP to avoid backend/nav changes |
| D | Brand name in UI | "Find" vs "FYNGO" | Confirm with product — Figma says FYNGO |
| E | Login success | Find uses modal; FYNGO goes straight to app | Keep Find modal behavior; optionally restyle modal to FYNGO |
| F | Age verification / interest onboarding | Pre-main flow | Keep existing Find screens; restyle in Phase 2 |

---

## 10. Agent workflow checklist

When implementing one auth screen:

1. Read **this document** and the target Find screen (`index.tsx`) for handlers.
2. Read the matching FYNGO screen and `*Assets.ts` in `apps/fingo-ui`.
3. Do **not** copy FYNGO `navigation` or `goToHome()` mocks.
4. Do **not** edit `.cursor/rules/AGENT-READY-PASTE-FIGMA-URL-TO-BEGIN.mdc` or Figma MCP rules.
5. Port UI only; run `pnpm --filter find start` and test against `https://api.adipelli.com` or local backend.
6. Document screen status in §10 below.

---

## 11. Progress tracker

### Auth (Phase 1)

| Screen | UI ported | Logic wired | QA |
|--------|-----------|-------------|-----|
| Infrastructure (fonts, scale, svg) | ✅ | — | ⬜ device |
| AuthLayout + authFigmaUi | ✅ | — | ⬜ device |
| Sign In | ✅ | ✅ | ⬜ device |
| Sign Up (+ OTP step) | ✅ | ✅ | ⬜ device |
| Forgot Password | ✅ | ✅ | ⬜ device |
| Verify OTP (reset) | ✅ | ✅ | ⬜ device |
| Create New Password | ✅ | ✅ | ⬜ device |
| Password Reset Success | ✅ | ✅ | ⬜ device |

### Home (Phase 2)

| Item | UI ported | Logic wired | QA |
|------|-----------|-------------|-----|
| Home infrastructure (`@/` alias, home assets) | ✅ | — | ⬜ device |
| `FyngoSearchBar` component | ✅ | ✅ nav | ⬜ device |
| `ProductCard` / carousel | ✅ | ✅ feed + favorites | ⬜ device |
| Home header + coin + notifications | ✅ | ✅ `/home/feed` | ⬜ device |
| Promo banner carousel | ✅ | ✅ in feed | ⬜ device |
| Category chips (tap to filter) | ✅ | ✅ backend categories | ⬜ device |
| Top Deals row + heart toggle | ✅ | ✅ product favorites API | ⬜ device |
| Nearby stores + backend filters | ✅ | ✅ storeType/promoLabel | ⬜ device |
| Backend `/home/feed` + schema | ✅ | ✅ service-backend | ⬜ deploy |
| Backend gaps doc | ✅ | ✅ | — |

### Bottom nav + Location (Phase 3–4)

| Item | UI ported | Logic wired | QA |
|------|-----------|-------------|-----|
| `FyngoBottomTabBar` + assets | ✅ | ✅ AppTabs | ⬜ device |
| Scan center → `upc-scanner` | ✅ | ✅ stack nav | ⬜ device |
| `StandaloneBottomBar` FYNGO | ✅ | ✅ | ⬜ device |
| Orphan green Dashboard files removed | ✅ | — | — |
| Select Location screen | ✅ | ✅ `locationService` + backend autocomplete | ⬜ device |
| Select on Map (picker mode) | ✅ | ✅ reverse geocode + confirm | ⬜ device |
| Stores map mode (`map-location` stores) | 🟡 | ✅ existing | ⬜ device (green chrome remains on stores sheet) |

### Search + Top Deals (Phase 5)

| Item | UI ported | Logic wired | QA |
|------|-----------|-------------|-----|
| Search Store screen | ✅ | ✅ suggest + popular stores/products | ⬜ device |
| `TrendingProductCard` component | ✅ | ✅ | ⬜ device |
| `FyngoScreenHeader` + `SearchSectionTitle` | ✅ | — | — |
| Top Deals list (grid) | ✅ | ✅ `/home/feed` dealLimit 24 | ⬜ device |
| Top Deals detail | ✅ | ✅ `productService.get` + deal params | ⬜ device |
| Home View All → `top-deals-list` | ✅ | ✅ | ⬜ device |
| Home deal card → `top-deals-detail` | ✅ | ✅ | ⬜ device |

### Favorites & Sub-screens (Phase 6–8)

| Item | UI ported | Logic wired | QA |
|------|-----------|-------------|-----|
| Favorites screen (Stores tab) | ✅ | ✅ `favoriteService.list` + location | ⬜ device |
| Favorites screen (Products tab) | ✅ | ✅ live list (GET /favorites/products) + toggle API | ⬜ device |
| Skeleton shimmer loaders | ✅ | — | ⬜ device |
| Fyngo Empty State (Favorites) | ✅ | — | ⬜ device |

### Wallet & Withdraw (Phase 9)

| Item | UI ported | Logic wired | QA |
|------|-----------|-------------|-----|
| Wallet screen layout (orange) | ✅ | ✅ `walletService.getBalance` | ⬜ device |
| PayPal email linking / disconnect | ✅ | ✅ `walletService.linkPayPalEmail` / `disconnectPayPal` | ⬜ device |
| Recent transactions history | ✅ | ✅ mapped backend transactions | ⬜ device |
| Withdrawal limits card & progress | ✅ | ✅ `walletService.getBalance` limits | ⬜ device |
| Withdraw screen layout & forms | ✅ | ✅ | ⬜ device |
| Limits validation on submit | ✅ | ✅ client-side limit checks | ⬜ device |
| Withdraw verification & success modals | ✅ | ✅ `walletService.requestWithdrawal` | ⬜ device |
| Register Withdraw screen in navigation | ✅ | ✅ App.tsx Stack | ⬜ device |

---

## Phase 10 — Notifications Screen (2026-06-10)

Replaced the old green/Lucide-icon Notifications screen with a pixel-perfect Fingo UI layout.

### Files changed / added

| File | Action |
|------|--------|
| `screens/Notifications/index.tsx` | **Replaced** — full Fingo UI layout, all API logic preserved |
| `screens/Notifications/notificationsScreenAssets.ts` | **New** — Figma layout tokens (559:10310), icon refs, `NotificationItem` type, fallback mock |
| `screens/Notifications/notificationsFigmaUi.tsx` | **New** — `NotificationRow` + `NotificationDivider` pixel-perfect components |
| `assets/icons/notifications/icon-nearby-store.svg` | **Copied** from `apps/fingo-ui` |

### What changed visually

| Element | Before | After |
|---------|--------|-------|
| Background | Solid `#F8FAFC` | `TopToMiddleBg` orange gradient + `AuthCardBackground` white card |
| Header | `<Header>` component (green) | `SettingsBackButton` + title "Notifications" + subtitle (Fingo pattern) |
| Status bar | default | `light-content`, translucent |
| Notification rows | Card with LinearGradient icon box | Flat row with store photo / `NearbyStoreIcon` SVG tile, Fingo divider |
| Unread indicator | Red "New" badge + border change | Small `#fe5200` dot left of title |
| Empty state | Custom purple gradient | `FyngoEmptyState` (mascot + sparkle — same as Search/Favorites) |
| Loading | Green `ActivityIndicator` inside green circle | Orange `ActivityIndicator` centered |
| Font | System default | General Sans (semibold / regular) via `FIGMA_FONT` |

### What was NOT changed

- `notificationService.find()` call and params
- `session.getUser()` auth guard
- `notificationService.markAsRead()` on tap
- `DeviceEventEmitter.emit('notification_updated')` for badge count
- `streak_reminder` navigation to `coffee-streak` screen
- Screen route name in the navigator

---

## Phase 11 — Settings & Document Screens (2026-06-10)

Migrated Settings/Profile screen and legal document/support screens (Terms & Conditions, Privacy Policy, Help Center, Contact Support) to Fingo UI orange layout.

### Changes Made
- Created [ProfileInfoDocumentScreen.tsx](file:///c:/Users/lenovo/source/repos/adipelli/apps/find/screens/Profile/ProfileInfoDocumentScreen.tsx) reusable wrapper layout.
- Rewrote `TermsAndConditions`, `PrivacyPolicy`, `HelpCenter`, and `ContactSupport` screen index entry points.
- Deleted legacy `styles.ts` files under those screen directories.
- Added back navigation button aligned with Figma spacing (`titleGapAfterBackButton = 23.74`) on Settings main screen.
- Set Quick Action card heights (Favorites, Wallet, Invite & Earn) to 88 and vertically centered their contents.
- Centered orange circular hero badge above "Account" header inside the update email/password account sheet modal.
- Made the settings screen divider full-width (end-to-end).

---

## Phase 12 — Invite & Earn and Referral History Screens (2026-06-10)

Ported the Invite & Earn (`Referral`) and Referral History (`ReferralHistory`) screens to pixel-perfect Fingo UI orange layouts with real data and pagination.

### Changes Made
- Mapped all mock data and assets from Fingo UI to real API metrics and records via `referralService.getStats()` and `referralService.getMyReferrals()`.
- Created [referralFigmaUi.tsx](file:///c:/Users/lenovo/source/repos/adipelli/apps/find/screens/Referral/referralFigmaUi.tsx) and [referralHistoryFigmaUi.tsx](file:///c:/Users/lenovo/source/repos/adipelli/apps/find/screens/ReferralHistory/referralHistoryFigmaUi.tsx).
- Installed `expo-clipboard` to safely replace the missing `@react-native-clipboard/clipboard` dependency.
- Fixed font references in style configurations (changed unsupported `FIGMA_FONT.bold` to `FIGMA_FONT.semibold`).
- Deleted legacy `styles.ts` files under `screens/Referral/` and `screens/ReferralHistory/`.
- Maintained strict gap consistency (`titleGapAfterBackButton = 23.74` for header margin top) for the back navigation button, title, and subtitle across all settings and referral sub-screens.

---

## 13. Related paths quick reference

```text
apps/find/App.tsx
apps/find/AppTabs.tsx                    ← FYNGO bottom tabs
apps/find/components/navigation/         ← FyngoBottomTabBar
apps/find/screens/Auth/
apps/find/screens/Dashboard/             ← FYNGO home (Phase 2)
apps/find/screens/Location/              ← FYNGO location flow (Phase 4)
apps/find/components/search/
apps/find/components/product/
apps/find/docs/BACKEND_GAPS_FYNGO_UI.md  ← API gaps per UI section
apps/find/services/sessionManager.ts
packages/shared-types/src/navigation.ts

apps/fingo-ui/screens/Auth/
apps/fingo-ui/screens/Home/HomeScreen/
apps/fingo-ui/navigation/AuthNavigator.tsx
apps/fingo-ui/theme/figmaTheme.ts
apps/fingo-ui/AGENTS.md          ← FYNGO UI shell docs (do not replace)
```
