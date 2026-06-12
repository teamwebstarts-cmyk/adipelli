# FYNGO — Testing & QA Matrix

**Project:** Find App (React Native / Expo) — customer mobile app
**Last updated:** 2026-06-12
**Purpose:** Manual + automated test matrix for the FYNGO UI migration. Use this for regression testing on a real device before each release, and as a checklist when wiring new screens.

> **Companion docs:**
> - `FYNGO_DOCS_INDEX.md`
> - `FYNGO_SCREENS_FRONTEND.md`
> - `FYNGO_BACKEND_INTEGRATION.md`
> - `FYNGO_SECURITY_PRODUCTION.md`

---

## 1. Test tiers

| Tier | Where | When |
|------|-------|------|
| **Static** | TypeScript (`pnpm tsc --noEmit`) | Pre-commit + CI |
| **Unit / component** | Jest + `@testing-library/react-native` | Pre-commit + CI |
| **E2E mobile** | (None today — recommend Detox or Maestro) | Nightly |
| **Manual smoke** | On real device + dev build | Every release |
| **Visual regression** | (None today — recommend Percy / Storybook + Chromatic) | Weekly |

Current coverage:
- `__tests__/CoffeeStreak.ui.test.tsx` — only test file.
- `pnpm tsc --noEmit` — passes (per audit doc).

---

## 2. Pre-flight checklist (before any release)

- [ ] `pnpm install --frozen-lockfile`
- [ ] `pnpm audit` — no high or critical CVEs
- [ ] `pnpm tsc --noEmit` — no errors
- [ ] `pnpm test` — all tests pass
- [ ] `pnpm --filter find lint` — no errors
- [ ] `pnpm --filter find build` — production build succeeds
- [ ] Smoke pass on iOS (TestFlight build)
- [ ] Smoke pass on Android (internal testing build)
- [ ] No legacy green color literals in `apps/find/screens/**` (CI guard)
- [ ] No unguarded `console.log` in production (CI guard)
- [ ] No `.env` secrets committed

---

## 3. Manual smoke — full app on real device

Run on **both** iOS and Android. Use a development build (not Expo Go) so native modules (camera, secure store, push, location) work.

### 3.1 Cold start

- [ ] App launches within 3 s on a warm device
- [ ] Splash → font gate → home or onboarding
- [ ] First launch → Onboarding 3 slides
- [ ] "Get Started" persists `hasSeenOnboarding` and routes to `sign-in`
- [ ] Subsequent launch → sign-in (or AppTabs if session active)
- [ ] Network-down → global toast appears within 8 s; no crash

### 3.2 Sign in — local

- [ ] Empty form → CTA disabled
- [ ] Invalid email format → red text below input (currently relies on backend)
- [ ] Wrong password → toast
- [ ] Correct credentials → "Welcome" modal → AppTabs
- [ ] Session conflict (sign in on a second device) → `CustomAlert` with "Use other device" / "Continue here"
- [ ] "Continue here" → force = true → other device's session invalidated
- [ ] Forgot password link → `forget-password`
- [ ] Sign up link → `sign-up`
- [ ] Google button → OS OAuth sheet → backend confirms → AppTabs
- [ ] Keyboard pushes fields above it
- [ ] Safe area top + bottom respected

### 3.3 Sign up

- [ ] All 5 form fields validate client-side (email format, phone format, password ≥ 8 chars, password match)
- [ ] "Send code" → inline OTP step appears
- [ ] Wrong OTP → red text
- [ ] Correct OTP → backend creates user → auto-login → AppTabs
- [ ] "Already have an account" → `sign-in`

### 3.4 Forgot password

- [ ] Email input → "Send code" → toast → `verify-otp`
- [ ] 6 boxes, auto-advance, paste support
- [ ] Wrong code → red text
- [ ] Resend throttled (30 s on client + 60 s on server)
- [ ] "Save password" → backend reset → `password-changed-success` → `sign-in`

### 3.5 Onboarding (post sign-in)

- [ ] AgeVerification → Date picker (or numeric input)
- [ ] Under 18 → blocked
- [ ] InterestSelection → multi-select chips
- [ ] Submit → `user.onboardingCompleted = true` → `AppTabs`

### 3.6 Home / Dashboard

