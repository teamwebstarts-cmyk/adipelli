# Task log (append-only)

**How to use:** Add a new section under `## Entries` with **Date**, **Agent/human**, **Scope**, **Changes**, **Verification**, **Follow-ups**. Do not delete historical entries; add corrections as new entries if needed.

---

## Entries

### 2026-04-12 — Find: Store Deals UI compaction for streak/shop offers

- **Scope:** Tighten the Deals Hub Store Deals screen so multiple nearby Coffee Streak / store-offer cards fit better and the page explains itself once instead of repeating fallback messaging.
- **Changes:**
  - `apps/find/screens/DealsHub/StoreDealsTab.tsx`
    - Removed the `Sort by` controls from Store Deals.
    - Removed the blue fallback/explanation banner block.
    - Kept a single top context strip and updated its copy to cover nearby deals + Coffee Streak offers.
    - Switched Store Deals cards to the compact card variant.
  - `apps/find/screens/DealsHub/DealCard.tsx`
    - Added a `compact` mode used by Store Deals only.
    - Added a denser nearby-shop offer layout for non-priced cards so store name, offer type, and actions fit in less vertical space.
    - Reduced padding/image/button sizing for compact Store Deals cards to improve list scanability.
- **Verification:**
  - `ReadLints` on touched Deals Hub files ✅
- **Follow-ups:** Real-device QA with multiple nearby streak partners to confirm vertical density, tap targets, and readability remain strong on smaller Android screens.

### 2026-04-12 — Find: Deals Hub store-profile offer parity

- **Scope:** Fix a real-device mismatch where a store page showed a "Store deals" banner, but Deals Hub returned no nearby offers for that same store.
- **Changes:**
  - `apps/service-backend/src/controller/src/dealsHub.ts`
    - Added active store-scoped `AdCampaign` lookup into `resolveNearbyDeals`.
    - Maps store-profile campaign banners into `source: "campaign"` Store Deals cards.
    - Keeps `campaign` offers out of `/personalized` and `/smart-basket` so those flows remain product/value based.
  - `packages/shared-types/src/dealsHub.ts`
    - Added `campaign` to `DealSource`.
  - `apps/find/screens/DealsHub/DealCard.tsx`
    - Added "Store offer" labeling and prevented campaign cards from being added to Smart Basket.
  - `apps/find/screens/DealsHub/DealDetailModal.tsx`
    - Added campaign-specific detail copy and kept basket actions disabled for store-promo cards.
  - `apps/find/screens/DealsHub/StoreDealsTab.tsx`
    - Updated Store Deals copy to mention store promotions alongside markdown and streak/coupon fallback.
  - `docs/agent-memory/DEALS_HUB_FLOW.md`
    - Documented store-campaign input path for Store Deals.
- **Verification:**
  - Backend evidence confirmed root cause: store profile requested `/ad-campaigns/active?audience=customers&storeId=69d4f70449d461e9940669ee` and received campaign `Hello`, while `/deals-hub/nearby-deals` returned empty.
  - `apps/service-backend`: `pnpm --filter service-backend exec tsc --noEmit` ✅
  - `ReadLints` on changed backend/find/shared-types files ✅
  - `apps/find`: full `pnpm --filter find exec tsc --noEmit` still fails due unrelated baseline issues, but no remaining errors mention the touched Deals Hub files.
- **Follow-ups:** Real-device QA with (1) store page banner present + Store Deals card present for the same store, (2) campaign-only nearby store, (3) direct markdown + campaign together, (4) Smart Basket ignoring campaign cards.

### 2026-04-11 — Find: Deals Hub recommendation tuning (streak offers + fresher profile)

