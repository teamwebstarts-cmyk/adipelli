# Find App — Production Home-Screen Data Issue (Cloud Backend)

**Date:** 2026-06-21
**Scope:** Find app Android APK (production build) → connected to deployed `service-backend` on cloud
**Reported symptom:** Home screen renders header, address, and banner images correctly, but:
- "Shop by Categories" header renders with **no category cards** underneath.
- "Top Deals" section is missing entirely.
- "Nearby stores" section is missing entirely (only filter chips header is rendered, then empty).
- Every other tab — Search, Store Deals, For You, DLC — works fine on the same deployed backend.
- Locally (backend on dev machine + APK pointing at `localhost:8000`) every section works.

**Goal of this doc:** explain the most likely root causes, list the actual code paths involved, and give a concrete verification plan. **No code is changed yet** — this is a review/audit only, as requested.

---

## 1. TL;DR (5-line diagnosis)

1. The `/home/feed` endpoint returns **banners**, **categories**, **stores**, and **topDeals** in a single response. Locally all four blocks populate; in production only **banners** populate.
2. The backend's home controller (`apps/service-backend/src/controller/src/home.ts → getHomeFeed`) gates `stores`, `topDeals`, and the geo-filtered deal pipeline on **nearby active+verified stores** within the user's radius. If the cloud MongoDB has no store within radius that is `status: "active"` AND `verified: true`, `stores = []`, the geo-deal branch short-circuits to `topDeals = []`, and `pickRandomStoresForHome` (also gated on `verified: true, status: "active"`) returns `[]` as well.
3. **Categories are independent of stores** — they come from `loadStoreCategories()`, which queries `Category.find({ type: { $in: ["store", "products"] } })`. If the cloud DB does not have those category documents seeded, this returns `[]` even when stores exist.
4. So the issue is almost certainly **two independent cloud-DB gaps**, not a code or API URL bug:
   - **Categories collection is empty** (or has the wrong `type`) on the cloud DB.
   - **Stores on the cloud DB either have no `location.geo` 2dsphere index, are outside the user's radius, or are not `status: "active" && verified: true`.**
5. The deployed APK is otherwise wired correctly: `__DEV__ === false` selects `PROD_API_BASE_URL = "https://api.adipelli.com/api/v1/"` (`apps/find/services/apiConfig.ts:61`), login is fine (proves auth + CORS + network roundtrip work), and every other endpoint renders. This rules out "wrong URL", "auth broken", and "find app caching" as the cause.

---

## 2. What the Find app asks for on the Home screen

### 2.1 Data flow (Find app)

**Hook:** `apps/find/screens/Dashboard/useDashboardData.ts → useDashboardData`

`loadHomeFeed()` (line 364) calls:

```ts
homeService.getFeed({
  lat, lng,                  // from locationService
  radius: 15000,             // 15 km
  storeLimit: 20,
  dealLimit: 6,
  storeFilter,               // "all" or selected filter
  categoryId,                // optional
});
```

This is `POST /home/feed` with the user's coordinates.

The response is mapped through `mapFeedToDashboardState(feed)` (line 116):

```ts
const categories  = feed.categories || [];
const topDeals    = (filterOrphanDeals(feed.topDeals || []) as any[]).map(...);
const stations    = feedStores.map(mapStoreToStation);
const adBanners   = (feed.banners || []).map(...);
```

So **all four blocks come from one request**, but are rendered independently.

### 2.2 What the Home screen renders

`apps/find/screens/Dashboard/index.tsx`:
- L593-619: `<HomeSectionHeader title="Shop by " titleBold="Categories" />` is rendered **statically** (always visible), then `categoryChips.map(...)` renders the cards. **Empty array = no cards, header still visible.**
- L621-659: `{topDeals.length > 0 ? <ProductCardCarousel /> : ...}` — entire section disappears when empty.
- L661-684: `<HomeSectionHeader title="Nearby " titleBold="stores" />` + filter chips render **statically**, then `storeCards.map(...)` renders the cards. **Empty array = no cards.**

This matches the user's symptom exactly: **banners + static headers render, only the data-driven list bodies are empty.**

---

## 3. What the backend returns from `/home/feed`

### 3.1 Controller: `apps/service-backend/src/controller/src/home.ts → getHomeFeed`