- [ ] Loads `/home/feed` and renders all sections
- [ ] Skeleton shown for ≥ 300 ms
- [ ] Pull-to-refresh re-fetches
- [ ] Tap location pill → `location-select`
- [ ] Tap coin badge → `wallet`
- [ ] Tap bell → `alerts` with badge count
- [ ] Tap search bar → `search-screen`
- [ ] "Shop by Categories" — horizontal scroll, tap a chip → stores filter by `categoryId`
- [ ] "Top Deals" — horizontal carousel, tap a card → `top-deals-detail`
- [ ] "Top Deals" heart → optimistic update → `favoriteService.toggleProduct` → rollback on error
- [ ] "Stores near you" — vertical list, tap a card → `station-profile`
- [ ] Store filter chip row — tap → stores re-filter
- [ ] Empty `feed.categories` → empty state (not bare screen)
- [ ] Empty `feed.topDeals` → section hidden
- [ ] Empty `feed.stores` → empty state

### 3.7 Location

- [ ] Location Select — autocomplete list appears within 500 ms
- [ ] Recent locations list (from backend)
- [ ] Add a recent location → appears in list
- [ ] Remove a recent location → disappears
- [ ] "Pick on map" → `map-location` with current location pin
- [ ] Drag pin → reverse geocode updates address
- [ ] Confirm → set as current location
- [ ] GPS permission denied → fallback to manual address entry

### 3.8 Search

- [ ] Type 3+ chars → suggest list within 300 ms
- [ ] Tap a store → `station-profile`
- [ ] Tap a product → `top-deals-detail`
- [ ] Recent searches persisted (if implemented)
- [ ] Popular stores + trending products sections visible

### 3.9 Top Deals List

- [ ] Grid renders up to 24 deals
- [ ] Tap a card → `top-deals-detail`
- [ ] Heart toggles favorite
- [ ] Back arrow → returns to source screen with scroll position

### 3.10 Top Deals Detail

- [ ] Hero image loads (or fallback first-letter avatar)
- [ ] Back / share buttons work
- [ ] Discount + spend badges render
- [ ] Title and category render
- [ ] **Gold coin + points + progress bar always visible** (post-refactor)
- [ ] **Reduction challenge gradient banner always visible** (post-refactor)
- [ ] Includes / Excludes / Conditions sections render
- [ ] ~~Find in stores button~~ removed
- [ ] Heart toggles favorite
- [ ] Scroll is smooth on long content

### 3.11 Store / Station Profile

- [ ] Hero, address, rating render
- [ ] Top products carousel
- [ ] Gas prices row
- [ ] Reviews preview → tap → `ratings-reviews`
- [ ] Directions → `route-navigation` with current location
- [ ] Hours → `openingHours` modal
- [ ] Write review → modal → submit → appears in list (via `storeReviewEvents`)
- [ ] Tap a product → `top-deals-detail`
- [ ] Pull-to-refresh re-fetches

### 3.12 Favorites

- [ ] Stores tab populated
- [ ] Products tab populated
- [ ] Tap store → `station-profile`
- [ ] Tap product → `top-deals-detail`
- [ ] Heart toggles → optimistic update + rollback
- [ ] Empty state (mascot) when no favorites

### 3.13 Scan

- [ ] Tap center tab → `upc-scanner`
- [ ] Camera permission requested
- [ ] Scan a real barcode → resolves to product → `scan-success`
- [ ] Scan a non-product barcode → `scan-error`
- [ ] Gallery picker → image → product
- [ ] "Find in stores" → `product-availability` (FYNGO restyle pending)

### 3.14 Coffee Streak

- [ ] Streak status (current + best)
- [ ] History list
- [ ] "Scan receipt" → `scan-receipt` → backend updates streak
- [ ] Dev panel (if `__DEV__`) accessible only in dev build

### 3.15 Rewards (Play tab)

- [ ] Coin badge shows live wallet cashback (or `cashback * 100`)
- [ ] Help icon → `rewards-how-it-works`
- [ ] "Scan receipt" banner → `rewards-receipt-scan`
- [ ] Tier journey card with progress bar
- [ ] "Saved receipts" → `digital-receipts` (FYNGO restyle pending)
- [ ] "Offers & tasks" list — real data from `taskCustomerService.listAllAvailable`
- [ ] Tap a task → detail sheet with progress, expiresAt, "Scan receipt" CTA
- [ ] Tap a locked tier → `RewardsTierDetailSheet` (FYNGO pending)
- [ ] Pull-to-refresh re-fetches wallet + tasks
- [ ] Empty tasks → empty state (not bare screen)

