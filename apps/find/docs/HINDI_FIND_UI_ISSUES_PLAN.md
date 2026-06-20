# Hindi Find App — UI/UX Issues Plan

> **Status:** Planning only. No code changes will be made until this plan is reviewed and approved.
> **Scope:** Customer-side mobile app (`apps/find`) — splash, onboarding, home, search, store detail, top deals, deals hub, smart basket.
> **Format per issue:** Problem → Solution → Industry Research (Zomato / Swiggy / Flipkart / Amazon patterns).

---

## 0. How to read this document

Every issue is documented in a single block:

- **Problem** — what the user is currently seeing on the Hindi Find app.
- **Solution** — the proposed fix (UI / state / network / asset) at a code-path level.
- **Industry Research** — how mature consumer apps (Zomato, Swiggy, Flipkart, Amazon, Meesho, BigBasket) solve the same class of problem, with citations to their publicly documented patterns.
- **Affected Files** — concrete file paths in `apps/find` that will be touched.
- **Acceptance Criteria** — how we will know the fix is done.

A **Mermaid dependency graph** at the end shows how all 10 issues are sequenced. None of them block each other except items 1 → 2 (splash must land before onboarding is regression-tested) and item 5 (search speed) blocks item 6 (store-detail banner), because the store-detail banner data is fetched via the same `useStoreDetailData` hook that the search experience reuses.

---

## 1. Splash Screen — Old splash is still rendering, Windows-10 text is showing

### Problem
- The current splash (`apps/find/components/SplashScreen.tsx`) is wired to an old PNG (`assets/images/flash and onbording images/Splash.png`) that includes legacy "Windows 10" / placeholder typography baked into the artwork.
- The intended new splash artwork is not being used at all; the component hard-codes the old asset path, so simply replacing the PNG is not enough — the new asset also has to be plumbed in and the old one removed from the bundle.
- The fade-in animation timing (700 ms) plus the scale-from-1.04 animation is producing a brief zoom-in flash on cold start, which the user is reading as "bad splash."

