# Coffee Streak Reward — Complete Implementation Walkthrough

**Status:** ALL PHASES COMPLETE
**TypeScript:** Zero errors across all 3 apps
**Integration:** All frontend calls verified against backend endpoints
**Date:** 2026-03-28

---

## What Was Built

A full-stack coffee loyalty program: customers buy coffee at a partner store for 7 consecutive days, scan their receipt each day via AI Vision, and earn a free coffee. The store owner confirms the reward in their dashboard.

---

## Architecture Overview

```
FIND App (React Native)          Cart-Sync (React Web)           Web Admin (React Web)
   Customer Mobile                  Store Owner Dashboard           Admin Dashboard
        |                                  |                              |
        |   scan receipt                   |   confirm reward             |   review flagged
        |   view streak                    |   view completions           |   analytics
        |                                  |                              |
        +----------------------------------+------------------------------+
                                           |
                              service-backend (Express + MongoDB)
                                           |
                              +------------+------------+
                              |            |            |
                         StreakRecord  ReceiptScan  AI Vision
                          (MongoDB)    (MongoDB)   (OpenRouter)
```

---

## Complete File Inventory

### Phase 1: Backend (`apps/service-backend/`)

| File | Type | Purpose |
|------|------|---------|
| `src/models/src/streakRecord.ts` | NEW | StreakRecord Mongoose model (userId+storeId unique) |
| `src/models/src/receiptScan.ts` | NEW | ReceiptScan model with txnId dedup index |
| `src/services/src/receiptAIService.ts` | NEW | OpenRouter AI Vision: analyzes receipt images |
| `src/services/src/streakService.ts` | NEW | Core business logic: 15-step validation, confirmReward, handleStoreStreakOff |
| `src/controller/src/streak.ts` | NEW | 10 REST endpoints (customer/owner/admin) |
| `src/models/src/index.ts` | MODIFIED | Registered streakRecord + receiptScan in Models class |
| `src/models/src/store.ts` | MODIFIED | Added isStreakPartner + streakConfig fields |
| `src/models/src/coupon.ts` | MODIFIED | Added 'streak_reward' type + streakRewardConfig |
| `src/models/src/user.ts` | MODIFIED | Added timezone + streakStats fields |
| `src/controller/src/index.ts` | MODIFIED | Mounted /streak routes after auth middleware |
| `src/services/src/scheduler.ts` | MODIFIED | Added 2 cron jobs (break stale + expire 90-day) |

### Phase 1: Shared Types (`packages/shared-types/`)

| File | Type | Purpose |
|------|------|---------|
| `src/streakRecord.ts` | NEW | IStreakRecord interface + STREAK_STATUSES |
| `src/receiptScan.ts` | NEW | IReceiptScan + enums (rejection reasons, validation, confidence) |
| `src/store.ts` | MODIFIED | Added isStreakPartner + streakConfig to IStore |
| `src/coupon.ts` | MODIFIED | Added 'streak_reward' to COUPON_TYPES, streakRewardConfig |
| `src/user.ts` | MODIFIED | Added timezone + streakStats to IUser |
| `src/index.ts` | MODIFIED | Exported new type files |

### Phase 2: FIND App (`apps/find/`)

| File | Type | Purpose |
|------|------|---------|
| `services/streak.ts` | NEW | Client streak service (getStatus, scanReceipt, getHistory, getRewardStatus) |
| `screens/Dashboard/StreakCard.tsx` | NEW | Dashboard widget: 3 states (no streak / active / completed) |
| `screens/CoffeeStreak/index.tsx` | NEW | Detail screen: 7-dot progress, partner stores, scan history |
| `screens/CoffeeStreak/ScanReceipt.tsx` | NEW | Camera + receipt scan: tips -> camera -> processing -> result |
| `services/index.ts` | MODIFIED | Exported streakService |
| `App.tsx` | MODIFIED | Added CoffeeStreak + ScanReceipt screens, push notification handling |
| `screens/Dashboard/index.tsx` | MODIFIED | Added StreakCard component + streak data fetch |
| `screens/Rewards/index.tsx` | MODIFIED | Added streak banner + streak data fetch |
| `package.json` | MODIFIED | Added expo-image-manipulator dependency |

