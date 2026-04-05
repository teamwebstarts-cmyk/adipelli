# UI & Schema Integration Guide — Coffee Streak Reward

**Purpose:** Exact UI components, screen locations, color usage, and database schema additions
needed to integrate the Coffee Streak feature into the existing Adipelli codebase.
**Scope:** FIND app + Cart-Sync app + Web Admin + Service Backend models
**Last Updated:** 2026-03-27

---

## Table of Contents

1. [Existing UI System Summary](#1-existing-ui-system-summary)
2. [FIND App — UI Integration](#2-find-app--ui-integration)
3. [Cart-Sync App — UI Integration](#3-cart-sync-app--ui-integration)
4. [Web Admin — UI Integration](#4-web-admin--ui-integration)
5. [Database Schema Additions](#5-database-schema-additions)
6. [Shared Types](#6-shared-types)
7. [Navigation Changes](#7-navigation-changes)
8. [What NOT to Touch](#8-what-not-to-touch)

---

## 1. Existing UI System Summary

Before building anything, understand the existing design system:

### Colors (from `apps/find/theme/colors.ts`)
```
Primary (dark green):  #166534   — headers, nav bar, primary buttons
Primary Light:         #15803d   — hover/active states
Primary Dark:          #14532d   — pressed states, LinearGradient end
Accent (orange):       #ea580c   — CTAs, highlights, "Scan Now" buttons
Accent Light:          #f97316   — orange hover
Primary Tint:          #dcfce7   — light green backgrounds/cards
Tint Border:           #bbf7d0   — card borders
```

### Key UI Patterns Already in Codebase
| Pattern | Where It Exists | Reuse For |
|---------|----------------|-----------|
| LinearGradient card (`#166534` → `#14532d`) | Rewards screen ScratchCard | Streak progress card |
| Orange CTA button (`#ea580c`) | Rewards screen | "Scan Receipt" button |
| 2-tab header (Available / My Coupons) | `Rewards/index.tsx` | Basis for streak section |
| Pull-to-refresh (RefreshControl) | Every list screen | Streak history list |
| DeviceEventEmitter cross-screen sync | `rewards_updated` event | `streak_updated` event |
| expo-camera barcode scanner | CouponScanner (Cart-Sync) | Receipt camera view |
| Stat cards (icon + number + label) | Web Admin Dashboard | Streak analytics widget |
| Recharts bar chart with time filter | Web Admin Dashboard | Streak scan volume chart |
| Toggle.tsx | Web Admin common | Streak partner toggle on stores |
| Sidebar section headers | `sidebarConfig.ts` | LOYALTY PROGRAM section |

---

## 2. FIND App — UI Integration

### 2.1 Dashboard — Streak Card (new component)

**File to modify:** `apps/find/screens/Dashboard/index.tsx`
**New component to create:** `apps/find/screens/Dashboard/StreakCard.tsx`
**Position:** Below the category grid, above the product list

**When streak is active (Day 1–6):**
```
┌──────────────────────────────────────────────────────┐  ← LinearGradient #166534→#14532d
│  ☕  Coffee Streak                          Day 4/7  │
│                                                      │
│   ●   ●   ●   ●   ○   ○   ○                        │  ← 4 filled, 3 empty circles
│   1   2   3   4   5   6  FREE                       │
│                                                      │
│          [ Scan Today's Receipt ]                    │  ← #ea580c orange button
└──────────────────────────────────────────────────────┘
```

**When no active streak:**
```
┌──────────────────────────────────────────────────────┐
│  ☕  Coffee Streak                                   │
│  Buy coffee 7 days in a row → get 1 FREE             │
│          [ Start My Streak ]                         │
└──────────────────────────────────────────────────────┘
```

**When Day 7 completed (reward waiting):**
```
┌──────────────────────────────────────────────────────┐  ← pulsing green glow
│  🎉  You earned a FREE coffee!                       │
│  Visit [Store Name] to claim your free coffee.       │
│          [ Claim Reward → ]                          │
└──────────────────────────────────────────────────────┘
```

**Props:** `{ streak: IStreakRecord | null, onScanPress: () => void, onClaimPress: () => void }`

---

### 2.2 Rewards Tab — Streak Section (modify existing screen)

**File to modify:** `apps/find/screens/Rewards/index.tsx`
**Position:** Insert at the very top of the ScrollView, above the tab row

**Active streak:**
```
REWARDS SCREEN
──────────────────────────────────────────────────────
☕  Your Coffee Streak
──────────────────────────────────────────────────────
  ○ ─→ ● ─→ ● ─→ ● ─→ ● ─→ ○ ─→ 🎁
  1      2      3      4      5      6    FREE

  Day 5 of 7 — 2 more days for FREE coffee!

           [ ☕  Scan Today's Receipt ]    ← #ea580c
──────────────────────────────────────────────────────
[ Available ]        [ My Coupons ]        ← existing tabs (unchanged)
──────────────────────────────────────────────────────
(existing coupon content)
```

**Day 7 done — reward pending confirmation:**
```
──────────────────────────────────────────────────────
🎉  FREE COFFEE EARNED! — Visit [Store Name] to claim →
──────────────────────────────────────────────────────
```

**No active streak:**
```
──────────────────────────────────────────────────────
☕  Coffee Streak  — Buy 7, get 1 free
  [ Start My Streak ]
──────────────────────────────────────────────────────
```

**Integration note:** When the streak is completed (Day 7), the Rewards tab shows a banner:
"Visit [Store Name] to claim your free coffee." The reward is NOT a coupon/QR code —
it is confirmed directly by the shop owner via the Cart-Sync "Streak Completions" screen.
The `claimStatus()` API call (`GET /api/v1/streak/reward/status`) is used to check if the
reward is still pending or has been confirmed.

---

### 2.3 New Screen: Coffee Streak Detail

**File to create:** `apps/find/screens/CoffeeStreak/index.tsx`
**Navigate from:** Streak card (Dashboard) or streak section (Rewards tab)

```
┌─────────── Coffee Streak ─────────────┐  ← header bg: #166534
│  ←  Back                              │
├───────────────────────────────────────┤
│                                       │
│   ○ ─ ● ─ ● ─ ● ─ ● ─ ○ ─ 🎁       │  ← circles row
│   1   2   3   4   5   6   FREE        │
│                                       │
│   Day 5 of 7  ·  2 more to go!        │
│                                       │
│      [ ☕ Scan Today's Receipt ]      │  ← full-width orange button
│                                       │
├─────── Your Streak History ───────────┤
│  ✓ Day 1 — Blue Tokai  — 23 Mar      │
│  ✓ Day 2 — Third Wave  — 24 Mar      │
│  ✓ Day 3 — Blue Tokai  — 25 Mar      │
│  ✓ Day 4 — Starbucks   — 26 Mar      │
│  ✓ Day 5 — Blue Tokai  — 27 Mar      │
│  ○ Day 6 — (tomorrow)                │
│  ○ Day 7 — FREE COFFEE →             │
├───────────────────────────────────────┤
│  How it works          [▼ expand]     │
│  Find partner stores   [map →]        │
└───────────────────────────────────────┘
```

---

### 2.4 New Screen: Scan Receipt

**File to create:** `apps/find/screens/CoffeeStreak/ScanReceipt.tsx`
**Navigate from:** Any "Scan Today's Receipt" button

**5 UI states — one screen, conditional rendering:**

| State | What Shows |
|-------|-----------|
| `tips` | Tips overlay + "Open Camera" + "Upload from Gallery" |
| `camera` | Live camera feed + receipt frame guide + Capture button |
| `preview` | Photo preview + "Submit" + "Retake" |
| `processing` | Spinner + "Analysing your receipt..." |
| `result` | Success or failure card with specific message |

**SUCCESS result:**
```
┌──────────────────────────────────────┐
│               ✅                     │
│       Receipt Validated!             │
│                                      │
│  Store:  Blue Tokai Coffee           │
│  Item:   Cappuccino                  │
│  Date:   Today                       │
│  Ref:    TXN-00042                   │
│                                      │
│  ☕ Day 5 of 7  —  2 more to go!    │
│                                      │
│         [ Continue ]                 │
└──────────────────────────────────────┘
```

**FAILURE results — exact messages per reason:**
```
ALREADY_SCANNED_TODAY:
  "You already scanned a receipt today.
   Come back tomorrow to keep your streak!"

DUPLICATE_RECEIPT:
  "This receipt has already been used.
   Each receipt can only be scanned once."

STORE_NOT_PARTNER:
  "This store isn't in the program yet."
  [ Find partner stores near me → ]

DATE_MISMATCH:
  "This receipt is from a different day.
   Only today's receipts count."

COFFEE_NOT_FOUND:
  "We couldn't find a coffee item here.
   Make sure your coffee is on the receipt."

pending_review:
  "Your receipt is under review.
   We'll notify you in a few hours.  ☕"
```

**Image pre-processing (on device before upload):**
```typescript
// Using expo-image-manipulator (already in RN Expo projects, check first):
const result = await manipulateAsync(
  uri,
  [{ resize: { width: 1600 } }],
  { compress: 0.8, format: SaveFormat.JPEG }
);
// Auto-rotation is handled by expo-camera EXIF reading
```

---

### 2.5 New Service File

**File to create:** `apps/find/services/streak.ts`

Follows the same Axios pattern as `apps/find/services/coupon.ts`:
```typescript
getStatus()          → GET  /api/v1/streak/status
scanReceipt(formData)→ POST /api/v1/streak/scan/image  (multipart/form-data)
getHistory()         → GET  /api/v1/streak/history
claimStatus()        → GET  /api/v1/streak/reward/status
```

---

## 3. Cart-Sync App — UI Integration

### 3.1 Dashboard — Streak Partner Banner

**File to modify:** `apps/cart-sync/screens/Dashboard/index.tsx`
**Position:** Below the main stats row, above the product grid
**Condition:** Only render if `store.isStreakPartner === true`

```
┌────────────────────────────────────────────────┐  ← #166534 bg
│  ☕  Streak Partner Program                    │
│                                                │
│  8 customers scanned receipts here today       │
│  3 streak rewards confirmed this week          │
│                                                │
│         [ View Streak Completions → ]          │  ← #ea580c orange button
└────────────────────────────────────────────────┘
```

The "View Streak Completions →" button navigates to the new Streak Completions screen (§3.2).

If `store.isStreakPartner === false`: render nothing here.

---

### 3.2 Streak Completions Screen (NEW)

**File to create:** `apps/cart-sync/screens/StreakCompletions/index.tsx`
**Accessible from:** Dashboard banner "View Streak Completions →" button
**Purpose:** Shows all customers who completed their 7-day streak AT THIS STORE and have not yet claimed their free coffee.

```
┌─────────── Streak Completions ─────────────┐  ← header bg: #166534
│  ←  Back                                   │
├────────────────────────────────────────────┤
│  Customers who earned a free coffee here   │
│                                            │
│  ┌──────────────────────────────────────┐  │
│  │ [Avatar]  Aisha Sharma               │  │
│  │           7 days completed           │  │
│  │           Completed: 27 Mar 2026     │  │
│  │   [ Confirm — Coffee Given ✓ ]       │  │  ← #ea580c orange button
│  └──────────────────────────────────────┘  │
│                                            │
│  ┌──────────────────────────────────────┐  │
│  │ [Avatar]  Rohan Mehta                │  │
│  │           7 days completed           │  │
│  │           Completed: 26 Mar 2026     │  │
│  │   [ Confirm — Coffee Given ✓ ]       │  │
│  └──────────────────────────────────────┘  │
│                                            │
└────────────────────────────────────────────┘
```

**Empty state (all rewards confirmed):**
```
┌────────────────────────────────────────────┐
│              ☕                            │
│   No pending streak rewards               │
│   All earned coffees have been            │
│   confirmed. Great job!                   │
└────────────────────────────────────────────┘
```

**Row fields:**
- Customer profile photo / avatar (initials fallback)
- Customer name
- "7 days completed"
- Completion date (e.g., "Completed: 27 Mar 2026")
- "Confirm — Coffee Given" button (`#ea580c`)

**On "Confirm — Coffee Given" tap:**
1. Call `POST /api/v1/streak/owner/confirm-reward` with `{ streakRecordId }`
2. Show inline success indicator on the row
3. Row fades out and removes from list after confirmation
4. Customer receives push notification: "Your free coffee has been confirmed! ☕"

**Data fetch:**
- `GET /api/v1/streak/owner/completions` — returns array of pending completions for this store
- Pull-to-refresh (RefreshControl) — same pattern as other list screens
- Only call if `store.isStreakPartner === true`

**Navigation:**
- Add to Cart-Sync stack navigator (not a new tab — accessible from Dashboard)

---

## 4. Web Admin — UI Integration

### 4.1 Sidebar — New LOYALTY PROGRAM Section

**File to modify:** `apps/web-admin/sidebarConfig.ts`
**Position:** After "COUPON MANAGEMENT" section, before "USER MANAGEMENT" section

```typescript
// Add these entries:
{ title: 'LOYALTY PROGRAM', isHeader: true },
{ title: 'Streak Analytics',  to: '/streak/analytics',      icon: 'trending-up' },
{ title: 'Partner Stores',    to: '/streak/partner-stores',  icon: 'store' },
{ title: 'Flagged Receipts',  to: '/streak/flagged',         icon: 'alert-circle' },
```

Use icons already available in the project (Lucide icons — check existing usage for exact import names).

---

### 4.2 Dashboard — Streak Widget

**File to modify:** `apps/web-admin/screens/Dashboard/index.tsx`
**Position:** Add a second row of stat cards below existing 4 cards

```
ROW 1 (existing — unchanged):
┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│ Total Stores │  │ Active Stores│  │ Applications │  │Total Products│
└──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘

ROW 2 (new — streak stats):
┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│ Active       │  │ Completions  │  │ Rewards      │  │ Flagged      │
│ Streaks      │  │ Today        │  │ Redeemed     │  │ Receipts     │
│ ☕ 847       │  │ 🏆 34        │  │ 🎁 128       │  │ ⚠ 8          │
└──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘
```

Use existing stat card component/pattern — same CSS class, same structure.

---

### 4.3 Store Management — Partner Toggle

**File to modify:** `apps/web-admin/screens/store/StoreList.tsx`
**Add to:** (a) table column, (b) store edit/detail form

**(a) In the stores table — add a column:**
```
| Store Name  | City    | Status  | Streak Partner | Actions |
|-------------|---------|---------|----------------|---------|
| Blue Tokai  | Mumbai  | Active  | ✅ Partner      | Edit    |
| Starbucks   | Delhi   | Active  | —              | Edit    |
```

**(b) In the store edit form — add a new section:**
```
─── Streak Program ───────────────────────────────────────
  Streak Partner    [ OFF ●──── ON ]   ← Toggle.tsx
  (only active if store status is Active + Verified)

  Receipt name aliases:
  How the store name appears on customer receipts.
  [ Blue Tokai Coffee ] [ + Add alias ]

  Minimum coffee purchase:  ₹ [___]
──────────────────────────────────────────────────────────
```

Use existing `Toggle.tsx` from `apps/web-admin/components/common/Toggle.tsx`.

---

### 4.4 New Screen: Flagged Receipts

**File to create:** `apps/web-admin/screens/streak/FlaggedReceipts.tsx`

```
┌───────── Flagged Receipts ────────────────────────────────────────────┐
│  Low-confidence AI scans pending manual review                        │
│                                                                       │
│  [ All (12) ]  [ Pending (8) ]  [ Approved (3) ]  [ Rejected (1) ]   │
│                                                                       │
│  ┌──────────┬──────────┬───────┬───────────┬───────────────────────┐ │
│  │ User     │ Store    │ Date  │ Confidence│ Actions               │ │
│  ├──────────┼──────────┼───────┼───────────┼───────────────────────┤ │
│  │ J. Doe   │ Blue T.  │ Today │ 0.42 ⚠    │ [View] [✓ Approve]   │ │
│  │          │          │       │           │        [✗ Reject]     │ │
│  │ S. Khan  │ Unknown  │ Today │ 0.31 🔴   │ [View] [✓] [✗]       │ │
│  └──────────┴──────────┴───────┴───────────┴───────────────────────┘ │
└───────────────────────────────────────────────────────────────────────┘
```

**Receipt detail modal (on [View]):**
```
┌──────── Review Receipt ──────────────────────────────────────────┐
│                                                                  │
│  [ Receipt photo from GCS ]                                      │
│                                                                  │
│  AI Vision Extracted:                                                   │
│   Store:         "Blue Tokai Coffee Pvt Ltd"                     │
│   Matched store: Blue Tokai (Mumbai) ✓                           │
│   Transaction ID: null (not found)                               │
│   Date:          2026-03-27 ✓                                    │
│   Coffee item:   "Cappuccino" ✓                                  │
│   Total:         ₹180                                            │
│   Confidence:    0.42 ⚠                                          │
│                                                                  │
│  AI Notes: "Receipt header partially obscured by thumb."         │
│                                                                  │
│  [ ✓ Approve — award streak Day 4 ]                             │
│  [ ✗ Reject ]   Reason: [________________________]              │
└──────────────────────────────────────────────────────────────────┘
```

---

### 4.5 New Screen: Streak Analytics

**File to create:** `apps/web-admin/screens/streak/StreakAnalytics.tsx`

Reuse existing Recharts pattern from Dashboard:
- Bar chart: Daily scan volume (last 30 days) with time filter (7d, 30d, 3m)
- Bar chart: Streak completion rate over time
- Table: Top 10 partner stores by scan count
- Table: AI validation result breakdown (accepted % / flagged % / rejected %)

---

## 5. Database Schema Additions

### 5.1 New Model: StreakRecord

**File to create:** `apps/service-backend/src/models/src/streakRecord.ts`

```typescript
import mongoose, { Schema, Document } from 'mongoose';

export interface IStreakRecord extends Document {
  userId: mongoose.Types.ObjectId;
  currentStreak: number;
  longestStreak: number;
  totalCompletedCycles: number;
  status: 'active' | 'completed' | 'broken';
  lastScanDate: string | null;       // "YYYY-MM-DD" string — easy date comparison
  streakStartDate: Date | null;
  rewardIssuedAt?: Date;
  rewardCouponId?: mongoose.Types.ObjectId;
}

const StreakRecordSchema = new Schema<IStreakRecord>(
  {
    userId:               { type: Schema.Types.ObjectId, ref: 'User', required: true },
    currentStreak:        { type: Number, default: 0 },
    longestStreak:        { type: Number, default: 0 },
    totalCompletedCycles: { type: Number, default: 0 },
    status:               { type: String, enum: ['active', 'completed', 'broken'], default: 'active' },
    lastScanDate:         { type: String, default: null },
    streakStartDate:      { type: Date,   default: null },
    rewardIssuedAt:       { type: Date,   default: null },
    rewardCouponId:       { type: Schema.Types.ObjectId, ref: 'Coupon', default: null },
  },
  { timestamps: true }
);

StreakRecordSchema.index({ userId: 1 }, { unique: true });
StreakRecordSchema.index({ status: 1 });
StreakRecordSchema.index({ lastScanDate: 1 });

export const StreakRecord = mongoose.model<IStreakRecord>('StreakRecord', StreakRecordSchema);
```

---

### 5.2 New Model: ReceiptScan

**File to create:** `apps/service-backend/src/models/src/receiptScan.ts`

```typescript
import mongoose, { Schema, Document } from 'mongoose';

export interface IReceiptScan extends Document {
  userId:         mongoose.Types.ObjectId;
  streakRecordId: mongoose.Types.ObjectId;
  storeId:        mongoose.Types.ObjectId;
  normalizedTxnId: string | null;
  rawTxnId:        string | null;
  txnIdConfidence: 'HIGH' | 'MEDIUM' | 'LOW' | 'NONE';
  softKey:         string | null;
  receiptData: {
    merchantName:      string;
    receiptDate:       string;       // "YYYY-MM-DD"
    receiptTime:       string | null;
    items:             Array<{ name: string; price: number | null; quantity: number | null }>;
    totalAmount:       number | null;
    coffeeDetected:    string | null;
    aiConfidenceScore: number;
  };
  imageUrl:          string;
  validationStatus:  'valid' | 'rejected' | 'pending_review';
  rejectionReason:   string | null;
  streakDayAwarded:  number | null;
  flaggedForReview:  boolean;
  scanMethod:        'ai_image' | 'manual_review_override';
  deviceInfo:        { platform: string; appVersion: string };
}

const ReceiptScanSchema = new Schema<IReceiptScan>(
  {
    userId:         { type: Schema.Types.ObjectId, ref: 'User',        required: true },
    streakRecordId: { type: Schema.Types.ObjectId, ref: 'StreakRecord', required: true },
    storeId:        { type: Schema.Types.ObjectId, ref: 'Store',       required: true },

    normalizedTxnId:  { type: String, default: null },
    rawTxnId:         { type: String, default: null },
    txnIdConfidence:  { type: String, enum: ['HIGH', 'MEDIUM', 'LOW', 'NONE'], default: 'NONE' },
    softKey:          { type: String, default: null },

    receiptData: {
      merchantName:      { type: String },
      receiptDate:       { type: String },
      receiptTime:       { type: String, default: null },
      items:             [{ name: String, price: Number, quantity: Number }],
      totalAmount:       { type: Number, default: null },
      coffeeDetected:    { type: String, default: null },
      aiConfidenceScore: { type: Number, default: 0 },
    },

    imageUrl:         { type: String, required: true },
    validationStatus: { type: String, enum: ['valid', 'rejected', 'pending_review'], default: 'pending_review' },
    rejectionReason:  { type: String, default: null },
    streakDayAwarded: { type: Number, default: null },
    flaggedForReview: { type: Boolean, default: false },
    scanMethod:       { type: String, enum: ['ai_image', 'manual_review_override'], default: 'ai_image' },
    deviceInfo: {
      platform:   { type: String },
      appVersion: { type: String },
    },
  },
  { timestamps: true }
);

// PRIMARY deduplication: same receipt (txnId + store + date) cannot be used twice
ReceiptScanSchema.index(
  { normalizedTxnId: 1, storeId: 1, 'receiptData.receiptDate': 1 },
  { unique: true, sparse: true }   // sparse: true — nulls do not conflict
);
ReceiptScanSchema.index({ softKey: 1 },                      { sparse: true });
ReceiptScanSchema.index({ flaggedForReview: 1, createdAt: -1 });
ReceiptScanSchema.index({ userId: 1, createdAt: -1 });

export const ReceiptScan = mongoose.model<IReceiptScan>('ReceiptScan', ReceiptScanSchema);
```

---

### 5.3 Additions to Existing Store Model

**File to modify:** `apps/service-backend/src/models/src/store.ts`
**Add inside the schema definition object (after last field, before closing brace):**

```typescript
isStreakPartner: { type: Boolean, default: false, index: true },
streakConfig: {
  aliases:           [{ type: String }],
  minPurchaseAmount: { type: Number, default: 0 },
  enrolledAt:        { type: Date,   default: null },
  isActive:          { type: Boolean, default: true },
},
```

Backwards compatible — existing stores get `isStreakPartner: false` by default.

---

### 5.4 Additions to Existing Coupon Model

**File to modify:** `apps/service-backend/src/models/src/coupon.ts`

Change:
```typescript
// FROM:
type: { type: String, enum: ['percentage', 'fixed', 'free_shipping'], required: true }

// TO:
type: { type: String, enum: ['percentage', 'fixed', 'free_shipping', 'streak_reward'], required: true }
```

Add field:
```typescript
streakRewardConfig: {
  maxRedemptionValue: { type: Number, default: null },
  partnerStoreOnly:   { type: Boolean, default: true },
},
```

---

### 5.5 Additions to Existing User Model

**File to modify:** `apps/service-backend/src/models/src/user.ts`
**Add after last existing field:**

```typescript
timezone:  { type: String, default: 'UTC' },
// Set from device on first streak scan: "Asia/Kolkata", "America/New_York", etc.

streakStats: {
  currentStreak:        { type: Number, default: 0 },
  totalCyclesCompleted: { type: Number, default: 0 },
  lastStreakActivity:    { type: Date,   default: null },
},
```

---

### 5.6 Register New Models

**File to modify:** `apps/service-backend/src/models/src/index.ts`

```typescript
// Add exports:
export { StreakRecord }  from './streakRecord';
export { ReceiptScan }  from './receiptScan';
```

---

## 6. Shared Types

### `packages/shared-types/src/streakRecord.ts` (new file)
```typescript
export const STREAK_STATUSES = ['active', 'completed', 'broken'] as const;
export type StreakStatus = typeof STREAK_STATUSES[number];

export interface IStreakRecord {
  _id: string;
  userId: string;
  currentStreak: number;
  longestStreak: number;
  totalCompletedCycles: number;
  status: StreakStatus;
  lastScanDate: string | null;
  streakStartDate: Date | null;
  rewardIssuedAt?: Date;
  rewardCouponId?: string;
  createdAt: Date;
  updatedAt: Date;
}
```

### `packages/shared-types/src/receiptScan.ts` (new file)
```typescript
export const RECEIPT_REJECTION_REASONS = [
  'DUPLICATE_RECEIPT', 'ALREADY_SCANNED_TODAY', 'STORE_NOT_PARTNER',
  'DATE_MISMATCH', 'COFFEE_NOT_FOUND', 'LOW_IMAGE_QUALITY', 'AI_FAILED',
] as const;
export type ReceiptRejectionReason = typeof RECEIPT_REJECTION_REASONS[number];

export interface IReceiptScan {
  _id: string;
  userId: string;
  streakRecordId: string;
  storeId: string;
  normalizedTxnId: string | null;
  txnIdConfidence: 'HIGH' | 'MEDIUM' | 'LOW' | 'NONE';
  receiptData: {
    merchantName: string;
    receiptDate: string;
    coffeeDetected: string | null;
    totalAmount: number | null;
    aiConfidenceScore: number;
  };
  imageUrl: string;
  validationStatus: 'valid' | 'rejected' | 'pending_review';
  rejectionReason: ReceiptRejectionReason | null;
  streakDayAwarded: number | null;
  flaggedForReview: boolean;
  createdAt: Date;
}
```

### `packages/shared-types/src/index.ts` — add exports:
```typescript
export * from './streakRecord';
export * from './receiptScan';
```

### `packages/shared-types/src/coupon.ts` — update constant:
```typescript
// FROM:
export const COUPON_TYPES = ["percentage", "fixed", "free_shipping"] as const;
// TO:
export const COUPON_TYPES = ["percentage", "fixed", "free_shipping", "streak_reward"] as const;
```

---

## 7. Navigation Changes

### FIND App — `apps/find/App.tsx`
Add two new screens to the stack navigator:
```typescript
<Stack.Screen name="CoffeeStreak" component={CoffeeStreakScreen} options={{ headerShown: false }} />
<Stack.Screen name="ScanReceipt"  component={ScanReceiptScreen}  options={{ headerShown: false }} />
```

Add to push notification handler (existing section):
```typescript
if (type === 'streak_reminder')  { navigationRef.navigate('CoffeeStreak'); }
if (type === 'streak_completed') { navigationRef.navigate('rewards'); }
```

### Web Admin — Router
Add three routes to the existing router config:
```typescript
<Route path="/streak/analytics"      element={<StreakAnalytics />} />
<Route path="/streak/partner-stores" element={<PartnerStores />} />
<Route path="/streak/flagged"        element={<FlaggedReceipts />} />
```

---

## 8. What NOT to Touch

| File | Reason — Do Not Touch |
|------|-----------------------|
| `apps/find/services/coupon.ts` | Streak reward redemption reuses existing coupon service as-is |
| `apps/find/screens/Rewards/index.tsx` | Only ADD a streak section block at the top. Do not change tabs, CouponCard, or state logic |
| `apps/cart-sync/screens/CouponScanner/index.tsx` | Not used for streak reward redemption. Do not add streak logic here |
| `apps/service-backend/src/controller/src/coupon.ts` | Not modified for streak rewards — redemption happens via new confirm-reward endpoint |
| `apps/service-backend/src/models/src/couponRedemption.ts` | Not used for streak reward confirmation — confirmation is tracked directly on StreakRecord |
| `apps/service-backend/src/auth/` | Authentication unchanged |
| `apps/service-backend/src/middleware/` | Rate limiters unchanged — streak routes get same middleware |
| `apps/web-warehouse/` | Warehouse app has no involvement in this feature |
| `apps/web-manufacturer/` | Same — not involved |
| `turbo.json`, `pnpm-workspace.yaml`, `package.json` (root) | Build config — do not modify |
| Any `.env` file | Only ADD new variables. Never rename or remove existing ones |
| `apps/find/AppTabs.tsx` | Do not add a new tab — streak is accessible from existing Rewards tab |
| `apps/cart-sync/AppTabs.tsx` | Do not add a new tab — streak info fits in existing Dashboard |

---

*Document: UI & Schema Integration Guide — Coffee Streak Reward*
*Project: Adipelli*
*Last Updated: 2026-03-27*
