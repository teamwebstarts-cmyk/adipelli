# FYNGO — Per-Screen Frontend Documentation

**Project:** Find App (React Native / Expo) → FYNGO UI redesign
**Last updated:** 2026-06-12
**Purpose:** For every screen in the Find app, document the current frontend state (components, props, navigation edges, layout, FYNGO parity), the data hooks/services it uses, any mock data still in the tree, and a list of suggested improvements.

> **Companion docs:**
> - `FYNGO_DOCS_INDEX.md` — high-level map, status table, recommendations
> - `FYNGO_BACKEND_INTEGRATION.md` — exact API contracts, request/response shapes, mapper code references
> - `FYNGO_SECURITY_PRODUCTION.md` — security / production-readiness review
> - `FYNGO_TESTING_QA.md` — manual + automated test matrix

---

## How to read each entry

Each screen entry follows this layout:

- **Route / file** — Where to find the code.
- **Status** — ✅ FYNGO / 🟡 Mixed / ❌ Legacy green / 🛠 Demo
- **User intent** — One sentence on what the user is here to do.
- **Entry points** — What navigates here.
- **Components used** — Local & shared components.
- **Layout / visual structure** — Top-to-bottom breakdown.
- **State & data** — Hooks, state, services, network.
- **Navigation edges (out)** — Where it routes to.
- **Mock data** — Any mocks still in the source.
- **Known issues** — TODOs, bugs, gaps.
- **Improvements** — Concrete suggestions.
- **Acceptance criteria** — What "done" looks like.

---

# 1. Auth flow

## 1.1 Sign In — `sign-in`

- **File:** `apps/find/screens/Auth/SignIn/index.tsx`
- **Status:** ✅ FYNGO orange (migrated in Phase 1)
- **User intent:** Sign in with email + password or Google.
- **Entry points:** `Onboarding` "Get started", post-signup redirect, session invalidation from 401, `password-changed-success`.
- **Components used:** `AuthLayout`, `authFigmaUi` (`AuthHero`, `AuthInput`, `AuthButton`, `AuthDivider`, `GoogleSsoButton`), `Toast`, `CustomAlert`, `useFigmaScale`, `useFigmaFonts`.

### Layout
- Hero image (~35% screen height) with back arrow overlay top-left.
- White card slides up over the image, 25 px corner radius.
- Title "Welcome back", subtitle, email + password inputs with left orange-tinted icon, password right eye-toggle.
- "Forgot password?" link in orange.
- Primary CTA "Sign in" — full-width orange pill.
- "OR" divider with horizontal lines.
- "Continue with Google" button with Google logo.

### State & data
- Local `useState` for `email`, `password`, `loading`, `secure`.
- `authService.authenticate({ authType: 'local', username, password })` then `session.start({ authToken, force? })` on success.
- Google OAuth via `utils/googleAuth.ts` → `authService.authenticate({ authType: 'google', idToken, clientApp: 'find' })`.
- Session conflict (409 + `code: 'SESSION_CONFLICT'`) shows `CustomAlert` with "Use other device" / "Continue here" actions.

### Navigation edges (out)
- `forget-password`
- `sign-up`
- `AppTabs` (logged-in) or `AgeVerification` (onboarded but not age-verified)
- `password-changed-success` (deep link from reset flow)

### Mock data
- None.

### Known issues
- Inline OTP for sign-up lives in `SignUp`; not a separate `verify-otp` screen.
- No biometric / passkey fallback.
- `authService.authenticate` triggers both a `local` and (if Google) a separate call; no shared retry.

### Improvements
- Add an email-domain check to surface obvious typos before submitting.
- Surface a "Too many attempts" message backed by 429 from the backend.
- Allow paste from password manager.
- Add a "Remember me" toggle (with `expo-secure-store`) — currently auto-attempts session on every cold start.

### Acceptance criteria
- Pixel match to FYNGO Sign In frame.
- Loading state on CTA; toast on error.
- Google SSO round-trips and lands on `AppTabs`.
- Session conflict handled without crash.
- KeyboardAvoidingView pushes inputs above keyboard.
- Safe area top + bottom respected.

---

## 1.2 Sign Up — `sign-up`

- **File:** `apps/find/screens/Auth/SignUp/index.tsx`
- **Status:** ✅ FYNGO + inline OTP step
- **User intent:** Create a new customer account, verify email, sign in.
- **Entry points:** `sign-in` "Create account" link.
- **Components used:** `AuthLayout`, `authFigmaUi`, `CountryCodePicker`, `Toast`.

### Layout
- Same hero + slide-up card as Sign In.
- Title "Create account", subtitle.
- Form: name, email, phone (with country code), password, confirm password.
- "Sign up" CTA.
- "Already have an account? Sign in" link.

### State & data
- Local state for form fields.
- Step 1: `userService.sendVerificationCode({ email, ... })` then renders inline 6-box OTP.
- Step 2: `userService.verifyEmail({ email, otp })` then `userService.add({ name, email, phone, password, ... })`.
- Auto-login after signup: same as sign-in.

### Navigation edges (out)
- `sign-in` (existing account link)
- `AppTabs` (success)
- `AgeVerification` (if not onboarded)

### Mock data
- None.

### Known issues
- Inline OTP vs separate `verify-otp` route is a product decision (kept inline to avoid backend/nav changes).
- No client-side duplicate-account check (relies on backend 409).

### Improvements
- Add real-time email format / phone format / password strength validation.
- Add a "Verify your phone too" step.
- Show a re-send code cooldown (currently resend button has no throttle on the client).
- Password field should not paste by default on Android (set `disableAutofill` for sensitive screens).

### Acceptance criteria
- Same visual contract as Sign In.
- OTP step blends visually with FYNGO `VerifyOTP` (orange border on active box, etc.).
- All 3 backend calls fire in order; failure of any rolls back UI cleanly.

---

## 1.3 Forgot Password — `forget-password`

- **File:** `apps/find/screens/Auth/ForgotPassword/index.tsx`
- **Status:** ✅ FYNGO
- **User intent:** Receive a one-time code to reset the password.
- **Entry points:** `sign-in` "Forgot password?" link.
- **Components used:** `AuthLayout`, `authFigmaUi`.

### Layout
- Hero image + white card.
- Title "Forgot password" with helper text.
- Email input.
- CTA "Send code".

### State & data
- `passwordResetService.sendOTP({ email })`.

### Navigation edges (out)
- `verify-otp` with `{ email }`.

### Mock data
- None.

### Known issues
- No client-side email validation (relies on backend).
- No deep-link from email; user must return to app manually.

### Improvements
- Add a "Resend in 30 s" cooldown.
- Open the email client on success with a hint to check spam.

### Acceptance criteria
- Error states for invalid email and rate limit.
- Success toast + automatic navigation to OTP screen.

---

