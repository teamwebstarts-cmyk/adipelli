--*# Coffee Streak — Revised Implementation Plan v2

**Date:** 2026-03-29
**Scope:** FIND app (customer) + Cart-Sync app (store owner) + Backend
**NOT in scope:** Web Admin panel — no admin involvement

---

## What Changed From v1

| Area | Old Plan (v1) | New Plan (v2) |
|------|---------------|---------------|
| Who enables streak | Admin toggles in Web Admin | Store owner toggles in Cart-Sync Settings |
| Customer home screen | StreakCard banner on Dashboard | NO banner — just a small tag on store cards |
| How customer discovers offer | Dashboard widget + Rewards tab | Sees tag on store card → taps store → sees streak bar inside store profile |
| Coffee Streak screen | Global screen (all stores) | Per-store screen (specific to the store the customer tapped) |
| Admin screens | 3 new screens (Analytics, Flagged, Partners) | None — removed entirely |
| Admin endpoints | 3 admin endpoints | None — removed entirely |
| Reward confirmation flow | Store owner sidebar → completions list | Store owner Settings → Coffee Streak Program → see completions + confirm |

---

## User Flow — Store Owner (Cart-Sync)

1. Store owner opens **Settings** screen
2. Sees "Coffee Streak Program" item under **Store Setup** section
3. Taps it → opens **CoffeeStreakProgram** screen
4. Screen shows:
   - **Stats row:** Active | Today | Redeemed | Pending (4 small cards)
   - **How It Works** explainer box
   - **Your Stores** list with ON/OFF toggle per store
   - **Pending Rewards** list — customers who completed 7-day streak
5. Store owner turns toggle ON → store is now a streak partner (publicly visible)
6. Store owner turns toggle OFF → all active/pending streaks for that store are dismantled, customers notified
7. When a customer completes 7 days → notification appears here in Pending Rewards
8. Store owner taps "Confirm — Coffee Given" → reward marked redeemed, customer notified

---

## User Flow — Customer (FIND App)

1. Customer browses stores in FIND app
2. Stores with streak enabled show a small **"Coffee Streak" tag/badge** on their store card
3. Customer taps the store card → opens **StationProfile** (store detail)
4. Inside store detail, a **green streak bar** appears: "Coffee Streak — Buy 7 days in a row → get 1 FREE coffee!" with a `>` chevron
5. Customer taps the bar → opens **CoffeeStreak** screen for THIS specific store
6. Screen shows:
   - Store name + "Coffee Streak Partner" label + "View Store" button
   - **7-dot progress tracker** (Day 1–6 + FREE)
   - **"Scan Today's Receipt"** orange CTA button
   - **"How it works"** section (4 steps + rules)
7. Customer taps "Scan Today's Receipt" → opens **ScanReceipt** screen
8. Camera captures receipt photo → image compressed on device → sent to backend
9. Backend runs AI extraction → validates store name, coffee item, date, duplicate check
10. On success → streak increments → customer returns to CoffeeStreak screen with updated dots
11. On Day 7 → streak complete → notification to store owner
12. Customer visits store → store owner confirms → customer gets push "Your free coffee confirmed!"
13. Streak resets to Day 0 — new cycle begins

---

## Technical Implementation

### Phase 1: Backend

**New files:**
- `apps/service-backend/src/models/src/streakRecord.ts` — StreakRecord model (userId + storeId unique compound)
- `apps/service-backend/src/models/src/receiptScan.ts` — ReceiptScan model (txnId dedup index)
- `apps/service-backend/src/services/src/receiptAIService.ts` — OpenRouter AI Vision call (copy pattern from `testing/receipt-comparison/ai-receipt-extract.js`)
- `apps/service-backend/src/services/src/streakService.ts` — Core logic: validate scan, increment streak, confirm reward, handle store-off

**Modify files:**
- `src/models/src/store.ts` — add `isStreakPartner: Boolean` + `streakConfig: { aliases: [String], maxRedemptionValue: Number }`
- `src/models/src/user.ts` — add `timezone: String`
- `src/models/src/index.ts` — register new models
- `src/controller/src/index.ts` — mount `/streak` routes after auth middleware
- `src/services/src/scheduler.ts` — add cron: break stale streaks daily at 1 AM

**API Endpoints (7 total, no admin):**

| Method | Path | Who | Purpose |
|--------|------|-----|---------|
| GET | `/streak/status/:storeId` | Customer | Streak progress for a specific store |
| POST | `/streak/scan` | Customer | Upload receipt image |
| GET | `/streak/history/:storeId` | Customer | Scan history for a store |
| GET | `/streak/partner-stores` | Customer | List all stores with isStreakPartner=true |
| PATCH | `/streak/owner/toggle` | Owner | Turn streak ON/OFF for their store |
| GET | `/streak/owner/dashboard` | Owner | Stats + pending completions for their store |
| POST | `/streak/owner/confirm-reward` | Owner | Confirm free coffee given |

**Validation chain on receipt scan:**
1. Store is a streak partner? → reject if not
2. User already scanned today for this store? → reject duplicate
3. AI extract receipt → storeName, items, coffeeDetected, transactionId, date
4. Receipt date is today (use user timezone)? → reject if not
5. Store name matches (fuzzy via fuse.js + aliases)? → reject if no match
6. Coffee item detected? → reject if not found
7. Duplicate txnId check → reject if already used
8. Increment streak via atomic `findOneAndUpdate`
9. If day 7 → mark completed, notify store owner