- **Scope:** Improve Deals Hub recommendation quality without schema/API contract changes. Focus areas: nearby streak-partner visibility, receipt-driven personalization, smart-basket fallback behavior, and fresh-profile updates during manual QA.
- **Changes:**
  - `apps/service-backend/src/controller/src/dealsHub.ts`
    - Added synthetic **Coffee Streak offer** cards for nearby `isStreakPartner` stores when they have in-stock coffee/tea items, even without `StoreProductConfig.dealPrice`.
    - Added keyword-based scoring from receipt/purchase history for `/personalized` and `/smart-basket`.
    - Allowed smart basket to score fallback offers when direct markdown deals are absent.
  - `apps/service-backend/src/services/src/userProfileBuilder.ts`
    - Added `topKeywords` derived from receipt item names and purchase names/snapshots to better support receipt-heavy users.
  - `apps/service-backend/src/services/src/streakService.ts`
    - Clears cached user purchase profile after a valid Coffee Streak receipt scan.
  - `apps/service-backend/src/controller/src/purchase.ts`
    - Clears cached user purchase profile after Rewards/Digital Receipt purchase creation.
  - `apps/find/screens/DealsHub/*`
    - Added `streak` deal source handling in card/detail UI and generalized Store Deals fallback copy.
    - Smart Basket summary rows now count fixed-value coupon savings too.
    - Smart Basket sheet copy now reflects value-first ranking instead of a generic recommendation list.
  - `apps/service-backend/src/controller/src/dealsHub.ts`
    - Reworked Smart Basket selection to be **value-first**: direct savings + coupon value + cashback, with user/store preference used only as a tie-break.
  - **Documentation**
    - `docs/agent-memory/DEALS_HUB_FLOW.md` — current-code flow reference with Mermaid diagrams for navigation, Store Deals, For You, Smart Basket, and receipt/rewards inputs.
- **Verification:**
  - `apps/service-backend`: `pnpm exec tsc --noEmit` ✅
  - `packages/shared-types`: `npm run build` ✅
  - `ReadLints` on changed backend/find/shared-types files ✅
- **Follow-ups:** Real-device QA with (1) nearby streak partner but no markdown `dealPrice`, (2) fresh Coffee Streak receipt scan immediately followed by Deals Hub open, (3) rewards receipt upload affecting personalized ranking without waiting for cache TTL.

### 2026-04-10 — Find: Deals Hub (Store Discovery + For You + Smart Basket)

- **Scope:** New Finder feature set for nearby deal discovery, personalized offer ranking, and smart basket assembly with minimal impact on existing navigation. Reuses nearby-store geo lookup, store pricing, inventory, receipt history, and rewards-tier cashback context.
- **Changes:**
  - **Backend**
    - `apps/service-backend/src/controller/src/dealsHub.ts` — new protected `/deals-hub` router with:
      - `POST /deals-hub/nearby-deals` — nearby stores + inventory + `StoreProductConfig` deals + coupon fallback
      - `POST /deals-hub/personalized` — deterministic ranking using purchase profile + nearby deals
      - `POST /deals-hub/smart-basket` — greedy category/store-aware basket suggestions
    - `apps/service-backend/src/services/src/userProfileBuilder.ts` — 90-day purchase profile from `ReceiptScan` + `Purchase`, cached per user
    - `apps/service-backend/src/controller/src/index.ts` — mounted `/deals-hub`
  - **Shared types**
    - `packages/shared-types/src/dealsHub.ts` — `IDealCard`, `INearbyDealsResponse`, `IPersonalizedDealsResponse`, `ISmartBasketResult`
    - `packages/shared-types/package.json` + `src/index.ts` — exported the new module; rebuilt package `dist/`
  - **Find app**
    - `apps/find/services/dealsHub.ts` + `services/index.ts` — API client for all three endpoints
    - `apps/find/screens/DealsHub/` — new screen, `StoreDealsTab`, `ForYouTab`, `DealCard`, `DealDetailModal`, `SmartBasketSheet`, shared styles
    - `apps/find/App.tsx` — registered `deals-hub`
    - `apps/find/screens/Dashboard/index.tsx` + `styles.ts` — added “Deals Near You” entry card between banners and nearby stores; passes current location into Deals Hub