```ts
// Lines 201-206: four independent fetches in parallel
const [rewardsSummary, categories, banners, favoriteProductIds] = await Promise.all([
  loadRewardsSummary(req),
  loadStoreCategories(req),   // ← CATEGORIES
  loadHomeBanners(req),       // ← BANNERS
  getFavoriteProductIds(req, userId),
]);
```

If **only `banners` works** while the others return `[]`, it's not a network error (the user can see banners) — it's a per-query DB result.

### 3.2 Categories branch — `loadStoreCategories(req)` (lines 111-130)

```ts
const rows = await Category.find({
  type: { $in: ["store", "products"] },
}).sort({ sortOrder: 1, name: 1 }).lean();
```

Returns `[]` if:
1. **The `categories` collection is empty on the cloud DB** (no seed ran in production).
2. **All existing categories have `type` outside of `["store", "products"]`**. Note: the seed script `apps/service-backend/scripts/seed-home-category-images.ts` writes categories with `type: "store"` and the comment says they are seeded with `illustrationKey`. If the cloud DB was set up from a different snapshot, this `type` field may not be present.

**Local fix would be:** run `pnpm --filter service-backend exec ts-node scripts/seed-home-category-images.ts` against the cloud MongoDB.

### 3.3 Banners branch — `loadHomeBanners(req)` (lines 149-180)

```ts
const campaigns = await AdCampaign.find({
  status: "running",
  $or: [{ startAt: { $lte: now }, endAt: { $gte: now } }, ...],
  "target.audience": { $in: ["customers", "both"] },
}).sort({ updatedAt: -1 }).limit(12).lean();
```

This is what is **working** in production — so `adcampaigns` collection on the cloud has the expected shape.

### 3.4 Stores + Top Deals branches (lines 221-292)

```ts
if (hasCoords) {
  if (shouldFetchStores) {
    const stores = await getNearestStores(req);   // ← geo store query
    // ... filter by categoryId / storeFilter ...
    if (stores.length === 0) {
      stores = await pickRandomStoresForHome(req, 4);   // ← fallback
    }
  }
  const dealsResponse = await resolveNearbyDeals(req, { lat, lng, radius, limit, sortBy: "savings" });
  // ...
  promoTopDeals = await promoProductService.listTopDeals(req, { lat, lng, radius, limit: dealCap });
  if (promoTopDeals.length > 0) {
    topDeals = promoTopDeals;
  } else {
    topDeals = enrichedDeals.filter(dealHasOfferBadge).slice(0, dealCap);
  }
} else {
  if (shouldFetchStores) {
    stores = await pickRandomStoresForHome(req, 4);   // ← no-coords fallback
  }
  topDeals = [];
  promoTopDeals = [];
}
```

Three independent queries can return `[]` here. Each one is gated by `status === "active" && verified === true`.

#### 3.4.1 `getNearestStores` → `findNearestVerifiedStoreDocs` (`apps/service-backend/src/controller/src/storeGeoQueries.ts:55-105`)

```ts
// First branch: Google Places API lookup, then bbox-query Mongo
const googlePlaces = await googleMapsService.getNearbyPlaces(lat, lng, radius);
if (googlePlaces.length > 0) {
  const candidateStores = await Store.find({
    "location.geo.coordinates.1": { $gte: lat - 0.5, $lte: lat + 0.5 },
    "location.geo.coordinates.0": { $gte: lng - 0.5, $lte: lng + 0.5 },
    status: StoreStatus.ACTIVE,
    verified: true,
  }).lean();
  // ... match by Google Places ...
}

// Fallback: $geoNear aggregation
if (verifiedStores.length === 0) {
  verifiedStores = await Store.aggregate([
    { $geoNear: { near: { type: "Point", coordinates: [lng, lat] },
                  distanceField: "_distanceMeters",
                  maxDistance: radius,
                  query: { status: StoreStatus.ACTIVE, verified: true },
                  spherical: true } },
    { $limit: Number(limit) },
  ]);
}
```

Returns `[]` (and trips the fallback in the home controller) when:
1. The cloud `Store` documents **have no `location.geo`** field as a GeoJSON Point (e.g. only flat `lat`/`lng` are stored). The `$geoNear` aggregation will throw `Can't extract geo keys`, but it's inside an `aggregate()` call which throws synchronously, which is caught by the home controller's caller as a 500. (If user sees a 500 toast, this is the cause — re-test with backend logs.)
2. The cloud `Store` documents have `location.geo` but are **outside the 15 km radius** the Find app sends.
3. The cloud `Store` documents are **not `status: "active"`** or **not `verified: true`** (e.g. KYC was approved but `verified` flag never flipped — see `apps/service-backend/src/controller/src/store.ts:391-409`).
4. The cloud MongoDB is missing the **2dsphere index** on `location.geo`. `$geoNear` will fail outright.

