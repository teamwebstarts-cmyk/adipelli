# Promotional Products — Runbook

> Operational guide for the **Promo Products (Top Deals v2)** feature. Pair
> with [`PROMO_PRODUCTS_PLAN.md`](./PROMO_PRODUCTS_PLAN.md) (design) and the
> code under `apps/service-backend/src/services/src/promoProduct*Service.ts`,
> `apps/service-backend/src/services/src/promoMatchService.ts`, and
> `apps/web-admin/screens/promoProduct/`.

---

## 1. Seed data

### 1a. Programmatic seed (recommended)

A seed script lives at `apps/service-backend/src/scripts/seedPromo.ts`. It
creates five demo promos against five products. If a promo for a product
already exists, the row is left alone (idempotent on the `productId` unique
index).

```bash
# 1. Make sure shared-types is built first (the backend imports from it):
pnpm --filter @adipeli/shared-types build

# 2. Make sure at least one admin user exists in the DB.
#    If you don't have one yet, create it via the admin signup page or
#    `pnpm --filter service-backend seed:admin` (which only reports
#    whether an admin already exists — it does NOT create one).

# 3. Run the seed.
pnpm --filter service-backend exec ts-node src/scripts/seedPromo.ts
```

Expected output:

```
Connecting to database...
  + created Product ... (Artisan Coffee Beans 12oz)
  + created promo for Artisan Coffee Beans 12oz
  ...
Seed done. created=5 skipped=0
```

If you re-run, expect `skipped=5 created=0`.

### 1b. Manual Mongo insert (no TypeScript)

If you don't want to run the script, paste this into `mongosh` to insert one
demo promo. Adjust `_id` values and `productId` to match real documents.

```js
// Find an admin user for createdBy:
const admin = db.users.findOne({ role: "admin" });

// Find or create a product:
const product = db.products.findOne({ upc: "0123456789012" }) ||
  db.products.insertOne({
    name: "Demo Promo Product",
    upc: "0123456789012",
    price: 10,
    isPromotional: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

db.promoproducts.insertOne({
  productId: product._id,
  title: "Demo Promo Product — Promotional",
  description: "Earn 10 coins per $5 you spend.",
  images: [],
  coinReward: 10,
  maxClaims: 5,
  spendThreshold: 5,
  currency: "USD",
  cooldownWindow: "lifetime",
  conditions: [
    {
      _id: ObjectId(),
      kind: "spend_amount_total",
      target: 5,
      window: "lifetime",
      description: "Spend $5 on Demo Promo Product",
    },
  ],
  includes: [],
  excludes: [],
  aliasMap: ["demo", "demo promo"],
  status: "active",
  startsAt: new Date(),
  endsAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 60),
  createdBy: admin._id,
  createdAt: new Date(),
  updatedAt: new Date(),
});
```

Then re-run the flag maintenance hook by calling the admin "list" endpoint —
the post-save hook in the `PromoProduct` model will flip `Product.isPromotional`
to `true` automatically. (If you bypassed the model, set it manually:
`db.products.updateOne({ _id: product._id }, { $set: { isPromotional: true } })`.)

---

## 2. Manual E2E — admin → finder → scan → coin credit

### 2a. Bring up the stack

```bash
# Local Mongo (Docker; check docker-compose.yml for the actual service name).
docker compose up -d mongo
# or:
docker-compose up -d mongo

# Shared types must be built before the backend can resolve its imports.
pnpm --filter @adipeli/shared-types build

# Backend.
pnpm --filter service-backend dev

# Admin web.
pnpm --filter web-admin dev

# Finder (Expo).
pnpm --filter find start
```

### 2b. Create a promo from the admin

