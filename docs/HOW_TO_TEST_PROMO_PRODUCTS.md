# How to Test Promo Products (Top Deals v2)

> A friendly, step-by-step guide for trying out the new **Promotional Products** feature end to end. You should be able to follow this from a clean clone of the repo to a passing scan in under 30 minutes.

---

## TL;DR

A **Promo Product** is a 1‑to‑1 decoration of an existing product that pays out coins every time a user hits a spend threshold on a qualifying receipt. Example: "Spend $5 on Brand X Coffee → earn 10 coins. Do it up to 5 times." The promo is created in the admin, shows up in the Finder Home "Top Deals" carousel, and credits the user automatically when a receipt scan includes the product.

The whole feature lives in this repo and was implemented across the **service-backend**, the **Finder mobile app**, and the **web-admin**.

---

## Prerequisites

Before you start, make sure you have:

- **Node.js ≥ 18** (anything the rest of this repo accepts)
- **pnpm ≥ 8** — install with `npm i -g pnpm` if you don't have it
- **MongoDB** running locally on `mongodb://127.0.0.1:27017` (or change `MONGO_URL` in your env)
- **An Expo Go app on your phone** *or* an iOS/Android simulator with the same network access to your machine
- **The repo cloned and dependencies installed**:

```bash
git clone <repo>
cd adipelli
pnpm install
```

> ✅ **Success looks like:** `pnpm install` ends with no errors and you see `apps/find`, `apps/service-backend`, `apps/web-admin`, and `packages/shared-types` listed as workspaces.
>
> ❌ **Failure looks like:** "ERR_PNPM_PEER_DEP_ISSUES" — usually a Node version mismatch. Upgrade Node and try again.

---

## 1. Start the stack (4 terminals)

You'll need four terminals running in parallel. The four services don't talk directly to each other but each one needs to be up so the next can work.

| Terminal | What to run | What it does |
|----------|-------------|--------------|
| **#1** `mongo` | `mongod` (or `brew services start mongodb-community`, or your OS's variant) | Local MongoDB instance |
| **#2** `backend` | `pnpm --filter service-backend dev` | Express + Mongoose API on `:3001` (or whatever `.env` says) |
| **#3** `admin` | `pnpm --filter web-admin dev` | React admin on `:3000` (Vite default) |
| **#4** `finder` | `pnpm --filter find start` | Expo dev server for the Finder app |

> ✅ **Success looks like:** Terminal #2 prints `Listening on 3001`, terminal #3 prints `Local: http://localhost:3000`, terminal #4 prints a QR code you can scan with Expo Go.
>
> ❌ **Failure looks like:** "ECONNREFUSED 127.0.0.1:27017" — your Mongo isn't running. Start it.

If the names of these scripts look different on your machine, double-check the root `package.json` — the canonical ones are the ones above.

---

## 2. Seed test data

You need **two things in the database** before testing:

1. A real `Product` (the underlying product the promo will decorate).
2. A `PromoProduct` row pointing at that product.

### 2a. Create the underlying Product

Easiest path is via the admin UI:

