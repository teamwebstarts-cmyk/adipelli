# Coffee Streak — Manual Testing Guide

**Last Updated:** 2026-03-28
**Status:** Ready for manual testing (all code complete, TypeScript 0 errors)

---

## Prerequisites

Before starting tests, ensure:

1. **Backend running**: `pnpm dev --filter service-backend`
2. **Web Admin running**: `pnpm dev --filter web-admin`
3. **Cart-Sync running**: `pnpm dev --filter web-warehouse`
4. **FIND app running**: `pnpm start --filter find`
5. **Environment variables set** in your `.env`:
   ```
   OPENROUTER_API_KEY=sk-or-v1-xxxxx
   OPENROUTER_PRIMARY_MODEL=nvidia/nemotron-nano-12b-v2-vl
   OPENROUTER_FALLBACK_MODEL=nvidia/nemotron-nano-12b-v2-vl
   OPENROUTER_SITE_URL=http://localhost:3000
   OPENROUTER_APP_NAME=adipelli-coffee-streak
   STREAK_MAX_DAYS=7
   STREAK_AI_CONFIDENCE_THRESHOLD=0.60
   ```
6. **MongoDB connected** and running
7. **Test user accounts** created in your database

---

## Test 1: Admin Setup — Enable Partner Store

**Goal:** Enable a store as a Coffee Streak partner so customers can scan receipts there.

### Steps

1. **Login to Web Admin** (Admin account)
   - Go to `http://localhost:3000/admin` (or your Web Admin URL)
   - Log in as admin user

2. **Navigate to Store List**
   - Click sidebar: **Admin > Stores** (or **Admin > Store List**)

3. **Select a Store**
   - Click on any store to open the detail modal
   - Look for the **"Coffee Streak Partner"** section in the modal

4. **Enable Streak Partner**
   - Toggle the **"Coffee Streak Partner"** switch to ON
   - Verify the **Status** column shows "Active" badge (green)
   - Save changes

5. **Expected Result**
   - Store now appears in the partner stores list
   - FIND app customers can now scan receipts from this store
   - **Verify in Web Admin**: Go to **Loyalty Program > Partner Stores** → store should be listed as "Active"

---

## Test 2: Customer Journey — Scan Receipt (Day 1)

**Goal:** Scan the first receipt for a new streak.

### Steps

1. **Login to FIND App** (Customer account)
   - Open FIND app
   - Log in as customer user

2. **View Dashboard**
   - Go to Dashboard screen
   - Look for the **Coffee Streak card** showing "Buy coffee 7 days in a row → get 1 FREE"
   - Tap **"Start My Streak"** or go to **Coffee Streak** tab

3. **Navigate to Scan Receipt**
   - Tap **"Scan Today's Receipt"** button
   - You should see a **Tips screen** with:
     - ✓ Place receipt on flat surface
     - ✓ Full receipt visible
     - ✓ Good lighting, no shadows
     - ✓ Include store name and items

4. **Take a Photo**
   - Tap **"Open Camera"**
   - Point camera at a real receipt from the enabled partner store
   - Frame the receipt in the dashed box
   - Tap the white circle button to capture

5. **Processing**
   - You'll see "Analyzing your receipt..." message
   - AI Vision (OpenRouter) extracts: store name, items, transaction ID, date, total amount
   - This takes 3-10 seconds depending on network

6. **Expected Results (Success)**
   - ✅ **Success screen** shows: "Day 1 of 7"
   - ✅ Message: "Receipt scanned successfully. Keep it up!"
   - ✅ Streak card now shows "Day 1" with 1 filled dot
   - ✅ Push notification: "Streak started! ☕ 1/7"

7. **If Receipt Rejected**
   - ❌ **Failure screen** with reason:
     - "Store isn't in the program yet" → Store not marked as partner
     - "Already scanned today" → Double-tap within same day
     - "Duplicate receipt" → Receipt already used
     - "Wrong date" → Receipt not from today
     - "No coffee found" → Items list doesn't have coffee

---