- **Behavior notes:**
  - Nearby deal cards show store distance, savings, streak badge, and tier cashback context.
  - Personalized ranking is deterministic (category/brand/product-name/store affinity + savings), not LLM-driven in v1.
  - Smart Basket merges manually added items with auto-suggestions and groups them by store.
  - Coupon fallback is used when nearby stores exist but no direct `dealPrice` records are available.
- **Verification:**
  - `apps/service-backend`: `npx tsc --noEmit` ✅
  - `packages/shared-types`: `npm run build` ✅
  - `apps/find`: `ReadLints` on changed files ✅
  - `apps/find`: full `npx tsc --noEmit` still fails due pre-existing unrelated test/auth/search/service issues; no remaining Deals Hub-specific TypeScript errors after export/icon fixes.
- **Follow-ups:** Real-device/manual QA for: Dashboard card → Deals Hub entry, nearby deal feed, personalized sections with seeded receipt history, smart basket grouping, and coupon-fallback empty-state handling.

### 2026-04-09 — Find: Smart nearby in-app notifications (Coffee Streak signal)

- **Scope:** Finder-only in-app “Smart Notifications” when the user has location and nearby stores are resolved; no OS push (v1). Reuses the same geo query as Dashboard nearby stores.
- **Backend:**
  - `apps/service-backend/src/controller/src/storeGeoQueries.ts` — shared `findNearestVerifiedStoreDocs` (Google Places + Mongo `$geoNear` fallback), `extractStoreCoords`, `matchGooglePlacesToMongoStores`.
  - `apps/service-backend/src/controller/src/store.ts` — `getNearestStores` calls the shared helper (no duplicate geo logic).
  - `apps/service-backend/src/controller/src/notification.ts` — **`POST /notifications/smart-nearby`**: auth required; **`userId` always from `req.user._id`** (body `userId` ignored for this route). Body: `lat`, `lng`, optional `radius` (default 100000), `limit` (default 20), optional `timezone` for `dateKey` via `getTodayInTimezone`. Deletes same-day `smart_nearby` in-app rows (`data.type` + `data.dateKey`), inserts one `channel: inapp` with title **Smart Notifications**, body from nearby store names + Coffee Streak copy, `data`: `type`, `dateKey`, `geoBucket`, `storeIds`. Returns `{ created: false, reason: "no_nearby_stores" }` or `{ created: true, notification }`.
- **Find app:**
  - `apps/find/services/notification.ts` — `syncSmartNearby()` → above endpoint; AsyncStorage throttle **4h** + **2-decimal** geo bucket; clears notification cache when `created`.
  - `apps/find/screens/Dashboard/index.tsx` — after successful `getNearestStores` + `setStations`, calls `syncSmartNearby` (logged-in); emits **`notification_updated`** when `created` is true.
  - `apps/find/screens/Notifications/index.tsx` — `data.type === smart_nearby` → Sparkles + rose/pink styling; supports Map or plain `data` from JSON.
- **Reward signal (v1):** `isStreakPartner === true` only (honest copy; no generic “deals” until a store-scoped offers API exists).
- **Debugging / future bugs:** If dedupe misbehaves, verify Mongo queries on `data.type` / `data.dateKey` (Mongoose `Map`). If client never retries: throttle still updates after `created: false` (no nearby stores) for 4h in same bucket.
- **Verification:** Manual QA checklist in plan; `service-backend` `tsc --noEmit` passes.

### 2026-04-10 — Coffee Streak receipt AI: OpenRouter-only (Gemini removed)

