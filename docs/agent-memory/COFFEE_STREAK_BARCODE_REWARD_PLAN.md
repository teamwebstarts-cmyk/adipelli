# Coffee Streak — Barcode Reward Redemption: Implementation Plan

**Date:** 2026-04-01  
**Status:** PLANNING — not yet implemented  
**Author:** Agent (for user review before implementation starts)

---

## 1) Summary of the change

The current owner-side reward confirmation workflow (owner sees a pending list, manually taps "confirm") is being removed and replaced with a **barcode-based self-service redemption system**:

- When a customer completes their 7-day streak, the backend generates a unique **reward barcode code**.
- The customer's app **displays the barcode** on their Coffee Streak screen.
- The customer physically **shows the barcode to the shop owner**.
- The shop owner **scans it** with their Coffee Streak screen's built-in scanner.
- The backend **validates and marks the reward as redeemed automatically**.

The shop owner screen is simplified to exactly **three things**:
1. Analytics (stats)
2. Program on/off toggle
3. Scan reward barcode button / camera icon

---

## 2) What exists now vs what will change

### Before (current codebase)

| Area | Current state |
|---|---|
| Backend | `confirmReward()` is called by owner manually |
| Owner screen | Toggle + analytics + `confirmReward` handler wired but reward list never rendered |
| Customer screen | Shows "Reward ready" text; no barcode shown |
| `streakRecord` model | No `rewardCode` field |
| Owner service | `confirmReward(streakRecordId)` method |

### After (new design)

| Area | New state |
|---|---|
| Backend | `redeemByBarcode(rewardCode)` replaces manual confirm; reward code generated on streak completion |
| Owner screen | Toggle + analytics + Scan Reward button (opens camera scanner) |
| Customer screen | Shows barcode (Code128) generated from `rewardCode` when streak is `completed` |
| `streakRecord` model | New `rewardCode: String` field (unique, sparse) |
| Owner service | `redeemByBarcode(rewardCode)` method |

---

## 3) New end-to-end flow

### A. Customer completes streak (backend)

1. Customer submits a valid receipt that takes `currentStreak` to 7.
2. `processReceiptScan` in `streakService.ts` marks status `completed`.
3. **New step:** At the same moment, the service generates a unique `rewardCode` (e.g. 12-character uppercase alphanumeric string) and saves it on the `streakRecord`.
4. Push notification is sent: _"You completed your streak! Open the app to see your reward barcode."_
5. Owner store contacts receive notification: _"A customer completed their streak."_ (no action required from them anymore).

### B. Customer sees barcode (FIND app)

1. Customer opens the Coffee Streak screen for the store.
2. Status endpoint returns `status: "completed"` and `rewardCode: "A3K8M2N7P4"`.
3. The screen renders a **Code128 barcode** using `react-native-barcode-svg` (already installed).
4. Below the barcode: text "Show this to the store to claim your free coffee."
5. The barcode stays visible until the reward is scanned and status changes to `redeemed`.

### C. Owner scans the barcode (cart-sync app)

1. Owner opens Coffee Streak Program screen.
2. Owner taps the **"Scan Reward"** button (camera icon).
3. A scanner screen opens (same pattern as `CouponScanner`).
4. Owner points camera at customer's barcode.
5. Scanner reads the `code128` barcode.
6. App calls new endpoint `POST /streak/owner/redeem-barcode` with `{ rewardCode }`.
7. Backend validates:
   - `rewardCode` exists in a `streakRecord`
   - That record belongs to a store the calling owner manages
   - Status is `completed` (not already `redeemed` or `expired`)
8. On success: status set to `redeemed`, `rewardIssuedAt` saved, `currentStreak` reset to 0.
9. Customer gets push notification: _"Your free coffee at [Store] has been confirmed!"_
10. Owner sees success modal: "Reward confirmed for [masked customer name]."

---

## 4) Technical changes — layer by layer

---

### 4.1 Backend: `streakRecord` model

**File:** `apps/service-backend/src/models/src/streakRecord.ts`

Add one field to the schema:

```
rewardCode: { type: String, sparse: true }
```

Also add a **unique sparse index** on `rewardCode` so each code is globally one-time-use:

```
StreakRecordSchema.index({ rewardCode: 1 }, { unique: true, sparse: true });
```