## Test 3: Customer Journey — Continue Streak (Days 2–6)

**Goal:** Accumulate days to reach Day 7.

### Steps (Repeat for Days 2, 3, 4, 5, 6)

1. **Day 2 onwards**
   - Wait until next calendar day
   - Open FIND app
   - Go to **Coffee Streak** screen
   - Tap **"Scan Today's Receipt"**
   - Take photo of receipt from **SAME store** as Day 1
   - Expected: Day count increments (2/7, 3/7, etc.)

2. **Progress Tracking**
   - Dashboard **StreakCard** shows:
     - Green dots for completed days
     - Empty dots for remaining days
     - "Day X of 7" badge
   - **Rewards screen** shows streak banner with current day

3. **Verify Partner Store**
   - Each day, must be same store as Day 1
   - If you scan a different store:
     - New streak starts for that store
     - Previous streak remains paused (not reset)

---

## Test 4: Milestone — Day 7 Complete

**Goal:** Reach Day 7 and earn the free coffee reward.

### Steps

1. **After Day 6 scan successful**
   - Next day, take receipt from same partner store
   - Scan receipt
   - System automatically detects 7/7 complete

2. **Expected Result on Success**
   - ✅ **"🎉 Streak Complete!"** message
   - ✅ Reward banner: "Visit [Store Name] to claim your free coffee!"
   - ✅ **StreakCard** now shows:
     - All 7 dots filled + last dot has special styling
     - Button changes to **"Claim Reward"**
   - ✅ Push notification: "Streak complete! ☕☕☕ Claim your free coffee!"
   - ✅ **Web Admin > Streak Analytics**: "Completed Streaks" count increments

---

## Test 5: Store Owner — Confirm Reward

**Goal:** Owner confirms free coffee was physically given to customer.

### Steps

1. **Login to Cart-Sync** (Store Owner/Manager account)
   - Go to `http://localhost:3001` (Cart-Sync URL)
   - Log in as owner or store manager of the partner store

2. **Navigate to Streak Completions**
   - Click sidebar: **Loyalty > Streak Completions**
   - You should see a list of customers with completed streaks

3. **Find the Customer**
   - Look for the customer name who just completed the 7-day streak
   - Card shows:
     - Customer name + avatar (first initial)
     - Customer email
     - Store name
     - Green badge: "Completed 7-day streak at [Store]"

4. **Confirm Free Coffee Given**
   - Tap **"Confirm — Coffee Given"** button
   - Confirmation modal appears asking: "Give free coffee to [Customer Name]?"
   - Read confirmation: "This confirms the reward for completing their 7-day streak"
   - Tap **"Confirm — Coffee Given"** in modal

5. **Expected Result**
   - ✅ Toast: "Reward confirmed! Customer has been notified."
   - ✅ Customer disappears from "Pending Rewards" list
   - ✅ Appears in **"Previously Redeemed"** section below
   - ✅ Status badge changes to **"Redeemed"** (green)

6. **Backend Actions**
   - Streak marked as "redeemed"
   - Streak counter resets to 0
   - Customer can start new streak immediately

---

## Test 6: Customer — Reward Confirmation

**Goal:** Verify customer receives push notification and can start a new cycle.

### Steps

1. **Check FIND App**
   - Customer should receive push notification:
     - "Your free coffee has been confirmed! ☕"
   - Dashboard **StreakCard** now shows:
     - "Coffee Streak" (reset state)
     - "Buy coffee 7 days in a row → get 1 FREE"
     - Button: **"Start My Streak"**

2. **Verify Previous Streak Data**
   - Go to **Coffee Streak** detail screen
   - **"Recent Scans"** section still shows all scans from the completed cycle
   - No data is deleted; just the streak counter resets

3. **Start New Cycle**
   - Can immediately start a new 7-day streak at any partner store
   - Can scan same store or different partner store

---

## Test 7: Admin — Review Flagged Receipts

**Goal:** Test the low-confidence receipt review workflow.

### Prerequisites

