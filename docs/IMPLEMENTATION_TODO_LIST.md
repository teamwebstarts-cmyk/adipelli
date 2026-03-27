# Implementation To-Do List — Coffee Streak Reward

**Project:** Adipelli
**Feature:** Coffee Streak Loyalty Program
**Rule:** Work top-to-bottom. Never skip a phase. Mark each item ✅ when done.
**Last Updated:** 2026-03-27

---

## CRITICAL RULES — READ BEFORE WRITING ANY CODE

```
RULE 1  Never modify existing models without reading them first.
        Add new fields — never rename or remove existing fields.

RULE 2  Never touch auth, middleware, or build config files.
        (auth/, middleware/, turbo.json, pnpm-workspace.yaml)

RULE 3  All new backend routes go AFTER the Authenticator middleware in
        apps/service-backend/src/controller/src/index.ts
        Check the existing pattern before adding.

RULE 4  Never add a new tab to AppTabs.tsx in FIND or Cart-Sync.
        Streak is accessed from within existing tabs.

RULE 5  The streak reward coupon redemption reuses the EXISTING coupon
        redeem endpoint and CouponRedemption model — do not duplicate it.

RULE 6  .env files: only ADD new variables. Never remove or rename existing ones.

RULE 7  Test the OpenRouter AI call locally (testing/ folder) with real
        partner store receipts BEFORE building the backend endpoint.

RULE 8  Every new MongoDB model must follow the exact same pattern as
        existing models: Schema + interface + index + model export.

RULE 9  When modifying an existing file, read the FULL file first.
        Never edit based on partial reads.

RULE 10 pnpm only — never use npm or yarn in this project.
```

---

## PHASE 0 — Pre-work (before writing any code)

- [ ] Get an OpenRouter API key (openrouter.ai → sign up → API keys)
- [ ] Run `testing/receipt-comparison/ai-receipt-extract.js` with 5+ real coffee receipts from target partner stores
- [ ] Verify AI correctly extracts: `transactionId`, `storeName`, `coffeeDetected`, `receiptDate`
- [ ] Note any store name variations (e.g., "Blue Tokai Coffee Pvt Ltd" vs "Blue Tokai") → these become `aliases` in `streakConfig`
- [ ] Get store owner confirmation: which stores will participate in Phase 1?
- [ ] Decide the `maxRedemptionValue` for the free coffee coupon (e.g., ₹150)
- [ ] Decide who absorbs the free coffee cost (store? platform? split?)

**Why this phase matters:** Building the backend before testing the AI on real receipts is backwards. The AI extraction test reveals what edge cases to handle before writing validation logic.

---

## PHASE 1 — Backend Foundation

Work in: `apps/service-backend/`

### Step 1.1 — Environment Setup
- [ ] Add to `apps/service-backend/.env`:
  ```
  OPENROUTER_API_KEY=sk-or-v1-...
  OPENROUTER_PRIMARY_MODEL=nvidia/nemotron-nano-12b-v2-vl
  OPENROUTER_FALLBACK_MODEL=nvidia/nemotron-nano-12b-v2-vl
  OPENROUTER_SITE_URL=http://localhost
  OPENROUTER_APP_NAME=adipelli-coffee-streak
  STREAK_MAX_DAYS=7
  STREAK_REWARD_EXPIRY_DAYS=90
  STREAK_AI_CONFIDENCE_THRESHOLD=0.60
  STREAK_IMAGE_MAX_SIZE_MB=5
  ```
- [ ] Add these variables to the env validation/config reader at `apps/service-backend/src/utils/config.ts`
  (read this file first — follow existing pattern exactly)

---

### Step 1.2 — New Models
- [ ] Read `apps/service-backend/src/models/src/coupon.ts` fully (understand the pattern)
- [ ] Create `apps/service-backend/src/models/src/streakRecord.ts` (see UI_AND_SCHEMA_INTEGRATION_GUIDE.md §5.1)
- [ ] Create `apps/service-backend/src/models/src/receiptScan.ts` (see UI_AND_SCHEMA_INTEGRATION_GUIDE.md §5.2)
- [ ] Export both from `apps/service-backend/src/models/src/index.ts`

---