### 3.16 Profile (Settings)

- [ ] Header, profile card with live name + email
- [ ] Pull-to-refresh updates user
- [ ] Favorites → `favorites`
- [ ] Wallet → `wallet`
- [ ] Invite & Earn → `referral`
- [ ] Terms → `TermsAndConditions`
- [ ] Privacy → `PrivacyPolicy`
- [ ] Help Center → `HelpCenter`
- [ ] Contact Support → `ContactSupport`
- [ ] Rate Us → "Rate on App Store" deep link (or in-app review if implemented)
- [ ] Delete Account → OTP → confirm → backend deletes → `Onboarding`
- [ ] Log Out → push unregister → `sign-in`
- [ ] Update email (FYNGO sheet pending) → OTP → `userService.updateEmail`
- [ ] Update password (FYNGO sheet pending) → `userService.updatePassword`

### 3.17 Notifications

- [ ] List renders
- [ ] Tap a notification → `markAsRead` + navigate to deep-link target
- [ ] "streak_reminder" → `coffee-streak`
- [ ] Unread dot on unread items
- [ ] Empty state when no notifications

### 3.18 Wallet

- [ ] Balance (cashback + pending)
- [ ] PayPal status (Ready / Not linked)
- [ ] Link PayPal → input email → modal
- [ ] Disconnect PayPal
- [ ] Recent transactions list
- [ ] Limits card (daily progress)
- [ ] "Withdraw" → `Withdraw`
- [ ] "History" → `WithdrawHistory`

### 3.19 Withdraw

- [ ] Available balance shown
- [ ] Amount input → min/max validation
- [ ] Verify modal → "Confirm" → `walletService.requestWithdrawal` → success modal
- [ ] "View history" → `WithdrawHistory`

### 3.20 Withdraw History

- [ ] List of past withdrawals
- [ ] Status (pending / completed / failed)

### 3.21 Referral

- [ ] Stats card (pending / completed / earnings)
- [ ] Referral code with copy button
- [ ] Invite link with share button
- [ ] "See all" → `ReferralHistory`

### 3.22 Referral History

- [ ] List of referred users
- [ ] Status (pending / completed)
- [ ] Reward earned

---

## 4. Network / API behavior

### 4.1 Offline

- [ ] Airplane mode on launch → global toast within 8 s
- [ ] Each screen shows skeleton / loader
- [ ] Pull-to-refresh fails → friendly toast
- [ ] No crashes on any screen

### 4.2 401

- [ ] Manually expire token (in dev) → next request → 401 → reset to `sign-in`
- [ ] No infinite loop
- [ ] No data loss (form state preserved where possible)

### 4.3 5xx

- [ ] 500 → global toast with backend message
- [ ] No crash
- [ ] User can retry

### 4.4 Slow network (throttle to 3G)

- [ ] Each screen still shows skeleton
- [ ] No "ghost" UI (where data is null)
- [ ] CTA buttons disabled during in-flight calls

---

## 5. Push notifications

- [ ] Cold launch via tap → navigate to deep-link target
- [ ] Background tap → navigate to deep-link target
- [ ] Foreground → in-app banner → tap → deep-link target
- [ ] `data.screen` validation rejects unknown screens (after S-24)
- [ ] Token refreshed after sign-in
- [ ] Token removed on sign-out

---

## 6. Device-level

### 6.1 iOS

- [ ] iPhone SE (small screen) — all screens render without overflow
- [ ] iPhone 14 Pro Max (large screen) — all screens centered with FYNGO max width
- [ ] iPad (tablet) — not officially supported but should not crash
- [ ] Dynamic Island safe area respected
- [ ] Landscape — not officially supported; verify no crash
- [ ] Face ID for app re-entry (n/a)

### 6.2 Android

- [ ] Smallest supported SDK (verify in `app.json` `android.minSdkVersion`)
- [ ] Notification bar translucent + transparent
- [ ] Back button closes modals / navigates back
- [ ] Hardware back button on Scan exits to home tab

---

## 7. Accessibility (a11y)

- [ ] VoiceOver / TalkBack reads every interactive element
- [ ] Tap target ≥ 44×44
- [ ] Tab order logical on each form
- [ ] Color contrast ≥ 4.5:1 for body text
- [ ] No "image of text" that could be plain text
- [ ] Dynamic Type → no clipping at 200% scale (currently a risk)

---

## 8. Internationalization (i18n)

