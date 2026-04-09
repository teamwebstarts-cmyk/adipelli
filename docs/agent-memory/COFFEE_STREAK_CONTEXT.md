# Coffee Streak — engineering context

**Scope:** FIND (customer) + cart-sync (store owner) + service-backend. **v2 product spec:** `docs/COFFEE_STREAK_IMPLEMENTATION_PLAN_V2.md` (owner toggles in cart-sync; no admin streak UI).

**Last updated:** 2026-04-10

---

## Find: Smart nearby in-app notifications (Coffee Streak–linked)

**Goal:** In-app row titled **“Smart Notifications”** when the customer is near verified stores; body lists nearby names and calls out **Coffee Streak** where `isStreakPartner` is true. **Not** background geofence or OS push (v1).

| Piece | Location |
|-------|----------|
| Geo query | `apps/service-backend/src/controller/src/storeGeoQueries.ts` — same as `getNearestStores` before distance matrix |
| API | `POST /notifications/smart-nearby` in `apps/service-backend/src/controller/src/notification.ts` — auth; `userId` from session only |
| Find sync | `apps/find/services/notification.ts` — `syncSmartNearby`; throttle 4h + geo bucket |
| Trigger | `apps/find/screens/Dashboard/index.tsx` — after successful nearby load |
| UI | `apps/find/screens/Notifications/index.tsx` — `data.type === smart_nearby` styling |

**`data` keys (inapp):** `type=smart_nearby`, `dateKey` (YYYY-MM-DD, user timezone if passed), `geoBucket`, `storeIds` (comma-separated).

---

## Data flow (one paragraph)

Customer opens a store in FIND → Coffee Streak screen for that `storeId` → scan receipt image → backend runs **OpenRouter** vision (`receiptAIService`; primary + fallback model slugs) → `streakService` validates partner flag, duplicate day, store name/aliases, **receipt date vs user today**, coffee detection, transaction dedup → updates `streakRecord` / `receiptScan` → optional notifications. Owner uses cart-sync **Coffee Streak Program** to toggle the program, edit aliases, see dashboard counts, open **Activity** for named lists (active streaks, rewards claimed, scans today), and scan customer **barcodes** at the counter (`StreakRewardScanner` → `POST /streak/owner/redeem-barcode`). Barcode redemption replaced manual “confirm reward.”

---

## Key files (by area)

### Backend

| File | Purpose |
|------|---------|
| `apps/service-backend/src/controller/src/storeGeoQueries.ts` | Shared nearest verified-store query (Google + `$geoNear`); used by `getNearestStores` and smart-nearby notifications |
| `apps/service-backend/src/controller/src/notification.ts` | `POST /notifications/smart-nearby` (Finder smart nearby); plus standard notification CRUD |
| `apps/service-backend/src/controller/src/streak.ts` | Express routes: status, scan, history, partner stores; owner `dashboard`, `toggle`, **`redeem-barcode`**, **`active-streaks`**, **`rewards-history`**, **`scans-today`**; wires `analyzeReceipt`, `processReceiptScan`, rate limits |
| `apps/service-backend/src/services/src/streakService.ts` | Core validation, streak increment, **`redeemByBarcode`**, store-off handling, notifications |
| `packages/shared-types/src/streakOwner.ts` | DTOs for owner Activity list APIs (paginated rows) |
| `apps/service-backend/src/services/src/receiptAIService.ts` | **OpenRouter-only** receipt vision (`OPENROUTER_RECEIPT_AI_MODEL` + `OPENROUTER_RECEIPT_AI_FALLBACK_MODELS`); date normalization, confidence; **include “today” in prompts for ambiguous dates** |
| `apps/service-backend/src/models/src/streakRecord.ts` | Per user+store streak state |
| `apps/service-backend/src/models/src/receiptScan.ts` | Scan / rejection audit trail |
| `apps/service-backend/src/models/src/store.ts` | `isStreakPartner`, `streakConfig` (aliases, etc.) |
| `apps/service-backend/src/services/src/scheduler.ts` | Cron (e.g. stale streak breakage) |
| `apps/service-backend/src/controller/src/index.ts` | Mounts `/streak` router |

### FIND (customer)