> **Note:** Sparse is important — records without a rewardCode (active, broken, expired) do not conflict on the unique index.

**Shared types** (`@adipeli/shared-types`): Check if `IStreakRecord` needs the `rewardCode?: string` field added.

---

### 4.2 Backend: `streakService.ts`

**File:** `apps/service-backend/src/services/src/streakService.ts`

#### Change 1 — Generate reward code on streak completion

Inside `processReceiptScan`, where the streak is marked `completed`, add:

```
import { randomBytes } from "crypto";

function generateRewardCode(): string {
  // 12 uppercase alphanumeric characters, URL-safe, scannable as Code128
  return randomBytes(9).toString("base64url").toUpperCase().slice(0, 12);
}
```

When `streakCompleted` is true, set `streakRecord.rewardCode = generateRewardCode()` before saving.

#### Change 2 — New `redeemByBarcode` function

New exported function:

```typescript
export async function redeemByBarcode(
  models: Models,
  rewardCode: string,
  actorUser: any
): Promise<{ success: boolean; message: string; customerName?: string }>
```

Logic inside:
1. Auth check — `actorUser._id` required.
2. Find `streakRecord` by `rewardCode`.
3. If not found → throw `NotFound` ("Invalid barcode. This code does not exist.").
4. Load store, verify `actorUser` is owner or manager of that store.
5. If `streakRecord.status !== "completed"` → check which state and return appropriate message:
   - `redeemed` → "This reward has already been claimed."
   - `expired` → "This reward has expired."
   - `active` / `broken` → "Customer has not completed their streak yet."
6. Set `status = "redeemed"`, `rewardIssuedAt = new Date()`, `currentStreak = 0`, `rewardCode = undefined` (clear code after use so it cannot be replayed).
7. Send confirmation push to customer.
8. Return `{ success: true, message: "Reward confirmed!", customerName: customer.name }`.

#### Change 3 — Keep or deprecate `confirmReward`

Option A (recommended): Keep `confirmReward` but mark internal comment as "legacy — prefer `redeemByBarcode`". Remove the frontend-facing route.

Option B: Remove it entirely. Since the pending rewards UI was never built, nothing calls this in production.

Decision pending your review — document both options here.

---

### 4.3 Backend: `streak.ts` controller

**File:** `apps/service-backend/src/controller/src/streak.ts`

#### Change 1 — Expose `rewardCode` in status response

In the `/streak/status/:storeId` handler, include `rewardCode` in the response payload (only when `status === 'completed'`):

```
rewardCode: streakRecord?.rewardCode ?? null,
```

This gives the customer app the code to render as a barcode.

#### Change 2 — New route: `POST /streak/owner/redeem-barcode`

```typescript
router.post(
  "/owner/redeem-barcode",
  requireAuth,
  async (req, res) => {
    const { rewardCode } = req.body;
    if (!rewardCode) {
      return res.status(400).json({ message: "rewardCode is required" });
    }
    const result = await streakService.redeemByBarcode(
      req.models,
      rewardCode,
      req.user
    );
    return res.json(result);
  }
);
```

#### Change 3 — Remove `/streak/owner/confirm-reward` route (or leave but unused)

Since the pending rewards UI doesn't exist and we're replacing with barcode, this route can be removed. If kept for safety, it should not be referenced from any client.

---

### 4.4 Customer app (FIND): streak status screen

**File:** `apps/find/screens/CoffeeStreak/index.tsx`

**Library available:** `react-native-barcode-svg` (already in `apps/find/package.json`)

#### What to add:

When streak `status === 'completed'` and `rewardCode` is present, render:

```tsx
import Barcode from 'react-native-barcode-svg';

// In the "reward ready" section of the screen:
<View style={styles.barcodeContainer}>
  <Text style={styles.barcodeTitle}>Your Free Coffee Reward</Text>
  <Text style={styles.barcodeSubtitle}>
    Show this barcode to the store owner
  </Text>
  <Barcode
    value={rewardCode}
    format="CODE128"
    width={2}
    height={80}
    lineColor="#111827"
    background="#FFFFFF"
  />
  <Text style={styles.barcodeHint}>
    One-time use · Valid for this store only
  </Text>
</View>
```

#### What to update in the service:

**File:** `apps/find/services/streak.ts`