1. Open `http://localhost:3000` and log in as an admin.
2. Go to **Products → Add Product**.
3. Fill in `name`, `price`, and **the `UPC` field** (we'll match by UPC later) — use `0123456789012`.
4. Click Save. Note the resulting product ID from the URL bar (something like `65fa12abc...`).

> **Or, via curl:**
>
> ```bash
> curl -X POST http://localhost:3001/api/v1/products \
>   -H "Authorization: Bearer <your-admin-token>" \
>   -H "Content-Type: application/json" \
>   -d '{
>     "name": "Artisan Coffee Beans 12oz",
>     "upc": "0123456789012",
>     "price": 12.99,
>     "brand": "Local Roaster",
>     "category": "Coffee",
>     "images": []
>   }'
> ```
>
> ✅ Expected response: `{ "_id": "65fa12abc...", "name": "Artisan Coffee Beans 12oz", "isPromotional": false, ... }`. **Copy the `_id`** — you'll need it next.

### 2b. Create the Promo Product

Either through the admin UI:

1. Sidebar → **Promotion Management → Create Promo**.
2. Pick the product you just created in the **Product selector**.
3. Fill in:
   - **Title:** "Artisan Coffee — Spend $5, earn 10 coins"
   - **Coin reward:** `10`
   - **Max claims:** `5`
   - **Spend threshold:** `5`
   - **Cooldown:** `Lifetime`
   - **Conditions:** click the template `Spend $50 total in 30 days` then change target to `5`, or just use a blank row with `kind: spend_amount_total, target: 5, window: lifetime`.
   - **Starts at:** today
   - **Ends at:** 30 days from today
4. Click **Save**.

> **Or, via curl** (replace `<PRODUCT_ID>` with the value from step 2a):
>
> ```bash
> curl -X POST http://localhost:3001/api/v1/promo-products/admin \
>   -H "Authorization: Bearer <your-admin-token>" \
>   -H "Content-Type: application/json" \
>   -d '{
>     "productId": "<PRODUCT_ID>",
>     "title": "Artisan Coffee — Spend $5, earn 10 coins",
>     "description": "Earn 10 coins per $5 you spend, up to 5 times.",
>     "coinReward": 10,
>     "maxClaims": 5,
>     "spendThreshold": 5,
>     "currency": "USD",
>     "cooldownWindow": "lifetime",
>     "conditions": [
>       { "kind": "spend_amount_total", "target": 5, "window": "lifetime", "description": "Spend $5 on the product" }
>     ],
>     "includes": ["Single-origin", "Roasted in NYC"],
>     "excludes": [],
>     "aliasMap": ["artisan coffee", "12oz beans"],
>     "status": "active",
>     "startsAt": "2026-06-15T00:00:00Z",
>     "endsAt":   "2026-07-15T00:00:00Z"
>   }'
> ```
>
> ✅ **Expected response:** A full `IPromoProduct` JSON object with the new `_id`. The `Product.isPromotional` field flips to `true` automatically (server-side hook).

> **Sanity-check via mongosh:**
> ```bash
> mongosh mongodb://127.0.0.1:27017/adipelli --eval \
>   'db.promoproducts.find().pretty()'
> ```
> You should see your new promo, plus the underlying product with `isPromotional: true`.

---

## 3. Verify the Finder shows the promo

Now pick up your phone (or open the simulator).

1. **Open the Finder app** in Expo Go (scan the QR from terminal #4).
2. **Log in** with the customer account you used to seed test data.
3. **Grant location permission** when prompted — the Home Top Deals carousel is geo-filtered.
4. Go to the **Home** tab. Scroll down to the **"Top Deals"** carousel.

> ✅ **Success looks like:** Your "Artisan Coffee" card appears in the carousel with:
> - A small **"PROMO"** pill in the top-left corner of the image
> - The discount badge in the top-right ("Spend $5")
> - A coin counter showing **50** (= 10 coins × 5 remaining claims)
>
> ❌ **Failure looks like:** the carousel is empty or shows non-promo deals. Jump to the [Troubleshooting](#troubleshooting) section below.

5. **Tap the promo card** to open the detail screen.

> ✅ **Success looks like:** The detail screen shows the hero image, a **progress bar at 0%** (you haven't scanned anything yet), the spend threshold text, and a list of conditions.
>
> ❌ **Failure looks like:** A "No active promo" empty state with the FYNGO mascot. This usually means the **`gate`** endpoint (`GET /promo-products/by-product/:productId`) returned 404 — the promo isn't linked to this product.

---

## 4. Trigger a fake receipt scan

The real receipt-scan flow uses OCR (Google Vision), but for testing we want a **deterministic** result. The simplest way is to make the backend's `processReceiptScan` happy with a pre-canned `aiResult`. Use the dev-only shortcut: hit the receipt-rewards endpoint with a hand-crafted items array.

> **The receipt-scan endpoint** is `POST /api/v1/streak/scan` (mounted under `/api/v1`). It accepts the receipt image and a `timezone` field. Internally, after parsing, the server runs the **promo evaluator** on the parsed items.

```bash
# Replace <USER_TOKEN> with a customer JWT and <PURCHASE_ID> with a fresh ObjectId.
curl -X POST http://localhost:3001/api/v1/streak/scan \
  -H "Authorization: Bearer <USER_TOKEN>" \
  -F "image=@./test-receipt.jpg" \
  -F "storeId=<SOME_STORE_ID>" \
  -F "timezone=America/Los_Angeles"
```

Where `test-receipt.jpg` is any small JPEG. The server runs OCR; if it can't read the receipt, the cashback path returns 400 but the promo evaluator isn't even reached. **For a deterministic test, set the receipt's text to "ARTISAN COFFEE 5.00"** (use `convert -pointsize 24 -draw "text 50,100 'ARTISAN COFFEE 5.00'" test-receipt.jpg` or any photo editor).

> ✅ **Expected response shape** (HTTP 200):
> ```json
> {
>   "success": true,
>   "cashbackCredited": 0.5,
>   "extractedData": {
>     "storeName": "...",
>     "itemsCount": 1,
>     "totalAmount": 5.00
>   },
>   "promoEarnings": {
>     "coinsCredited": 10,
>     "claimsCompleted": 1,
>     "promoProductIds": ["<PROMO_ID>"],
>     "perPromo": [
>       {
>         "promoProductId": "<PROMO_ID>",
>         "productName": "Artisan Coffee Beans 12oz",
>         "coinReward": 10,
>         "claimCompleted": true,
>         "currentSpend": 0,
>         "spendThreshold": 5
>       }
>     ]
>   }
> }
> ```
>
> The **key thing to look for** is the `promoEarnings` block. If it's missing entirely, the receipt didn't match the product (probably because the OCR result didn't include your UPC or a matching name).

> ❌ **Failure looks like:** `promoEarnings` is missing from the response. The most common cause is that the receipt didn't contain the product name/UPC at all. Try retaking the photo with crisper text or use the dev-only bypass below.

> **Dev-only bypass** (uses a fake AI result):
> Set the env var `PROMO_DEV_FAKE_RECEIPT=1` and the receipt handler will inject a stub items array containing the seeded product. Then any scan (even of a blank image) will trigger the promo path. Restart the backend after setting the var.

---

## 5. Verify the coin credit (Mongo side)

Open `mongosh` and check the user record:

```bash
mongosh mongodb://127.0.0.1:27017/adipelli --eval \
  'db.users.findOne({email: "your-customer@example.com"}, {email: 1, promoCoins: 1, rewardsCashbackByTier: 1})'
```

> ✅ **Success looks like:**
> ```js
> {
>   email: 'your-customer@example.com',
>   promoCoins: 10,
>   rewardsCashbackByTier: { bronze: 0.5, silver: 0, gold: 0 }
> }
> ```
> `promoCoins: 10` (because coinReward = 10 and the threshold was crossed once).

Also verify the claim ledger:

```bash
mongosh mongodb://127.0.0.1:27017/adipelli --eval \
  'db.promoproductclaims.find().pretty()'
```

> ✅ **Expected:** one document with `claimsUsed: 1`, `currentSpend: 0` (reset after a successful claim), `lastClaimedAt` set to the scan time.

---

## 6. Verify the toast

Re-open the same scan-response flow in the Finder app. The toast logic in `ScanReceipt.tsx` reads `response.promoEarnings` and surfaces a success banner.

> ✅ **Success looks like:** A toast appears at the bottom of the scan screen reading
> `+10 coins earned for Artisan Coffee Beans 12oz`
> (or `+10 coins earned for Artisan Coffee Beans 12oz (+2 more)` if multiple claims fired).

> ❌ **Failure looks like:** no toast appears. Check:
> - Did you trigger the scan *from* the Finder app's camera screen (not via curl from your terminal)? The toast is only surfaced on the in-app response, not on external API hits.
> - Did the response actually contain a `promoEarnings` block? If it didn't, the backend didn't match your product.

---

## 7. Edge case checklist

Each of these is a single-shot test you can run by varying one input from the basic test. For each, hit the receipt scan endpoint with a different receipt and check the resulting state in Mongo.

### 7.1 Spend $4 → 0 claims

Receipt total = $4 (below the $5 threshold). The `PromoProductClaim.currentSpend` should accumulate to 4 and **no** claim should be credited.

```bash
mongosh mongodb://127.0.0.1:27017/adipelli --eval \
  'db.promoproductclaims.findOne({}, {claimsUsed: 1, currentSpend: 1})'
```

> ✅ Expected: `{ claimsUsed: 0, currentSpend: 4 }` and the Finder response has **no** `promoEarnings` block.

### 7.2 Spend $5 → 1 claim

Receipt total = $5. Threshold crossed.

> ✅ Expected: `claimsUsed: 1`, `currentSpend: 0` (reset), `User.promoCoins += 10`.

### 7.3 Spend $50 in one scan, `maxClaims: 5` → 5 claims, remainder dropped

Receipt total = $50. The evaluator walks the threshold-crosser 5 times in a single pass and **discards the leftover** (per plan §4.1 — the leftover doesn't roll into the next claim's `currentSpend`).

> ✅ Expected: `claimsUsed: 5` (clamped to `maxClaims`), `User.promoCoins += 50` (5 × 10 coins), and the Finder toast says `+50 coins earned for Artisan Coffee Beans 12oz (+4 more)`.

### 7.4 Scan the same receipt twice → 1 credit, not 2

Each `purchaseId` is the receipt's persisted `_id`. Re-run the same scan twice (use the same `purchaseId`):

```bash
# first scan — gets a credit
# second scan — re-runs with the same purchaseId
```

> ✅ Expected: the second scan is a no-op. The unique key on `PromoProductProgress (userId, promoProductId, conditionIndex, windowKey, purchaseId)` blocks the duplicate write. `User.promoCoins` doesn't go up.
>
> The way to do this with the real endpoint is to use a deterministic `purchaseId` — the dedupe key is *the persisted* `_id`, so to truly re-test, you'd need to call the internal helper `promoMatchService.evaluatePromosForReceipt` twice with the same `purchaseId` in the context.

### 7.5 User has hit `maxClaims` → 0 new claims

Set `claimsUsed: 5` directly in Mongo (or do steps 7.2 + 7.3 twice with separate receipts to reach 5). Now scan one more receipt.

> ✅ Expected: `claimsUsed: 5` (stays at the cap), `User.promoCoins` does not change, **no** `promoEarnings` block in the response.

### 7.6 `cooldownUnlocksAt` is in the future → 0 claims

Set the cooldown window to `daily_utc` on the promo, claim once, then manually set `cooldownUnlocksAt` to a future date in Mongo and scan again.

```bash
mongosh mongodb://127.0.0.1:27017/adipelli --eval \
  'db.promoproductclaims.updateOne({}, {$set: {cooldownUnlocksAt: new Date(Date.now() + 86400000)}})'
```

> ✅ Expected: same as 7.5 — no new claims, no new coins, no toast.

---

## 8. Troubleshooting

### "The promo doesn't show on Home"

1. **Did the product end up with `isPromotional: true`?** Check via:
   ```bash
   mongosh mongodb://127.0.0.1:27017/adipelli --eval \
     'db.products.findOne({_id: ObjectId("<PRODUCT_ID>")}, {isPromotional: 1, name: 1})'
   ```
   If `isPromotional: false`, the post-save hook on `PromoProduct` didn't fire — check the backend logs for `[promo] recomputeProductFlag failed`. Restart the backend to retry.

2. **Is the promo's `status: "active"`?** Check:
   ```bash
   mongosh mongodb://127.0.0.1:27017/adipelli --eval \
     'db.promoproducts.findOne({}, {status: 1, startsAt: 1, endsAt: 1})'
   ```
   If status is `paused` or `ended`, edit it via the admin UI to flip it to `active`.

3. **Does the Finder app have a valid location?** The home feed's promo path is geo-filtered. Either grant location permission or hit the endpoint directly to see if data exists at all:
   ```bash
   curl "http://localhost:3001/api/v1/promo-products/top-deals?lat=37.77&lng=-122.42&limit=5" \
     -H "Authorization: Bearer <USER_TOKEN>"
   ```
   If the response is `[]`, no active promos match that location. Try widening the radius (`radius=100000` is the default — 100 km).

### "The toast doesn't appear after a scan"

1. **Did the response actually contain `promoEarnings`?** Look at the raw response from the curl in step 4. If it's missing, the backend didn't match the product. Likely cause: the receipt OCR didn't pick up the product name/UPC. Try the `PROMO_DEV_FAKE_RECEIPT=1` env var to bypass OCR.

2. **Are you running the scan through the in-app camera screen?** The toast only renders when the Finder app *receives* the response. Curl-only tests won't show a toast anywhere — they will, however, update Mongo.

3. **Is `ScanReceipt.tsx` reading the field correctly?** Check `apps/find/screens/CoffeeStreak/ScanReceipt.tsx` line ~1375 — it should be reading `response.promoEarnings`. If you see an old binary installed, run `pnpm --filter find start --reset-cache`.

### "The coin credit didn't show up in Mongo"

1. **Did the spend exceed the threshold?** Check `db.promoproductclaims.findOne()` and look at `currentSpend` — if it's < 5 (for a $5 threshold), no claim fired.

2. **Is `User.promoCoins` actually being incremented?** Check:
   ```bash
   mongosh mongodb://127.0.0.1:27017/adipelli --eval \
     'db.users.findOne({email: "..."}, {promoCoins: 1})'
   ```
   If it's still `0`, the evaluator never reached the `$inc` line. Look in the backend logs for `promoMatch: promo failed` or `promoMatch: evaluatePromosForReceipt failed`.

3. **Is there a Notification row?** The current implementation does *not* write a `Notification` row (it's a known follow-up — see `CHANGELOG.md`). The only signal is the toast + the `promoCoins` increment.

### "The build gate fails"

The most common error is **"Module not found: @adipeli/shared-types/src/promoProduct"**. Fix by rebuilding shared-types first:

```bash
pnpm --filter @adipeli/shared-types build
```

Then retry the failing build. This is required because the backend imports the `.ts` source files directly through the `exports` map in `packages/shared-types/package.json`.

If you see **"Cannot find name 'PROMO_CONDITION_TEMPLATES'"** in `apps/web-admin`, you're probably on an older `shared-types` build — same fix.

If you see **"163 errors"** in `apps/find` from `tsc --noEmit` — those are **pre-existing** and unrelated to this feature. Do not try to fix them; they're tracked in the repo's backlog.

### "The seed script errors out"

```bash
pnpm --filter service-backend exec ts-node src/scripts/seedPromo.ts
```

If it complains about `Cannot connect to database`, your Mongo isn't running. If it complains about `duplicate key error` on `productId`, you already have promos for those products — drop the `promoproducts` collection and re-run.

### "Admin UI hangs on the Progress tab"

The Progress tab calls `GET /api/v1/promo-products/admin/:id/progress`, which aggregates over `PromoProductClaim` and `User`. If you have a lot of test data, this can be slow on first load. Subsequent loads use the same query plan and are fast.

---

## 9. What's next?

Once you've validated the happy path, try:

- **Editing a promo** (admin → Edit) and watching the home carousel re-fetch within 30s.
- **Using the `ConditionsBuilder` template dropdown** to add a 5-day streak condition to an existing promo.
- **Viewing the Progress tab** for a promo with 5+ users claiming — KPIs, chart, and per-user table should all populate.
- **Adding a 2nd promo** for a different product and verifying the Home Top Deals carousel now shows both.

When something doesn't work, **read the backend logs first**. The promo engine is chatty about its failures:

```
[promo] recomputeProductFlag failed …
[promoMatch] promo failed <id> …
[home] promoProductService.listTopDeals failed …
```

Those three error prefixes cover 95% of the things that can go wrong.

Happy testing!