- [ ] Spanish (es) — every user-facing string translated (when i18n is added)
- [ ] RTL — layouts mirror correctly (when supported)
- [ ] Currency formatting — `$X.XX` for USD; `€X,XX` for EUR (when added)

---

## 9. Performance

- [ ] Home feed loads in < 2 s on a warm cache
- [ ] Pull-to-refresh in < 1 s on warm cache
- [ ] No `VirtualizedLists should never be nested inside plain ScrollViews` warnings
- [ ] No `Image` without `resizeMode`
- [ ] No `console.log` spam in production
- [ ] APK size < 50 MB
- [ ] iOS IPA size < 80 MB

---

## 10. Regression — green color literal CI guard

The single most effective regression guard is a CI step that fails the build if any legacy color literal appears in `apps/find/screens/`:

```bash
# !/bin/bash
# scripts/check-no-legacy-colors.sh
LEGACY=(
  '#166534'  # green-800
  '#14532d'  # green-900
  '#ec4899'  # pink-500
  '#db2777'  # pink-600
  '#10b981'  # emerald-500
  '#059669'  # emerald-600
  '#f8fafc'  # slate-50 (used as old background)
  '#dcfce7'  # green-100
  '#f0fdf4'  # green-50
)
for color in "${LEGACY[@]}"; do
  if grep -ri "$color" apps/find/screens apps/find/components 2>/dev/null; then
    echo "Legacy color $color found. Migrate to FYNGO palette."
    exit 1
  fi
done
```

---

## 11. Automated test additions (priority)

| Test | What it covers | Effort |
|------|----------------|--------|
| `TopDealsDetail.test.tsx` | Mapper defaults, challenge card always visible, progress bar always visible, find-in-stores button removed | 1 day |
| `Rewards.test.tsx` | `mergeRewards*` removed, only API data shown | 0.5 day |
| `HomeCategoryChip.test.tsx` | Image gap, font size, no ellipsis, overflow allowed | 0.5 day |
| `apiConfig.test.ts` | 401 clears session + invalidates, network error throttles toast | 1 day |
| `productDetailMappers.test.ts` | `mapDealRouteToProductDetail` defaults | 0.5 day |
| `e2e/signin.spec.ts` (Detox / Maestro) | Full sign-in + onboarding flow | 1 day |
| `e2e/scan.spec.ts` (Detox / Maestro) | Scan → success → find in stores | 1 day |

---

## 12. Known flaky areas

- **Splash + font gate** — `useFigmaFonts` may take 1–2 s to load. `FigmaFontGate` blocks render; verify the splash is not blank for too long.
- **`Favorites` products tab** — image cache invalidation on toggle.
- **`useFocusEffect` + initial load** — `AppTabs` mounts each tab; `useFocusEffect` may fire before mount. Verify the "loading" state holds until first fetch.
- **Google OAuth** on cold launch — first call may take 3–5 s.
- **Camera on Android emulator** — no real camera; manual testing required.

---

## 13. Bug-class checklist (regression-prone)

When reviewing PRs, look for these patterns:

- [ ] Untyped `useState<any>`
- [ ] `console.log` left in production
- [ ] `EXPO_PUBLIC_*` env var added without `if (__DEV__)` guard
- [ ] Inline style with raw `428` or `926` (should use `u()`)
- [ ] Raw color hex instead of `FIGMA_COLORS.*`
- [ ] Raw font family instead of `FIGMA_FONT.*`
- [ ] New service without auth / without /api/v1/ path
- [ ] New `useEffect` data fetch without cleanup / cancel
- [ ] `setTimeout` / `setInterval` without clear on unmount
- [ ] New `Pressable` without `accessibilityLabel`
- [ ] New `FlatList` without `keyExtractor`
- [ ] Mock data left in `__DEV__` paths that may run in production
- [ ] Migration from `AsyncStorage` to `expo-secure-store` incomplete (some keys left in plain storage)

---

## 14. Release checklist

- [ ] All items in §2 pass
- [ ] All items in §3 (manual smoke) pass on iOS + Android
- [ ] Backend smoke (smoke-test the API the app calls) passes
- [ ] Crash-free sessions ≥ 99% over the last 7 days
- [ ] No P0 / P1 bugs open in the issue tracker
- [ ] Changelog updated
- [ ] Privacy Policy + Terms reflect new features
- [ ] App Store screenshots updated
- [ ] Release notes drafted