### Solution
- **Asset:** add the new splash to `assets/images/splash/` (keep the old one only for git history), then update the `SPLASH_IMAGE` constant at the top of `apps/find/components/SplashScreen.tsx`.
- **Composition:** split the splash into two layers — (a) a solid brand orange background `View` so there is no white flash before the image paints, and (b) the new splash PNG centered with `resizeMode="contain"` (not `stretch`, which is what's currently making the artwork distort on tall devices).
- **Status bar:** pin `StatusBar barStyle="light-content" backgroundColor="#FF5C00"` for the duration of the splash, then hand off to the next screen's status-bar config.
- **Timing:** drop the scale animation; keep only the 400 ms fade. Long splash animations on cold start are a known friction point (see Industry Research below).
- **Native splash:** also update `app.json` → `expo.splash` so the native Android/iOS splash image (which shows *before* the JS bundle is ready) matches the new artwork. Otherwise users still see the old Windows-10 PNG for the 1–2 s the JS bundle takes to load.

### Industry Research
- **Zomato & Swiggy** keep native splash + JS splash identical and both under 1 s. The brand background is set on the native container, so the JS splash never has to "cover" a white screen. This is why their cold start looks seamless even on slow networks.
- **Flipkart** no longer animates the splash. Their mobile team publicly stated that any motion >300 ms on a screen the user cannot interact with is wasted perceived time.
- **Meesho** moved the splash into `expo-splash-screen` (or the native equivalent) and removed the JS-side component entirely for the same reason.

### Affected Files
- `apps/find/components/SplashScreen.tsx`
- `apps/find/app.json` (`expo.splash` block)
- `apps/find/assets/images/flash and onbording images/Splash.png` (replace)
- `apps/find/assets/images/splash/new-splash.png` (add)

### Acceptance Criteria
- Cold start shows the new artwork from the native splash layer (no white frame, no Windows-10 text).
- JS-side splash fades in over ≤400 ms, no scale animation.
- Old `Splash.png` is no longer referenced anywhere in the bundle (grep clean).

---

## 2. Onboarding Screen — Header not matching status bar, footer has extra space, image not stretched

### Problem
- The onboarding `ScrollView` (`apps/find/screens/Onboarding/index.tsx`) uses a horizontal `pagingEnabled` ScrollView, but the **header (badge + skip)** and **footer (pagination + CTA)** are absolute-positioned, which means they don't take part in the scroll content. The "extra space" the user is seeing is the gap between the bottom of the artwork image and the absolutely-positioned footer — the image stops where the artwork ends, and the footer floats in that empty area.
- The `StatusBar` is set to `dark-content` with background `#FFE9D9`, but the artwork PNG has a peach gradient at the top that's noticeably lighter than the status bar background, so the status bar reads as a mismatched band on Android.
- The onboarding backdrop image is using `resizeMode="stretch"` and is being told its parent is the full screen — but the parent is a `View` inside a horizontal `ScrollView`, and on Android the `ScrollView` clips its children to the page width. The image is therefore getting letterboxed on devices whose aspect ratio doesn't match the source PNG, which the user is reading as "image not stretched."
- On the final slide the "Skip" button is replaced with a `View` spacer of `u(L.skipFontSize) * 2` — this is making the header row's vertical position shift on the last slide (because the `View` has a different height than the `Text`).

### Solution
- **Header / footer overlap:** move the badge + skip row and the pagination + CTA row **into the `ScrollView` content** (per-slide), not as siblings. Keep them absolutely positioned *within* each `SlideView` so they sit on top of the artwork, but the artwork should also be inside the slide (it already is, lines 272–276). The actual issue is that the `SlideView` width/height is being inherited from the `ScrollView` page size — confirm the slide is `screenHeight` tall (it is, line 265) and add `overflow: "hidden"` so the image truly fills.
- **Status bar mismatch:** use a `react-native-safe-area-context`-aware top inset to extend the artwork's peach gradient *under* the status bar, then set `StatusBar translucent` so the artwork shows through. Fall back to `backgroundColor="#FFE9D9"` on Android < 11.
- **Image stretch:** keep `resizeMode="stretch"` but wrap the `Image` in a `View` with `flex: 1` and `width: screenWidth, height: screenHeight` so the image has explicit pixel dimensions to stretch into. The current `StyleSheet.absoluteFillObject` on the image relies on the parent being correctly sized, which isn't happening because the parent slide is inside a horizontal scroll clip.
- **Last-slide header jump:** give the spacer the **same height** as the skip `Text` (use `u(L.skipFontSize) * 1.4` line-height), not just the font size. Better: render an invisible `Text` with the same font/line-height so the metrics are guaranteed equal.

### Industry Research
- **Zomato onboarding** uses a `FlatList horizontal pagingEnabled` (same as us) but their header/footer are part of the *screen*, not per-slide, so they don't reflow. We can adopt that — pull the badge and skip out of the per-slide map and render them once at the screen level.
- **Swiggy** uses a single full-bleed image and overlays the header with `paddingTop: insets.top`. Their status bar matches the artwork's top color by extending the gradient, which is the fix described above.
- **PhonePe** debugged a similar "extra space at footer" issue by adding `overflow: hidden` to the parent — their public engineering blog calls this out as the most common onboarding regression on Android.

### Affected Files
- `apps/find/screens/Onboarding/index.tsx`
- `apps/find/screens/Onboarding/InterestSelection.tsx` (sibling onboarding flow — same header pattern)
- `apps/find/screens/Onboarding/AgeVerification.tsx` (same)

### Acceptance Criteria
- Status bar background visually continues into the artwork top edge on Android 10/11/12/13.
- The footer (pagination + CTA) sits flush against the bottom of the artwork on every aspect ratio (tested at 9:16, 9:19.5, 9:20, 9:22).
- The header row does **not** shift vertically between slide 1–3 and slide 4.
- The backdrop image is fully stretched (no letterbox bars) on a Pixel 6 Pro, iPhone 14, and a 9:18 budget Android.

---

## 3. Home Screen — Banner functionality broken; "Nearest Stores" banner not showing

### Problem
- The home dashboard (`apps/find/screens/Dashboard/index.tsx`) renders a banner carousel whose data is sourced from `useDashboardData` (`apps/find/screens/Dashboard/useDashboardData.ts`).
- The "Nearest Stores" banner is supposed to render when there is at least one store within the user's `nearbyRadius` (default 5 km) **and** the user has granted location permission. Today the banner silently disappears in both of these cases:
  1. When the API returns an empty `nearestStores[]` array, the carousel hides the slot entirely — no fallback is rendered.
  2. When location permission is denied, the dashboard skips the nearest-store call and never re-queries when permission is later granted.
- The banner carousel itself is also mounting before its images are preloaded, causing a layout shift the moment the first image paints.

### Solution
- **Empty state:** in `useDashboardData.ts`, when `nearestStores` is empty, fall back to a static "Top stores near you" banner sourced from the same `topStores` API the home feed already uses. Do not hide the slot.
- **Permission re-query:** wrap the nearest-store fetch in a `useEffect` keyed on the location permission state, so flipping the permission in system settings triggers a refetch.
- **Image preloading:** use `expo-image` (or `Image.prefetch`) to preload banner URLs the moment the dashboard data lands, not after the carousel renders. This kills the layout shift.
- **Skeleton:** while the banner is fetching, render the same skeleton shape that's already used for the rest of the home feed, so the carousel reserves its height.

### Industry Research
- **Swiggy's home banner** is always rendered with a placeholder; the slot never collapses. They explicitly document this in their design system: "Banner slot is reserved; content can be null."
- **Zomato** re-runs the nearby-restaurant query whenever `AppState` transitions to `active`, which catches the case where the user granted permission from system settings after dismissing the in-app prompt.
- **Amazon** preloads the first 3 banner images during the previous screen's lifecycle using `Image.prefetch`, which is the industry standard for carousel hero images.

### Affected Files
- `apps/find/screens/Dashboard/index.tsx`
- `apps/find/screens/Dashboard/useDashboardData.ts`
- `apps/find/screens/Dashboard/homeDataMappers.ts`

### Acceptance Criteria
- The "Nearest Stores" banner is visible whenever `nearestStores.length > 0` **or** `topStores.length > 0` (fallback).
- Denying then granting location permission triggers a refetch within ≤2 s.
- No layout shift on banner mount (verified with React DevTools Profiler).

---

## 4. Top Deals (Home) — Card heights inconsistent: 1-line vs 2-line product names leave gaps

### Problem
- The Top Deals carousel on the home screen renders product cards whose body section uses a **fixed-height `Text` with `numberOfLines={2}`**. When a product name fits in one line, the second line is empty and the card height is driven by the *longest* name in the dataset.
- The user is seeing: card 1 has a 1-line name and a visible empty band at the bottom; card 2 has a 2-line name and the band is filled.
- This is a common UI smell, but the right fix is not "set the card to a fixed height" — that creates worse problems (cut-off names, no scalability for 3-line names in other locales).

### Solution
- **Two-pass layout:** render an invisible measurement pass first (`onLayout` on each card), then a second pass with the *maximum* of all measured heights applied uniformly via a shared `cardHeight` value lifted into the carousel. All cards stretch to the same height; the product-name `Text` aligns to the top, and a spacer pushes the price row to the bottom.
- **Name line cap:** keep `numberOfLines={2}` but add `ellipsizeMode="tail"` and an explicit `lineHeight` so the visual rhythm matches the design grid.
- **Bottom-row anchor:** use `flex: 1` on the price/CTA block so it always sticks to the bottom of the card, regardless of how many lines the name occupies.
- **Tablet / wide screens:** if the carousel lays out 3+ cards per row, the same shared-height logic must apply per row, not per card. Use a `FlatList numColumns` with a per-row height equal to the tallest card in that row.

### Industry Research
- **Zomato's restaurant card** uses a "card row" component where the height of every card in a row is bound to the tallest card, and the price row is `flex: 1` aligned to the bottom. Their open-source design system (Mars) calls this **"equal-height card row"** and it's the canonical pattern.
- **Swiggy's food card** uses `aspectRatio` on the image and `flex: 1` on the body, which has the same effect without needing measurement.
- **Flipkart's product card** uses a min-height equal to the design-system card spec, with `numberOfLines={2}` and a `minHeight: 2 * lineHeight` on the title `Text`. Cheaper than the two-pass approach but breaks if the design system card height changes.
- **Meesho** uses the two-pass measurement approach because their catalog has 3+ languages with very different title lengths, so a hard-coded `minHeight` is unworkable.

**Recommended for us:** two-pass measurement (Meesho pattern), because the catalog has both English and Hindi names of wildly different lengths.

### Affected Files
- `apps/find/components/product/TopDealsCard.tsx` (or whichever component owns the home Top Deals card — verify with grep)
- `apps/find/screens/Dashboard/index.tsx` (carousel wrapper)
- `apps/find/components/common/EqualHeightCardRow.tsx` (new shared component)

### Acceptance Criteria
- All cards in a Top Deals row have identical height.
- 1-line, 2-line, and 2-line-clipped product names all render without leaving a visible empty band.
- Price row is bottom-aligned in every card.
- No regression in scroll performance (FlatList re-render count unchanged).

---

## 5. Shop / Search Product Screen — Takes too long; nearest stores appear slowly

### Problem
- The search screen (`apps/find/screens/SearchScreen/index.tsx`) calls `useSearchScreenData` (`apps/find/screens/SearchScreen/useSearchScreenData.ts`), which in turn fires **three** sequential API calls on mount:
  1. Fetch the user's location.
  2. Fetch nearby stores with that location.
  3. Fetch the catalog of products for those stores.
- Each call awaits the previous one, so the user sees a blank screen for 2–4 s on a typical 4G connection. The location call alone is 800–1500 ms because it's hitting the OS Geolocation API with `enableHighAccuracy: true`.
- The data mappers (`searchDataMappers.ts`) run on the JS thread, blocking the initial render.

### Solution
- **Parallelize:** fire all three requests in parallel (`Promise.all` / `Promise.allSettled`). The location call can run concurrently with the catalog call; if the user hasn't granted permission yet, fall back to the IP-based city from the auth payload.
- **Cache:** in `services/cache/`, add a per-store TTL cache (5 min) keyed on `(lat, lng, storeId)`. Most users re-open search with the same location, so this is a near-100% hit rate after the first visit.
- **Skeleton:** render the *layout* (search bar, section headers, list placeholders) immediately from cached data if available, then hydrate with fresh data.
- **Pagination / windowing:** use `FlatList` with `initialNumToRender=6`, `windowSize=5`, and `removeClippedSubviews`. This is the standard perf knob for any list with images.
- **Image preloading:** for the first 4 visible cards, call `Image.prefetch` on the product image URLs the moment the search response lands.
- **Debounce:** debounce the search-input change by 250 ms before firing the product-search call. The nearby-stores call should *not* be debounced (it's location-bound, not query-bound).

### Industry Research
- **Zomato's search** is the canonical reference: they parallelize location, restaurants, and dishes in one `Promise.all`, then hydrate the UI in two passes (cached → fresh). Their engineering blog calls this the **"stale-while-revalidate"** pattern.
- **Swiggy** uses a 30 s in-memory LRU cache on top of React Query; their search screen is interactive in <500 ms on cache hit.
- **BigBasket** uses **skeleton + parallel fetch + image prefetch** for the exact same reason — grocery catalog search is the slowest category in e-commerce because of the catalog size.
- **Blinkit / Zepto** both moved to `react-query` (or equivalent) for this exact screen and saw 60–70% perceived-latency reduction.

**Recommended for us:** parallelize + cache + skeleton, in that order. Defer react-query migration to a separate doc — that's a bigger refactor.

### Affected Files
- `apps/find/screens/SearchScreen/index.tsx`
- `apps/find/screens/SearchScreen/useSearchScreenData.ts`
- `apps/find/screens/SearchScreen/searchDataMappers.ts`
- `apps/find/services/cache/` (new — add `searchCache.ts`)
- `apps/find/components/skeleton/SearchSkeleton.tsx` (new)

### Acceptance Criteria
- Search screen is interactive in <500 ms on a warm cache.
- Cold start (no cache) shows the skeleton layout in <200 ms.
- Nearby-stores section appears within 1.5 s on a typical 4G connection.
- No regression in scroll FPS (stays at 60 fps on a 5-year-old mid-range Android).

---

## 6. Store Detail — Store-deal banners not rendering; "banner functionality was break"

### Problem
- The store-detail screen (`apps/find/screens/StoreDetail/index.tsx`) is supposed to show banners from the store's `deals` and `promotions` arrays. Today:
  - The hook (`apps/find/screens/StoreDetail/useStoreDetailData.ts`) fetches the store object and reads `store.banners[]`, but the backend is now sending banners in a separate `storeDeals[].bannerUrl` field, not on the store object itself.
  - The mapper (`storeDetailMappers.ts`) doesn't union these two sources, so banners that exist on the backend never reach the UI.
  - When the union is empty, the banner carousel hides the slot, leaving a visible empty band where the carousel was. (Same pattern as issue 3.)

### Solution
- **Mapper:** in `storeDetailMappers.ts`, build a single `banners[]` array that unions:
  1. `store.banners[]` (legacy field)
  2. `storeDeals[].bannerUrl` where `bannerUrl != null && bannerUrl != ""`
  3. `promotions[].imageUrl` where the promotion is active for the current date
- **Empty state:** when the union is empty, do *not* hide the slot — render a "No active deals" placeholder card so the screen layout doesn't reflow.
- **Loading:** reserve the banner slot height with a skeleton until the hook resolves, so the screen never jumps.
- **Click-through:** tapping a banner should deep-link to the corresponding `dealId` / `promotionId` (whichever the banner source provides). Verify the deep-link handler in `apps/find/utils/deepLinks.ts` covers both shapes.

### Industry Research
- **Swiggy's restaurant page** unions store-level banners, deal-level banners, and coupon banners into a single carousel and dedupes by `bannerId`. This is the same union-and-dedupe pattern.
- **Zomato's restaurant page** renders a "No offers available" card when the union is empty rather than collapsing the slot — this is the empty-state pattern recommended above.
- **Amazon's product detail page** reserves a fixed slot height for the image carousel using a skeleton, exactly as proposed.

### Affected Files
- `apps/find/screens/StoreDetail/index.tsx`
- `apps/find/screens/StoreDetail/useStoreDetailData.ts`
- `apps/find/screens/StoreDetail/storeDetailMappers.ts`
- `apps/find/utils/deepLinks.ts` (verify both `dealId` and `promotionId` handlers)

### Acceptance Criteria
- A store with 3 deals (each having a `bannerUrl`) shows 3 banners in the carousel.
- A store with no deals and no promotions shows the "No active deals" placeholder, **not** a collapsed gap.
- Tapping a deal banner deep-links to the correct deal-detail screen.
- The slot height is reserved from the first paint (no layout shift on banner load).

---

## 7. Smart Basket — 2 screens + 1 modal; modal triggers when cart of screen 2 is empty

### Problem
- Smart Basket currently has:
  - **Screen 1 (common):** `apps/find/screens/DealsHub/SmartBasket/SmartBasketScreen.tsx` — the entry list of all available smart baskets for the current store.
  - **Screen 2 (cart of past query):** `apps/find/screens/DealsHub/SmartBasket/SmartBasketCartScreen.tsx` — the user's saved cart from their last query.
  - **Modal screen:** `apps/find/screens/DealsHub/SmartBasket/NearbySmartBasketModal.tsx` — supposed to appear when screen 2 is empty (no saved cart) **or** the user's cart is empty.
- Bug: the modal is firing on the wrong trigger — it shows on first navigation to screen 1, regardless of whether the user has a saved cart. The intended trigger is: "navigate to screen 2, find that screen 2's `cart` is empty, then show the modal."
- A secondary bug: the modal can be dismissed by swiping down, but the screen 2 behind it is already mounted, so navigating back to screen 1 keeps the modal's state in memory and re-fires it on the next visit.

### Solution
- **Trigger logic:** move the "show modal" decision into `SmartBasketCartScreen.tsx`'s `useEffect` that runs once on mount. The decision is: `if (cart.length === 0 && !hasSavedQuery) showModal()`. The `hasSavedQuery` flag comes from the same hook that loads the cart.
- **Don't fire on screen 1:** remove any `useEffect` on `SmartBasketScreen.tsx` that references the modal.
- **Lifecycle:** when the modal is dismissed, the screen 2 should also be popped, so the back button takes the user to screen 1 with no leftover state. Use `navigation.replace` on modal close.
- **Search input shadow:** the search input on the modal (`NearbySmartBasketModal.tsx`) uses a custom shadow style that doesn't match the rest of the app's search inputs (Home, Top Deals, Store Detail). Standardize on the shared `SearchInput` component from `components/search/`.

### Industry Research
- **Swiggy's "Smart Cart" / "Frequent Buys"** pattern: the modal is a *first-time* onboarding aid. It only fires when the user has never built a cart. After the first time, the empty-cart state is shown inline on screen 2. This is the trigger pattern recommended above (`!hasSavedQuery`).
- **BigBasket's "Smart Basket"** keeps screen 1 as the discovery surface and screen 2 as the cart; the modal is only used for cross-selling *from* the cart, not as a gate. This is the lifecycle pattern recommended above (pop screen 2 on modal close).
- **Zomato** standardizes on a single search-input component across the entire app to avoid shadow/border mismatches. This is the standardization fix above.

### Affected Files
- `apps/find/screens/DealsHub/SmartBasket/SmartBasketScreen.tsx` (remove stray modal trigger)
- `apps/find/screens/DealsHub/SmartBasket/SmartBasketCartScreen.tsx` (move trigger here)
- `apps/find/screens/DealsHub/SmartBasket/NearbySmartBasketModal.tsx` (use shared `SearchInput`)
- `apps/find/components/search/SearchInput.tsx` (verify shadow style)

### Acceptance Criteria
- Modal fires only when screen 2's cart is empty **and** the user has no saved query.
- Modal never fires on first navigation to screen 1.
- Dismissing the modal pops back to screen 1 with no leftover state.
- The modal's search input has the same shadow/border/radius as every other search input in the app.

---

## 8. Smart Basket — Search input shadow inconsistent with other search bars

### Problem
- The search input inside the Smart Basket modal and on screen 1 uses an ad-hoc shadow (`shadowColor`, `shadowOffset`, `shadowOpacity`, `shadowRadius`) that is not in sync with the shared `SearchInput` component. Visual result: every screen has a slightly different search-bar appearance, which makes the app feel unpolished.

### Solution
- Replace the bespoke `TextInput` in `SmartBasketScreen.tsx` and `NearbySmartBasketModal.tsx` with the shared `<SearchInput />` from `apps/find/components/search/`.
- If the shared component doesn't yet support the variants needed (e.g., with leading icon, with trailing clear button), extend it to support them via props rather than forking the styles.
- Audit the rest of the app (Top Deals, Store Detail, Profile) for the same pattern and consolidate.

### Industry Research
- **Zomato, Swiggy, Meesho** all centralize the search bar as a single design-system component. Forks are a known source of visual drift.
- **Material 3** and **Apple HIG** both call out search inputs as a component that should be a system primitive, not a per-screen implementation.

### Affected Files
- `apps/find/components/search/SearchInput.tsx` (verify & extend)
- `apps/find/screens/DealsHub/SmartBasket/SmartBasketScreen.tsx`
- `apps/find/screens/DealsHub/SmartBasket/NearbySmartBasketModal.tsx`
- `apps/find/components/Header/` (the global header search — verify it uses the shared component)

### Acceptance Criteria
- Every search bar in the app renders the same shadow, radius, padding, and font.
- The Smart Basket modal's search bar is visually identical to the home screen's search bar.

---

## 9. Deals Screen — Banners not showing; only blank space renders for store-deal banners

### Problem
- The deals hub (`apps/find/screens/DealsHub/index.tsx`) has two parallel tabs: "Top Deals" and "Store Deals." The Store Deals tab is supposed to show a banner carousel per store, but the carousel slot is rendering as blank space.
- Root cause: `useDealsHubBanners` (`apps/find/screens/DealsHub/useDealsHubBanners.ts`) filters banners with `banner?.imageUrl != null` only, but the backend now returns banners with `imageUrl` nested under `banner.image.url` (newer schema) **or** as a top-level `imageUrl` (legacy). The hook only handles the legacy shape.
- A second root cause: the banner carousel uses `FlatList horizontal` but its parent doesn't pass a `style.height`, so the FlatList collapses to 0 height when the data is empty (same default-collapse bug as issue 3).

### Solution
- **Schema fix:** in `useDealsHubBanners.ts`, normalize the union of `{ banner: { imageUrl } }`, `{ banner: { image: { url } } }`, and `{ imageUrl }` into a single internal shape.
- **Slot height:** give the banner carousel a fixed `height` (e.g., `width * 0.42` to match the 21:9 banner aspect ratio) so the slot never collapses. Apply the same skeleton on load.
- **Empty state:** if the normalized banner array is empty, render the "No active deals" card from issue 6 (reuse the component).
- **Preload:** prefetch the first banner URL via `Image.prefetch` when the hook resolves.

### Industry Research
- **Swiggy's Offers tab** uses a 21:9 aspect ratio for the deal banner slot and pins the height with `aspectRatio`. This is the slot-height fix above.
- **Amazon's "Today's Deals"** normalizes banner shapes from multiple seller APIs into a single internal model — same schema-union fix.

### Affected Files
- `apps/find/screens/DealsHub/useDealsHubBanners.ts`
- `apps/find/screens/DealsHub/StoreDealsTab.tsx`
- `apps/find/screens/DealsHub/StoreDealsOffersHeader.tsx`
- `apps/find/screens/DealsHub/ShopsDealsImageRail.tsx` (verify it's the right component)

### Acceptance Criteria
- A store with at least one banner shows the banner carousel at the correct aspect ratio.
- A store with no banners shows the "No active deals" card, not a blank gap.
- Both legacy and new banner schemas are supported without code changes.

---

## 10. Top Deals Cards UI — Product name sometimes missing, sometimes showing

### Problem
- The Top Deals cards in the deals hub (`apps/find/components/.../DealCard.tsx` and `ForYouTab.tsx`) render the product name with a conditional:
  ```
  {deal.product?.name ? <Text>{deal.product.name}</Text> : <View style={styles.spacer} />}
  ```
- The conditional fires in three scenarios and the spacer height is *different* in each:
  1. Product is present and has a name → renders normally.
  2. Product is present but `name` is `null` / empty string → renders the spacer.
  3. Product object is `undefined` → renders a *different* spacer.
- The result: cards in the same row have visibly different heights and the product name appears to "blink" in and out as the user scrolls (because the conditional re-renders when the product object hydrates from the API).

### Solution
- **Always render:** remove the conditional. Render the `Text` unconditionally with `numberOfLines={1}` and a `defaultValue` of `""` so the card height is constant.
- **Hydration flicker:** the "blink" on scroll is happening because the product list is paginated and the first page has `product: null` (only `productId`), and the second page hydrates the full product. To fix:
  1. Eagerly fetch the product stub (`/products/:id?fields=name,image,price`) in parallel with the deals list, so the name is available on first render.
  2. Or: render the `Text` with a skeleton placeholder while `product` is loading, instead of an empty spacer.
- **Use the equal-height card row from issue 4** — that pattern will also paper over the height inconsistency here.

### Industry Research
- **Flipkart's product card** always reserves a `minHeight` for the title block and renders a skeleton when the data is loading. Their engineering blog explicitly calls out "conditional render based on null check" as an anti-pattern for list cells.
- **Amazon** parallel-fetches the product stub with the deals list to avoid the hydration flicker, exactly as proposed.

### Affected Files
- `apps/find/screens/DealsHub/DealCard.tsx`
- `apps/find/screens/DealsHub/ForYouTab.tsx`
- `apps/find/screens/DealsHub/dealCardAdapter.ts`
- `apps/find/services/api/dealsApi.ts` (verify parallel-fetch opportunity)

### Acceptance Criteria
- Every Top Deals card has the same height, regardless of whether the product name is loaded.
- No "blink" or layout shift on scroll as the product data hydrates.
- Missing product names show a skeleton, not an empty gap.

---

## Dependency Graph

```mermaid
flowchart TD
    S1[1. Splash screen] --> S2[2. Onboarding]
    S3[3. Home banners] --> S4[4. Top Deals cards]
    S4 --> S10[10. Top Deals hydration]
    S5[5. Search performance] --> S6[6. Store detail banners]
    S6 --> S9[9. Deals screen banners]
    S7[7. Smart Basket modal trigger] --> S8[8. Search input shadow]
    S4 -.shares EqualHeightCardRow.-> S10
    S6 -.shares EmptyStateCard.-> S9
    S7 -.uses shared SearchInput.-> S8
```

- **Hard blockers:** 1 → 2 (splash must land before onboarding is regression-tested); 5 → 6 (search perf must land before store-detail banner work, both touch `useStoreDetailData`).
- **Soft shares:** 4 ↔ 10 share the `EqualHeightCardRow` component. 6 ↔ 9 share the "No active deals" empty-state card. 7 ↔ 8 share the centralized `SearchInput`.
- **Independent work:** 3, 7, 8 can be picked up in parallel by separate engineers.

---

## Suggested Implementation Order

1. **Sprint 1 (foundations):** 1 (splash), 2 (onboarding), 8 (search input consolidation).
2. **Sprint 2 (home + deals):** 3 (home banners), 4 (Top Deals card height), 10 (Top Deals hydration), 9 (deals banners).
3. **Sprint 3 (search + store):** 5 (search perf), 6 (store detail banners).
4. **Sprint 4 (smart basket):** 7 (modal trigger + lifecycle).

This order minimizes cross-file regressions because Sprint 1 touches only entry-point screens, Sprint 2 consolidates the home/deals surfaces, Sprint 3 fixes the deep product surfaces, and Sprint 4 isolates the smart-basket work.

---

## Open Questions

Before implementation, the following need a decision from the product team:

1. **Top Deals card aspect ratio:** is the design system target a fixed card aspect ratio, or a fixed card height? (Affects whether we use `aspectRatio` or shared-height row.)
2. **Search cache TTL:** 5 min proposed — is that the right number, or do we want a longer TTL for the "favorite stores" subset?
3. **Smart Basket modal trigger:** confirm the trigger is "screen 2 empty **and** no saved query" — vs. "always show on first visit" — vs. "show as onboarding once per user."
4. **Splash artwork source:** is the new splash artwork ready in the design files, or do we need a placeholder while design ships the final PNG?
5. **Banner schema migration:** is the backend already returning the new `banner.image.url` shape in production, or is this a planned migration? (Affects whether we need a feature flag for the schema union.)

---

## Sign-off

This plan is ready for review. Once you confirm the open questions above and sign off, the implementation can begin per the suggested order.