### Phase 3: Web Admin (`apps/web-admin/`)

| File | Type | Purpose |
|------|------|---------|
| `services/streak.ts` | NEW | Admin streak service (analytics, flagged receipts, review) |
| `screens/streak/StreakAnalytics.tsx` | NEW | 4 stat cards + how-it-works section |
| `screens/streak/FlaggedReceipts.tsx` | NEW | Flagged receipt table with approve/reject modal |
| `screens/streak/PartnerStores.tsx` | NEW | Partner store list with enrollment details |
| `sidebarConfig.ts` | MODIFIED | Added LOYALTY PROGRAM section (3 items) |
| `routes/allRoutes.tsx` | MODIFIED | Added 3 streak routes |
| `screens/Dashboard/Dashboard.tsx` | MODIFIED | Added streak analytics widget below main stats |
| `screens/store/StoreList.tsx` | MODIFIED | Added Streak column + partner toggle in detail modal |
| `services/index.ts` | MODIFIED | Exported streakService |

### Phase 4: Cart-Sync (`apps/web-warehouse/`)

| File | Type | Purpose |
|------|------|---------|
| `services/streak.ts` | NEW | Owner streak service (completions, confirmReward, activity) |
| `screens/streak/StreakCompletions.tsx` | NEW | Customer list + "Confirm — Coffee Given" button |
| `sidebarConfig.ts` | MODIFIED | Added Loyalty section (OWNER/STORE_MANAGER only) |
| `routes/allRoutes.tsx` | MODIFIED | Added streak/completions route with role guard |
| `screens/Dashboard/DemandAnalytics.tsx` | MODIFIED | Added green streak banner for owners |
| `services/index.ts` | MODIFIED | Exported streakService |

---

## API Endpoints (10 total)

### Customer (FIND App)
| Method | Path | Purpose |
|--------|------|---------|
| GET | `/streak/status` | Current streak + partner stores |
| POST | `/streak/scan` | Upload receipt (multipart/form-data) |
| GET | `/streak/history` | Scan history (last 50) |
| GET | `/streak/reward/status` | Pending reward claims |

### Store Owner (Cart-Sync)
| Method | Path | Purpose |
|--------|------|---------|
| GET | `/streak/owner/completions` | Customers who completed streak |
| POST | `/streak/owner/confirm-reward` | Confirm free coffee given |
| GET | `/streak/owner/activity` | Today's scans, active streaks, redeemed count |

### Admin (Web Admin)
| Method | Path | Purpose |
|--------|------|---------|
| GET | `/streak/admin/analytics` | Aggregate analytics |
| GET | `/streak/admin/flagged` | Flagged receipts for review |
| PUT | `/streak/admin/receipts/:id/review` | Approve or reject flagged receipt |

---

## End-to-End Flow

### Happy Path
1. **Admin** enables streak partner for a store in Web Admin (Store List -> Detail -> Toggle)
2. **Customer** opens FIND app -> sees streak card on Dashboard
3. **Customer** buys coffee -> taps "Scan Receipt" -> photographs receipt
4. **AI Vision** extracts store name, items, transaction ID, date
5. **Backend** validates: partner store? coffee item? today's date? not duplicate?
6. **Streak increments** Day 1 -> Day 2 -> ... -> Day 7
7. **Day 7**: Streak marked "completed", customer sees reward banner
8. **Customer** visits the SAME store physically
9. **Store Owner** opens Cart-Sync -> Streak Completions -> sees customer
10. **Store Owner** taps "Confirm — Coffee Given"
11. **Backend**: marks redeemed, resets streak, sends push to customer
12. **Customer** receives push: "Your free coffee has been confirmed!"
13. **Streak resets** to Day 0 — customer can start a new cycle

### Edge Cases Handled
- **Double tap**: Atomic `findOneAndUpdate` prevents duplicate increments
- **Duplicate receipt**: Composite unique index (txnId + storeId + date)
- **No transaction ID**: Soft key fallback (store + date + amount + items)
- **Low confidence AI**: Flagged for admin review, streak still counts (optimistic)
- **Missed day**: Cron job at 1 AM breaks stale streaks
- **Store turns off**: All pending rewards expired, customers notified
- **90-day unclaimed**: Safety net cron expires ancient rewards