## 1.4 Verify OTP — `verify-otp`

- **File:** `apps/find/screens/Auth/VerifyOtp/index.tsx`
- **Status:** ✅ FYNGO
- **User intent:** Enter the OTP received via email.
- **Entry points:** `forget-password` (with `{ email }`).
- **Components used:** `AuthLayout`, `authFigmaUi`, `OTPInput` (6 boxes).

### Layout
- Hero + card.
- Title "Verify your email", subtitle shows the email.
- 6 OTP boxes, each ~45×55, 1.5 px border, 10 px radius, orange when focused.
- Auto-advance focus on digit entry.
- Countdown timer below button.
- "Resend code" link (active after timer).

### State & data
- Local state for the 6 digits + countdown.
- Client validation (digits only, length 6).
- `passwordResetService.sendOTP` is the resend (no backend verify here — that's done by the next screen on submit).

### Navigation edges (out)
- `create-new-password` with `{ email, otp }`.

### Mock data
- None.

### Known issues
- No shake animation on wrong code (was discussed but not implemented).

### Improvements
- Auto-submit when the 6th digit is filled.
- Backspace on empty box should focus the previous one.

### Acceptance criteria
- Active box has orange border.
- Pasted 6-digit OTP fills all boxes at once.
- Resend is throttled on the client.

---

## 1.5 Create New Password — `create-new-password`

- **File:** `apps/find/screens/Auth/CreateNewPassword/index.tsx`
- **Status:** ✅ FYNGO
- **User intent:** Set a new password.
- **Entry points:** `verify-otp` with `{ email, otp }`.
- **Components used:** `AuthLayout`, `authFigmaUi`.

### Layout
- Hero + card.
- Title "Create new password".
- New password + confirm password inputs with eye toggles.
- "Save password" CTA.

### State & data
- `passwordResetService.resetPassword({ email, otp, password })`.

### Navigation edges (out)
- `password-changed-success`.

### Mock data
- None.

### Known issues
- No client-side password strength meter.

### Improvements
- Add real-time strength feedback.
- Block submit if passwords don't match.

### Acceptance criteria
- Eye toggles work.
- Backend error displayed as inline error (red text below input) or toast.
- Success → navigate to success screen.

---

## 1.6 Password Reset Success — `password-changed-success`

- **File:** `apps/find/screens/Auth/PasswordResetSuccess/index.tsx`
- **Status:** ✅ FYNGO
- **User intent:** Confirmation that the password was changed.
- **Entry points:** `create-new-password` (on success).
- **Components used:** `AuthLayout`, `authFigmaUi` (success illustration).

### Layout
- Hero + card.
- Big check illustration.
- "Password changed!" headline.
- "You can now log in with your new password" subtitle.
- "Continue" CTA.

### State & data
- None.

### Navigation edges (out)
- `sign-in`.

### Mock data
- None.

### Improvements
- None critical.

### Acceptance criteria
- No way to go back (back button is hidden) — correct.
- CTA lands on sign-in.

---

# 2. Onboarding

## 2.1 Onboarding 3-Slides — `Onboarding`

- **File:** `apps/find/screens/Onboarding/index.tsx`
- **Status:** ❌ Legacy green
- **User intent:** Discover the app's value prop on first launch.
- **Entry points:** Root initial route when no session and no `hasSeenOnboarding`.
- **Components used:** None (uses emoji illustrations and `LinearGradient`).

### Layout (current)
- White background.
- 3 horizontal paged slides: "Discover Products Nearby", "Real-Time Inventory", "Discover Deals Near You".
- Indicator (gradient pill when active, dot when inactive).
- Skip button top-right.
- Big emoji illustration centered.
- "Continue" / "Get Started" CTA (gradient pill, color shifts per slide: green → pink → emerald).

### State & data
- Local `currentSlide` state.
- Writes `hasSeenOnboarding = "true"` to `AsyncStorage` on "Get Started".
- Navigates to `sign-in`.

### Mock data
- The whole screen is essentially a mock — the slide content, gradients, and illustrations are hard-coded.

### Known issues
- **Not FYNGO** — uses random colors per slide, no Fox mascot, no FYNGO gradients.
- Uses system emoji instead of SVG illustrations.
- "Get Started" navigates to sign-in, not to the app; for a new user it should arguably go to sign-up.

### Improvements
- **Replace with FYNGO splash-style onboarding**: sunset hero image, 3 slides with Fox mascot, single orange palette.
- Use real Figma illustrations from `apps/fingo-ui/assets/images/`.
- Localize the strings.
- Move to `slides` data structure in a separate `*Assets.ts` file.

### Acceptance criteria
- Pixel match to FYNGO splash onboarding frames.
- All slides use the same orange palette.
- Last slide CTA says "Get Started" and persists `hasSeenOnboarding`.

---

## 2.2 AgeVerification — `AgeVerification`

- **File:** `apps/find/screens/Onboarding/AgeVerification.tsx`
- **Status:** ❌ Legacy green
- **User intent:** Confirm the user is 18+ before using the app.
- **Entry points:** Post sign-in when `user.onboardingCompleted === false` (first-time logged-in user).
- **Components used:** Local styles.

### State & data
- `userService.updateAge({ age })` (or similar — TBD; verify in source).
- Sets `user.onboardingCompleted = true` after success → navigates to `InterestSelection`.

### Navigation edges (out)
- `InterestSelection`.

### Mock data
- None.

### Known issues
- Not FYNGO; uses old mint/green header.
- No date picker — likely uses a numeric age input.

### Improvements
- Add a native date picker.
- FYNGO re-skin (orange, white card).
- Localize.

### Acceptance criteria
- Rejects under 18 (product decision).
- Persists choice to backend.

---

## 2.3 InterestSelection — `InterestSelection`

- **File:** `apps/find/screens/Onboarding/InterestSelection.tsx`
- **Status:** ❌ Legacy green
- **User intent:** Pick categories the user is interested in (personalization).
- **Entry points:** After `AgeVerification`.
- **Components used:** Local.

### State & data
- `userService.updateInterests({ interests })` (verify exact method).
- `categoryService.list()` to render chip options.

### Navigation edges (out)
- `AppTabs`.

### Mock data
- Possible hard-coded fallback list if `categoryService.list` returns empty.

### Known issues
- Not FYNGO.

### Improvements
- FYNGO re-skin; multi-select chips with orange selected state.
- Pre-select from `feed.categories` if available.

### Acceptance criteria
- Selection persists.
- Skip option available.
- AppTabs shows on submit.

---

# 3. Main tabs (root `AppTabs`)

## 3.1 Dashboard (Home) — `home`

- **File:** `apps/find/screens/Dashboard/index.tsx`
- **Status:** ✅ FYNGO (Phase 2 complete; ongoing tweaks for category chips, etc.)
- **User intent:** Discover nearby stores, top deals, browse categories.
- **Entry points:** Default tab on first login.
- **Components used:** `figma/homeFigmaUi.tsx` (HomeStoreCard, HomeCategoryChip, HomeFeaturedPromo, HomeSectionHeader, HomeDealsRow, etc.), `FyngoSearchBar`, `ProductCard`, `ProductCardCarousel`, `FyngoEmptyState`, `FyngoScreenHeader`, `useDashboardData`, `homeDataMappers`.

### Layout
- Orange-gradient hero (TopToMiddleBg pattern from FYNGO) with white card slide-up.
- Header: location pill (tap → `location-select`), greeting + coin badge (tap → `wallet`), bell icon (tap → `alerts`).
- `FyngoSearchBar` (tap → `search-screen`).
- "Shop by Categories" — horizontal scroll of `HomeCategoryChip` cards (gradient + image + label). Tap a chip to filter the nearby stores by `categoryId`.
- "Top Deals" — `ProductCardCarousel`. Tap a card → `top-deals-detail`. Tap heart → `favoriteService.toggleProduct`. Tap "See all" → `top-deals-list`.
- Featured promo banner (single image) — tap → relevant detail screen.
- "Stores near you" — list of `HomeStoreCard`. Each shows store photo, name, distance, badges. Tap → `station-profile`.
- Store filter chips (chip row, orange when selected) — sets `storeFilter` and re-fetches feed.

### State & data
- `useDashboardData({ location, categoryId, storeFilter })` — calls `homeService.getFeed(body)`, returns `{ feed, loading, error, refresh }`.
- On focus, refetches (handled by `useFocusEffect`).
- Coin badge uses `user.wallet.cashback * 100` (mapped from wallet API; see `homeDataMappers.ts`).
- Favorites are per-product via `favoriteService.toggleProduct(productId)` and `checkProduct(productId)`.

### Navigation edges (out)
- `location-select`, `search-screen`, `alerts`, `wallet`, `top-deals-list`, `top-deals-detail`, `station-profile`, `product-availability` (for some flows).

### Mock data
- Category chip images fall back to local Figma PNGs when `heroImageUrl` is empty — see `homeFigmaUi.tsx` `HomeCategoryChip` (uses `homeScreenAssets.ts` `HOME_CATEGORIES` for fallback).
- Coin badge value uses wallet `cashback` as a proxy (no dedicated "coins" endpoint).

### Known issues
- Pull-to-refresh uses `RefreshControl` but tint is generic (per audit doc).
- No infinite scroll — fixed-size lists from feed.
- `progressBar` on Top Deals Detail now always renders (recently set `showSpendProgress = true`); verify it doesn't break the deals view.

### Improvements
- Add `useSWR` or `react-query` to deduplicate `/home/feed` requests between `Dashboard` and `TopDealsList`.
- Localize the 5 section headers.
- Add skeleton placeholders matching the section structure (current shows a full-screen spinner).
- Handle empty `feed.categories` / `feed.topDeals` with `FyngoEmptyState`.
- Show a "Use current location" CTA if location services are denied.
- Implement category chip image lazy-load (`expo-image`).
- Add a 7-day streak banner (like the rewards "Scan receipt" banner).

### Acceptance criteria
- Cold load shows skeleton, then feed.
- Pull-to-refresh re-fetches feed.
- Tapping a category chip updates the store filter and re-renders.
- Tapping a product heart toggles favorite (optimistic update + rollback on error).
- Bell icon badge count matches `notificationService.unreadCount` (or feed summary).

---

## 3.2 Deals Hub — `deals`

- **File:** `apps/find/screens/DealsHub/index.tsx`
- **Status:** ✅ FYNGO (composed of multiple migrated sub-components)
- **User intent:** Browse personalized and store-specific deals.
- **Entry points:** Bottom tab `deals`.
- **Components used:** `ForYouTab`, `StoreDealsTab`, `DealsHubContextStrip`, `SmartBasketSheet`, `DealDetailModal`, `PersonalizedInfoModal`, `CoffeeStreakCarouselCard`, `StoreDealCarouselCard`, `ShopsDealsImageRail`, `StoreDealsOffersHeader`, `useScanUpcLookup` (no, that's Scan; ignore).

### Layout
- Orange header with "Deals" title.
- Context strip (chips for category, location).
- Tabs: "For you" / "Stores" (FYNGO segmented control).
- For You: carousels of deals with badges, favorite heart, percent-off ribbon.
- Stores: list of stores with their deals.
- Tap a deal card → `DealDetailModal` (FYNGO bottom sheet with badges, progress bar, points, etc.).
- "Smart Basket" CTA on header → opens `SmartBasketSheet` (grouped offers by store).
- "Coffee Streak" carousel card embedded.

### State & data
- `dealsHubService.getHub({ location })`.
- `dealsHubService.toggleFavorite(dealId)`.
- `dealCardAdapter.ts` maps raw API to FYNGO `DealCardProps`.

### Navigation edges (out)
- `top-deals-detail` (full detail from modal)
- `station-profile` (from a store chip)
- `coffee-streak` (from the streak card)
- `search-screen` (search)

### Mock data
- None observed — everything is mapped from the API.

### Known issues
- `DealsHub` is a complex screen with many sub-components — bugs in one tab can affect the other.
- `SmartBasketSheet` algorithm is not transparent; may over- or under-group offers.

### Improvements
- Move "For You" personalization to a `react-query` keyed by user + location.
- Add a "Notify me when price drops" CTA on each deal.
- Persist last-selected tab.

### Acceptance criteria
- Both tabs hydrate from `/deals-hub/home-top-deals` (or equivalent).
- Modal opens for any deal card; CTA navigates correctly.
- Favorite heart updates instantly.

---

## 3.3 Scan Tab (Placeholder) — `scan`

- **File:** `apps/find/screens/ScanTabPlaceholder/index.tsx`
- **Status:** ⚪ Launcher only
- **User intent:** Tap the center button to open the scanner.
- **Entry points:** Bottom tab `scan`.
- **Components used:** `FyngoBottomTabBar` calls `parent.navigate('upc-scanner')` when the center button is pressed.

### Layout
- Tapping the center tab opens the `upc-scanner` screen (a root-stack screen, not a tab). The placeholder itself renders nothing visible (or a minimal "Tap the center to scan" view — verify).

### State & data
- None.

### Navigation edges (out)
- `upc-scanner`.

### Mock data
- None.

### Improvements
- Add a brief "Tap to scan" hint page with the FYNGO mascot (mimicking the FYNGO scan tab mockup).
- Make the center button long-press go to `scan-receipt` (streak scan) as a power-user shortcut.

### Acceptance criteria
- Center tap navigates to `upc-scanner`.
- Long-press navigates to `scan-receipt` (if implemented).

---

## 3.4 Rewards (Play tab) — `rewards`

- **File:** `apps/find/screens/Rewards/index.tsx`
- **Status:** ✅ FYNGO (mock data removed in this session)
- **User intent:** View cashback wallet, complete tasks, scan receipts, manage tier.
- **Entry points:** Bottom tab `rewards`.
- **Components used:** `RewardsFigmaMain` (header + scan banner + tier card + receipts row + offers card + skeleton), `RewardsTaskDetailSheet`, `RewardsTierDetailSheet`, `Toast`, `RewardsScreenSkeleton`, `rewardsDataMappers`, `rewardsTaskModalFigmaUi`, `rewardsTierModalFigmaUi`.

### Layout (FYNGO)
- Orange gradient header.
- "Rewards & Offers" title, "perks" label.
- Coin badge (live wallet cashback).
- Help icon → `rewards-how-it-works`.
- "Scan receipt" banner card.
- Tier journey card (bronze → silver → gold) with progress bar.
- "Saved receipts" row → `digital-receipts`.
- "Offers & tasks" card — list of tasks (each with progress ring).
- Pull-to-refresh in FYNGO orange.

### State & data
- `useFocusEffect` calls `loadWalletAndTasks()` → `taskCustomerService.getWallet()` + `taskCustomerService.listAllAvailable()`.
- Tap a task → `RewardsTaskDetailSheet` with progress, expiresAt, "Scan receipt" CTA.
- Tap a tier → `RewardsTierDetailSheet` if locked.
- `handleScan` → `rewards-receipt-scan`.

### Navigation edges (out)
- `rewards-how-it-works`, `digital-receipts`, `rewards-receipt-scan`, `rewards-locked-tier` (via modal), `coffee-streak` (if linked).

### Mock data
- **None** — all data is from `taskCustomerService` after this session's cleanup. (Previously had a `rewardsMockData.ts` that padded the lists; deleted.)

### Known issues
- `RewardsTaskDetailSheet` still uses legacy green modal chrome (per audit doc) — pending restyle.
- "Coin badge" value is `cashback * 100`; no separate "coins" API.
- The offers list is unbounded — could grow long with many tasks.

### Improvements
- FYNGO-port the task detail modal (orange).
- Add a "limited time" filter chip.
- Show notification bell inline with unread count.

### Acceptance criteria
- Wallet + tasks load on focus.
- Pull-to-refresh re-fetches.
- Tap a tier when locked opens the modal.
- Tap a task opens the detail sheet.
- Empty wallet / empty tasks render gracefully.

---

## 3.5 Profile / Settings — `profile`

- **File:** `apps/find/screens/Profile/index.tsx`
- **Status:** ✅ FYNGO (Phase 8 done; account sheets still legacy)
- **User intent:** Manage account, access quick actions, view legal/help, log out.
- **Entry points:** Bottom tab `profile`.
- **Components used:** `settingsFigmaUi.tsx`, `profileAccountFigmaUi.tsx`, `profileInfoDocumentContent.ts`, `ProfileInfoDocumentScreen.tsx`, `FyngoEmptyState` (if needed), `CustomAlert`, `useFocusEffect` for refresh.

### Layout (FYNGO)
- Orange gradient header + "Settings" + subtitle.
- Profile card (avatar, name, email, verified check, chevron).
- Quick actions row: Favorites, Wallet, Invite & Earn.
- General: Terms, Privacy, Help Center, Contact, Rate Us.
- Session: Delete Account, Log Out.

### State & data
- `session.getUser()` (refreshed on focus).
- `session.end()` + `pushNotificationService.unregisterPushToken` for logout.
- `userService.verifyEmail/verifyPhone` then `userService.deleteAccount` for delete.
- `userService.sendVerificationCode` → `userService.updateEmail` for email change.
- `userService.updatePassword` for password change.

### Navigation edges (out)
- `favorites`, `wallet`, `referral`, `TermsAndConditions`, `PrivacyPolicy`, `HelpCenter`, `ContactSupport`.

### Mock data
- None.

### Known issues
- **Account sheets** for email / password change are still legacy green modals (`profileAccountFigmaUi.tsx` was created but not fully wired per audit doc).
- "Rate Us" is a placeholder `Alert.alert`.
- "Delete Account" flow is destructive — should require typing the email to confirm.

### Improvements
- Wire `ProfileAccountSheets` (FYNGO bottom sheets) instead of legacy modals.
- Wire "Rate Us" → `Linking.openURL` to App Store / Play Store.
- Add 2FA enrollment entry (when backend supports it).
- Add a "Connected devices" row (uses `sessionService.list`).

### Acceptance criteria
- All quick actions navigate.
- Logout returns to `sign-in` and unregisters push token.
- Delete account requires OTP, succeeds, logs out, returns to onboarding.
- Settings refresh on focus.

---

# 4. Stack screens

## 4.1 Store / Station Profile — `station-profile`

- **File:** `apps/find/screens/StoreDetail/index.tsx`
- **Status:** 🟡 Mixed (FYNGO sub-components, legacy green chrome)
- **User intent:** Browse a store's products, reviews, gas prices, hours, route.
- **Entry points:** Home store card, search result, deals hub store chip.
- **Components used:** `shopDetailFigmaUi`, `shopDetailSkeleton`, `ratingsReviewsFigmaUi`, `ratingsReviewsSkeleton`, `routeNavigationFigmaUi`, `openingHoursModalFigmaUi`, `writeReviewModalFigmaUi`, `routeOverviewModalFigmaUi`, `ProductCard`, `ShopProductCard`, `useStoreDetailData`, `storeDetailMappers`, `storeReviewEvents`.

### Layout
- Hero with store photo, name, address, rating.
- Quick action chips: "Directions", "Call", "Share", "Write review", "Hours".
- "Top products" carousel.
- "Gas prices" row.
- "Reviews" preview → tap → `ratings-reviews`.
- "About" section.

### State & data
- `useStoreDetailData({ storeId })` — hydrates `storeService.get`, `inventoryService.list`, `reviewService.list`, `adCampaignService.forStore`, `favoriteService` for store + product favorites.
- `storeReviewEvents` event bus syncs new reviews across screens.
- Tap product card → `top-deals-detail`.

### Navigation edges (out)
- `route-navigation`, `ratings-reviews`, `top-deals-detail`, `map-location`.

### Mock data
- None observed.

### Known issues
- Header / chrome is legacy green.
- Write review modal still legacy.
- Opening hours modal still legacy.

### Improvements
- FYNGO re-skin of header + hero + modals.
- Add "Favorite this store" heart at top right.
- Show live gas price sparkline (when backend supports history).
- Add a sticky "Find products" search input.

### Acceptance criteria
- All sections load.
- Tap a product opens detail.
- Open review modal from the "Write review" CTA, post a review, see it appear in the list.

---

## 4.2 Route Navigation — `route-navigation`

- **File:** `apps/find/screens/StoreDetail/RouteNavigation/index.tsx`
- **Status:** ❌ Legacy green
- **User intent:** See a route from current location to the store.
- **Entry points:** `station-profile` "Directions" CTA.
- **Components used:** `routeNavigationFigmaUi` (probably), `routeOverviewModal`, `routeNavigationData`, `storeDetailRouteHelpers`.

### State & data
- `locationService.directions({ origin, dest })` for the polyline.
- Local step-by-step navigation state.

### Improvements
- FYNGO re-skin; show ETA + distance prominently.
- Add "Open in Google Maps" / "Open in Apple Maps" deep links.

---

## 4.3 Ratings & Reviews — `ratings-reviews`

- **File:** `apps/find/screens/StoreDetail/RatingsReviews/index.tsx`
- **Status:** ❌ Legacy green
- **User intent:** Read all reviews for a store.
- **Entry points:** `station-profile` reviews preview.
- **Components used:** `ratingsReviewsFigmaUi`, `ratingsReviewsScreenAssets`, `ratingsReviewsSkeleton`.

### State & data
- `reviewService.list({ storeId, page })`.

### Improvements
- FYNGO re-skin; add rating distribution chart.
- "Helpful" / "Report" actions on each review.
- Filter by star rating.

---

## 4.4 Favorites — `favorites`

- **File:** `apps/find/screens/Favorites/index.tsx`
- **Status:** ✅ FYNGO (both tabs live-wired)
- **User intent:** View favorited stores and products.
- **Entry points:** Profile → Favorites.
- **Components used:** `myFavouritesFigmaUi`, `myFavouritesScreenAssets`, `FyngoEmptyState`, `FyngoScreenSkeletons`, `FavoriteService`.

### Layout
- FYNGO orange header + "My Favorites" title.
- Segmented control: Stores / Products.
- Stores tab: list of `HomeStoreCard`s.
- Products tab: list of `ProductCard`s with heart filled.
- Empty state with mascot.

### State & data
- `favoriteService.list({ type: 'stores' })` and `favoriteService.list({ type: 'products' })`.
- Toggle heart → optimistic update + `favoriteService.toggleProduct` / `toggleStore`.

### Navigation edges (out)
- `station-profile`, `top-deals-detail`.

### Improvements
- Add a search bar to filter favorites.
- Show when the favorite was added (relative time).
- Add bulk-remove (long press).

---

## 4.5 Search — `search-screen`

- **File:** `apps/find/screens/SearchScreen/index.tsx`
- **Status:** ✅ FYNGO
- **User intent:** Search for products and stores.
- **Entry points:** Home search bar, top deals list search, header search.
- **Components used:** `FyngoSearchBar`, `SearchSectionTitle`, `TrendingProductCard`, `useSearchScreenData`, `searchDataMappers`, `FyngoEmptyState`.

### Layout
- FYNGO search bar with debounced suggest list.
- "Popular stores" carousel.
- "Trending products" grid.

### State & data
- `searchService.suggest(query)` for live suggest.
- `searchService.popular({ type: 'stores' | 'products' })` for default content.
- `searchService.getByProductId` used in Top Deals Detail.

### Navigation edges (out)
- `top-deals-detail`, `station-profile`.

### Improvements
- Recent searches persisted to AsyncStorage.
- Voice search via `expo-speech-recognition` (when approved).
- Category filter chips.

---

## 4.6 Top Deals List — `top-deals-list`

- **File:** `apps/find/screens/TopDealsList/index.tsx`
- **Status:** ✅ FYNGO
- **User intent:** Browse all top deals.
- **Entry points:** Home "See all" top deals, search.
- **Components used:** `topDealsListAssets`, `useTopDealsListData`, `ProductCard` (grid).

### State & data
- `homeService.getFeed({ dealLimit: 24 })` (or `dealsHubService.getHub`).

### Navigation edges (out)
- `top-deals-detail`.

---

## 4.7 Top Deals Detail — `top-deals-detail` / `ProductDetails` / `product-details`

- **File:** `apps/find/screens/TopDealsDetail/index.tsx`
- **Status:** ✅ FYNGO (recently updated)
- **User intent:** View product details, deal terms, points, redemption challenge, savings.
- **Entry points:** Home product card, Top Deals List card, Search, Favorites.
- **Components used:** `productDetailUi` (`ProductDetailHeroHeader`, `ProductDetailBadges`, `ProductDetailPointsProgress`, `ProductDetailRedemptionInfo`, `ProductDetailChallengeCard`, `ProductDetailSection`), `productDetailMappers`, `productDetailAssets`.

### Layout (current)
- Hero image with back / share buttons.
- Discount badge + spend badge + favorite heart.
- Category label.
- Title.
- **Gold coin photo + points + progress bar** (always shown after recent refactor).
- Redemption info (valid until, limit).
- **Reduction challenge gradient banner with coin steps** (always shown after recent refactor).
- Includes / Excludes / Conditions sections.
- ~~Find in stores button~~ (removed in this session).

### State & data
- `productService.resolveByIdOrProductId(productId)` (primary) or `searchService.getByProductId` (fallback).
- `storeProductConfigService.get(storeId, productId)` for deal-specific config.
- `favoriteService.checkProduct` + `toggleProduct` for heart.
- Mapper `mapDealRouteToProductDetail` normalizes all of the above into `ProductDetailData` (with `progressTarget` defaulting to 100, `challengeRedemptions: 5, challengeCompleted: 2`).

### Navigation edges (out)
- (None — back arrow only)

### Mock data
- The mapper now defaults `progressTarget = 100`, `challengeRedemptions = 5`, `challengeCompleted = 2` when the backend doesn't supply them. This is "graceful default" rather than a true mock, but it shows up whenever the deal has no minSpend.

### Known issues
- 3 route names: `ProductDetails`, `product-details`, `top-deals-detail` — should consolidate to a single name.
- The mapper's default challenge values are not coming from the backend.

### Improvements
- Consolidate route names.
- Add a "Report an issue with this product" link.
- Show stock count from `inventoryService` for the current store.
- Add a "Share" handler that copies the product URL.

---

## 4.8 Scan Main (UPC) — `upc-scanner`

- **File:** `apps/find/screens/Scan/ScanMain/index.tsx`
- **Status:** 🟡 Mixed
- **User intent:** Scan a product barcode/UPC and view details.
- **Entry points:** Center tab button (from `FyngoBottomTabBar`).
- **Components used:** `FyngoProductScanner`, `useScanUpcLookup`.

### Layout
- Full-screen camera view.
- Scan frame overlay with corner brackets (orange).
- Flash toggle.
- Gallery picker.
- Bottom instruction text.

### State & data
- `useScanUpcLookup({ onFound })` resolves UPC to product via `searchService.byUPC`.
- On success → `scan-success` (with productId).
- On error → `scan-error`.

### Navigation edges (out)
- `scan-success`, `scan-error`, `scan-receipt` (long-press / alternative).

### Improvements
- FYNGO re-skin of overlay.
- Continuous scan (no need to re-tap after each result).
- ML Kit barcode model upgrade.

---

## 4.9 Scan Success — `scan-success`

- **File:** `apps/find/screens/Scan/ScanSuccess/index.tsx`
- **Status:** 🟡 Mixed
- **User intent:** Confirm scanned product and view details.
- **Entry points:** `upc-scanner` on success.
- **Components used:** `scanFigmaUi` partial.

### Navigation edges (out)
- `top-deals-detail`, `product-availability`, back to scan.

### Improvements
- FYNGO re-skin (orange hero, big success check, "View deal" + "Find in stores" CTAs).

---

## 4.10 Scan Error — `scan-error`

- **File:** `apps/find/screens/Scan/ScanError/index.tsx`
- **Status:** 🟡 Mixed
- **User intent:** Acknowledge a failed scan.
- **Entry points:** `upc-scanner` on error.
- **Components used:** `scanFigmaUi` partial.

### Improvements
- FYNGO re-skin.
- Add "Try again" + "Manual entry" CTAs.

---

## 4.11 Product Availability — `product-availability`

- **File:** `apps/find/screens/ProductAvailability/index.tsx`
- **Status:** ❌ Legacy green
- **User intent:** See which nearby stores stock a product.
- **Entry points:** ~~Top Deals Detail "Find in stores"~~ (recently removed), `scan-success` "Find in stores".
- **Components used:** Local `styles.ts`.

### State & data
- `searchService.byProductId` + `inventoryService.nearby({ productId, lat, lng })`.

### Improvements
- FYNGO re-skin.
- Show distance + price per store.
- Sort by price / distance / in-stock first.

---

## 4.12 Coffee Streak — `coffee-streak`

- **File:** `apps/find/screens/CoffeeStreak/index.tsx`
- **Status:** 🟡 Mixed
- **User intent:** Track the user's 7-day coffee streak for a free drink.
- **Entry points:** Notifications (streak reminder), Dashboard (if linked), Rewards (if linked).
- **Components used:** `coffeeStreakFigmaUi`, `coffeeStreakAdapter`, `coffeeStreakScreenAssets`.

### State & data
- `streakService.status` for current streak.
- `streakService.history` for past streaks.

### Improvements
- Confirm whether the screen uses real backend or `streakServiceMock` (per `CoffeeStreakDevPanel.tsx` import).

---

## 4.13 Scan Receipt (Streak) — `scan-receipt`

- **File:** `apps/find/screens/CoffeeStreak/ScanReceipt.tsx`
- **Status:** ❌ Legacy green (subagent confirmed; hardcoded green accents `#166534`, `#22C55E`, `#F0FDF4`, dark gradient header, lucide icons, custom `StyleSheet.create` for camera UI, processing overlay, success/error popups)
- **User intent:** Scan a coffee receipt to extend the streak.
- **Entry points:** `coffee-streak`, deep link from push.
- **Components used:** Local styles, `expo-camera` `CameraView`.
- **State & data:** `streakService.scanReceipt({ imageBase64, mimeType, ... })` → `ReceiptScanResult`.
- **Note:** The file uses `require('expo-clipboard')` lazily, which suggests a web-safety workaround. The Rewards-version receipt scan (`rewards-receipt-scan` → `ReceiptScanModal`) is FYNGO; this streak-version is a separate screen and not yet migrated.

### Improvements
- FYNGO re-skin of camera overlay (orange corner brackets, orange progress bar, FYNGO success illustration).
- Share the camera component with the Rewards receipt-scan flow where possible.
- Add a "Skip today" CTA that explains the streak will end if the user doesn't scan.

---

## 4.14 Coffee Streak Dev Panel — `coffee-streak-dev`

- **File:** `apps/find/screens/CoffeeStreak/CoffeeStreakDevPanel.tsx`
- **Status:** 🛠 Dev only
- **Improvements**
- Gate behind `__DEV__` and remove from production build.

---

# 5. Location flow

## 5.1 Location Select — `location-select`

- **File:** `apps/find/screens/Location/LocationSelectScreen/index.tsx`
- **Status:** ✅ FYNGO
- **User intent:** Choose a delivery / search location.
- **Entry points:** Home location pill, search empty state.
- **Components used:** Local + `figma/selectOnMapFigmaUi`.

### State & data
- `locationService.searchOnce(query)` for autocomplete.
- `locationService.getRecent()` + `addRecentLocation()` + `removeRecentLocation()`.
- Client-side GPS via `expo-location` + reverse geocode.

### Navigation edges (out)
- `map-location`, back to caller.

### Improvements
- Save "Home" and "Work" as pinned locations.
- Show last-used location at the top.

---

## 5.2 Map Location Picker — `map-location`

- **File:** `apps/find/screens/Location/MapLocationScreen/index.tsx`
- **Status:** ✅ FYNGO
- **User intent:** Pick a location on a map.
- **Entry points:** `location-select` "Pick on map".
- **Components used:** `figma/selectOnMapFigmaUi`, `figma/selectOnMapScreenAssets`.

### State & data
- Client-side reverse geocode.

### Improvements
- Search bar on the map to jump to a place.
- "Use current location" button.

---

## 5.3 View On Map (Stores) / Navigation — `navigation-screen`

- **File:** `apps/find/screens/Location/ViewOnMapScreen/index.tsx` (alias) / `NavigationScreen/index.tsx`
- **Status:** 🟡 Mixed
- **User intent:** View stores on a map; navigate to a chosen one.
- **Entry points:** "View on map" entry from deals hub / search.
- **Components used:** `figma/viewOnMapFigmaUi`, `viewOnMapMappers`.

### State & data
- `locationService.directions({ origin, dest })`.

### Improvements
- FYNGO re-skin of bottom sheet for store list.
- Add a "Search this area" CTA.

---

# 6. Rewards sub-flows

## 6.1 How Rewards Work — `rewards-how-it-works`

- **File:** `apps/find/screens/Rewards/RewardsHowItWorksScreen.tsx`
- **Status:** ✅ FYNGO orange (subagent confirmed; uses `REWARDS_SHARED_LAYOUT`, `REWARDS_ICONS`, `RewardsFlowHeader`, peach/orange gradient info cards, static Silver/Gold bullet lists)
- **User intent:** Learn the rewards program.
- **Entry points:** Rewards help icon.
- **State & data:** None (static `INFO_SECTIONS`, `SILVER_BULLETS`, `GOLD_BULLETS`).

---

## 6.2 Locked Tier — `rewards-locked-tier`

- **File:** `apps/find/screens/Rewards/RewardsLockedTierScreen.tsx`
- **Status:** ✅ FYNGO orange (subagent confirmed; uses `RewardsTierModalContent`, `REWARDS_SHARED_LAYOUT`)
- **User intent:** Show the user what's needed to unlock the next tier.
- **Entry points:** `rewards` tap on a locked tier.
- **State & data:** `taskCustomerService.getWallet()` for current state.
- **Navigation edges (out):** `rewards-receipt-scan` with `{ rewardsTier: 'bronze' }`.

---

## 6.3 Receipt Scan Flow — `rewards-receipt-scan`

- **File:** `apps/find/screens/Rewards/RewardsReceiptScanScreen.tsx`
- **Status:** ✅ FYNGO orange wrapper; the inner `ReceiptScanModal` (also FYNGO after the Phase 6 rework) handles the actual flow.
- **User intent:** Scan a receipt to earn cashback.
- **Entry points:** Rewards "Scan" CTA, task detail sheet, locked tier modal.
- **Components used:** `ReceiptScanFlow` (from `ReceiptScanModal.tsx`).
- **State & data:** `purchaseRewardsService.fromReceiptRewards({ imageBase64, mimeType, rewardsTier })` → returns `summary.cashbackCredited`.

### Improvements
- Verify the inner modal chrome matches the latest Figma frame; older `ScanReceipt.tsx` (Coffee Streak) is still green and should be re-skinned for consistency.

---

## 6.4 Digital Receipts — `digital-receipts`

- **File:** `apps/find/screens/DigitalReceipts/index.tsx`
- **Status:** ✅ FYNGO orange (subagent confirmed; uses `DigitalReceiptsFigma`)
- **User intent:** Browse scanned receipts.
- **Entry points:** Rewards "Saved receipts" row.
- **Components used:** `DigitalReceiptsFigma`.
- **State & data:** `purchaseRewardsService.listDigitalReceipts()`, `taskCustomerService.getWallet()` for tier context, `session` for role check.

### Navigation edges (out)
- `receipt-details` with `{ receiptId }`.

### Improvements
- Add search + filter by date / store.

---

## 6.5 Receipt Details — `receipt-details`

- **File:** `apps/find/screens/DigitalReceipts/ReceiptDetailsScreen.tsx`
- **Status:** ✅ FYNGO orange (subagent confirmed; uses `RewardsFlowHeader`, `ReceiptDetailsSuccessBlock`, `ReceiptDetailsPaymentCard`, `ReceiptDetailsStoreCard`, `ReceiptDetailsSectionHeader`, `ReceiptDetailsLineItemCard`, `ReceiptDetailsSummaryCard`, `ReceiptDetailsActions`)
- **User intent:** View a single receipt with line items.
- **Entry points:** `digital-receipts` tap.
- **Components used:** `receiptDetailsFigmaUi`, `receiptDetailsScreenAssets`, `receiptShareUtils`.
- **State & data:** `purchaseRewardsService.getCustomerReceipt(receiptId)`, plus `downloadReceiptPdf`, `shareReceiptDetail`, `reportReceiptIssue` from `receiptShareUtils`.

### Improvements
- Add a "Share" CTA (uses `receiptShareUtils`).
- Add a "Report an issue with this receipt" action.

---

# 7. Profile sub-screens

## 7.1 Notifications — `alerts`

- **File:** `apps/find/screens/Notifications/index.tsx`
- **Status:** ✅ FYNGO (Phase 10)
- **User intent:** View alerts.
- **Entry points:** Home bell icon, deep link from push.
- **Components used:** `notificationsFigmaUi`, `notificationsScreenAssets`.

### State & data
- `notificationService.find()` + `markAsRead(id)`.
- `DeviceEventEmitter.emit('notification_updated')` updates badge counts elsewhere.

### Navigation edges (out)
- `coffee-streak` (streak reminder type), and other deep links per `data.screen`.

### Improvements
- Group by day.
- Swipe to delete.

---

## 7.2 Help Center — `HelpCenter`

- **File:** `apps/find/screens/HelpCenter/index.tsx`
- **Status:** ✅ FYNGO (Phase 11)
- **User intent:** Read FAQ.
- **Entry points:** Profile → Help Center.
- **Components used:** `ProfileInfoDocumentScreen` (reused shell).

### State & data
- ⚪ Static content (markdown / JSX).

### Improvements
- Move FAQ content to a CMS.
- Add search within FAQ.

---

## 7.3 Contact Support — `ContactSupport`

- **File:** `apps/find/screens/ContactSupport/index.tsx`
- **Status:** ✅ FYNGO (Phase 11)
- **User intent:** Open a support ticket.
- **Entry points:** Profile → Contact.

### State & data
- Currently static; should POST to `supportService.createTicket` (verify).

### Improvements
- Add form with subject + body + file attachment.

---

## 7.4 Terms & Conditions — `TermsAndConditions`

- **File:** `apps/find/screens/TermsAndConditions/index.tsx`
- **Status:** ✅ FYNGO
- **State & data:** ⚪ Static.

---

## 7.5 Privacy Policy — `PrivacyPolicy`

- **File:** `apps/find/screens/PrivacyPolicy/index.tsx`
- **Status:** ✅ FYNGO
- **State & data:** ⚪ Static.

---

## 7.6 Referral (Invite & Earn) — `referral`

- **File:** `apps/find/screens/Referral/index.tsx`
- **Status:** ✅ FYNGO (Phase 12)
- **User intent:** Invite friends and earn rewards.
- **Entry points:** Profile quick action.
- **Components used:** `referralFigmaUi`, `referralScreenAssets`, `expo-clipboard`.

### State & data
- `referralService.getStats()` (pending, completed, earnings).
- `referralService.getMyReferrals({ page })`.
- `referralService.canClaim()` + `claim()`.

### Navigation edges (out)
- `ReferralHistory`.

### Improvements
- Add a "Share to WhatsApp" deep link.
- Personalize the invite message with the user's name.

---

## 7.7 Referral History — `ReferralHistory`

- **File:** `apps/find/screens/ReferralHistory/index.tsx`
- **Status:** ✅ FYNGO (Phase 12)
- **User intent:** See who I referred and their status.
- **Entry points:** `referral` "See all".

### State & data
- `referralService.getMyReferrals({ page, limit })`.

### Improvements
- Filter by status.
- Show date / reward earned per referral.

---

# 8. Wallet

## 8.1 Wallet — `wallet`

- **File:** `apps/find/screens/Wallet/index.tsx`
- **Status:** ✅ FYNGO (Phase 9)
- **User intent:** View balance, transactions, PayPal status.
- **Entry points:** Profile quick action, Home coin badge.
- **Components used:** `myWalletFigmaUi`, `myWalletScreenAssets`.

### State & data
- `walletService.getBalance()` (returns cashback + limits + PayPal).
- `walletService.getTransactions({ page })`.
- `walletService.linkPayPalEmail({ email })`, `disconnectPayPal()`, `getPayPalStatus()`.

### Navigation edges (out)
- `Withdraw`, `WithdrawHistory`.

### Improvements
- Show earning chart over the last 30 days.
- Add a "Pending cashback" section.

---

## 8.2 Withdraw — `Withdraw`

- **File:** `apps/find/screens/Withdraw/index.tsx`
- **Status:** ✅ FYNGO (Phase 9)
- **User intent:** Withdraw cashback to PayPal.
- **Entry points:** Wallet "Withdraw" CTA.
- **Components used:** `withdrawFigmaUi`, `withdrawScreenAssets`, `withdrawModalFigmaUi`, `withdrawModalAssets`.

### State & data
- `walletService.getBalance()` (for limits).
- `walletService.requestWithdrawal({ amount })`.

### Improvements
- Show fee breakdown before submit.
- Add 2FA challenge for high amounts.

---

## 8.3 Withdraw History — `WithdrawHistory`

- **File:** `apps/find/screens/WithdrawHistory/index.tsx`
- **Status:** ✅ FYNGO (Phase 9)
- **User intent:** See past withdrawals.
- **Entry points:** Wallet "History".
- **Components used:** `withdrawHistoryFigmaUi`, `withdrawHistoryScreenAssets`.

### State & data
- `walletService.getWithdrawals({ page })`.

---

# 9. Dead / demo screens

## 9.1 Sync — `apps/find/screens/Sync/index.tsx`

- **Status:** 🛠 Demo only
- **Not routed in `App.tsx`.**
- Simulates an offline-sync screen with local `Animated` pulses; no real offline cache.
- **Recommendation:** Delete the entire `Sync/` directory.

## 9.2 StattionProfile — `apps/find/screens/StattionProfile/index.tsx`

- **Status:** 🛠 Old station profile (typo: "Stattion").
- **Not routed in `App.tsx`.** The routed version is `screens/StoreDetail/index.tsx` (`station-profile` route).
- **Recommendation:** Delete the entire `StattionProfile/` directory (typo name confirms it's a relic).

---

# 10. Component library (FYNGO reusable)

| Component | File | Purpose |
|-----------|------|---------|
| `FyngoEmptyState` | `components/common/FyngoEmptyState.tsx` | Mascot + title + subtitle + CTA. Used on Search, Favorites, Notifications. |
| `FyngoScreenHeader` | `components/common/FyngoScreenHeader.tsx` | Back + title + subtitle in FYNGO orange gradient. |
| `ProductCardShadowShell` | `components/common/ProductCardShadowShell.tsx` | The rounded card with shadow used by every product card. |
| `FyngoSearchBar` | `components/search/FyngoSearchBar.tsx` | Search input with icon + clear. |
| `SearchSectionTitle` | `components/search/SearchSectionTitle.tsx` | Section header for search. |
| `ProductCard`, `ProductCardCarousel` | `components/product/*` | Carousel + card. |
| `ShopProductCard`, `shopProductCardGrid` | `components/product/*` | Grid product card for store detail. |
| `TrendingProductCard` | `components/trending-product/TrendingProductCard.tsx` | Trending card on search. |
| `FyngoProductScanner` | `components/scan/FyngoProductScanner.tsx` | Camera + barcode. |
| `FyngoScanReceiptBanner` | `components/scan-receipt-banner/FyngoScanReceiptBanner.tsx` | Orange "Scan receipt" card on Rewards. |
| `RewardsSkeleton`, `ProfileSkeleton`, `FyngoShimmer` | `components/skeleton/*` | Skeletons + shimmer effect. |
| `Toast`, `CustomAlert`, `ErrorBoundary` | `components/*` | Standard feedback components. |
| `FyngoFontGate` | `components/FigmaFontGate.tsx` | Blocks render until General Sans is loaded. |
| `FyngoBottomTabBar` | `components/navigation/FyngoBottomTabBar.tsx` | Bottom tab bar with center scan button. |
| `ProductDetailBadges`, `ProductDetailPointsProgress`, `ProductDetailRedemptionInfo`, `ProductDetailChallengeCard`, `ProductDetailSection`, `ProductDetailHeroHeader` | `components/product-detail/*` | Reusable product detail system. |
| `Header` | `components/Header/index.tsx` | Legacy green header — should be removed once all consumers are FYNGO. |

---

# 11. Theme & utility usage

Every screen should:

- Use `useFigmaScale(LAYOUT.frameWidth)` to get the `u()` scaling function.
- Use `FIGMA_FONT.*` and `FIGMA_TYPOGRAPHY.*` for typography.
- Use `FIGMA_COLORS.*` for colors.
- Use `FIGMA_SHADOWS.*` for shadows.
- Render `ProductCardShadowShell` for any product card.
- Use `FyngoEmptyState` for any empty state.
- Use `FyngoScreenHeader` for any non-tab screen with a back button.

If a screen violates this, flag it in the audit and fix during the migration.

---

# 12. File map (per screen, with line counts)

For the full file map, see `FYNGO_DOCS_INDEX.md` §8. The single most useful navigation aid:

```
apps/find/
├── App.tsx                                  # Root entry, navigation, splash, global error handler
├── AppTabs.tsx                              # Bottom tabs
├── components/                              # Shared components
├── hooks/                                   # useFigmaScale, useFigmaFonts
├── screens/                                 # All screens (one folder per feature)
├── services/                                # All API wrappers (one file per resource)
├── theme/                                   # FIGMA_COLORS, FIGMA_FONT, FIGMA_TYPOGRAPHY
├── utils/                                   # logger, apiErrorMessage, googleAuth
└── docs/                                    # All documentation
```

---

# 13. Improvement backlog (sorted by impact)

1. **Delete dead code** (Sync, StattionProfile).
2. **Migrate remaining 11 legacy-green screens** (see `FYNGO_DOCS_INDEX.md` §5).
3. **Consolidate TopDealsDetail route names** (`ProductDetails` + `product-details` + `top-deals-detail` → one).
4. **Introduce `react-query`** to replace ad-hoc `useEffect`+`setState` data fetching.
5. **Add Sentry** for crash reporting.
6. **Add an analytics SDK** (e.g. PostHog / Segment / Firebase) — currently zero.
7. **Localize** all user-facing strings (i18next).
8. **Add accessibility labels** to every interactive element on legacy screens.
9. **Add an in-app review prompt** (iOS SKStoreReviewController, Android In-App Review API).
10. **Audit `__DEV__` gates** for production build (Coffee Streak Dev Panel, network log throttling).
11. **Tighten the `EXPO_PUBLIC_*` env vars** — confirm no secret is bundled.
12. **Add a CI guard** that fails the build on any legacy color literal in `apps/find/screens`.
