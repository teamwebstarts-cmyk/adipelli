# Process and context management (multi-agent)

## Goals

1. **Minimize cold starts:** Child agents read this folder + targeted files instead of the whole repo.
2. **Single narrative:** Task log + Coffee Streak context doc stay aligned with reality.
3. **Clear handoffs:** Parent agents leave enough signal that the next session or parallel agent can continue.

## Roles

| Role | Responsibility |
|------|----------------|
| **Parent / orchestrator** | Chooses scope, points children to `docs/agent-memory/MEMORY.md` and `COFFEE_STREAK_CONTEXT.md`, merges conflicting updates, ensures `TASK_LOG.md` gets entries |
| **Child / worker** | Reads quick onboard + relevant code paths; appends `TASK_LOG.md` when finishing a slice; does not redefine product scope without checking `docs/COFFEE_STREAK_IMPLEMENTATION_PLAN_V2.md` |

## Memory layers (what lives where)

| Layer | Location | Update when |
|-------|----------|-------------|
| **Rules** | `CLAUDE.md`, `AGENTS.md` | Workflow or policy changes |
| **Spec / UX** | `docs/COFFEE_STREAK_*.md` | Product or flow changes |
| **Engineering truth** | `docs/agent-memory/COFFEE_STREAK_CONTEXT.md` | Code paths, APIs, env, known bugs fixed |
| **Session / sprint history** | `docs/agent-memory/TASK_LOG.md` | Every meaningful commit or investigation |

## Context package for a child agent (copy-paste template)

Use when spawning a worker or opening a new chat:

```
Project: Adipelli — Coffee Streak is the main focus.
Read in order:
1. docs/agent-memory/QUICK_ONBOARD.md
2. docs/agent-memory/COFFEE_STREAK_CONTEXT.md
3. docs/agent-memory/TASK_LOG.md (latest entries)
Repo rules: CLAUDE.md + AGENTS.md
Task: <describe>
Files likely involved: <optional list>
Do not: change DB schema or public API contracts without explicit approval (see AGENTS.md).
```

## After completing work

1. Append **TASK_LOG.md** with date, scope, files touched, and verification notes.
2. If behavior changed permanently, update **COFFEE_STREAK_CONTEXT.md** (file map, env, validation notes).
3. Commit with message style from `AGENTS.md` (`feat/fix: ...`).

## Parallel agents

- Split by **vertical** (FIND vs cart-sync vs backend) or by **layer** (UI vs API vs AI).
- Avoid two agents editing the same file without coordination; prefer one agent per bounded area.
- Shared contract is **COFFEE_STREAK_CONTEXT.md** + **TASK_LOG.md** — refresh before long edits.

## Conflict resolution

- Code wins over stale docs: if docs disagree with `main`, fix docs in the same PR when possible.
- **TASK_LOG** is append-only for history; use new entries to correct misunderstandings, do not rewrite old entries unless fixing factual errors.