- Scan a receipt with very low confidence or unclear AI extraction
- Receipt should be flagged for review in the backend

### Steps

1. **Login to Web Admin**

2. **Navigate to Flagged Receipts**
   - Click sidebar: **Loyalty Program > Flagged Receipts**
   - You should see a table with flagged receipts

3. **Filter by Status**
   - Tabs at top: "All Flagged", "Pending Review", "Approved", "Rejected"
   - Start with **"Pending Review"** tab

4. **Review a Receipt**
   - Click the **eye icon** (View/Review) on a row
   - Modal opens showing:
     - Customer name + email
     - Store name
     - Receipt date
     - Total amount
     - Transaction ID
     - Extracted items list
     - **Receipt image** (can zoom)
     - Confidence level (HIGH/MEDIUM/LOW)

5. **Approve Receipt**
   - If receipt is valid:
     - Tap **"Approve"** button
     - Toast: "Receipt approved"
     - Receipt moves to "Approved" tab
     - Streak day is awarded to customer

6. **Reject Receipt**
   - If receipt is invalid:
     - Tap **"Reject"** button
     - Fill in reason (optional)
     - Tap **"Reject"** in modal
     - Toast: "Receipt rejected"
     - Receipt moves to "Rejected" tab
     - If day was already awarded, it's reverted

7. **Quick Approve (Inline)**
   - In "Pending Review" tab, can click green checkmark icon in "Actions" column
   - Approves without opening modal

8. **Verify Admin Changes**
   - Go to **Loyalty Program > Streak Analytics**
   - Numbers update based on approvals/rejections

---

## Test 8: Admin — Analytics Dashboard

**Goal:** Verify analytics and monitoring.

### Steps

1. **Go to Analytics**
   - Web Admin → **Loyalty Program > Streak Analytics**

2. **Verify Stat Cards** (4 cards)
   - **Active Streaks**: Count of customers currently on a streak (Day 1–6)
   - **Completed Streaks**: Customers who hit Day 7, awaiting reward claim
   - **Total Redeemed**: Completed rewards (owner confirmed)
   - **Flagged Receipts**: Low-confidence receipts pending review

3. **How It Works Section**
   - Shows 4-step explanation of the program
   - Confirms workflow for owners and customers

4. **Refresh Button**
   - Click **"Refresh"** to reload stats
   - Verify numbers update if you've completed tests above

---

## Test 9: Edge Cases

### 9A: Double-Tap Prevention

**Goal:** Verify can't scan same receipt twice in one day.

1. Scan a receipt
2. Immediately scan a **different** receipt
3. Second scan should fail with: "You already scanned a receipt today"
4. Come back tomorrow to continue streak

### 9B: Duplicate Receipt

**Goal:** Verify can't reuse a receipt across different cycles.

1. Scan Receipt A on Day 1
2. Days later, try to scan the **same Receipt A** again
3. Should fail with: "This receipt has already been used"

### 9C: Date Mismatch

**Goal:** Verify can't use old receipts.

1. Try to scan a receipt from yesterday
2. Should fail with: "This receipt is from a different day"
3. Must be today's date

### 9D: No Coffee Found

**Goal:** Verify coffee item detection.

1. Scan a receipt with **no coffee** (e.g., food-only receipt)
2. Should fail with: "We couldn't find a coffee item"

### 9E: Different Store Breaks Streak

**Goal:** Verify streak requires same store.

1. Scan at Store A for Days 1–3
2. On Day 4, scan at Store B (different partner store)
3. Result:
   - Store A streak remains at Day 3 (paused, not broken)
   - New streak starts for Store B at Day 1
   - Can resume Store A streak later (within 24 hours of last scan)

---

## Test 10: Push Notifications

**Goal:** Verify push notifications trigger on key events.

### Expected Notifications