#### 3.4.2 `pickRandomStoresForHome` (home.ts:132-147)

```ts
const pool = await Store.find({ verified: true, status: "active" })
  .limit(Math.max(limit * 12, 48)).lean();
```

Returns `[]` if **no store anywhere in the cloud DB** is `verified: true, status: "active"`. This is the *fallback* when geo search returns nothing, so even users with no coordinates should see 4 stores.

#### 3.4.3 `promoProductService.listTopDeals` (`apps/service-backend/src/services/src/promoProductService.ts:130-282`)

```ts
if (typeof params.lat === "number" && typeof params.lng === "number") {
  const stores = await store.find({
    "location.geo": { $near: { $geometry: { type: "Point", coordinates: [lng, lat] }, $maxDistance: radius } },
  }).limit(200).lean();
  // ...
}
```

Same `location.geo` requirement. If there are no nearby stores, every promo's `chosenStore` lookup fails (lines 195-227 require `status === ACTIVE && verified === true`), and every promo is dropped (`if (!chosenStore) continue;`).

#### 3.4.4 `resolveNearbyDeals` (dealsHub.ts:404-429)

```ts
const nearbyStores = await findNearestVerifiedStoreDocs(Store, args.lat, args.lng, args.radius, args.limit);
if (!nearbyStores.length) {
  return { deals: [], fallbackCoupons: [], categories: [] };
}
```

Same gate. **Zero nearby verified+active stores → zero deals.**

---

## 4. Why the *other tabs* work on the same deployed backend

This is the strongest signal that it's a **cloud-DB gap**, not a code bug:

| Tab | Endpoint | Why it works even when Home doesn't |
|---|---|---|
| Search | `GET /search/...` | Hits different collections (`Product`, `Store` directly) without requiring verified+active status. |
| Store Deals | `GET /deals-hub/nearby-deals` | **Uses the same `findNearestVerifiedStoreDocs` gate as Home** — so if this works for the user, then verified+active stores DO exist on the cloud DB. |
| For You | `GET /promo-products/top-deals` | **Uses the same gate as Home Top Deals** — so if this works for the user, then the promo path also has data. |
| DLC | `/deals/...` | Coupon-only path, doesn't require geo-filtered stores. |

> **If the user reports "Store Deals works" and "For You works", but Home doesn't, then the most likely cause is *not* "no verified+active stores" — it would be the categories collection being empty AND/OR a 2dsphere index issue specific to the home controller's query shape.**
>
> If the user instead reports "For You also shows nothing on the deployed backend" (which they did say: *"for you was not working which is connected to Cogne"*), that points directly at the `promoProductService.listTopDeals` path failing because of `location.geo` / active+verified store issues — same root cause as Home Top Deals.

---

## 5. Top-ranked hypotheses

**H1 (most likely, ~70%) — Categories collection is empty on cloud DB.**
- Symptom match: "Shop by Categories header shows, cards missing."
- Single, isolated cause for the categories block.
- Easy to confirm: `curl -X POST https://api.adipelli.com/api/v1/home/feed -H "Authorization: Bearer <token>" -d '{"lat":..,"lng":..}' | jq '.categories'`.

**H2 (very likely combined with H1, ~70%) — Stores on cloud DB are not `status: "active" && verified: true`.**
- Symptom match: "Nearby stores missing" + "Top Deals missing."
- Affects both `getNearestStores` and `pickRandomStoresForHome`.
- Stores could exist but be in `status: "pending"` because the verification step never flipped the flag.
- Easy to confirm: query the cloud `stores` collection and check the `status` and `verified` fields.

**H3 (likely) — `stores.location.geo` 2dsphere index missing.**
- Symptom match: every geo-dependent endpoint returns empty.
- `findNearestVerifiedStoreDocs` uses `$geoNear` which **requires** the 2dsphere index.
- If the field exists but the index is missing, the `$near` in `promoProductService.listTopDeals` will throw.
- Likely cause: production MongoDB was initialised from a Mongo dump that lost indexes (mongodump without `--indexes`, or imported via Compass with a transform).
- Easy to confirm: `db.stores.getIndexes()` in cloud Mongo shell.