- **Scope:** `analyzeReceipt` no longer calls Google Generative Language (Gemini). OpenRouter chat completions + vision are the **only** path. **Model slugs are not hardcoded:** configure `OPENROUTER_RECEIPT_AI_MODELS` (comma-separated try-order), or `OPENROUTER_RECEIPT_AI_MODEL`, or `MODEL` + `OPENROUTER_RECEIPT_AI_FALLBACK_MODELS` — all env-driven so ops can swap models without code changes.
- **Changes:** `apps/service-backend/src/services/src/receiptAIService.ts` — removed Gemini client, env keys (`GEMINI_*`), and `requestModel`; optional `OPENROUTER_MAX_TOKENS`. Docs: `packages/config/.env.sample`, `RULES.md`, `testing/receipt-comparison/*`, `docs/agent-memory/COFFEE_STREAK_CONTEXT.md`.
- **Verification:** Set `OPENROUTER_API_KEY` and at least one model env; run a real `/streak/scan` or receipt comparison script.
- **Follow-ups:** If adding a non–OpenRouter provider later, introduce e.g. `RECEIPT_AI_PROVIDER` + a small provider interface (out of scope for current OpenRouter-only implementation).

### 2026-04-09 — Cart-sync Coffee Streak: owner activity lists + Program UI

- **Scope:** Store-owner app (cart-sync): paginated **Activity** lists (active streaks with names + day counts, rewards claimed with time, valid scans today); Coffee Streak Program UX (navigate stats to Activity, bottom actions, remove redundant daily streak card).
- **Changes:**
  - **Backend** `apps/service-backend/src/controller/src/streak.ts`: additive owner GET routes — `/streak/owner/active-streaks`, `/streak/owner/rewards-history`, `/streak/owner/scans-today` (`page`/`limit`, optional `storeId`); scoped with `getOwnerAccessibleStores`; populate customer `name`; redeemed rows use `updatedAt` as claimed time; scans today match owner timezone `receiptDate` (aligned with dashboard counts).
  - **Types** `packages/shared-types/src/streakOwner.ts`: DTOs for list rows + paginated responses; exported via package `index` / `package.json` exports.
  - **Cart-sync service** `apps/cart-sync/services/streak.ts`: `getOwnerActiveStreaks`, `getOwnerRewardsHistory`, `getOwnerScansToday`.
  - **New screen** `apps/cart-sync/screens/CoffeeStreakHistory/index.tsx`: Active / Rewards / Today lists (refresh + load more); tab switcher at **bottom** of screen.
  - **Program screen** `apps/cart-sync/screens/CoffeeStreakProgram/index.tsx`: stat cards open Activity on matching tab; fixed bottom bar **Scan** (Streak Reward Scanner) + **Activity**; removed large in-scroll scan CTA; removed **Daily Receipt Scan** day 1–7 visual card (How it Works unchanged).
  - **Navigation** `apps/cart-sync/App.tsx`: registers `CoffeeStreakHistory`.
- **Verification:** Commits include `01b58db` (owner lists + cycle rules), `f064430` (Activity tabs bottom), `fa3e23f` (remove Daily Receipt Scan card); typecheck `packages/shared-types` after pulls.
- **Follow-ups:** E2E with multi-store owner; confirm dev API base URL for cart-sync matches backend.

### 2026-04-02 — Referral Program v2: Two-Step Claim Implementation

- **Scope:** Major update to referral system — remove share URLs (code-only), implement one-time claim per user, 2-step claim process (signup + scan receipt), and visual step tracking.
- **Changes:**
  - **Backend (referralService.ts):**
    - Added `canClaimReferral(userId)` — checks if user already claimed a referral (uses `referralProfile.referredBy`)
    - Added `getReferralClaimStatus(userId)` — returns step progress (step1Complete, step2Complete, rewardCredited)
    - Updated `getMyReferrals()` — returns step tracking fields for each referred user
  - **Backend (referral.ts controller):**
    - Added `GET /referral/can-claim` — returns `{ canClaim: boolean, reason?: string }`
    - Added `GET /referral/claim-status` — returns claim progress with steps
  - **Frontend (referral.ts service):**
    - Added `canClaim()`, `getClaimStatus()`, `validateCode()` methods
    - Updated `ReferralRecord` interface with `step1Complete`, `step2Complete`, `rewardCredited` fields
  - **Frontend (Referral/index.tsx):**
    - Added `StepIndicator` component — visual step progress (checkmark/number/colors)
    - Redesigned `ReferralItem` with 3-step tracker: Sign Up → Scan Receipt → Reward
    - Updated `handleShare()` — code-only sharing (removed URL per client request)
    - Expanded "How It Works" section from 3 to 4 steps
  - **Frontend (SignIn/index.tsx):**
    - Added referral code modal after successful login
    - Modal checks `canClaim()` — only shows if user hasn't claimed yet
    - User can enter code or skip; proceeds to success screen after
  - **Documentation (docs/referral-program/README.md):**
    - Added Version 2 Updates section
    - Documented 2-step claim process and new endpoints