### Step 1.3 — Modify Existing Models (minimal changes)
- [ ] Read `apps/service-backend/src/models/src/store.ts` fully
- [ ] Add `isStreakPartner` + `streakConfig` to Store schema (see §5.3 of UI guide)
- [ ] Read `apps/service-backend/src/models/src/coupon.ts` fully
- [ ] Add `streak_reward` to coupon type enum + `streakRewardConfig` field (see §5.4)
- [ ] Read `apps/service-backend/src/models/src/user.ts` fully
- [ ] Add `timezone` + `streakStats` fields to User schema (see §5.5)

**Important after model changes:** Restart the backend and confirm MongoDB connects without errors. No migration needed — Mongoose handles new fields with defaults.

---

### Step 1.4 — ReceiptAIService
- [ ] Create `apps/service-backend/src/services/receiptAIService.ts`
- [ ] Implement OpenRouter API call (follow the pattern in `testing/receipt-comparison/ai-receipt-extract.js` — same fetch call, same JSON parsing, same dedup key normalization)
- [ ] Implement fallback model retry (if primary fails → try fallback model)
- [ ] Implement `normalizeTransactionId(raw: string): string` — uppercase, strip spaces/hyphens/slashes
- [ ] Handle malformed JSON gracefully (AI may occasionally return non-JSON text)
- [ ] Unit test with the sample receipts from Phase 0

---