**H4 (less likely but worth checking) — Stores are outside the user's 15 km radius.**
- Symptom match: same as H2/H3 but only on the geo-filtered branches.
- The home controller's no-coords fallback (`pickRandomStoresForHome`) should still return up to 4 stores, so the *filter chip row* + at least 1 store card should show even without coords.
- If coords ARE set but stores are far away, both `getNearestStores` and `promoProductService.listTopDeals` return empty.

**H5 (low) — Auth token works for /auth/... but the home controller's auth step fails.**
- Ruled out by "login works, banners work, other tabs work." If auth were broken, every authenticated endpoint would 401.

**H6 (low) — Wrong API URL in the production build.**
- Ruled out by "banners and other tabs work." All of them hit the same base URL.
- For confirmation: `apps/find/services/apiConfig.ts:61` → `PROD_API_BASE_URL = "https://api.adipelli.com/api/v1/"`. This is the only candidate for `__DEV__ === false`.

**H7 (low) — Frontend cache masking a real fix.**
- Unlikely: the Find app uses TanStack Query with `staleTime` of `queryTTL.short` (60s) for home feed (`useDashboardData.ts:400`). A pull-to-refresh would re-hit the network.
- Easy to rule out: ask the user to pull-to-refresh.

**H8 (low) — Frontend `filterOrphanDeals` over-stripping.**
- Possible but unlikely because the *categories* block runs **before** `filterOrphanDeals` (only `topDeals` and `feed.stores` flow through it).
- `filterOrphanDeals` (`apps/find/utils/dealSanity.ts`) only drops entries that have no `productId`/`storeId` AND no `productName` AND a junk `storeName`. If `topDeals` came back from `/home/feed` as `[]`, the filter has nothing to filter and `setTopDeals([])` is called — explaining why the section is missing.
- `feed.stores` is consumed by `mapStoreToStation` which **does not** run through `filterOrphanDeals`. So if the user truly saw "no nearby stores", it's the backend returning empty, not the frontend filtering it out.

---

## 6. Concrete verification steps

These are *read-only* diagnostic actions — no code changes.

### 6.1 Verify hypothesis H1 (categories)

Run against the cloud backend from the dev machine:

```bash
TOKEN=<paste from find-app login>
curl -sS -X POST https://api.adipelli.com/api/v1/home/feed \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"lat":23.2599,"lng":77.4126,"radius":15000,"storeLimit":20,"dealLimit":6}' \
  | jq '{banners: (.banners|length), categories: (.categories|length), topDeals: (.topDeals|length), promoTopDeals: (.promoTopDeals|length), stores: (.stores|length)}'
```

**Expected locally:** `{ "banners": 3-12, "categories": 5-10, "topDeals": 3-6, "promoTopDeals": 0-6, "stores": 4-20 }`
**Expected on cloud bug:** `{ "banners": 3+, "categories": 0, "topDeals": 0, "promoTopDeals": 0, "stores": 0 }`

If `categories == 0` while `banners > 0`: H1 confirmed.

### 6.2 Verify hypothesis H2 (active+verified)

SSH into the cloud Mongo or use Atlas web UI:

```js
db.stores.countDocuments({ status: "active", verified: true })   // expected ≥ 4
db.stores.countDocuments({ status: "active" })                   // expected ≥ 4
db.stores.countDocuments({ verified: true })                     // expected ≥ 4
db.stores.countDocuments({})                                     // total
db.stores.findOne({ status: "active", verified: true })           // sample
```

If `status: "active", verified: true` count is 0 but `{}` count is > 0: H2 confirmed.

### 6.3 Verify hypothesis H3 (2dsphere index)

```js
db.stores.getIndexes()
// look for an entry like: { v: 2, key: { "location.geo": "2dsphere" }, name: "location.geo_2dsphere", ... }
```

If the 2dsphere index on `location.geo` is missing: H3 confirmed. (This can happen if the cloud Mongo was imported from a dump that lost indexes, or the index was never created.)

### 6.4 Verify hypothesis H4 (radius)