- **2-Step Claim Process:**
  1. User enters referral code during signup OR first login
  2. User scans first receipt → Both referrer and referred get $20
- **Security:** One-time claim per user enforced via `referralProfile.referredBy` field
- **Verification:** TypeScript compiles successfully; git commits: `de45318`, `fec18b9`
- **Follow-ups:** Test end-to-end flow; monitor for edge cases with re-login attempts

### 2026-04-01 — Barcode reward redemption: post-implementation audit + fixes

- **Scope:** Full plan-vs-code audit; two gaps found and corrected.
- **Changes:**
  - `apps/service-backend/src/services/src/streakService.ts`:
    - Added customer push notification on streak completion ("Reward Unlocked! ☕") — was missing, only store was notified.
    - Made `redeemByBarcode` atomic: replaced separate `findOne` + `findByIdAndUpdate` with `findOneAndUpdate({ rewardCode, status: "completed" })` to prevent double-redemption race condition.
    - Removed the unused `confirmReward` export entirely (was dead code).
- **Verification:** Zero lint errors; all plan checklist items confirmed implemented.
- **Follow-ups:** E2E test with real streak completion → barcode appears → owner scans → status becomes redeemed.

### 2026-04-01 — Barcode reward redemption: full implementation

- **Scope:** Replace manual owner confirm-reward flow with barcode-based self-service redemption across all three apps.
- **Changes:**
  - `packages/shared-types/src/streakRecord.ts` — added `rewardCode?: string`
  - `apps/service-backend/src/models/src/streakRecord.ts` — added `rewardCode` field + unique sparse index
  - `apps/service-backend/src/services/src/streakService.ts` — added `generateRewardCode()`, `redeemByBarcode()`, assigned code on streak completion; fixed alias-save to preserve enabled state
  - `apps/service-backend/src/controller/src/streak.ts` — replaced `confirm-reward` with `redeem-barcode`, exposed `rewardCode` in status payload, removed `pendingRewards` population
  - `apps/find/services/streak.ts` — added `rewardCode` to `StreakStatusResponse` type
  - `apps/find/screens/CoffeeStreak/index.tsx` — added barcode display (CODE128) when `status=completed`; imports `react-native-barcode-svg`
  - `apps/cart-sync/services/streak.ts` — replaced `confirmReward` with `redeemByBarcode`; removed `OwnerPendingReward` type
  - `apps/cart-sync/screens/CoffeeStreakProgram/index.tsx` — removed pending rewards logic; added Scan Reward button; fixed alias save to preserve current enabled state
  - `apps/cart-sync/screens/StreakRewardScanner/index.tsx` — new screen (Camera + result modal + manual code entry)
  - `apps/cart-sync/App.tsx` — registered `StreakRewardScanner` route
- **Verification:** Zero lint errors across all changed files.
- **Follow-ups:** E2E test with real streak completion → barcode appears → owner scans → status becomes redeemed.

### 2026-04-01 — Barcode reward redemption: planning document

