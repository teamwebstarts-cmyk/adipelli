# Coffee Streak code state report (code-only)

**Date:** 2026-04-01  
**Method:** This report is based only on implemented code in `apps/find`, `apps/cart-sync`, and `apps/service-backend` Coffee Streak paths. No product/spec docs were used.

---

## 1) What is currently implemented (high level)

Coffee Streak is implemented as a cross-app flow:

- **Customer side (FIND):**
  - Sees Coffee Streak entry on store profile when store is a streak partner.
  - Opens per-store Coffee Streak screen.
  - Scans receipt using camera flow and uploads image to backend.
  - Gets success/failure state with friendly messaging and streak progress.
- **Owner side (cart-sync):**
  - Opens Coffee Streak Program from Settings.
  - Can toggle program on/off for store.
  - Can configure receipt aliases.
  - Sees performance stats.
- **Backend (service-backend):**
  - Exposes `/streak` endpoints for status/history/scan/owner dashboard/toggle/confirm.
  - Uses AI receipt extraction + validation chain.
  - Stores streak records and receipt scan records.
  - Sends notifications for streak completion/reward confirmation/store-off events.

---

## 2) End-to-end flow (step by step)

## A. Customer UI flow

1. Customer opens store in FIND station profile.
2. If `store.isStreakPartner` is true, a Coffee Streak banner is shown.
3. Customer taps banner -> navigates to `coffee-streak` screen with `storeId`.
4. Coffee Streak screen loads:
   - streak status (`/streak/status/:storeId`) with timezone,
   - recent history (`/streak/history/:storeId`),
   - CTA state derived from status (`Scan`, `Already scanned`, `Reward ready`, etc.).
5. Customer taps `Scan Today's Receipt` -> opens `scan-receipt`.
6. Camera captures receipt, user previews and submits.
7. App sends multipart request to `/streak/scan` with:
   - `storeId`
   - `timezone`
   - `receipt` image file
8. Processing overlay appears in phases while request is in flight.
9. Result screen:
   - success -> streak day counted
   - error -> categorized reason + retry/back guidance
10. Customer returns to Coffee Streak screen, status refreshed via `refreshToken`.

## B. Owner UI flow

1. Owner opens cart-sync Settings.
2. Taps `Coffee Streak Program`.
3. Program screen loads owner dashboard (`/streak/owner/dashboard`):
   - stats
   - store list
   - pending rewards payload (returned by API)
4. Owner can toggle partner mode via `/streak/owner/toggle`.
5. Owner can save alias config (also via `/streak/owner/toggle` with config payload).
6. Reward confirmation handler exists and calls `/streak/owner/confirm-reward`.

## C. Backend data/validation flow for scan

1. Validate request auth + `storeId` + image presence/type/size.
2. Save user timezone when provided and changed.
3. Upload image to GCS.
4. Run receipt AI extraction (`analyzeReceipt`) with today's date context.
5. Process validation sequence in service:
   - unreadable AI output check
   - store partner check
   - existing completed streak guard
   - already valid scan today check
   - receipt date found check
   - confidence threshold check
   - store name/alias match
   - receipt date equals user-today
   - coffee item detected
   - normalized transaction duplicate check
6. If valid:
   - update streak record atomically
   - create valid receipt scan row
   - if day reaches max, mark completed + notify owner recipients
7. Return scan result + fresh status payload.

---

## 3) Data model/state behavior currently in code

- `streakRecord`
  - unique by `userId + storeId`
  - fields: current streak, longest streak, total completed cycles, status, last scan date, reward timestamps
- `receiptScan`
  - stores both valid and rejected attempts
  - unique partial indexes prevent:
    - same valid normalized txn reuse (store/date scoped)
    - same valid day scan per user/store/date
- `store`
  - carries `isStreakPartner` and `streakConfig.aliases`

Status lifecycle implemented in service:

- `active` -> `completed` -> `redeemed`
- `active/completed` -> `expired` when store turns streak off
- `active` -> `broken` via daily scheduler if day continuity breaks

---

## 4) Implemented vs not implemented

## Implemented now

- Customer per-store streak screen and scan experience.
- Station profile entry point to streak screen.
- Backend streak API endpoints and main receipt validation chain.
- AI date normalization logic with ambiguity handling.
- Owner settings entry + dedicated Coffee Streak Program screen.
- Owner program toggle and alias config save.
- Scheduler maintenance for broken/expired streaks.

## Partially implemented (backend exists, UI incomplete)

- Owner pending rewards:
  - API returns `pendingRewards`.
  - Confirm reward handler exists in screen.
  - **But no pending rewards UI list is currently rendered** in owner screen.
- `pending` stat:
  - backend calculates it.
  - owner UI stats row currently shows active/redeemed/today only.

## Implemented in service but not used by UI

- Customer `partner-stores` endpoint and client method exist.
- Current FIND flow uses `isStreakPartner` from nearby stores/station profile, not this endpoint.

---

## 5) Gaps and likely bugs/risk points (from code)

1. **Owner screen assumes one store for control**
   - Logic picks `stores[0]` for toggle/config controls.
   - Multi-store owners cannot clearly manage each store from this screen.

2. **Saving aliases forces streak enabled**
   - Alias save calls `toggleStore(..., true, { aliases })`.
   - This can unintentionally enable program while editing config.

3. **Pending rewards are not actionable in UI**
   - Confirmation API is wired, but no visible pending reward cards/list.
   - Reward ops likely blocked for owners unless endpoint is hit elsewhere.

4. **Customer streak screen masks load failures**
   - On status/history fetch error, fallback synthetic data is injected and `error` cleared.
   - This can hide backend outages and show optimistic/incorrect state.

5. **Completed streak guard returns misleading reason**
   - Service returns `ALREADY_SCANNED_TODAY` when streak is `completed` and waiting confirmation.
   - UX message is custom, but machine reason is semantically inaccurate.

6. **Some rejection paths are not logged into rejected scan history**
   - Certain early returns (`completed`/already-scanned) return immediately without `saveRejectedScan`.
   - History/audit may be incomplete for those attempts.

7. **History endpoint is capped to 4**
   - Customer history returns only latest four entries.
   - If this is not intended, users lose visibility of longer streak history.

8. **Static “7-day” labels in customer UI**
   - Some text is hardcoded to 7 even though backend supports configurable max days.
   - If env max changes, UI text may become inconsistent.

---

## 6) What should be implemented next (priority order)

1. **Finish owner reward operations UI**
   - Render pending rewards list.
   - Wire `Confirm coffee given` action to existing handler.
   - Show loading/success/error per item.

2. **Support proper multi-store management**
   - Show all owner-accessible stores with per-store toggle/config controls.
   - Remove `stores[0]` assumption.

3. **Decouple alias save from enable toggle**
   - Add dedicated config update path or preserve existing enabled state.

4. **Fix customer error transparency**
   - Keep real error state on status/history fetch failure instead of silently faking active state.

5. **Normalize rejection reason semantics**
   - Distinguish `REWARD_PENDING_CONFIRMATION` (or similar) from `ALREADY_SCANNED_TODAY`.

6. **Audit logging consistency**
   - Ensure all failed scan attempts that matter are captured in `receiptScan` with clear reason.

---

## 7) Current practical behavior summary

- Core customer scan-to-streak engine is live in code.
- Core backend validation and persistence are implemented and robust in structure.
- Owner management exists but operationally incomplete for reward-confirmation workflow and multi-store usability.
- Main risk area is not missing backend logic; it is **owner UX completeness + a few correctness/semantics issues** in front-end error handling and control flows.