The `getStatus` API call response type needs `rewardCode?: string` added to its return type so TypeScript does not complain.

---

### 4.5 Owner app (cart-sync): Coffee Streak Program screen

**File:** `apps/cart-sync/screens/CoffeeStreakProgram/index.tsx`

#### What to REMOVE:

- `confirmReward` handler function
- Any reference to `pendingRewards` from the dashboard response
- Any `pendingRewards` UI section (was empty anyway, but clean up the variables)
- `confirmReward` import from service

#### What to ADD:

A **"Scan Reward Barcode"** button in the main screen, below the analytics / toggle section:

```tsx
<TouchableOpacity
  style={styles.scanRewardButton}
  onPress={() => navigation.navigate('StreakRewardScanner')}
>
  <Camera size={20} color="#FFFFFF" />
  <Text style={styles.scanRewardButtonText}>Scan Customer Reward</Text>
</TouchableOpacity>
```

The three final sections of the owner screen:

1. **Stats row** — active streaks, today's scans, total redeemed
2. **Program toggle** — "Enable Coffee Streak Program" switch
3. **Scan reward button** — navigates to scanner screen

---

### 4.6 Owner app (cart-sync): new StreakRewardScanner screen

**File (new):** `apps/cart-sync/screens/StreakRewardScanner/index.tsx`

This screen is essentially the same as `CouponScanner/index.tsx` but adapted for streak rewards. The key differences:

| | CouponScanner | StreakRewardScanner |
|---|---|---|
| Barcode types | `code128` | `code128` |
| API call | `couponService.getByUniqueCode(data)` | `streakService.redeemByBarcode(data)` |
| Modal content | Coupon details + order amount input | Customer name (masked) + "Reward confirmed!" |
| No order amount input needed | N/A | Remove entirely |

**Screen flow:**
1. Camera opens immediately (reuse `CameraView` from `expo-camera`).
2. Scan barcode → call `POST /streak/owner/redeem-barcode` with `{ rewardCode }`.
3. On success → show confirmation modal: "Free coffee confirmed for [CustomerName]!" with a green checkmark.
4. On error → show error modal with the reason (already redeemed, expired, wrong store, etc.).
5. "Done" button on modal → reset scanner, go back.

**Navigation:** Register route `StreakRewardScanner` in `apps/cart-sync/App.tsx` (or wherever the navigator is defined). Follow same pattern as `CouponScanner`.

---

### 4.7 Owner app (cart-sync): streak service

**File:** `apps/cart-sync/services/streak.ts`

#### Remove:
- `confirmReward(streakRecordId)` method

#### Add:
- `redeemByBarcode(rewardCode: string)` → calls `POST /streak/owner/redeem-barcode`

---

## 5) Files changed summary

| File | Action | Notes |
|---|---|---|
| `apps/service-backend/src/models/src/streakRecord.ts` | Modify | Add `rewardCode` field + index |
| `@adipeli/shared-types/src/streakRecord.ts` (if exists) | Modify | Add `rewardCode?: string` to interface |
| `apps/service-backend/src/services/src/streakService.ts` | Modify | Add `generateRewardCode()`, `redeemByBarcode()`, assign code on completion |
| `apps/service-backend/src/controller/src/streak.ts` | Modify | Add `redeem-barcode` route, expose `rewardCode` in status, remove/keep confirm route |
| `apps/find/services/streak.ts` | Modify | Add `rewardCode` to status response type |
| `apps/find/screens/CoffeeStreak/index.tsx` | Modify | Add barcode display on `completed` status |
| `apps/cart-sync/services/streak.ts` | Modify | Add `redeemByBarcode`, remove `confirmReward` |
| `apps/cart-sync/screens/CoffeeStreakProgram/index.tsx` | Modify | Remove pending rewards logic, add Scan Reward button |
| `apps/cart-sync/screens/StreakRewardScanner/index.tsx` | **New** | New scanner screen (based on CouponScanner pattern) |
| `apps/cart-sync/App.tsx` (or navigator file) | Modify | Register `StreakRewardScanner` route |

---

## 6) What is removed / simplified vs before

