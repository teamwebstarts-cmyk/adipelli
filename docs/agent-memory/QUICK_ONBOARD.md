# Quick onboard (5 minutes)

## What is Adipelli?

Monorepo with multiple apps. Primary active feature area: **Coffee Streak Program** — customers (FIND app) scan receipts; store owners (cart-sync) enable the program per store and confirm free-coffee rewards; **service-backend** validates scans (AI + rules), stores state, sends notifications.

## Three surfaces (Coffee Streak)

| Surface | Package path | Role |
|---------|--------------|------|
| Customer app | `apps/find/` | Streak UI per store, receipt scan, history |
| Store owner app | `apps/cart-sync/` | Settings → Coffee Streak Program, toggles, dashboard, confirm reward |
| API | `apps/service-backend/` | `/streak/*` routes, `streakService`, `receiptAIService`, models |

## Backend hotspots (read these before changing behavior)

- `apps/service-backend/src/services/src/streakService.ts` — validation chain, streak updates, owner flows
- `apps/service-backend/src/services/src/receiptAIService.ts` — vision AI, date normalization, confidence
- `apps/service-backend/src/controller/src/streak.ts` — HTTP, upload, timezone/status helpers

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
