# Coffee Streak Reward — Complete Implementation Report

**Project:** Adipelli Platform
**Feature:** Coffee Streak Loyalty Program
**App Context:** FIND (Customer) + Cart-Sync (Owner) + Service Backend + Web Admin
**Report Type:** Full Audit & Implementation Blueprint
**Status:** Pre-Implementation Planning

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Feature Overview](#2-feature-overview)
3. [Current System Audit](#3-current-system-audit)
4. [Receipt Scanning — Technology Analysis](#4-receipt-scanning--technology-analysis)
5. [Database Design](#5-database-design)
6. [API Design](#6-api-design)
7. [User Journey — Step-by-Step Breakdown](#7-user-journey--step-by-step-breakdown)
8. [UI Integration Plan](#8-ui-integration-plan)
9. [Backend Algorithm & Business Logic](#9-backend-algorithm--business-logic)
10. [Integration & Synchronization Strategy](#10-integration--synchronization-strategy)
11. [Risk Analysis](#11-risk-analysis)
12. [Critical Issues & Weaknesses](#12-critical-issues--weaknesses)
13. [Implementation Phases & Priorities](#13-implementation-phases--priorities)
14. [Testing Plan](#14-testing-plan)
15. [Monitoring & Analytics](#15-monitoring--analytics)
16. [Dependencies & New Packages](#16-dependencies--new-packages)

---

## 1. Executive Summary

The Coffee Streak Reward feature transforms FIND into a daily habit-forming loyalty platform. Customers earn a free coffee by purchasing coffee from a partner store once per day for 7 consecutive days. Each purchase is validated by scanning the receipt inside the FIND app. Upon reaching Day 7 (a complete streak), the customer automatically unlocks a free-coffee reward redeemable at the same store where they completed their streak.

**Core Value Proposition:**
- Customer: Tangible daily reward, simple progress tracking, free coffee earned
- Store Owner: Increased daily foot traffic, repeat customers, data-driven loyalty
- FIND Platform: Higher daily active users (DAU), more receipt scans, stronger retention

**Why This Is Non-Trivial:**
The feature introduces a new category of logic — time-gated streak tracking tied to physical purchases, verified through AI-powered receipt scanning — that has no precedent in the current system. It touches every layer of the stack (database models, backend API, customer app, owner app, admin panel) and introduces the platform's first AI Vision integration via OpenRouter.

---

## 2. Feature Overview

### 2.1 How It Works

```
Day 1  →  Day 2  →  Day 3  →  Day 4  →  Day 5  →  Day 6  →  FREE COFFEE!
 ☕           ☕           ☕           ☕           ☕           ☕           🎁
Buy + Scan  Buy + Scan  Buy + Scan  Buy + Scan  Buy + Scan  Buy + Scan  Unlock Reward
```

**Step-by-step flow:**
1. Customer buys 1 coffee from a partner store (physical purchase)
2. Customer opens FIND app and navigates to the Coffee Streak section
3. Customer photographs their paper/digital receipt in the FIND app
4. System sends image to an AI Vision Model (via OpenRouter) which returns structured JSON: store name, transaction ID, items, date, confidence
5. System validates: (a) item is coffee, (b) store is a partner, (c) date is today, (d) not already scanned today
6. If valid → streak increments by 1
7. On Day 7 → a free-coffee coupon is generated and added to the customer's Rewards tab
8. Streak resets to 0 (ready for next cycle)

### 2.2 Rules

| Rule | Detail |
|------|--------|
| One coffee per day | Only 1 valid scan per user per calendar day |
| Partner stores only | Receipt must match a registered partner store in the system |
| Valid receipt required | AI Vision must extract required fields; fraudulent/reused receipts rejected |
| Streak resets on miss | Missing a day resets streak back to 0 |
| 7-day cycle | Day 7 completion unlocks free coffee; streak resets to 0 for next cycle |
| Reward expiry | Reward stays active until claimed OR store turns off streak plan; 90-day safety-net expiry |
| Same-store redemption | Free coffee can ONLY be redeemed at the same store where the 7-day streak was completed |
| One active streak per user | A user can only have one active streak at a time |

---

## 3. Current System Audit

### 3.1 What Already Exists (Reusable)

| Component | Location | What We Can Reuse |
|-----------|----------|-------------------|
| Coupon model | `service-backend/src/models/src/coupon.ts` | Free coffee reward can be a special coupon type |
| CouponRedemption model | `service-backend/src/models/src/couponRedemption.ts` | Track streak reward redemption |
| Coupon scratch/redeem flow | `find/screens/Rewards/` + `cart-sync/screens/CouponScanner/` | Reward delivery mechanism is already built |
| Push notifications | `service-backend/controller/src/helper/pushNotification.ts` | Streak reminders, reward earned alerts |
| GCS file upload | `service-backend/config/storage.ts` | Store scanned receipt images |
| Store model | `service-backend/src/models/src/store.ts` | Identify partner stores |
| User model | `service-backend/src/models/src/user.ts` | Attach streak data to user |
| Scheduler (cron) | `service-backend/src/services/scheduler.ts` | Midnight streak-expiry jobs |
| Authentication middleware | `service-backend/src/middleware/src/authenticator.ts` | Protect streak API routes |
| Rate limiter | `service-backend/src/middleware/src/rateLimiter.ts` | Prevent scan abuse |

### 3.2 What Does Not Exist (Must Build)

| Component | Status | Notes |
|-----------|--------|-------|
| AI receipt scanning (OpenRouter) | ❌ Not built | Biggest new dependency — see Section 4 and RECEIPT_SCANNING_DEEP_DIVE.md |
| Streak tracking model | ❌ Not built | New MongoDB collection needed |
| Receipt scan model | ❌ Not built | Store extracted receipt data and raw image |
| Streak reward controller | ❌ Not built | All new business logic |
| Partner store flag | ❌ Not built | Stores need a `isStreakPartner` flag |
| Streak UI in FIND app | ❌ Not built | Progress bar, day indicators, scan CTA |
| Owner streak dashboard | ❌ Not built | Show daily streak scan activity |
| Admin streak management | ❌ Not built | Configure rules, view analytics |

### 3.3 Key Files to Understand Before Implementation

| File | Why It Matters |
|------|---------------|
| `service-backend/src/models/src/coupon.ts` | Understand coupon types before creating streak reward coupon |
| `service-backend/src/models/src/couponRedemption.ts` | Unique index on (couponId, userId) — streak reward redemption must respect this |
| `service-backend/src/controller/src/coupon.ts` | Existing scratch/redeem logic — streak reward coupon must integrate cleanly |
| `service-backend/src/services/scheduler.ts` | Add midnight streak-reset job here |
| `find/screens/Rewards/index.tsx` | Primary integration point in customer app |
| `find/services/coupon.ts` | Add streak-related API calls here |
| `service-backend/src/controller/src/index.ts` | Register new streak routes here |

---

## 4. Receipt Scanning — AI Vision Approach

**Decision (tested and confirmed):** AI Vision Model via OpenRouter. No OCR, no custom parser.
See full details in [RECEIPT_SCANNING_DEEP_DIVE.md](./RECEIPT_SCANNING_DEEP_DIVE.md).

### 4.1 How It Works

Instead of OCR + regex parsing, the receipt image is sent directly to an AI Vision Model.
The model reads the image and returns a complete structured JSON object in one call.

**Tested model:** `nvidia/nemotron-nano-12b-v2-vl` via OpenRouter
**Test result on real receipt:** Confidence 0.95 — correctly extracted store, transaction ID, date, items

```
Customer photographs receipt in FIND app
          │
          │  base64 image + system prompt
          ▼
OpenRouter API → AI Vision Model
          │
          │  returns structured JSON:
          │  { storeName, transactionId, transactionIdLabel,
          │    receiptDate, receiptTime, items, coffeeDetected,
          │    totalAmount, confidence, alternateCandidates, ... }
          ▼
Backend validates:
  1. txnId + storeId + receiptDate unique in DB? (duplicate check)
  2. Store is a partner?
  3. Receipt date is today?
  4. coffeeDetected is not null?
  5. confidence >= 0.6?
          │
          ▼
Award streak day OR return specific rejection reason
```

### 4.2 Why AI Vision Over OCR

| Aspect | OCR + Parser | AI Vision Model |
|--------|-------------|-----------------|
| Setup | Google Cloud Vision API + custom regex parser | Single OpenRouter API key |
| Output | Raw text needing parsing | Structured JSON directly |
| Transaction ID extraction | Custom regex for 20+ label formats | AI reads and understands labels |
| Multilingual receipts | Language-specific OCR config needed | Model handles Hindi, Arabic, Latin natively |
| Maintenance | Parser must be updated for new formats | Model handles new formats automatically |
| Cost (15K scans/month) | ~$21/month (GCP Vision) | ~$4.50/month (nemotron model) |
| Tested | No | Yes — on real receipt, confidence 0.95 |

### 4.3 What the AI Extracts

The AI returns this JSON for every receipt:

```
storeName          → fuzzy matched against partner store list by backend
transactionId      → PRIMARY deduplication key (txnId + storeId + receiptDate)
transactionIdLabel → what label was on the receipt ("Bill No", "TXN#", etc.)
receiptDate        → "YYYY-MM-DD" — checked against today
receiptTime        → for soft-key fallback when no txnId
items[]            → array of { name, quantity, price }
coffeeDetected     → item name if coffee found, null if not
totalAmount        → for sanity checks
confidence         → 0.0–1.0 — below 0.6 → flag for review
alternateCandidates[] → other IDs found on receipt (loyalty no, invoice no)
missingFields[]    → what the AI could not read
```

### 4.4 Model Options (OpenRouter)

| Model | Cost/month (15K scans) | Notes |
|-------|----------------------|-------|
| `nvidia/nemotron-nano-12b-v2-vl` | ~$4.50 | **Tested — use as primary** |
| `google/gemini-2.0-flash-001` | ~$15 | Upgrade option — better accuracy |
| `openai/gpt-4o-mini` | ~$30 | Reliable JSON compliance |

### 4.5 Fallback Strategy

```
Primary model fails (API error / malformed JSON)
  → Retry with fallback model (same or different)
  → If both fail: queue scan for retry in 5 min (cron)
  → If retry also fails: return "temporarily unavailable" to user
```

No Google Cloud Vision. No Mindee. No Tesseract. No OCR.space in production.

---

## 5. Database Design

### 5.1 New Collection: `StreakRecord`

This is the core model tracking each user's streak state.

```typescript
// NEW: apps/service-backend/src/models/src/streakRecord.ts

{
  _id: ObjectId,
  userId: ObjectId,              // ref: User
  currentStreak: Number,         // 0–7 (7 = reward unlocked)
  longestStreak: Number,         // Historical best streak
  totalCompletedCycles: Number,  // How many times user completed 7-day cycle
  status: Enum[
    "active",                    // Streak in progress
    "completed",                 // Day 7 reached, reward issued
    "broken"                     // Missed a day, reset pending
  ],
  lastScanDate: Date,            // Date of most recent valid scan (YYYY-MM-DD)
  streakStartDate: Date,         // When current streak began
  rewardIssuedAt: Date,          // When free coffee coupon was generated
  rewardCouponId: ObjectId,      // ref: Coupon (the free coffee reward)
  createdAt: Date,
  updatedAt: Date
}

Indexes:
  - { userId: 1 }                     (unique — one streak record per user)
  - { status: 1 }                     (for cron job queries)
  - { lastScanDate: 1 }               (for expiry checks)
```

### 5.2 New Collection: `ReceiptScan`

Stores each individual receipt scan event, including extracted data and the raw image.

```typescript
// NEW: apps/service-backend/src/models/src/receiptScan.ts

{
  _id: ObjectId,
  userId: ObjectId,              // ref: User
  streakRecordId: ObjectId,      // ref: StreakRecord
  storeId: ObjectId,             // ref: Store (matched partner store)

  // ── TRANSACTION ID (Primary Deduplication Key) ──────────────────
  // The transaction/bill/receipt number extracted from the receipt.
  // This is the unique identifier per transaction printed by the POS system.
  // Combined with storeId + receiptDate it forms a globally unique key.
  normalizedTxnId: String,       // Normalized txnId: uppercase, stripped of spaces/hyphens
  rawTxnId: String,              // Raw extracted string before normalization (e.g., "TXN - 00042")
  txnIdConfidence: Enum[
    "HIGH",                      // Matched explicit label (Bill No, TXN#, Invoice No, etc.)
    "MEDIUM",                    // Matched alphanumeric fallback pattern
    "LOW",                       // Matched long-numeric fallback pattern
    "NONE"                       // No txnId found — using soft key fallback
  ],

  // Soft key (used ONLY when txnId is absent — fallback deduplication)
  softKey: String,               // normalize(storeName) + receiptDate + receiptTime + totalAmount

  // ── Receipt Data Extracted by AI Vision ──────────────────────────────
  receiptData: {
    merchantName: String,        // Raw merchant name from receipt header
    purchaseDate: Date,          // Date/time from receipt
    receiptDate: String,         // "YYYY-MM-DD" — used in unique index
    lineItems: [{
      name: String,
      price: Number,
      quantity: Number
    }],
    totalAmount: Number,
    gstNumber: String,           // Optional — GST invoice number (India)
    aiConfidenceScore: Number    // Overall AI Vision confidence (0–1) from OpenRouter
  },

  // ── Stored Image ────────────────────────────────────────────────
  imageUrl: String,              // GCS URL of uploaded receipt image (auto-deleted after 30 days)

  // ── Validation Result ───────────────────────────────────────────
  validationStatus: Enum["valid", "rejected", "pending_review"],
  rejectionReason: Enum[
    "DUPLICATE_RECEIPT",         // (txnId + storeId + date) already in DB
    "ALREADY_SCANNED_TODAY",     // User already has a valid scan today
    "STORE_NOT_PARTNER",         // Store not in partner list
    "DATE_MISMATCH",             // Receipt date is not today
    "COFFEE_NOT_FOUND",          // No coffee item detected in line items
    "LOW_IMAGE_QUALITY",         // Image too blurry/small to process reliably
    "AI_FAILED"                  // AI Vision service error
  ],
  streakDayAwarded: Number,      // Which day this scan awarded (1–7), null if rejected

  // ── Scan Metadata ────────────────────────────────────────────────
  scanMethod: Enum[
    "ai_image",                  // Customer photographed receipt (primary method)
    "manual_review_override"     // Admin manually approved after AI Vision failure
  ],
  flaggedForReview: Boolean,     // true if txnIdConfidence is LOW or NONE
  deviceInfo: {
    platform: String,            // ios/android
    appVersion: String
  },

  createdAt: Date
}

Indexes:
  - { normalizedTxnId: 1, storeId: 1, "receiptData.receiptDate": 1 }  (unique, sparse — PRIMARY duplicate prevention)
  - { softKey: 1 }                                                     (sparse — fallback duplicate prevention)
  - { userId: 1, createdAt: -1 }
  - { validationStatus: 1 }
  - { flaggedForReview: 1, createdAt: -1 }                             (admin review queue)
  - { streakRecordId: 1 }
```

### 5.3 Modified Collection: `Store`

Add partner flag and coffee streak eligibility.

```typescript
// ADDITION to existing store model (apps/service-backend/src/models/src/store.ts)

isStreakPartner: {
  type: Boolean,
  default: false,
  index: true
}

streakConfig: {
  coffeeCategory: [String],      // Product categories that count as "coffee" for this store
  aliases: [String],             // How this store name may appear on receipts
  minPurchaseAmount: Number,     // Minimum coffee purchase amount to qualify
  enrolledAt: Date,              // When store joined the streak program
  isActive: Boolean              // Whether streak program is currently active for this store
}
```

### 5.4 Modified Collection: `Coupon`

Add a streak reward coupon type.

```typescript
// ADDITION to existing coupon model (apps/service-backend/src/models/src/coupon.ts)

type: Enum[
  "percentage",
  "fixed",
  "free_shipping",
  "streak_reward"                // NEW: Free coffee earned by completing 7-day streak
]

streakRewardConfig: {
  targetProduct: String,         // "coffee" — what the free item is
  maxRedemptionValue: Number,    // Cap on free item value (e.g., ₹150)
  partnerStoreOnly: Boolean      // Must be redeemed at a streak partner store
}
```

### 5.5 Modified Collection: `User`

Attach a reference for quick streak status lookup.

```typescript
// ADDITION to existing user model (apps/service-backend/src/models/src/user.ts)

streakStats: {
  currentStreak: Number,         // Denormalized for quick read (updated on each scan)
  totalCyclesCompleted: Number,
  lastStreakActivity: Date
}
```

---

## 6. API Design

All new endpoints are under `/api/v1/streak/`

### 6.1 Customer-Facing Endpoints (FIND App)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/v1/streak/status` | Customer JWT | Get current streak status, day count, last scan date |
| POST | `/api/v1/streak/scan/image` | Customer JWT | Upload receipt image → AI Vision → validate → increment streak |
| GET | `/api/v1/streak/history` | Customer JWT | Full scan history for this user |
| GET | `/api/v1/streak/reward/status` | Customer JWT | Get active streak reward status (if Day 7 completed) |

### 6.2 Owner-Facing Endpoints (Cart-Sync App)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/v1/streak/owner/completions` | Owner JWT | List customers who completed 7-day streak at this store and have not yet claimed their reward |
| POST | `/api/v1/streak/owner/confirm-reward` | Owner JWT | Confirm coffee given to customer — marks reward as redeemed, triggers streak reset + push notification |
| GET | `/api/v1/streak/owner/activity` | Owner JWT | View streak scans at this store (today/weekly) |
| GET | `/api/v1/streak/owner/status` | Owner JWT | Check if store is a streak partner, view enrollment details |

### 6.3 Admin Endpoints (Web Admin)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/v1/streak/admin/analytics` | Admin JWT | Platform-wide streak stats, DAU from streak, conversion |
| PUT | `/api/v1/streak/admin/store/:storeId/partner` | Admin JWT | Enable/disable streak partner for a store |
| GET | `/api/v1/streak/admin/receipts/flagged` | Admin JWT | View receipts flagged for manual review |
| PUT | `/api/v1/streak/admin/receipts/:id/review` | Admin JWT | Approve or reject a flagged receipt |
| GET | `/api/v1/streak/admin/leaderboard` | Admin JWT | Top users by streak completions |

### 6.4 Key Request/Response Shapes

**POST `/api/v1/streak/scan/image`**
```
Request:
  Content-Type: multipart/form-data
  Body: { receiptImage: File (JPEG/PNG, max 5MB) }
  Headers: Authorization: Bearer <token>

Response (Success):
{
  success: true,
  streak: {
    currentDay: 4,
    previousDay: 3,
    status: "active",
    nextScanAvailable: "2026-03-28T00:00:00.000Z",
    daysUntilReward: 3
  },
  scan: {
    id: "...",
    validationStatus: "valid",
    storeName: "Blue Tokai Coffee",
    purchaseAmount: 180,
    txnId: "TXN00042",           // Extracted transaction ID (shown to user for transparency)
    txnIdConfidence: "HIGH",
    aiConfidence: 0.92
  }
}

Response (Already Scanned Today):
{
  success: false,
  error: "ALREADY_SCANNED_TODAY",
  message: "You have already scanned a receipt today.",
  nextScanAvailable: "2026-03-28T00:00:00.000Z"
}

Response (Duplicate Receipt):
{
  success: false,
  error: "DUPLICATE_RECEIPT",
  message: "This receipt has already been used. Each receipt can only be scanned once.",
  txnId: "TXN00042"              // Show which txnId was already used
}

Response (Invalid Receipt):
{
  success: false,
  error: "VALIDATION_FAILED",
  reason: "STORE_NOT_PARTNER" | "COFFEE_NOT_FOUND" | "DATE_MISMATCH" | "LOW_IMAGE_QUALITY" | "AI_FAILED",
  message: "Human-readable explanation with actionable tip"
}

Response (Pending Review — low confidence scan without txnId):
{
  success: true,
  pending: true,
  message: "Your receipt is under review. We'll notify you within a few hours.",
  scan: { id: "...", validationStatus: "pending_review" }
}
```

**GET `/api/v1/streak/status`**
```
Response:
{
  streak: {
    currentDay: 4,
    status: "active",
    lastScanDate: "2026-03-26",
    streakStartDate: "2026-03-23",
    longestStreak: 7,
    totalCyclesCompleted: 2,
    missedYesterday: false,
    daysUntilReward: 3,
    rewardCoupon: null  // or coupon object if status === "completed"
  }
}
```

---

## 7. User Journey — Step-by-Step Breakdown

### 7.1 Customer Journey (FIND App)

```
STEP 1: Discovery
User opens FIND app → sees Coffee Streak card on Dashboard
  OR
User navigates to Rewards tab → sees "Coffee Streak" section

STEP 2: Opt-In
First-time view → onboarding modal explains the program
User taps "Start Streak" → StreakRecord created in DB (currentStreak: 0)
Push notification permission requested (for daily reminders)

STEP 3: Daily Purchase
Customer visits the SAME streak partner store and buys coffee (physical transaction)

STEP 4: Scan Receipt
Customer opens FIND app → goes to Streak screen
Taps "Scan Today's Receipt"
Camera opens → customer photographs receipt
Receipt image uploaded to GCS
Backend runs AI Vision → validation → streak incremented
Animated day indicator fills in (e.g., Day 1 → Day 2)

STEP 5: Daily Reminder (Push Notification)
If user has not scanned by 7 PM → push notification sent:
"Don't break your streak! You're on Day X. Scan today's coffee receipt."

STEP 6: Day 7 Completion
User scans Day 7 receipt
Streak status → "completed"
Free coffee coupon auto-generated → appears in Rewards tab
Push notification: "You earned a FREE coffee! Tap to claim."
Confetti animation on streak screen

STEP 7: Redeem Free Coffee
User opens Rewards tab → sees "Claim your free coffee at [Store Name]"
User physically visits THAT SAME STORE where the 7-day streak was completed
Shop owner opens Cart-Sync → navigates to "Streak Completions" screen
Owner finds the customer in the list → taps "Confirm — Coffee Given"
System marks reward as redeemed → streak resets → customer gets push notification:
  "Your free coffee has been confirmed! ☕"
```

### 7.2 Store Owner Journey (Cart-Sync App)

```
STEP 1: Store Enrollment
Admin enrolls store as streak partner via Web Admin panel
Owner sees "Streak Partner" badge in their Cart-Sync dashboard

STEP 2: Streak Completions Screen
Owner opens Cart-Sync → taps "Streak Completions" from Dashboard
Screen shows a list of customers who completed their 7-day streak AT THIS STORE
  and have not yet claimed their free coffee
Each row shows: customer name, profile photo/avatar, days completed, completion date

STEP 3: Confirm Reward
Customer physically visits the store
Owner finds the customer in the "Streak Completions" list
Owner taps "Confirm — Coffee Given" next to that customer
POST /api/v1/streak/owner/confirm-reward called
System marks reward as redeemed, streak resets for customer
Customer receives push notification: "Your free coffee has been confirmed! ☕"
Customer disappears from the list after confirmation
```

### 7.3 Admin Journey (Web Admin)

```
STEP 1: Enroll Partner Stores
Admin goes to Stores section
Enables "Streak Partner" toggle on store profile
Configures: aliases, coffee category, min purchase amount

STEP 2: Monitor Activity
Dashboard streak analytics section
DAU from streak, total completions, scan success rate
Flagged receipts queue for manual review

STEP 3: Manage Flagged Receipts
Review AI Vision output + uploaded receipt image
Approve (award streak day) or Reject (with reason)
Customer notified via push/email

STEP 4: Configure Rules
Adjust streak length (currently hardcoded 7)
Set reward coupon expiry
Toggle feature on/off globally
```

---

## 8. UI Integration Plan

### 8.1 FIND App (Customer — Primary Integration)

**Location 1: Dashboard Home Screen**
- Add a persistent "Coffee Streak" card below the main search bar
- Shows current day number (e.g., "Day 4 of 7") with progress dots
- "Scan Receipt" CTA button
- Disappears if no active streak (shows "Start Your Streak" instead)
- File: `apps/find/screens/Dashboard/` — add streak card component

**Location 2: Rewards Tab (Existing Screen)**
- Add "Coffee Streak" section at the top of the Rewards tab, above "Available" coupons
- 7-circle progress tracker (filled circles = completed days)
- "Scan Today's Receipt" button
- On completion → streak reward coupon appears in "My Coupons" section (existing logic)
- File: `apps/find/screens/Rewards/index.tsx` — add streak section

**Location 3: Streak Detail Screen (New Screen)**
- Full-screen streak progress view
- Day-by-day history (with store name + date for each completed day)
- "How It Works" expandable section
- Partner store locator (nearby streak partner stores on map)
- File: `apps/find/screens/CoffeeStreak/index.tsx` — new screen

**Location 4: Camera/Scan Screen (New Screen)**
- Camera view for receipt capture
- Guide overlay (receipt frame guide)
- "Captured. Validating..." loading state
- Success/failure feedback with animation
- File: `apps/find/screens/CoffeeStreak/ScanReceipt.tsx` — new screen

**Navigation:**
- Add "Streak" deep link in app's navigation config
- Add streak screen to Rewards tab stack navigator

### 8.2 Cart-Sync App (Owner — Secondary Integration)

**Location 1: Dashboard — Streak Partner Banner**
- If store is a streak partner → show banner: "You are a Streak Partner — X streak scans today"
- File: `apps/cart-sync/screens/Dashboard/` — add partner status card

**Location 2: Streak Activity View**
- Show how many streak scans happened at this store today/this week
- Helps owner understand loyalty traffic driven by the program
- File: `apps/cart-sync/screens/Dashboard/` — add activity section

**Location 3: Streak Completions Screen (New)**
- Dedicated screen listing all customers who completed 7-day streak at this store and have not yet claimed their free coffee
- Shop owner finds the customer, confirms coffee given by tapping "Confirm — Coffee Given"
- Triggers backend: `POST /api/v1/streak/owner/confirm-reward` → marks reward redeemed, resets customer streak, sends push notification
- File: `apps/cart-sync/screens/StreakCompletions/index.tsx` — new screen

### 8.3 Web Admin (Admin — Management Integration)

**Location 1: Dashboard — Streak Analytics Widget**
- New analytics card: Total active streaks, completions today, rewards issued
- File: `apps/web-admin/screens/Dashboard/` — add streak widget

**Location 2: Store Management — Partner Toggle**
- In store detail/edit view → add "Streak Partner" toggle with config
- File: `apps/web-admin/screens/store/StoreList.tsx` — add streak partner column + toggle

**Location 3: New "Streak Program" Section in Sidebar**
- Flagged Receipts queue
- Streak analytics
- Reward coupon management
- Leaderboard
- File: `apps/web-admin/sidebarConfig.ts` — add new section

---

## 9. Backend Algorithm & Business Logic

### 9.1 Streak Increment Logic

```
FUNCTION processStreakScan(userId, receiptImageUrl):

  1. FETCH user's StreakRecord
     IF not found → CREATE new StreakRecord (currentStreak: 0, status: "active")

  2. CHECK status:
     IF status === "broken" → reset currentStreak to 0, set status to "active"
     IF status === "completed" → reject (reward not yet claimed)
       Note: User must claim reward before starting a new streak

  3. RUN AI VISION PIPELINE:
     a. Pre-process image on device (rotate, resize, compress via expo-image-manipulator)
     b. Convert to base64 data URL
     c. POST to OpenRouter API with system prompt + image
     d. Receive structured JSON response:
        { storeName, transactionId, transactionIdLabel, receiptDate,
          receiptTime, items, coffeeDetected, totalAmount, confidence,
          alternateCandidates, missingFields }
     e. Normalize transactionId (uppercase, strip spaces/hyphens)
     f. IF transactionId found:
        uniqueKey = { normalizedTxnId, storeId, receiptDate }
     g. IF no transactionId (AI returned null):
        softKey = normalize(storeName) + receiptDate + receiptTime + totalAmount
        flagForReview = true
     h. IF confidence < STREAK_AI_CONFIDENCE_THRESHOLD (0.60):
        flagForReview = true
     i. Identify the matched partner store (storeId) — this store is recorded as the
        redemption store; reward can ONLY be claimed at this same store

  4. VALIDATE (all must pass in sequence):
     a. Has user already scanned today? (lastScanDate === today)
        → Reject: ALREADY_SCANNED_TODAY
     b. Is receipt date today? (local timezone)
        → Reject: DATE_MISMATCH
     c. Is store a partner? (fuzzy store match resolved storeId)
        → Reject: STORE_NOT_PARTNER
     d. Is (txnId + storeId + receiptDate) or softKey already in DB?
        → Reject: DUPLICATE_RECEIPT
     e. Does receipt contain a coffee item? (keyword match)
        → Reject: COFFEE_NOT_FOUND
     f. Was yesterday scanned? (lastScanDate === yesterday OR currentStreak === 0)
        → If lastScanDate is more than 1 day ago AND currentStreak > 0:
           BREAK streak (currentStreak → 0, status → "active")
           Allow scan to still count as Day 1 of new streak

  4. INCREMENT streak:
     currentStreak += 1
     lastScanDate = today
     updatedAt = now()
     CREATE ReceiptScan record with all extracted data

  5. CHECK completion:
     IF currentStreak === 7:
       status → "completed"
       rewardStoreId → storeId of the store where Day 7 was scanned
                       (reward can ONLY be redeemed here)
       rewardIssuedAt → now()
       totalCompletedCycles += 1
       SEND push notification: "You earned FREE coffee at [Store Name]! Visit the store to claim."
       TRIGGER confetti event to frontend

  6. UPDATE user.streakStats (denormalized)
     UPDATE StreakRecord
     RETURN updated streak state
```

### 9.2 Daily Streak Check (Cron Job)

Runs at midnight (00:05 local time) to mark broken streaks.

```
CRON: Every day at 00:05 AM

  FIND all StreakRecords where:
    - status === "active"
    - currentStreak > 0
    - lastScanDate < yesterday

  FOR EACH found record:
    - SET status = "broken"
    - LOG the break event
    - SEND push notification (optional): "Your streak was broken. Start again!"
    - (Status will be reset to "active" on next scan — streak starts at 0)

  FIND all StreakRecords where:
    - status: "completed" (reward pending, not yet claimed)
    - rewardIssuedAt < (now - 90 days)   ← safety-net expiry
    → SET status = "expired"
    → SEND push notification to customer: "Your unclaimed streak reward has expired."
    → UPDATE StreakRecord: status = "active", currentStreak = 0 (user can start new cycle)

  Note: Short expiry (7 days) is NOT used. Reward stays active until:
    (a) customer claims it (shop owner confirms via Cart-Sync), OR
    (b) store owner turns OFF their streak plan (isStreakPartner = false), OR
    (c) 90-day safety-net expiry triggers (DB bloat prevention)
```

### 9.3 Streak Reset After Reward Confirmed

```
WHEN owner taps "Confirm — Coffee Given" in Cart-Sync Streak Completions screen:
  POST /api/v1/streak/owner/confirm-reward called
    FIND StreakRecord where:
      - status = "completed"
      - rewardStoreId = this owner's storeId
      - userId = confirmed customer
    SET status = "active"
    SET currentStreak = 0
    SET rewardIssuedAt = null
    UPDATE user.streakStats.totalCyclesCompleted += 1
    SEND push notification to customer: "Your free coffee has been confirmed! ☕"
  → Customer disappears from "Streak Completions" list
  → Customer's streak screen resets to Day 0, ready for new cycle
```

### 9.4 Store Owner Turns Off Streak Plan

```
WHEN isStreakPartner is set to false for a store:
  Backend job runs immediately:
    FIND all StreakRecords where:
      - rewardStoreId = this store
      - status = "completed" (reward pending, not yet claimed)
    FOR EACH found record:
      SET status = "expired"
      SEND push notification to customer:
        "The streak program at [Store Name] has ended.
         Your unclaimed reward has expired."

  Existing ACTIVE streaks (Day 1–6) at this store:
    - Allowed to continue tracking days
    - But Day 7 completion will NOT generate a reward (store not partner)
    - Customer shown: "This store left the streak program.
                       Your streak progress is saved for 7 days
                       in case the store rejoins."
```

---

## 10. Integration & Synchronization Strategy

### 10.1 How All Components Communicate

```
FIND App (Customer)
  │
  │  POST /api/v1/streak/scan/image
  │  (multipart: receipt image)
  ▼
Service Backend
  │
  ├── 1. Upload image → Google Cloud Storage
  │         returns imageUrl
  │
  ├── 2. Build base64 data URL from image buffer
  │
  ├── 3. POST to OpenRouter API → AI Vision model extracts fields
  │         returns structured JSON: storeName, txnId, coffeeDetected, confidence
  │
  ├── 4. Validate against MongoDB:
  │         - Check Store collection (is partner?)
  │         - Check ReceiptScan (duplicate?)
  │         - Check StreakRecord (already scanned today?)
  │
  ├── 5. Process streak logic → update StreakRecord
  │
  ├── 6. IF day 7 → create Coupon (streak_reward type)
  │         existing coupon creation logic
  │
  ├── 7. Send push notification via FCM
  │
  └── 8. Return updated streak state to FIND app

Cart-Sync App (Owner)
  │
  │  GET /api/v1/streak/owner/completions
  ▼
Service Backend
  │  Returns list of customers who completed streak at this store
  │
  └── Owner finds customer in list → taps "Confirm — Coffee Given"
      POST /api/v1/streak/owner/confirm-reward
      → Streak reset + push notification to customer

Web Admin
  │
  │  GET/PUT /api/v1/streak/admin/*
  ▼
Service Backend
  │
  └── Reads/writes from StreakRecord, ReceiptScan, Store collections
      Returns aggregated analytics
```

### 10.2 Conflict Prevention Rules

| Scenario | Problem | Solution |
|----------|---------|----------|
| User scans twice in one day | Duplicate streak day | `lastScanDate` check before any write |
| Same receipt scanned by multiple accounts | Fraud/sharing | Unique index on `(normalizedTxnId + storeId + receiptDate)` — same receipt blocked for any user |
| Race condition: 2 simultaneous scan requests | Double increment | MongoDB atomic `findOneAndUpdate` with conditions |
| Cron job runs while user is scanning | Status conflict | Cron only sets "broken" for records not updated today; scan reactivates |
| Store un-enrolled mid-streak | Receipt now invalid | Track `storeId` on each scan; historical scans remain valid |
| AI returns wrong date | False validation | ±2 hour tolerance only; flag if > 6 hours off |
| Store turns off streak plan | Pending rewards become invalid | Cancel all pending rewards for that store + push notify customers |
| Reward unclaimed for 90+ days | DB bloat | 90-day safety-net cron job expires and resets record |

### 10.3 State Machine for StreakRecord

```
                    ┌──────────────────────────────────────┐
                    │                                      │
             ┌──────▼──────┐                               │
             │   ACTIVE    │  ◄── Scan Day 1-6             │
             │ (Day 1-6)   │      streak increments         │
             └──────┬──────┘                               │
                    │                                      │
         ┌──────────┼──────────┐                           │
         │          │          │                           │
    Day 7 scan  Miss a day   (No action)                   │
         │          │                                      │
         ▼          ▼                                      │
   ┌──────────┐  ┌──────────┐                              │
   │COMPLETED │  │ BROKEN   │                              │
   │ reward   │  │ streak=0 │                              │
   │ issued   │  └──────┬───┘                              │
   └──────┬───┘         │                                  │
          │       Next scan ──► resets to ACTIVE, Day 1    │
    Reward claimed                                         │
          │                                                │
          └────────────────────────────────────────────────┘
                    (New cycle begins)
```

---

## 11. Risk Analysis

### 11.1 Technical Risks

| Risk | Severity | Likelihood | Mitigation |
|------|----------|------------|------------|
| AI Vision accuracy on low-quality phone photos | HIGH | HIGH | Image pre-processing (expo-image-manipulator); in-app photo guidance; retake option; fallback model |
| OpenRouter API downtime | HIGH | LOW | Retry logic (3 attempts); async queue for retry; fallback model on OpenRouter |
| Receipt duplicate fraud (same receipt shared between users) | HIGH | MEDIUM | `(normalizedTxnId + storeId + receiptDate)` unique DB index — first scan wins, second blocked |
| Streak break due to timezone bugs | MEDIUM | MEDIUM | Store all dates in UTC; convert to user's local timezone for "today" check |
| Cron job double-processing | MEDIUM | LOW | Idempotent cron with distributed lock (or simple: check `updatedAt` within last minute) |
| AI receipt scan latency (3-8 sec) | MEDIUM | HIGH | Show real-time progress animation; async processing with push notification result |
| GCS image storage costs | LOW | HIGH | Compress images before upload; auto-delete after 30 days (lifecycle policy) |

### 11.2 Business Risks

| Risk | Severity | Likelihood | Mitigation |
|------|----------|------------|------------|
| Partner store non-participation | HIGH | MEDIUM | Start with 5-10 committed stores; provide marketing materials |
| Free coffee cost not covered by stores | HIGH | MEDIUM | Define cost-sharing model with stores upfront before launch |
| Low user retention after first streak failure | MEDIUM | HIGH | "Second chance" grace period option (one missed day allowed per cycle) |
| Reward coupon abuse by owner (scanning own customers) | MEDIUM | LOW | Admin can view per-store redemption patterns; flag anomalies |
| Competitive feature copied quickly | LOW | HIGH | Ship fast; focus on UX quality as differentiator |

### 11.3 Security Risks

| Risk | Severity | Mitigation |
|------|----------|------------|
| Fake/Photoshopped receipts | HIGH | Low AI confidence → manual review; txnId must match a known store's format; fraud velocity check |
| Transaction ID guessing/fabrication | MEDIUM | TxnId alone isn't sufficient — must also pass store match, date match, and coffee item check |
| Brute force scan attempts | MEDIUM | Rate limit: max 3 scan attempts per day per user |
| Receipt image contains PII (credit card numbers) | MEDIUM | Never log raw receipt images; auto-delete from GCS after AI processing (or 30 days) |
| JWT compromise on streak APIs | LOW | Same JWT middleware as all other endpoints — already secured |

---

## 12. Critical Issues & Weaknesses

### 12.1 Critical Issues (Must Resolve Before Launch)

1. **No AI Receipt Service Today**
   - The system has zero receipt scanning capability
   - Need an OpenRouter API key — sign up at openrouter.ai (no GCP changes needed)
   - Add three env variables: `OPENROUTER_API_KEY`, `OPENROUTER_PRIMARY_MODEL`, `OPENROUTER_FALLBACK_MODEL`
   - Create `ReceiptAIService` in `service-backend/src/services/`
   - The approach has been tested and proven: `nvidia/nemotron-nano-12b-v2-vl` returns correct structured JSON on real receipts

2. **Timezone Handling Is Critical**
   - Users in different countries have different "today" boundaries
   - Example: IST (UTC+5:30) — midnight IST = 18:30 UTC of the previous day
   - Backend must store all dates in UTC internally
   - For "is this today?" checks: use the user's timezone, stored in their profile
   - If timezone not stored: derive from device's `X-Timezone` header sent in scan request
   - Without this, users scanning at 11:58 PM vs 12:02 AM get inconsistent results

3. **Transaction ID May Not Always Be Present**
   - Informal coffee shops (roadside, small cafes) may print receipts without a labeled bill number
   - Without a txnId, deduplication falls to the soft key (date + time + amount + store)
   - This is weaker than txnId — a user could pay twice at the same time for the same amount
   - Policy decision needed: do we accept scans from stores that don't print txnIds?
   - Recommendation: Accept with lower confidence + auto-approve after 4 hours if no fraud history

4. **AI Hallucination Risk on Low-Quality Receipt Photos**
   - The AI Vision Model may invent a transaction ID on very crumpled or faded receipts
   - Mitigation: confidence threshold (< 0.6 → flag for review), multi-field cross-check (all four: store + date + coffee + txnId must match), DB unique index catches duplicate attempts regardless
   - In-app photo guidance (tips overlay) + retake button reduce bad input at source
   - `alternateCandidates` field in response allows backend to try fallback IDs if primary looks wrong
   - No OCR libraries used — AI Vision model handles all extraction natively

5. **Free Coffee Coupon Value Definition**
   - The current coupon model supports fixed/percentage discounts
   - "Free coffee" means 100% off, but capped at a max value
   - Need to define: Who bears the cost? Store absorbs it? Admin subsidizes?
   - This is a business decision that blocks the reward coupon schema

### 12.2 Known Weaknesses

1. **Manual Review Queue Has No SLA**
   - Flagged receipts waiting for admin review block the user's streak
   - If admin doesn't review within the day, the streak window closes
   - Solution: Auto-approve flagged scans after 24 hours with a "provisional" status that can be revoked

2. **No "Streak Pause" Feature**
   - If user is sick or traveling with no partner stores, they lose their streak
   - This is a major UX frustration point
   - Consider: one "freeze" token per month (earned after first completed cycle)

3. **Partner Store Density**
   - If partner stores are sparse in a user's location, the feature becomes unusable
   - Must have a "find partner stores near me" map view before launch

4. **No Offline Support**
   - Receipt scan requires internet connection
   - If user scans in poor connectivity, scan should be queued locally and submitted when online
   - This is complex to implement correctly (scan timestamp must be today's date)

---

## 13. Implementation Phases & Priorities

### Phase 1: Backend Foundation + AI Vision Core
**Goal:** Working streak backend with AI Vision receipt scanning and Transaction ID deduplication

Tasks:
- Get OpenRouter API key + add env vars (`OPENROUTER_API_KEY`, `OPENROUTER_PRIMARY_MODEL`, `OPENROUTER_FALLBACK_MODEL`)
- Create `StreakRecord` and `ReceiptScan` models (with `normalizedTxnId` + composite unique index)
- Add `isStreakPartner` field + `streakConfig` to Store model
- Add `streak_reward` coupon type to Coupon model
- Build `ReceiptAIService` in `service-backend/src/services/` — OpenRouter call + JSON parsing + normalization
- Build `StreakService` — full validation chain (txnId → store → date → duplicate → coffee → confidence)
- Build streak controller + register routes in `service-backend/src/controller/src/index.ts`
- Add streak reset cron job to `service-backend/src/services/scheduler.ts`
- Add streak stats to User model + shared types to `packages/shared-types/`
- Test with real receipts from target partner stores (run `testing/receipt-comparison/ai-receipt-extract.js` locally first)

**Deliverable:** Fully working backend tested via Postman. Upload a receipt → txnId extracted → streak increments.

---

### Phase 2: FIND App — Scan UI
**Goal:** Customer can photograph receipt and see streak progress

Tasks:
- Create `CoffeeStreak` screen folder in `apps/find/screens/`
- Build `ScanReceipt.tsx` — camera with receipt frame guide, photo tips overlay, preview + confirm
- Add image pre-processing using `expo-image-manipulator` before upload (auto-rotate, resize to 1600px, JPEG 80%)
- Build streak progress component (7-day circles with animation)
- Add streak section to Rewards tab (`apps/find/screens/Rewards/index.tsx`)
- Add streak card to Dashboard home
- Add streak service to `apps/find/services/streak.ts`
- Handle all response states: success, pending_review, duplicate, already_scanned, store_not_partner, coffee_not_found
- Show extracted txnId in success confirmation ("Receipt #TXN-00042 validated")
- Add push notification deep link to streak screen

**Deliverable:** Customer scans paper receipt → sees "Day 4 of 7" progress update.

---

### Phase 3: Admin Panel + Flagged Receipt Queue
**Goal:** Admin has visibility and control over the streak program

Tasks:
- Add streak analytics widget to web-admin Dashboard
- Add "Streak Partner" toggle + `streakConfig` form in Store management
- Add "Streak Program" section to sidebar (`sidebarConfig.ts`)
- Build flagged receipts review queue (shows AI Vision output + receipt image + extracted fields)
- Admin can approve (award streak day) or reject (with reason)
- Build streak leaderboard view
- Build streak analytics: completions per day, AI scan success rate, top partner stores

**Deliverable:** Admin can manage the program, review edge cases, view analytics.

---

### Phase 4: Cart-Sync Owner Integration
**Goal:** Store owner can see their streak program participation stats

Tasks:
- Add streak partner banner to Cart-Sync dashboard with "View Streak Completions →" button
- Show daily streak scan count ("8 customers validated their streak here today")
- Build new "Streak Completions" screen — lists customers who completed 7-day streak at this store and have not yet claimed their reward
- Each row shows: customer name, profile photo/avatar, days completed, completion date
- "Confirm — Coffee Given" button per customer → calls POST /api/v1/streak/owner/confirm-reward
- Empty state when all rewards have been confirmed

**Deliverable:** Owner can see who earned a free coffee at their store and confirm delivery via the Streak Completions screen.

---

### Phase 5: Polish & Optimization
- Add "streak freeze" feature (one free missed day per cycle, unlocked after first completed cycle)
- Offline scan queue in FIND app (scan when offline, submit when connected — with time integrity check)
- Streak leaderboard in FIND app (opt-in)
- GCS image lifecycle policy (auto-delete after 30 days)
- Expand coffee keyword list for additional languages based on user feedback
- A/B test: streak reminder notification timing (3 PM vs 6 PM vs 8 PM)

---

## 14. Testing Plan

### 14.1 Unit Tests

| Test Area | What to Test |
|-----------|-------------|
| Streak increment logic | Day 1 to 7, reset on miss, already scanned today |
| AI Vision field extraction | Coffee keyword matching, date parsing, store name normalization |
| Transaction ID extraction | All label patterns: labeled, non-English, fallback |
| Transaction ID normalization | "TXN - 00042" → "TXN00042", "INV/26-27/001" → "INV262700001" |
| Uniqueness key construction | txnId + storeId + receiptDate composite |
| Soft key fallback | No txnId → soft key built correctly from date/time/amount/store |
| Confidence scoring | HIGH/MEDIUM/LOW/NONE based on which pattern matched |
| Coupon generation | streak_reward coupon created with correct fields on Day 7 |
| Cron job | Marks broken streaks, skips completed/already-broken records |

### 14.2 Integration Tests

| Scenario | Test |
|----------|------|
| Full 7-day streak completion | Run 7 scans, verify coupon created |
| Streak broken on Day 4 | Scan Day 5 after skip → streak resets to Day 1 |
| Duplicate scan same day | Second scan rejected with ALREADY_SCANNED_TODAY |
| Same receipt scanned by two users | Second scan rejected with DUPLICATE_RECEIPT |
| Reward claimed → new cycle starts | Post-redemption streak record resets |
| AI Vision: coffee keyword found | Valid coffee receipt → streak increments |
| AI Vision: no coffee keyword | Receipt with no coffee → rejected |
| AI Vision: wrong date | Yesterday's receipt → rejected with DATE_MISMATCH |
| AI Vision: non-partner store | Receipt from non-partner → rejected with STORE_NOT_PARTNER |

### 14.3 End-to-End (E2E) Tests

| Flow | Steps |
|------|-------|
| Customer full happy path | Sign up → start streak → scan 7 receipts at same store → receive reward → visit store → owner confirms |
| Owner confirmation flow | Owner opens Streak Completions → finds customer → taps "Confirm — Coffee Given" → customer notified |
| Admin management | Admin enrolls store → customer can scan at that store → admin views analytics |
| Streak break recovery | Customer breaks streak → starts new cycle → completes it |
| Store turns off plan | isStreakPartner set to false → pending rewards cancelled → customers notified |

### 14.4 Edge Cases to Test

- Scan at 23:58 on Day 3 and 00:02 on Day 4 — should NOT count as same day
- User changes timezone on device — backend must use stored timezone
- Receipt image rotated 90° / upside down — AI Vision must still work
- Receipt image in Hindi/regional language
- Partner store recently unenrolled — existing valid scans remain, new scans rejected
- User completes Day 7 without claiming reward for 90 days — safety-net expiry fires, user notified

### 14.5 Performance Tests

- AI Vision receipt scan: target < 5 seconds per scan (p95)
- Streak status API: target < 200ms (simple DB read)
- Cron job: must process 10,000 streak records in < 60 seconds

---

## 15. Monitoring & Analytics

### 15.1 Key Metrics to Track

| Metric | Why It Matters |
|--------|---------------|
| Daily Streak Scans | Core usage metric; dip indicates friction |
| Streak Completion Rate | % of started streaks reaching Day 7 |
| Average Streak Length | How far users get before breaking |
| AI Scan Rejection Rate | High rate = AI prompt tuning or model swap needed |
| Flagged Receipt Rate | High rate = possible fraud or AI confidence issue |
| Reward Redemption Rate | % of earned rewards actually redeemed |
| Partner Store Coverage | Stores per city; low coverage = user dropoff |
| DAU Lift from Streak | FIND app DAU before/after streak feature launch |

### 15.2 Alerts to Configure

- AI Vision error rate > 15% in 10 min → PagerDuty/alert
- Receipt flagged queue > 50 unreviewed → Email to admin
- Cron job fails to run → Alert
- Streak reward coupon issuance spike (fraud signal) → Alert

---

## 16. Dependencies & New Packages

### 16.1 New Backend Dependencies

| Package | Purpose | Install Command |
|---------|---------|-----------------|
| `node-fetch` or native `fetch` | HTTP call to OpenRouter API | Node 18+ has native fetch built-in — check Node version first |
| `fuse.js` | Fuzzy string matching for store name comparison (backend validation) | `pnpm add fuse.js` |

**No Google Cloud Vision. No Mindee. No sharp. No Tesseract. No OCR.space.**
The AI model replaces all of those. The only external dependency is the OpenRouter API key.

### 16.2 New Mobile (FIND App) Dependencies

| Package | Purpose | Install Command |
|---------|---------|-----------------|
| `expo-camera` | Already installed — camera for receipt scanning | Already present |
| `expo-image-manipulator` | Compress/rotate image before upload | `pnpm add expo-image-manipulator` |

### 16.3 New Environment Variables (Backend)

```
# Add to service-backend .env
OPENROUTER_API_KEY=sk-or-v1-...
OPENROUTER_PRIMARY_MODEL=nvidia/nemotron-nano-12b-v2-vl
OPENROUTER_FALLBACK_MODEL=nvidia/nemotron-nano-12b-v2-vl
OPENROUTER_SITE_URL=https://your-domain.com
OPENROUTER_APP_NAME=adipelli-coffee-streak

STREAK_MAX_DAYS=7
STREAK_REWARD_EXPIRY_DAYS=90
STREAK_AI_CONFIDENCE_THRESHOLD=0.60
STREAK_IMAGE_MAX_SIZE_MB=5
```

Note: `STREAK_REWARD_EXPIRY_DAYS=90` is a safety-net only. Rewards do NOT expire on a short timer.
See Section 9.2 for full expiry logic.

---

## Appendix A: Partner Store Onboarding Checklist

Before a store goes live as a streak partner:
- [ ] Admin enables `isStreakPartner: true` in Web Admin
- [ ] Store aliases added (how name appears on receipts)
- [ ] Coffee category keywords confirmed with owner
- [ ] Minimum purchase amount set
- [ ] Owner briefed: customers will scan their own receipts — owner action only needed at reward confirmation via Cart-Sync "Streak Completions" screen
- [ ] Collect 5+ real receipt photos from the store → test through `testing/receipt-comparison/ai-receipt-extract.js`
- [ ] Verify AI extracts correct storeName, transactionId, and coffeeDetected for this store's receipts
- [ ] Add store's receipt name aliases to `streakConfig.aliases` if AI identifies a variation

## Appendix B: Coffee Category Keywords (Initial List)

```javascript
const COFFEE_KEYWORDS = [
  // English
  "coffee", "cafe", "café", "cappuccino", "latte", "espresso",
  "americano", "cold brew", "filter coffee", "pour over",
  "flat white", "macchiato", "mocha", "cortado", "cold coffee",
  "iced coffee", "frappuccino", "nitro coffee", "brew",
  // Indian context
  "south indian coffee", "filter kaapi", "kaapi", "kapi",
  "special coffee", "hot coffee", "ice coffee",
  // Hindi/regional
  "कॉफी", "कॉफि",
  // Kiosk shortcodes
  "cof", "cffe", "c.coffee"
];
```

## Appendix C: Quick Reference — Files to Create

```
NEW FILES (DO NOT MODIFY EXISTING FILES):
├── apps/service-backend/src/models/src/streakRecord.ts
├── apps/service-backend/src/models/src/receiptScan.ts
├── apps/service-backend/src/controller/src/streak.ts
├── apps/service-backend/src/services/receiptAIService.ts     ← OpenRouter AI call + JSON parsing
├── apps/service-backend/src/services/streakService.ts        ← streak state machine + validation logic
├── apps/find/screens/CoffeeStreak/index.tsx                  ← streak progress screen
├── apps/find/screens/CoffeeStreak/ScanReceipt.tsx            ← camera + receipt capture screen
├── apps/find/services/streak.ts
├── packages/shared-types/src/streakRecord.ts
└── packages/shared-types/src/receiptScan.ts

MODIFIED FILES (MINIMAL, NON-BREAKING ADDITIONS ONLY):
├── apps/service-backend/src/models/src/store.ts        → add isStreakPartner field
├── apps/service-backend/src/models/src/coupon.ts       → add streak_reward type
├── apps/service-backend/src/models/src/user.ts         → add streakStats field
├── apps/service-backend/src/models/src/index.ts        → export new models
├── apps/service-backend/src/controller/src/index.ts    → register streak routes
├── apps/service-backend/src/services/scheduler.ts      → add streak cron job
├── apps/find/screens/Rewards/index.tsx                  → add streak section
├── apps/find/App.tsx                                    → add streak screen to nav
└── apps/web-admin/sidebarConfig.ts                      → add streak section
```

---

*This report was generated as part of the Adipelli project planning process.*
*Last updated: 2026-03-27*
*Target apps: FIND (Customer) + Cart-Sync (Owner) + Service Backend + Web Admin*