---

## What Requires YOUR Manual Help

### Before First Deploy (REQUIRED)

1. **Add environment variables** to your `.env` or deployment config:
   ```
   OPENROUTER_API_KEY=sk-or-v1-...          # Get from openrouter.ai
   OPENROUTER_PRIMARY_MODEL=nvidia/nemotron-nano-12b-v2-vl
   OPENROUTER_FALLBACK_MODEL=nvidia/nemotron-nano-12b-v2-vl
   OPENROUTER_SITE_URL=https://yourdomain.com
   OPENROUTER_APP_NAME=adipelli-coffee-streak
   STREAK_MAX_DAYS=7
   STREAK_AI_CONFIDENCE_THRESHOLD=0.60
   ```

2. **Get an OpenRouter API key**: Sign up at openrouter.ai -> API Keys -> Create key

3. **Test AI with real receipts**: Run `testing/receipt-comparison/ai-receipt-extract.js` with actual coffee receipts from target partner stores. Note store name variations for aliases.

4. **Enable at least one partner store**: In Web Admin -> Store List -> click a store -> toggle "Coffee Streak Partner" ON

5. **Install fuse.js** (if not already in node_modules):
   ```bash
   pnpm install --filter service-backend
   ```

6. **GCS bucket**: Ensure your Google Cloud Storage bucket is configured for receipt image uploads (same bucket used for other file uploads)

### Before App Store Submission

7. **Camera permission description**: Verify `apps/find/app.json` has camera permission strings for iOS (NSCameraUsageDescription) — needed for receipt scanning

8. **Privacy policy update**: Add disclosure about receipt image scanning and AI processing

### Business Decisions Needed

9. **Who pays for the free coffee?** Store absorbs? Platform subsidizes? Split?

10. **Max redemption value** for the free coffee coupon (field exists: `streakRewardConfig.maxRedemptionValue`)

11. **Which stores participate?** Enable via Web Admin store detail toggle

12. **Store name aliases**: After testing AI on real receipts, add any name variations to each store's `streakConfig.aliases` array

### Ongoing Monitoring

13. **OpenRouter costs**: Set billing alert at your budget threshold
14. **Flagged receipts queue**: Check Web Admin -> Flagged Receipts regularly
15. **Streak analytics**: Monitor via Web Admin -> Streak Analytics

---

## Verification Checklist

- [x] TypeScript compiles: service-backend (0 errors)
- [x] TypeScript compiles: web-admin (0 errors)
- [x] TypeScript compiles: web-warehouse (0 errors)
- [x] All FIND app endpoints map to backend routes
- [x] All Web Admin endpoints map to backend routes
- [x] All Cart-Sync endpoints map to backend routes
- [x] Shared types consistent across all packages
- [x] FIND App: CoffeeStreak + ScanReceipt screens registered
- [x] FIND App: Push notification handlers for streak events
- [x] FIND App: Dashboard StreakCard integrated
- [x] FIND App: Rewards screen streak banner integrated
- [x] FIND App: expo-image-manipulator installed
- [x] Web Admin: LOYALTY PROGRAM sidebar section
- [x] Web Admin: Dashboard streak widget (4 cards)
- [x] Web Admin: Streak Analytics page
- [x] Web Admin: Partner Stores page
- [x] Web Admin: Flagged Receipts page with approve/reject
- [x] Web Admin: Store detail modal streak partner toggle
- [x] Web Admin: StoreList "Streak" column
- [x] Cart-Sync: Streak Completions screen with confirm button
- [x] Cart-Sync: Dashboard streak banner (owner only)
- [x] Cart-Sync: Sidebar entry (OWNER/STORE_MANAGER only)
- [x] Backend: StreakRecord + ReceiptScan models
- [x] Backend: AI Vision service (OpenRouter)
- [x] Backend: Streak service (15-step validation)
- [x] Backend: 10 REST endpoints (customer/owner/admin)
- [x] Backend: Cron jobs (break stale + expire 90-day)
- [x] Backend: Store model streak fields
- [x] Backend: User model streak fields
- [x] Backend: Coupon model streak_reward type

---

*Document: Coffee Streak Reward — Complete Implementation Walkthrough*
*Project: Adipelli*
*Generated: 2026-03-28*
