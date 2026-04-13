# Quick onboard (5 minutes)

## What is Adipelli?

Monorepo with multiple apps. Primary active feature areas:
1. **Coffee Streak Program** — customers (FIND app) scan receipts; store owners (cart-sync) enable the program per store, scan reward **barcodes** at the counter, and use **Activity** + dashboard stats to see streaks, claims, and today’s scans
2. **Referral Program v2** — customers invite friends via referral codes; 2-step claim process (signup + first receipt scan = $20 each)
3. **Find: Smart nearby (in-app)** — after Dashboard loads nearby stores, optional sync creates an in-app “Smart Notifications” row using `isStreakPartner` (Coffee Streak); `POST /notifications/smart-nearby`, no OS push in v1
4. **Find: Deals Hub** — Dashboard card opens a new Deals Hub screen with nearby Store Deals, personalized “For You” ranking from receipt/rewards history, and a Smart Basket that groups suggested items by store

## Three surfaces (Coffee Streak)

| Surface | Package path | Role |
|---------|--------------|------|
| Customer app | `apps/find/` | Streak UI per store, receipt scan, history |
| Store owner app | `apps/cart-sync/` | Settings → Coffee Streak Program: toggles, stats, **Activity** lists, **Scan** (barcode redemption) |
| API | `apps/service-backend/` | `/streak/*` routes, `streakService`, `receiptAIService`, models |

## Referral Program v2 (new!)

| Surface | Key Files | Role |
|---------|-----------|------|
| Customer app | `apps/find/screens/Referral/`, `SignIn/index.tsx` | Referral dashboard, step tracker, code modal on login |
| API | `referralService.ts`, `/referral/*` routes | Code generation, claim tracking, 2-step validation |

### Referral v2 Flow:
1. **Referrer** copies code (FIND-XXXXXX) and shares
2. **Friend** enters code during signup OR first login (modal prompt)
3. **Friend** scans first receipt → **Both** get $20

### Key APIs:
- `GET /referral/can-claim` — check if user can claim (one-time only)
- `GET /referral/claim-status` — get step progress

## Backend hotspots (read these before changing behavior)

- `apps/service-backend/src/services/src/streakService.ts` — validation chain, streak updates, owner flows
- `apps/service-backend/src/services/src/receiptAIService.ts` — vision AI, date normalization, confidence
- `apps/service-backend/src/services/src/referralService.ts` — referral logic, claim validation, reward crediting
- `apps/service-backend/src/controller/src/streak.ts` — HTTP, upload, timezone/status helpers
- `apps/service-backend/src/controller/src/dealsHub.ts` — Deals Hub endpoints; nearby deals, personalization, smart basket
- `apps/service-backend/src/services/src/userProfileBuilder.ts` — 90-day receipt + rewards purchase profile used by Finder personalization

## Product source of truth (spec level)

- `docs/COFFEE_STREAK_IMPLEMENTATION_PLAN_V2.md` — v2 scope (no admin panel for streak toggles; owner in cart-sync)

## Operational source of truth (engineering)

- `docs/agent-memory/MEMORY.md` — index
- `docs/agent-memory/COFFEE_STREAK_CONTEXT.md` — file map, APIs, env vars
- `docs/agent-memory/TASK_LOG.md` — what we did recently

## Non-negotiables (from `CLAUDE.md`)

- Dates: user timezone + ISO `YYYY-MM-DD` for storage/API
- Ambiguous receipt dates: AI prompt must include “today” context where applicable
- Validation order: AI readability → store match → **date vs today** → coffee item → duplicate txn

## Next step

Open [COFFEE_STREAK_CONTEXT.md](./COFFEE_STREAK_CONTEXT.md) for paths and endpoints, or [PROCESS_AND_CONTEXT.md](./PROCESS_AND_CONTEXT.md) if you coordinate other agents.