1. Open the admin web app and log in.
2. Sidebar → **PROMOTION MANAGEMENT → Promo Products → Create promo**.
3. Pick a product that is **not** already linked to an active promo.
4. Fill in:
   - Title: anything
   - Coin reward: 10
   - Max claims: 5
   - Spend threshold: 5
   - Cooldown: Lifetime
   - Conditions: choose the **"Spend $25 in 7 days"** template (or add a
     blank row with `spend_amount_total`, target `5`, window `lifetime`).
5. Click **Create promo**.

Verify in `mongosh`:
```js
db.products.findOne({ _id: <the productId> }, { isPromotional: 1 });
// { isPromotional: true, ... }
```

### 2c. See the promo in Finder

1. Open the Finder app and log in as a customer.
2. The Home "Top Deals" carousel should now show the promo card (instead of
   the legacy top-deals fallback).
3. Tap the card → opens the product detail screen. The progress bar starts
   at 0%.

### 2d. Trigger a scan

Send a real receipt-scan request with a body that includes the product's
UPC. Easiest way: tap **Scan** in the Finder app, snap a photo of a
receipt that contains the product.

Or trigger directly via curl (replace `$TOKEN` with a real customer JWT):

```bash
curl -X POST http://localhost:3000/api/v1/purchases/from-receipt-rewards \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "imageBase64": "<base64-encoded-receipt-image>",
    "storeId": "<any-store-id>",
    "items": [
      { "name": "Demo Promo Product", "upc": "0123456789012", "price": 20, "qty": 1 }
    ],
    "totals": { "grandTotal": 20 }
  }'
```

Expected response shape (excerpt):

```json
{
  "summary": { ... },
  "cashbackCredited": 0,
  "promoEarnings": [
    {
      "promoProductId": "...",
      "coinRewardEarned": 10,
      "claimsUsedAfter": 1,
      "totalClaimsRemaining": 4
    }
  ]
}
```

If your request body does not include `promoEarnings` (older API), the Finder
app will still update the user's `promoCoins` server-side; the toast simply
won't show.

### 2e. Verify `User.promoCoins` was incremented

```js
db.users.findOne({ _id: <customerId> }, { promoCoins: 1 });
// { promoCoins: 10, ... }
```

### 2f. Check the admin Progress tab

1. Admin → **PROMOTION MANAGEMENT → Promo Products** → click the **bar
   chart** icon next to your promo.
2. The "Users with ≥1 claim" KPI should be `1`, "Total coins distributed"
   should be `10`, and the 30-day bar chart should show a single bar on
   today's date.

---

## 3. Edge case verification checklist

The six test cases below are the same set the Phase 9 Jest tests assert.
If you cannot run Jest (no backend test config — see note at the end of this
file), you can verify these manually with `mongosh` + curl.

### 3a. Floor partial credit: $4 → 0, $5 → 1, $9 → 1, $10 → 2

Send three scans with totals $4, $5, $9, $10 (one purchaseId each). After:

```js
db.promoproductclaims.findOne({ userId: <id>, promoProductId: <id> });
// { claimsUsed: 2, currentSpend: 4, ... }   // <-- 2 claims, 4 remainder
```

### 3b. Overspend: $50 in one go, $5 threshold, 5 max claims → 5 claims

Single scan with `totalSpend: 50`. After:

```js
db.promoproductclaims.findOne({ userId: <id>, promoProductId: <id> });
// { claimsUsed: 5, currentSpend: 0, coinBalanceAfterLastClaim: 50 }
// db.users.findOne({ _id: <id> }, { promoCoins: 1 });
//   { promoCoins: 50, ... }
```

### 3c. Cooldown: `cooldownUnlocksAt` in the future cannot claim

Manually set the cooldown:

```js
db.promoproductclaims.updateOne(
  { userId: <id>, promoProductId: <id> },
  { $set: { cooldownUnlocksAt: new Date(Date.now() + 60_000) } }
);
```

Send a scan with `totalSpend: 50`. `claimsUsed` should NOT change. (The
progress row is still written, so the spend is "remembered" for the
in-flight claim — but no new claim is credited until the cooldown expires.)