- **Scope:** Design replacement for the manual owner-confirm-reward flow with a barcode-based self-service system.
- **Changes:** Added `docs/agent-memory/COFFEE_STREAK_BARCODE_REWARD_PLAN.md` covering new flow, per-layer technical changes, files to add/modify/remove, open questions, and implementation order.
- **Status:** PLANNING ONLY — awaiting user review before any code changes.
- **Follow-ups:** User to review open questions (alias config placement, manual code fallback, confirm-reward deprecation strategy).

### 2026-04-01 — Coffee Streak code-state audit report

- **Scope:** Build a single report from implemented Coffee Streak code only (no docs/spec references).
- **Changes:** Added `docs/agent-memory/COFFEE_STREAK_CODE_STATE_REPORT.md` with UI flow, user flow, backend data flow, implemented vs partial vs missing, and risk/bug list.
- **Verification:** Read paths across `apps/find`, `apps/cart-sync`, and `apps/service-backend` and validated route/service/UI wiring in code.
- **Follow-ups:** Implement pending reward UI + multi-store owner management + alias-save toggle fix.

### 2026-04-01 — Referral Program UI implementation

- **Scope:** Implement complete Referral Program frontend in the FIND app (customer-facing) allowing users to share referral codes, track stats, manage wallet balance, and withdraw earnings.
- **Changes:**
  - `apps/find/services/referral.ts` — new API service: generateReferralCode, getStats, getMyReferrals, trackReferral
  - `apps/find/services/wallet.ts` — new API service: getBalance, getTransactions, createPlaidLinkToken, exchangePlaidToken, requestWithdrawal
  - `apps/find/services/index.ts` — exported referralService and walletService with types
  - `apps/find/screens/Referral/index.tsx` + `styles.ts` — referral dashboard with animated stats cards, share functionality, referral list, "How It Works" section
  - `apps/find/screens/Wallet/index.tsx` + `styles.ts` — wallet screen with animated balance counter, transaction history, withdrawal modal
  - `apps/find/App.tsx` — registered "referral" and "wallet" routes
  - `apps/find/screens/Profile/index.tsx` — added "Invite & Earn $20" menu item with NEW badge
- **Design:** Follows DESIGN.md tokens (primary=#166534, accent=#ea580c), bold cards with 20-24px radius, entry animations with staggered delays
- **Verification:** TypeScript compiles with no new errors in referral/wallet files
- **Follow-ups:** Backend endpoints needed: `/referral/generate`, `/referral/stats`, `/referral/my-referrals`, `/wallet/balance`, `/wallet/transactions`, `/wallet/withdraw`, Plaid integration for bank linking

### 2026-04-01 — Agent memory bootstrap

- **Scope:** Establish in-repo agent memory so multiple agents can share context without full codebase reads.
- **Changes:** Added `docs/agent-memory/` (`MEMORY.md`, `QUICK_ONBOARD.md`, `PROCESS_AND_CONTEXT.md`, `COFFEE_STREAK_CONTEXT.md`, `GLOSSARY.md`, `TASK_LOG.md`).
- **Verification:** Files render as normal Markdown; links internal to folder are consistent.
- **Follow-ups:** Point `CLAUDE.md` readers at `docs/agent-memory/MEMORY.md` if local `.claude/.../memory/` is empty.

### 2026-04-01 — Receipt date ambiguity (reference)

- **Scope:** Coffee Streak receipts with ambiguous printed dates mis-resolved vs user’s “today.”
- **Changes (prior work on branch):** `receiptAIService.ts`, `streak.ts` — today’s date in AI context + parsing improvements per `CLAUDE.md` Active Task.
- **Verification:** Manual scans with ambiguous dates; logs for date mismatch vs success.
- **Follow-ups:** Monitor production logs; consider surfacing DATE_MISMATCH on owner dashboard (idea in `CLAUDE.md`).

---

## Template (copy for new entries)

```
### YYYY-MM-DD — Short title

- **Scope:**
- **Changes:** (files / behavior)
- **Verification:** (tests, manual steps)
- **Follow-ups:**
```