### Step 1.5 — StreakService
- [ ] Create `apps/service-backend/src/services/streakService.ts`
- [ ] Implement full validation chain (order matters):
  1. User already scanned today? → `ALREADY_SCANNED_TODAY`
  2. Receipt date is today? (use user's `timezone` field) → `DATE_MISMATCH`
  3. Store name matches a partner? (fuzzy match with `fuse.js`) → `STORE_NOT_PARTNER`
  4. `(normalizedTxnId + storeId + receiptDate)` already in DB? → `DUPLICATE_RECEIPT`
  5. `coffeeDetected` is not null? → `COFFEE_NOT_FOUND`
  6. `confidence >= STREAK_AI_CONFIDENCE_THRESHOLD`? → if not, `flaggedForReview = true` (don't reject, but flag)
- [ ] Implement streak increment logic (see state machine in main report §10.3)
- [ ] Implement Day 7 reward generation (create a `streak_reward` coupon + CouponRedemption record)
- [ ] Implement soft key fallback (when AI returns `transactionId: null`)

---

### Step 1.6 — Streak Controller & Routes
- [ ] Create `apps/service-backend/src/controller/src/streak.ts`
- [ ] Implement all endpoints (see main report §6 API Design)
- [ ] Read `apps/service-backend/src/controller/src/index.ts` fully
- [ ] Register `/streak` routes after the `Authenticator` middleware (follow existing pattern)
- [ ] Apply existing `apiLimiter` rate limiter to streak routes

---

### Step 1.7 — Cron Job (streak expiry)
- [ ] Read `apps/service-backend/src/services/scheduler.ts` fully (understand node-cron pattern)
- [ ] Add a new cron job: runs at `0 1 * * *` (1:00 AM daily)
  - Find StreakRecords where `status: 'active'`, `currentStreak > 0`, `lastScanDate < yesterday`
  - Set `status: 'broken'`
  - Send optional push notification: "Your streak was broken. Start again!"
- [ ] Add a second cron job: runs at `0 2 * * *` (2:00 AM daily)
  - Find expired `streak_reward` coupons (endDate < now, status: active)
  - Set coupon status to `expired`
  - Reset StreakRecord: `status: 'active'`, `currentStreak: 0`

---

### Step 1.8 — Shared Types
- [ ] Create `packages/shared-types/src/streakRecord.ts` (see §6 of UI guide)
- [ ] Create `packages/shared-types/src/receiptScan.ts`
- [ ] Update `packages/shared-types/src/coupon.ts` — add `streak_reward` to `COUPON_TYPES`
- [ ] Update `packages/shared-types/src/index.ts` — export new files

---

### Step 1.9 — Install New Dependency
- [ ] Check if `fuse.js` is already in service-backend: `grep -r "fuse" apps/service-backend/package.json`
- [ ] If not: `pnpm add fuse.js --filter service-backend`
- [ ] Verify Node version supports native `fetch` (Node 18+): `node --version`
  - If Node < 18: `pnpm add node-fetch --filter service-backend`

---

### Phase 1 Verification
- [ ] Test all endpoints via Postman or curl
- [ ] Submit a real receipt image → verify AI extracts fields → verify streak increments
- [ ] Submit the same receipt again → verify `DUPLICATE_RECEIPT` is returned
- [ ] Submit a receipt from a non-partner store → verify `STORE_NOT_PARTNER`
- [ ] Submit a receipt with no coffee item → verify `COFFEE_NOT_FOUND`
- [ ] Check MongoDB: verify StreakRecord and ReceiptScan documents are created correctly
- [ ] Check cron job: simulate missed day → verify `status: 'broken'`

---

## PHASE 2 — FIND App UI

Work in: `apps/find/`

### Step 2.1 — New Service
- [ ] Create `apps/find/services/streak.ts`
- [ ] Implement: `getStatus()`, `scanReceipt(formData)`, `getHistory()`, `claimStatus()` → GET /api/v1/streak/reward/status
- [ ] Follow the exact axios pattern from `apps/find/services/coupon.ts`

---

### Step 2.2 — Dashboard Streak Card
- [ ] Read `apps/find/screens/Dashboard/index.tsx` fully
- [ ] Create `apps/find/screens/Dashboard/StreakCard.tsx`
- [ ] Three states: active streak / no streak / reward ready (see UI_AND_SCHEMA_INTEGRATION_GUIDE.md §2.1)
- [ ] Colors: primary `#166534` gradient card, orange `#ea580c` CTA button
- [ ] Add `<StreakCard />` to Dashboard JSX (below category grid, above product list)
- [ ] Fetch streak status in Dashboard's existing `useEffect`

---

### Step 2.3 — Rewards Tab Streak Section
- [ ] Read `apps/find/screens/Rewards/index.tsx` fully
- [ ] Add `streakData` to existing state
- [ ] Fetch streak in existing `useEffect` alongside coupon fetches
- [ ] Add streak section block at top of ScrollView (see §2.2 of UI guide)
- [ ] Add `DeviceEventEmitter` listener for `streak_updated` event (same pattern as `rewards_updated`)
- [ ] In "My Coupons" tab: add visual badge when `coupon.type === 'streak_reward'`

---

### Step 2.4 — New: CoffeeStreak Screen
- [ ] Create `apps/find/screens/CoffeeStreak/index.tsx`
- [ ] Show 7-day circles progress tracker
- [ ] Show streak history list (from `getHistory()`)
- [ ] "Scan Today's Receipt" button → navigate to ScanReceipt screen
- [ ] "How it works" expandable section
- [ ] "Find partner stores" link (navigate to map/search)

---

### Step 2.5 — New: ScanReceipt Screen
- [ ] Create `apps/find/screens/CoffeeStreak/ScanReceipt.tsx`
- [ ] 5 UI states (tips → camera → preview → processing → result)
- [ ] Reuse `expo-camera` (already installed — check `apps/find/package.json`)
- [ ] Check if `expo-image-manipulator` is installed: `grep "image-manipulator" apps/find/package.json`
  - If not: `pnpm add expo-image-manipulator --filter find`
- [ ] Pre-process image on device: auto-rotate + resize to 1600px + JPEG 80%
- [ ] On success: emit `streak_updated` via `DeviceEventEmitter`
- [ ] On success: navigate back to CoffeeStreak screen with refreshed data
- [ ] Show all 6 failure messages with specific text (see §2.4 of UI guide)

---

### Step 2.6 — Navigation
- [ ] Read `apps/find/App.tsx` fully
- [ ] Add `CoffeeStreak` and `ScanReceipt` screens to the Stack navigator
- [ ] Add `streak_reminder` and `streak_completed` to existing push notification handler

---

### Phase 2 Verification
- [ ] Navigate to Dashboard → see streak card
- [ ] Navigate to Rewards tab → see streak section
- [ ] Tap "Scan Receipt" → camera opens, frame guide visible
- [ ] Take photo of a coffee receipt → processing state → success result
- [ ] Navigate to CoffeeStreak screen → see Day X of 7 with history
- [ ] Verify streak reward coupon appears in My Coupons after Day 7

---

## PHASE 3 — Admin Panel

Work in: `apps/web-admin/`

### Step 3.1 — Sidebar Update
- [ ] Read `apps/web-admin/sidebarConfig.ts` fully
- [ ] Add `LOYALTY PROGRAM` section with 3 items (see §4.1 of UI guide)
- [ ] Use existing Lucide icon names already imported in the file

---

### Step 3.2 — Dashboard Widget
- [ ] Read `apps/web-admin/screens/Dashboard/` files fully
- [ ] Add streak stat row (4 new cards) below existing 4 cards (see §4.2)
- [ ] Fetch streak stats from `GET /api/v1/streak/admin/analytics`

---

### Step 3.3 — Store Management: Partner Toggle
- [ ] Read `apps/web-admin/screens/store/StoreList.tsx` fully
- [ ] Add `Streak Partner` column to table
- [ ] Add streak section to store edit/create form (see §4.3)
- [ ] Use existing `Toggle.tsx` component

---

### Step 3.4 — New: Flagged Receipts screen
- [ ] Create `apps/web-admin/screens/streak/FlaggedReceipts.tsx`
- [ ] Table with filter tabs (All / Pending / Approved / Rejected)
- [ ] View modal: shows GCS receipt image + AI extracted fields
- [ ] Approve button → `PUT /api/v1/streak/admin/receipts/:id/review` with `{ approved: true }`
- [ ] Reject button → same endpoint with `{ approved: false, reason: "..." }`

---

### Step 3.5 — New: Streak Analytics screen
- [ ] Create `apps/web-admin/screens/streak/StreakAnalytics.tsx`
- [ ] Reuse existing Recharts bar chart pattern (from Dashboard)
- [ ] Charts: daily scans, completion rate, top stores, AI accuracy

---

### Step 3.6 — Add Routes
- [ ] Read web-admin router/App.tsx fully
- [ ] Add 3 new routes (see §7 of UI guide)

---

### Phase 3 Verification
- [ ] Log into Web Admin → see LOYALTY PROGRAM section in sidebar
- [ ] Navigate to Streak Analytics → see charts with data
- [ ] Navigate to Partner Stores → enable streak for a test store
- [ ] Navigate to Flagged Receipts → approve a low-confidence scan
- [ ] Check Dashboard → streak widget shows current counts

---

## PHASE 4 — Cart-Sync Owner Integration

Work in: `apps/cart-sync/`

### Step 4.1 — Dashboard Banner
- [ ] Read `apps/cart-sync/screens/Dashboard/index.tsx` fully
- [ ] Add streak partner banner (see §3.1 of UI guide)
- [ ] Banner includes "View Streak Completions →" button (navigates to new screen)
- [ ] Fetch from `GET /api/v1/streak/owner/activity` — only call if store is a streak partner

---

### Step 4.2 — Streak Completions Screen (NEW)
- [ ] Create `apps/cart-sync/screens/StreakCompletions/index.tsx`
- [ ] Fetch list from `GET /api/v1/streak/owner/completions` — customers who completed 7-day streak at this store and have not yet claimed their reward
- [ ] Each row: customer name, profile photo/avatar (initials fallback), "7 days completed", completion date
- [ ] "Confirm — Coffee Given" button per row → `POST /api/v1/streak/owner/confirm-reward` with `{ streakRecordId }`
- [ ] On confirm: row fades out and removes from list; show inline success message
- [ ] Empty state when no pending completions (see §3.2 of UI guide)
- [ ] Pull-to-refresh (RefreshControl)
- [ ] Add screen to Cart-Sync stack navigator (not a new tab)

---

### Step 4.3 — Backend: confirm-reward endpoint
- [ ] Add `POST /api/v1/streak/owner/confirm-reward` endpoint (authenticated, store owner only)
  - Verifies requesting user owns the store linked to the StreakRecord
  - Sets `StreakRecord.status = 'redeemed'`
  - Resets streak: `currentStreak = 0`, `rewardIssuedAt = null`
  - Updates `user.streakStats.totalCyclesCompleted += 1`
  - Sends push notification to customer: "Your free coffee has been confirmed! ☕"
- [ ] Add `GET /api/v1/streak/owner/completions` endpoint
  - Returns all StreakRecords where `rewardStoreId = this store` and `status = 'completed'`
  - Includes customer name and profile photo for display

---

### Step 4.4 — Backend: isStreakPartner turn-off logic
- [ ] When `isStreakPartner` is set to false for a store, trigger a job:
  - Find all StreakRecords where `rewardStoreId = this store` and `status = 'completed'`
  - For each: set `status = 'expired'`
  - Send push notification to each customer: "The streak program at [Store Name] has ended. Your unclaimed reward has expired."
- [ ] Update cron job for 90-day safety-net expiry (replace 7-day expiry):
  - Find all StreakRecords where `status = 'completed'` and `rewardIssuedAt < (now - 90 days)`
  - Set `status = 'expired'`
  - Send push notification to customer
  - Reset: `status = 'active'`, `currentStreak = 0`

---

### Phase 4 Verification
- [ ] Log into Cart-Sync as a streak-partner store owner → see partner banner with "View Streak Completions →" button
- [ ] Open Streak Completions screen → see list of customers who completed streak at this store
- [ ] Tap "Confirm — Coffee Given" → row disappears → check customer received push notification
- [ ] Verify customer's streak resets to Day 0 in FIND app after confirmation
- [ ] Test isStreakPartner = false → pending rewards cancelled, customers notified

---

## PHASE 5 — End-to-End Test

Full flow test with real devices and real partner store receipts:

- [ ] Customer buys coffee at a partner store → gets paper receipt
- [ ] Customer opens FIND app → goes to Rewards tab → taps "Scan Receipt"
- [ ] Photos the receipt → AI processes → Day 1 validated
- [ ] Repeat for Days 2–6 (can use different partner stores)
- [ ] Day 7 receipt scan → streak completion animation → "Claim your free coffee at [Store Name]" shown
- [ ] Customer physically visits the SAME store
- [ ] Store owner opens Cart-Sync → Streak Completions screen → finds customer in list
- [ ] Store owner taps "Confirm — Coffee Given" → customer push: "Your free coffee has been confirmed!"
- [ ] Check Web Admin: streak analytics updated, reward marked as redeemed
- [ ] Customer's streak resets to Day 0 — ready for next cycle

---

## COMMON BUGS TO WATCH FOR

### Bug 1: Timezone "Already Scanned" False Positive
**Scenario:** User scans at 11:55 PM and again at 12:05 AM (next calendar day). Backend may reject the second scan if it compares UTC dates instead of local dates.
**Prevention:** Always convert to user's `timezone` field before comparing `lastScanDate`. Store `lastScanDate` as a `"YYYY-MM-DD"` string in the user's local timezone, not UTC.

### Bug 2: Sparse Unique Index Conflict
**Scenario:** Two users scan receipts without a transaction ID (both have `normalizedTxnId: null`). MongoDB may throw duplicate key error on the sparse index.
**Prevention:** The index is `sparse: true` — nulls are excluded from the unique constraint. Verify this behavior in MongoDB 6+ before deploying.

### Bug 3: AI Returns Hallucinated Transaction ID
**Scenario:** AI confidently returns `transactionId: "12345"` but this number is actually the table number or loyalty card. The `alternateCandidates` field catches this.
**Prevention:** In the backend, if `transactionIdLabel` matches known non-txnId labels (`loyalty`, `card`, `auth`, `trace`, `table`), discard it and use the first `alternateCandidates` entry instead.

### Bug 4: Coupon Model Enum Validation Error
**Scenario:** After adding `streak_reward` to the enum array in the Coupon model, existing documents with old types may fail validation if Mongoose is configured strictly.
**Prevention:** The change is additive — existing documents are unaffected. But verify the enum change doesn't break the existing admin coupon creation form. Test by creating a regular percentage coupon in Web Admin after the model change.

### Bug 5: Receipt Image Upload Timeout
**Scenario:** User on 3G uploads a 4MB JPEG → backend times out before receiving the file → scan appears to fail even though the image was valid.
**Prevention:** Compress to max 1.6MB client-side with `expo-image-manipulator` before uploading. Also set express body-parser limit to `10mb` in the backend (check current limit in `apps/service-backend/src/index.ts`).

### Bug 6: OpenRouter API Key Rate Limit
**Scenario:** During a peak period (e.g., 8 AM when everyone grabs morning coffee), many simultaneous scan requests may hit OpenRouter's rate limit.
**Prevention:** Implement an async queue for AI calls. Return `pending_review` status to the user immediately and process the AI call in a background queue. Push-notify the user when the result is ready.

### Bug 7: DeviceEventEmitter Not Cleaning Up
**Scenario:** `DeviceEventEmitter.addListener('streak_updated', ...)` in the Rewards screen is not removed on unmount, causing memory leaks or duplicate triggers after re-navigation.
**Prevention:** In the Rewards screen `useEffect`, always return a cleanup function: `return () => subscription.remove()`. Follow the pattern already used for `rewards_updated`.

### Bug 8: Streak Record Race Condition
**Scenario:** User submits two scan requests simultaneously (double-tap, poor connection retry). Both pass the "already scanned today" check before either writes. Streak increments twice.
**Prevention:** Use MongoDB atomic `findOneAndUpdate` with a condition on `lastScanDate !== today`. If the condition fails, the update returns null and the second request is rejected. Do not use a read-then-write pattern.

### Bug 9: Fuse.js Score Threshold Too Strict
**Scenario:** Store's receipt prints "STARBUCKS INDIA PVT LTD" but our system has "Starbucks" as the store name. Fuse.js score of 0.7 threshold rejects the match.
**Prevention:** During partner store onboarding, collect real receipt samples and add the printed name as an alias in `streakConfig.aliases`. The alias list is the primary fix. Also tune Fuse.js threshold during testing (0.4 is usually better than 0.7 for store names).

### Bug 10: Streak Reset After Reward Coupon Expires (Not Redeemed)
**Scenario:** User completes streak → gets reward coupon → doesn't redeem it for 8 days → coupon expires → StreakRecord still shows `status: 'completed'` → user cannot start a new streak.
**Prevention:** In the cron job that expires coupons, add a reset for StreakRecord: if the expired coupon was a `streak_reward`, set `StreakRecord.status = 'active'` and `currentStreak = 0`.

---

## ALTERNATIVE TOOLS (if primary choices fail)

| Component | Primary | Alternative 1 | Alternative 2 |
|-----------|---------|--------------|---------------|
| AI Vision API | OpenRouter (`nvidia/nemotron`) | OpenRouter (`google/gemini-2.0-flash`) | Direct Google AI Studio API |
| Store fuzzy match | `fuse.js` | `string-similarity` npm package | Simple `includes()` + edit distance |
| Push notifications | Existing Twilio/FCM setup | Expo Push Notification service | Firebase directly |
| Image pre-processing | `expo-image-manipulator` | `react-native-image-resizer` | Canvas API (web only) |
| Cron jobs | `node-cron` (already in scheduler.ts) | `agenda` (MongoDB-backed) | Cloud Scheduler (GCP) |
| Receipt image storage | GCS (already configured) | AWS S3 (already configured) | Azure Blob (already configured) |

---

## IMPORTANT NOTES

1. **Receipt photos from partner stores must be collected BEFORE building.** The AI model's accuracy
   on your specific stores is unknown until tested. Run Phase 0 first.

2. **The `fuse.js` threshold for store matching needs tuning per deployment.** What works for
   "Blue Tokai" in India may not work for "Costa Coffee" in the UK. Build an admin tool to
   test store name matching before going live.

3. **Streak reward redemption is a manual confirmation flow — no QR, no coupon scanner.**
   The shop owner opens the Streak Completions screen in Cart-Sync, finds the customer in the
   list, and taps "Confirm — Coffee Given". This triggers the backend to mark the reward as
   redeemed and resets the customer's streak. No POS integration needed.

4. **The `testing/` folder is NOT part of the production app.** It is a testing/research tool.
   Do not import from it in any app code. Do not deploy it. It runs locally only.

5. **User timezone must be captured.** Without the correct timezone, "is this receipt from today?"
   breaks for users in non-UTC countries. Capture timezone on first app open or first streak scan
   from the device's `Intl.DateTimeFormat().resolvedOptions().timeZone` value.

6. **Free coffee cost model must be decided before launch.** The system can issue free coffee
   coupons, but someone has to pay for them. Options: store absorbs the cost (most common in
   loyalty programs), platform subsidizes (not sustainable at scale), split model. This is a
   business decision — get it confirmed before building the reward coupon value.

7. **Start with 3–5 partner stores maximum for Phase 1 pilot.** This keeps the test manageable,
   allows rapid iteration on the AI prompt and store aliases, and limits fraud exposure before
   the validation logic is fully battle-tested.

---

## DONE CHECKLIST (final sign-off)

- [ ] All Phase 0–4 items completed
- [ ] End-to-end test passed (Phase 5)
- [ ] Web Admin: flagged receipt queue is empty (all reviewed)
- [ ] Push notifications tested: streak reminder fires at 7 PM, completion fires on Day 7
- [ ] GCS lifecycle policy set to auto-delete receipt images after 30 days
- [ ] Privacy policy updated to include receipt scanning disclosure
- [ ] Partner store onboarding checklist completed for all launch stores
- [ ] OpenRouter billing alert set (notify at $50/month)

---

*Document: Implementation To-Do List — Coffee Streak Reward*
*Project: Adipelli*
*Last Updated: 2026-03-27*
