# Agent memory index (Adipelli)

**Purpose:** Single entry point for humans and AI agents. Read this first, then follow links by role. This folder lives in git so every agent and clone gets the same context without re-scanning the whole repo.

**Last updated:** 2026-04-10

---

## Current Active Work

| Feature | Status | Key Files | Notes |
|---------|--------|-----------|-------|
| **Referral Program v2** | ✅ Complete | `referralService.ts`, `Referral/index.tsx`, `SignIn/index.tsx` | 2-step claim: signup + scan receipt |
| Coffee Streak | Active | `streakService.ts`, FIND `CoffeeStreak/`; cart-sync `CoffeeStreakProgram`, `CoffeeStreakHistory`, `streak.ts`; API `streak.ts` owner routes | Barcode redemption; **cart-sync Activity** + owner GET list APIs (`active-streaks`, `rewards-history`, `scans-today`) — [TASK_LOG](./TASK_LOG.md) 2026-04-09, [COFFEE_STREAK_CONTEXT](./COFFEE_STREAK_CONTEXT.md) |
| **Find: Smart nearby (in-app)** | ✅ Shipped | `notification.ts` (API + Find service), `storeGeoQueries.ts`, `Dashboard/index.tsx`, `Notifications/index.tsx` | `POST /notifications/smart-nearby`; Coffee Streak signal = `isStreakPartner`; throttle + same-day dedupe; see TASK_LOG |
| **Find: Deals Hub** | ✅ Shipped | `dealsHub.ts`, `userProfileBuilder.ts`, FIND `DealsHub/`, `Dashboard/index.tsx` | Store Discovery + For You + Smart Basket; deterministic personalization; store campaigns + coupon fallback when no nearby direct deals |

---

## Reading order

| Order | File | Who | Time |
|-------|------|-----|------|
| 1 | [QUICK_ONBOARD.md](./QUICK_ONBOARD.md) | Any agent | ~5 min |
| 2 | [PROCESS_AND_CONTEXT.md](./PROCESS_AND_CONTEXT.md) | Orchestrators, parent agents | ~10 min |
| 3 | [COFFEE_STREAK_CONTEXT.md](./COFFEE_STREAK_CONTEXT.md) | Anyone working on Coffee Streak | ~15 min |
| 4 | [COFFEE_STREAK_CODE_STATE_REPORT.md](./COFFEE_STREAK_CODE_STATE_REPORT.md) | Current implemented behavior audit (code-only) | ~10 min |
| 5 | [COFFEE_STREAK_BARCODE_REWARD_PLAN.md](./COFFEE_STREAK_BARCODE_REWARD_PLAN.md) | **Pending plan:** barcode-based reward redemption redesign | ~10 min |
| 6 | [GLOSSARY.md](./GLOSSARY.md) | When terms are unclear | skim |
| 7 | [TASK_LOG.md](./TASK_LOG.md) | Before/after a work session | 2 min |
| 8 | [DEALS_HUB_FLOW.md](./DEALS_HUB_FLOW.md) | Deals Hub current architecture, data sources, and flow diagrams | ~8 min |

---

## Relationship to other docs

| Location | Contents |
|----------|----------|
| Repo root `CLAUDE.md` | Workspace rules, Coffee Streak validation priorities, skills |
| Repo root `AGENTS.md` | Agent workflow, when to escalate, commit format |
| Repo root `RULES.md` | Code patterns (if present) |
| `docs/COFFEE_STREAK_*.md` | Product/implementation plans, testing, diagrams |
| **This folder** | **Operational memory:** how we work, what is true in code *now*, running task log |

---

## What to update (maintenance)

- **After a meaningful Coffee Streak change:** Add a short entry to [TASK_LOG.md](./TASK_LOG.md); if behavior or file map changed, adjust [COFFEE_STREAK_CONTEXT.md](./COFFEE_STREAK_CONTEXT.md).
- **After Find notification / smart-nearby changes:** Update [TASK_LOG.md](./TASK_LOG.md) and the “Smart nearby (in-app)” section in [COFFEE_STREAK_CONTEXT.md](./COFFEE_STREAK_CONTEXT.md) (or linked file map).
- **After a process change** (e.g. new branch naming): Edit [PROCESS_AND_CONTEXT.md](./PROCESS_AND_CONTEXT.md).
- **Do not** duplicate full specs here; link to `docs/COFFEE_STREAK_IMPLEMENTATION_PLAN_V2.md` for historical product decisions.

---

## Legacy path note

`CLAUDE.md` may reference `.claude/projects/.../memory/` on a given machine. The **canonical, versioned** memory for this repo is **`docs/agent-memory/`**.