| Event | Notification |
|-------|--------------|
| First scan successful | "Streak started! ☕ 1/7" |
| Day 2–6 successful | "Keep it up! ☕ 3/7" (example day 3) |
| Day 7 complete | "Streak complete! ☕ Claim your free coffee!" |
| Owner confirms reward | "Your free coffee has been confirmed! ☕" |
| Streak manually reviewed & approved | "Receipt approved! Day X awarded." |
| Streak manually reviewed & rejected | "Receipt review complete. Streak adjusted." |

### Verify Notifications

1. **On FIND App**: Should appear as in-app alert or system notification
2. **Check Backend Logs**: `[Notification]` logs in service-backend show push calls
3. **Check Database**: `notifications` collection has records of sent notifications

---

## Monitoring & Debugging

### Backend Logs to Watch

```
[ReceiptAI] Starting analysis — image XKB, type=image/jpeg
[ReceiptAI] Success — model=nvidia/nemotron-nano-12b-v2-vl, store="...", confidence=0.95
[Streak] processScanReceipt — userId=..., timezone=America/New_York
[Streak] AI extracted — store=..., coffee=true, txnId=..., confidence=0.92
[Streak] Store matched — receipt_name => Matched Store Name (storeId)
[Streak] Streak incremented — userId=..., storeId=..., day=3/7
[StreakCtrl] Scan success — userId=..., day=3/7, completed=false
```

### Check Databases

**StreakRecord** (active streaks):
```bash
db.streakrecords.find({ status: 'active' }).pretty()
```

**ReceiptScan** (scan history):
```bash
db.receiptscans.find({ validationStatus: 'pending_review' }).limit(5).pretty()
```

**Notifications** (push notifications sent):
```bash
db.notifications.find({ type: 'streak' }).sort({ createdAt: -1 }).limit(10).pretty()
```

---

## Common Issues & Fixes

| Issue | Cause | Fix |
|-------|-------|-----|
| "OPENROUTER_API_KEY missing" | Env var not set | Add to `.env` and restart backend |
| "Store isn't in the program yet" | Store not enabled | Web Admin → Store List → toggle ON |
| "AI extraction failed" | Invalid receipt image | Ensure full receipt visible, good lighting |
| "Confidence too low" | Poor receipt quality | Retake photo or approve manually in admin |
| "Push notification didn't arrive" | Service not configured | Verify `sendPushNotification()` endpoint working |
| "Transaction ID mismatch" | Multiple IDs on receipt | AI picks best one; check FlaggedReceipts for alternatives |

---

## Test Checklist

- [ ] Test 1: Admin Setup — Enable Partner Store
- [ ] Test 2: Customer Journey — Scan Receipt (Day 1)
- [ ] Test 3: Customer Journey — Continue Streak (Days 2–6)
- [ ] Test 4: Milestone — Day 7 Complete
- [ ] Test 5: Store Owner — Confirm Reward
- [ ] Test 6: Customer — Reward Confirmation
- [ ] Test 7: Admin — Review Flagged Receipts
- [ ] Test 8: Admin — Analytics Dashboard
- [ ] Test 9A: Edge Case — Double-Tap Prevention
- [ ] Test 9B: Edge Case — Duplicate Receipt
- [ ] Test 9C: Edge Case — Date Mismatch
- [ ] Test 9D: Edge Case — No Coffee Found
- [ ] Test 9E: Edge Case — Different Store
- [ ] Test 10: Push Notifications

---

## Next Steps After Testing

1. **Note store name aliases** found during AI testing
   - Add to `store.streakConfig.aliases[]` in Web Admin

2. **Set appropriate thresholds** in `.env`
   - `STREAK_AI_CONFIDENCE_THRESHOLD` (currently 0.60)
   - `STREAK_MAX_DAYS` (currently 7)

3. **Configure business rules**
   - Max redemption value for free coffee
   - Which stores participate
   - Notification messaging

4. **Update privacy policy**
   - Disclose receipt scanning and AI processing

5. **Set up monitoring**
   - OpenRouter API cost alerts
   - Flagged receipts queue monitoring
   - Streak analytics dashboard alerts

---

**Document:** Coffee Streak — Manual Testing Guide
**Project:** Adipelli
**Status:** Ready for QA