```js
// Replace with user's actual coordinates from their session
const userLat = 23.2599;
const userLng = 77.4126;
const radiusMeters = 15000;

db.stores.find({
  status: "active",
  verified: true,
  "location.geo": {
    $near: { $geometry: { type: "Point", coordinates: [userLng, userLat] }, $maxDistance: radiusMeters }
  }
}).limit(5)
```

If this returns 0 stores within 15 km, but the user is in/near a city with seeded stores: H4 confirmed (likely stores seeded for a different city in the cloud DB).

### 6.5 Confirm backend didn't 500 silently

Tail the cloud backend logs while the user pulls-to-refresh on Home. Look for:
- `[home] promoProductService.listTopDeals failed` — caught + logged, returns `[]` (no toast).
- Any uncaught error from `getNearestStores` or `findNearestVerifiedStoreDocs` — would surface as a 500.

### 6.6 Existing diagnostic helper

`apps/service-backend/scripts/diag-home-feed.ts` already exists. It logs in as `fyngo.tester1@bhopal.test` (a pre-seeded user with Bhopal coordinates) and prints the shape of `/home/feed` against **whatever URL it points to**. Just change line 6 from the local LAN IP to `https://api.adipelli.com/api/v1` and run it.

---

## 7. What's needed to fix (preview — not applied)

Once the diagnostic confirms which hypothesis matches, the actual fix is **purely a cloud-DB / deployment config change**, not a Find-app code change:

| Hypothesis | Fix |
|---|---|
| H1 (no categories) | Run `pnpm --filter service-backend exec ts-node scripts/seed-home-category-images.ts` against cloud `MONGO_PROD_URI`. Or manually upsert 6 category docs with `type: "store"`, `illustrationKey`, `sortOrder`. |
| H2 (no active+verified stores) | Run `pnpm --filter service-backend exec ts-node scripts/seed-test-data.ts` against cloud `MONGO_PROD_URI`. Or open the admin web app and toggle each store's `verified` flag to `true` once KYC is approved. |
| H3 (missing 2dsphere index) | Run `db.stores.createIndex({ "location.geo": "2dsphere" })` on cloud Mongo. Permanent fix: add the index to the `Store` Mongoose model schema so `pnpm dev`/`pnpm start` creates it on first boot. |
| H4 (stores too far from user) | If the user is testing from a different city than the seed data, either re-seed stores near the user's city, or have the user change their location to the seeded city. |

If **all four hypotheses** turn out to be true (likely), the cloud Mongo was simply never seeded with categories/stores, or was seeded from an old dump without indexes. The fix is a one-shot data backfill, not a code change.

---

## 8. What is *not* the problem

- **API URL** — banners working proves `https://api.adipelli.com/api/v1/` is reachable.
- **Auth** — login working proves Bearer token plumbing is correct.
- **CORS** — the cloud backend's `index.ts:53-68` allows the `CLIENT_URL` origin (and `[DEFAULT_CLIENT_URL]` if `ALLOWED_ORIGINS` isn't set). RN/Expo apps don't enforce CORS, but the web admin does. Not the issue here.
- **Find-app cache** — `useDashboardData.ts:488-529` reads the cached feed on warm start, but pull-to-refresh and re-mount invalidate it. A pull-to-refresh would show the same empty result.
- **Find-app `filterOrphanDeals`** — only affects `topDeals` and `feed.stores`; doesn't touch categories. And `feed.stores` (used for "Nearby stores") is consumed by `mapStoreToStation`, **not** by `filterOrphanDeals`.
- **Top Deals section rendering** — `{topDeals.length > 0 ? ...}` is correct; an empty array legitimately hides the section, which matches the user's report.

---

## 9. Open questions for the user

1. When you pull-to-refresh on the Home screen on the deployed APK, do you see the category cards appear at all? (If yes for a moment then disappear, it's a separate render race — unlikely.)
2. Is "For You" tab on the deployed APK completely empty, or does it show some promo cards? (If completely empty → confirms H2/H3/H4. If some promo cards show → only H1 is in play.)
3. What city are you in? What city were the seed stores created for? (Quickly checks H4.)
4. When was the cloud MongoDB last seeded? Was the `seed-test-data.ts` script run against `MONGO_PROD_URI` after the cloud DB was created? (Quickly checks H1+H2.)
5. Are you able to tail the cloud backend logs while reproducing? (Quickly checks 500s from H3.)

Once these are answered we can confirm the root cause and apply the one-shot data backfill.