| File | Purpose |
|------|---------|
| `apps/find/screens/Dashboard/index.tsx` | Nearby stations; triggers `syncSmartNearby` after successful nearby fetch (logged-in) |
| `apps/find/screens/Notifications/index.tsx` | In-app list; distinct style for `smart_nearby` |
| `apps/find/services/notification.ts` | `syncSmartNearby` and notification API client |
| `apps/find/screens/CoffeeStreak/index.tsx` | Per-store streak UI |
| `apps/find/screens/CoffeeStreak/ScanReceipt.tsx` | Camera / upload / submit scan |
| `apps/find/services/streak.ts` | Typed API client for streak endpoints |
| `apps/find/screens/StattionProfile/index.tsx` | Store profile (streak entry UI) |
| `apps/find/App.tsx` | Navigation registration |

### Cart-sync (owner)

| File | Purpose |
|------|---------|
| `apps/cart-sync/screens/CoffeeStreakProgram/index.tsx` | Owner dashboard, toggles, aliases, stats → **Activity**; bottom **Scan** + **Activity**; no separate “daily streak” visual card (How it Works remains) |
| `apps/cart-sync/screens/CoffeeStreakHistory/index.tsx` | **Activity** screen: Active / Rewards / Today tabs (bottom tab bar), paginated lists |
| `apps/cart-sync/screens/StreakRewardScanner/index.tsx` | Barcode camera for `redeem-barcode` |
| `apps/cart-sync/screens/Settings/index.tsx` | Entry: Coffee Streak Program |
| `apps/cart-sync/services/streak.ts` | Owner API client: dashboard, toggle, redeem, **list getters** for Activity |
| `apps/cart-sync/App.tsx` | Navigation: `CoffeeStreakProgram`, `CoffeeStreakHistory`, `StreakRewardScanner` |

---

## API surface (conceptual)

Mounted under authenticated `/streak` (exact paths in `streak.ts`):

- Customer: status for `storeId`, scan upload, history, optional partner store list
- Owner: dashboard, toggle store streak + config, **`POST`** `owner/redeem-barcode`; **`GET`** `owner/active-streaks`, `owner/rewards-history`, `owner/scans-today` (pagination; optional `storeId`); additive-only list routes — do not break existing clients

**Do not change request/response shapes** without explicit coordination (see `AGENTS.md`).

---

## Environment (typical)

See implementation plan for full list. Commonly:

- `STREAK_MAX_DAYS` (default 7)
- `STREAK_AI_CONFIDENCE_THRESHOLD`
- `OPENROUTER_API_KEY`; model chain via **`OPENROUTER_RECEIPT_AI_MODELS`** (comma-separated, order = try order) and/or `OPENROUTER_RECEIPT_AI_MODEL` + optional `OPENROUTER_RECEIPT_AI_FALLBACK_MODELS`; `OPENROUTER_MAX_TOKENS` — all configuration-driven (no hardcoded model slugs in code). Gemini env vars removed for this path.
- Image size limits as in `streak` controller

---

## Validation chain (order matters)

Align with `CLAUDE.md`:

1. AI can read receipt (confidence threshold)
2. Store name matches (aliases / fuzzy matching in service)
3. **Receipt date matches “today” in user timezone**
4. Coffee/tea signal from AI
5. Duplicate transaction / same-day scan rules

---

## Recent known fixes (historical)

| When | Issue | Approach |
|------|--------|----------|
| 2026-04-01 | Ambiguous dates (e.g. `01/04/26`) parsed wrong | Pass today’s date into receipt AI prompt + tighten parsing in `receiptAIService` / `streak` controller |
| 2026-04-10 | Gemini quota / reliability | Coffee Streak receipt analysis is **OpenRouter-only**; model list from env (`OPENROUTER_RECEIPT_AI_MODELS` etc.) — see `TASK_LOG.md` |
| 2026-04-09 | Cart-sync owners only saw aggregate counts, not who / when | Owner `GET` list endpoints + `CoffeeStreakHistory` UI; see `TASK_LOG.md` |

Details: see `TASK_LOG.md`.

---

## Related docs

- `docs/COFFEE_STREAK_IMPLEMENTATION_PLAN_V2.md` — phases, endpoints table, flows
- `docs/COFFEE_STREAK_TESTING_GUIDE.md` — manual tests
- `docs/COFFEE_STREAK_FLOW_DIAGRAMS.md` — diagrams (note: some diagrams may predate v2; prefer v2 for admin/owner scope)