### 3d. Dedupe: same `purchaseId` called twice → no double-credit

Send the **same** scan payload twice (same `purchaseId`). After:

```js
db.promoproductclaims.findOne({ userId: <id>, promoProductId: <id> });
// { claimsUsed: 1, ... }   // <-- 1, not 2
```

### 3e. `maxClaims` cap: 5/5 → new scan gets 0

```js
db.promoproductclaims.updateOne(
  { userId: <id>, promoProductId: <id> },
  { $set: { claimsUsed: 5, currentSpend: 0 } }
);
```

Send a scan with `totalSpend: 50`. `claimsUsed` should still be `5` and
`promoCoins` should not change.

### 3f. Multiple conditions: a single qualifying scan advances all

Send a scan with a promo that has 2 conditions (e.g. `spend_amount_total`
target 5 + `receipt_count_total` target 1). After:

```js
db.promoproductprogresses.find({
  userId: <id>, promoProductId: <id>, purchaseId: <p-1>
});
// Should include one row per (conditionIndex, windowKey) touched.
```

---

## 4. Rollback

If the feature is causing problems in production and you need to disable
it without redeploying code:

```js
// 1. Mark every active promo as ended.
db.promoproducts.updateMany(
  { status: "active" },
  { $set: { status: "ended" } }
);

// 2. Flip the Product flag so the home/feed and product detail fall back
//    to the legacy top-deals and non-promo detail flows.
db.products.updateMany(
  { isPromotional: true },
  { $set: { isPromotional: false } }
);

// 3. (Optional) Zero out any promoCoins that were credited. ONLY do this
//    if you intend to reverse the rewards. There is no refund hook.
db.users.updateMany(
  { promoCoins: { $gt: 0 } },
  { $set: { promoCoins: 0 } }
);
```

The `promoproductprogresses` and `promoproductclaims` collections can be
left in place — they will simply be ignored once every promo is `ended`
and every product has `isPromotional: false`. To drop the data entirely:

```js
db.promoproductprogresses.deleteMany({});
db.promoproductclaims.deleteMany({});
db.promoproducts.deleteMany({});
```

---

## 5. Known limitations

- **No socket server.** The plan called for a Socket.IO `promo:earned`
  event. The backend does not currently run a socket server, so earnings
  are surfaced via the existing `/purchases/from-receipt-rewards` response
  payload (`promoEarnings`). The Finder app reads this field and shows a
  toast. This is the documented deviation.
- **No manual live QA in this session.** The E2E flow above was not
  exercised end-to-end by a human during the implementation. The Phase 9
  Jest test files ship as documentation (`*.test.ts.md`) because the
  backend had no Jest config when the feature was built. To enable
  automated tests, follow the steps in the comment at the top of
  `apps/service-backend/src/services/src/__tests__/promo-products.test.ts.md`.
- **Cache priming is lazy.** The match cache (`promoMatchService` —
  embedded inside `evaluatePromosForReceipt`) is rebuilt lazily on every
  scan. For small catalogues (≤ a few hundred promos) this is negligible.
  If the catalogue grows past a few hundred, add a startup prime in
  `scheduler.ts` (see plan §4.2 and §10 risks).
- **Currency parity.** All receipt totals are treated as USD; multi-currency
  is out of scope for v1 (see plan §10).
- **The admin Progress "Total spend recorded" figure is approximate.**
  `PromoProductClaim.currentSpend` is reset to `0` after a claim is
  credited, so the analytics service back-computes spend as
  `claimsUsed * spendThreshold + currentSpend`. This is the best estimate
  given the current ledger shape; the KPI is labelled "Approximate" in the
  UI tooltip.
- **`dealsHub.ts` is intentionally not modified.** Per the plan, the
  Deals tab continues to flow through the legacy store-owner pipeline.
  Only the Home feed and the TopDealsList page are promo-driven.