| What | Before | After |
|---|---|---|
| Owner pending rewards list | Wired in backend, never shown in UI | Completely removed from both backend response and owner screen |
| `confirmReward` API endpoint | `POST /streak/owner/confirm-reward` | Removed (or kept but unused) |
| `confirmReward` service method (backend) | Called by controller | Removed (replaced by `redeemByBarcode`) |
| `confirmReward` function (cart-sync service) | `confirmReward(streakRecordId)` | Removed |
| Owner knowledge of customer identity | Owner had to look up pending list | Owner doesn't need to look up anything; barcode carries the record |
| Manual steps for owner | Open pending list → find user → tap confirm | Open scanner → scan → done |

---

## 7) Open questions and suggestions (for your review)

### Q1 — Should the reward code expire?
**Context:** Currently there is no TTL on a `completed` streak. If a customer never redeems their barcode, the code stays valid indefinitely (until the scheduler marks the streak `expired`).  
**Suggestion:** The existing scheduler already marks `completed` streaks as `expired` after `STREAK_REWARD_EXPIRY_DAYS` days. When expired, the barcode scan would return "This reward has expired." This is probably enough — no additional change needed.

### Q2 — Can the reward code be replayed after scan?
**Context:** After successful `redeemByBarcode`, we proposed clearing `rewardCode` from the record.  
**Suggestion:** Yes — after confirming, set `rewardCode = undefined` (or `null`) on the document. With the unique sparse index, a cleared code cannot be reused. The barcode on the customer's screen can be hidden once status becomes `redeemed`.

### Q3 — Multi-store owners
**Context:** Current owner screen has a `stores[0]` assumption.  
**Decision for this feature:** The `redeemByBarcode` endpoint does **not** require the owner to select a store. The barcode encodes the `streakRecord`, which already knows the store. The backend validates the store match server-side. This naturally handles multi-store owners without any UI change for this feature (the scanner just works for any store the owner manages).

### Q4 — Barcode format choice
**Context:** `react-native-barcode-svg` supports multiple formats.  
**Recommendation:** Use `CODE128`. Reasons:
- `CouponScanner` already uses `code128` barcode type.
- Works with uppercase alphanumeric, all printable ASCII.
- No checksum complexity.
- Readable at typical phone screen distances.

### Q5 — Manual code entry fallback
**Context:** `CouponScanner` has a manual code entry modal.  
**Recommendation:** Include it in `StreakRewardScanner` too. A staff member may not have camera or camera may be obstructed. Just show a text input for the `rewardCode` value, which is the 12-character code visible below the barcode on the customer screen. Display the raw text code under the barcode on the customer side for this fallback.

### Q6 — Should aliases config still be on the owner screen?
**Context:** User said "only analytics, on/off, and scanner."  
**Clarification needed:** The alias configuration (store name matching for receipts) is important for the receipt validation to work correctly. This config currently lives on the same screen. Options:
- **Option A:** Keep aliases in a collapsed "Advanced Settings" section on the same screen.
- **Option B:** Move aliases to a separate settings route, accessible from a gear icon.  
**Suggestion:** Option A is simpler to implement and doesn't break existing UX. But flagging for your decision.

---

## 8) What this plan does NOT change

- Receipt scanning flow (customer scanning receipts daily) — unchanged.
- Streak validation chain (AI, date check, coffee detection) — unchanged.
- Scheduler for breaking/expiring streaks — unchanged.
- Notification logic — just slightly updated messages (owner no longer gets "confirm pending" call-to-action).
- Station profile Coffee Streak banner entry point — unchanged.

---

## 9) Implementation order (once approved)

When ready to implement, work in this order to avoid breaking the running system:

1. **Backend model** — add `rewardCode` field (non-breaking, sparse).
2. **Backend service** — add `generateRewardCode()`, `redeemByBarcode()`, wire code generation on completion.
3. **Backend controller** — add `redeem-barcode` route, expose `rewardCode` in status response.
4. **Customer app** — add barcode display (reads the new `rewardCode` from status).
5. **Owner app service** — add `redeemByBarcode`, remove `confirmReward`.
6. **Owner app screen** — remove pending rewards, add scanner button.
7. **New scanner screen** — build `StreakRewardScanner`, register route.
8. **Test end-to-end** — complete a streak, verify barcode appears, scan it, verify redeemed state.

---

*This document is for planning and review only. No code changes have been made. Once reviewed and approved, implementation begins from step 1 in section 9.*