**Environment variables to add:**
```
OPENROUTER_API_KEY=sk-or-v1-...
OPENROUTER_PRIMARY_MODEL=nvidia/nemotron-nano-12b-v2-vl
STREAK_MAX_DAYS=7
STREAK_AI_CONFIDENCE_THRESHOLD=0.60
```

---

### Phase 2: Cart-Sync (Store Owner App)

**New files:**
- `apps/cart-sync/screens/CoffeeStreakProgram/index.tsx` — Main streak management screen
- `apps/cart-sync/services/streak.ts` — API calls (toggle, dashboard, confirm)

**Modify files:**
- `apps/cart-sync/screens/Settings/index.tsx` — add "Coffee Streak Program" menu item in Store Setup section (after Coupon Redemptions)
- `apps/cart-sync/App.tsx` or navigation config — register CoffeeStreakProgram screen

**CoffeeStreakProgram screen layout (from screenshots):**
- Header: "Coffee Streak Program" + subtitle "Manage loyalty rewards for your customers"
- Stats row: 4 cards (Active, Today, Redeemed, Pending)
- "How It Works" explainer card
- "Your Stores" section: store name + toggle switch
- "Pending Rewards" section: list of customers who completed streak, each with "Confirm — Coffee Given" button
- Empty state: "No pending rewards — Completed streaks will appear here for you to confirm"

---

### Phase 3: FIND App (Customer App)

**New files:**
- `apps/find/screens/CoffeeStreak/index.tsx` — Per-store streak detail screen
- `apps/find/screens/CoffeeStreak/ScanReceipt.tsx` — Camera + receipt capture + processing
- `apps/find/services/streak.ts` — API calls (status, scan, history, partner stores)

**Modify files:**
- `apps/find/screens/StattionProfile/index.tsx` — add green "Coffee Streak" bar if store is partner
- `apps/find/App.tsx` — register CoffeeStreak + ScanReceipt screens in navigator
- `apps/find/package.json` — add `expo-image-manipulator` if not present

**Store card tag:** On any screen showing store cards (search results, favorites, nearby), if `store.isStreakPartner === true`, show a small green tag/badge "Coffee Streak" on the card. This requires checking where store cards are rendered and adding a conditional badge.

**StationProfile streak bar:**
- Positioned below the "Get Directions / Share" buttons, above "Search products"
- Green background (`#f0fdf4`), coffee cup icon, text: "Coffee Streak — Buy 7 days in a row → get 1 FREE coffee!", chevron right
- Tapping navigates to CoffeeStreak screen with `storeId` param

**CoffeeStreak screen (per-store):**
- Store info header: icon + store name + "Coffee Streak Partner" + "View Store" button
- 7-dot tracker card: Day 1–6 circles + FREE circle (filled = completed, empty = pending)
- Orange CTA: "Scan Today's Receipt" → navigate to ScanReceipt
- "How it works" section: 4 numbered steps + italic rules text

**ScanReceipt screen:**
- States: tips → camera → preview → processing (spinner) → result (success/failure)
- Compress image on device before upload (max 1600px, JPEG 80%)
- On success: navigate back, refresh streak data

---

## Key Design Decisions

1. **No admin involvement** — store owners self-manage their streak program
2. **No home screen banner** — discovery is organic through store cards and store detail
3. **Per-store streaks** — customer can have different streak progress at different stores
4. **Manual reward confirmation** — store owner physically confirms free coffee was given (no QR/coupon scanner integration)
5. **AI receipt validation** uses the tested script pattern from `testing/receipt-comparison/ai-receipt-extract.js`
6. **Streak reset on toggle-off** — if store owner disables streak, all pending/active streaks at that store are cancelled and customers notified
7. **One scan per day per store** — atomic MongoDB operation prevents duplicates

---

## Questions to Confirm Before Coding

1. **Multiple stores:** Can a customer maintain streaks at multiple stores simultaneously? (Plan assumes YES — independent per-store streaks)
2. **Store owner with multiple stores:** The toggle is per-store, right? Each store independently? (Plan assumes YES)
3. **What happens on missed day?** Does streak reset to Day 0 or just pause? (Plan assumes reset via cron job, matching the "Streak may reset if day missed" rule)
4. **Free coffee value cap?** Is there a `maxRedemptionValue` or is it just "1 free coffee, any price"?
5. **Receipt from today only?** Or can yesterday's receipt count if scanned before 1 AM? (Plan assumes today only, based on user timezone)

---

## Implementation Order

```
Phase 1: Backend (models, services, endpoints, cron)
   ↓
Phase 2: Cart-Sync (Settings menu item, CoffeeStreakProgram screen)
   ↓
Phase 3: FIND App (store tag, streak bar, CoffeeStreak screen, ScanReceipt)
   ↓
Phase 4: End-to-end testing with real receipts
```

---

## Files That Already Exist (Reference Only)

- `testing/receipt-comparison/ai-receipt-extract.js` — tested AI extraction script (use as pattern for backend service)
- `packages/shared-types/dist/streakRecord.d.ts` — type definitions (built, may need updating)
- `packages/shared-types/dist/receiptScan.d.ts` — type definitions (built, may need updating)
- `docs/` — 8 previous planning docs (this document supersedes them for implementation decisions)

---

*This plan is the single source of truth for Coffee Streak implementation going forward.*
