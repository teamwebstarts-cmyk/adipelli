# Claude Code Workspace Rules

## Project Context
- **Project**: Adipelli - Multi-app delivery ecosystem (cart-sync, find, service-backend)
- **Current Focus**: Coffee Streak Program feature across cart-sync (store) and find (customer) apps
- **Last Updated**: 2026-04-01

## Memory System
**Canonical (versioned in git):** `docs/agent-memory/`
- **MEMORY.md** — Index and reading order for all agents
- **QUICK_ONBOARD.md** — 5-minute project + Coffee Streak orientation
- **PROCESS_AND_CONTEXT.md** — Multi-agent handoffs, what to update when
- **COFFEE_STREAK_CONTEXT.md** — File map, APIs, validation chain, env notes
- **GLOSSARY.md** — Shared terms
- **TASK_LOG.md** — Append-only work log (date fix, features, investigations)

Optional local copies may exist under `.claude/projects/.../memory/` on a machine; if in doubt, use **`docs/agent-memory/MEMORY.md`**.

When starting work, **read `docs/agent-memory/MEMORY.md` (or `QUICK_ONBOARD.md`) first**, then deeper files as needed.

## Current Active Task
**Bug Fix: Receipt Date Ambiguity in Coffee Streak** (Completed 2026-04-01)
- Issue: Receipts with ambiguous dates (01/04/26) were misread as January 4 instead of April 1
- Solution: Pass today's date to receipt AI prompt + improve date parsing logic
- Files Modified:
  - `apps/service-backend/src/services/src/receiptAIService.ts`
  - `apps/service-backend/src/controller/src/streak.ts`

## Working Guidelines

### Before Starting Work
1. Check **MEMORY.md** in `.claude/projects/` for existing context
2. Review this file (CLAUDE.md) for rules and patterns
3. Check if task relates to Coffee Streak — if yes, reference memory files

### Code Changes
- **Small fixes**: Commit immediately with clear message (what + why)
- **Feature work**: Use git branches (feature/name) and create PR when done
- **Date fixes**: Always pass timezone context to functions that parse dates
- **AI prompts**: Include context (like "today's date") to resolve ambiguities

### Testing
- For backend changes: Test with real receipts, not mocked data
- For date parsing: Test edge cases (ambiguous dates, leap years, timezone boundaries)
- Log key decisions in code comments (why we chose an approach)

### Commits
Use format: `feat/fix: Title` then explain the why and what changed
Example: `fix: resolve receipt date ambiguity by including today's date in AI prompt`

### Agent Usage
When delegating to agents:
- Use Explore agent for codebase search/understanding
- Use Plan agent for multi-step feature implementation
- Pass this CLAUDE.md as reference so agents understand rules

## Coffee Streak Program Rules

### Date Handling
- **Always pass timezone** when computing "today" (use `getTodayInTimezone()`)
- **Ambiguous dates** (01/04/26): Let the receipt vision model resolve by providing today's date context
- **ISO format** (`YYYY-MM-DD`): Always use for storage and API responses
- **Short formats** (DD/MM/YY, MM/DD/YY): Normalize to ISO before saving

### Receipt Validation Priority
1. AI can read receipt clearly (confidence threshold met)
2. Store name matches (using aliases)
3. **Receipt date matches today** (user's timezone)
4. Coffee/tea item detected
5. Not a duplicate transaction

### Store Configuration
- Aliases are space-separated strings used to match store names on receipts
- Example: "Starbucks SBUX COFFEE" matches receipts from "SBUX #2134"

### Streak Logic
- Max days: 7 (configurable via STREAK_MAX_DAYS env)
- Consecutive days required (not any 7 scans)
- One valid scan per store per day
- Timezone-aware (respects user's timezone for "today")

## Skills & Plugins Reference

### Available Skills by Task Type

#### 🐛 Debugging & Issue Resolution
- **`/gsd:debug`** — Systematic debugging with root cause analysis
  - *When*: Bug investigation, error reproduction, root cause analysis
  - *Example*: "Receipt date showing wrong values" → trace through data flow

- **`/gsd:investigate`** — Systematic issue investigation
  - *When*: Complex multi-step investigation needed
  - *Example*: Why date parsing fails in specific timezone

#### 🎨 React Native UI/Frontend Development
- **`/react-native-design`** — React Native styling and design patterns
  - *When*: Building/improving Coffee Streak UI screens
  - *Where*: `apps/cart-sync/screens/` and `apps/find/screens/`

- **`/react-native-components`** — Component patterns and structure
  - *When*: Creating reusable components
  - *Example*: Streak progress indicator component

- **`/react-native-styling`** — Animations and responsive design
  - *When*: CSS-in-JS, animations, visual polish

- **`/ui-mobile`** — Mobile UI patterns
  - *When*: Mobile-specific UX, touch interactions

#### 🏗️ Architecture & Planning
- **`/gsd:plan-phase`** — Multi-step feature planning
  - *When*: Before implementing new features
  - *Example*: "Plan reward redemption feature"

- **`/gsd:execute-phase`** — Execute planned implementations
  - *When*: After plan approval, execute step-by-step

- **`/react-native-architecture`** — Production app architecture
  - *When*: Designing app structure and folder layout

#### ✅ Testing & Quality
- **`/gsd:add-tests`** — Generate test coverage
  - *When*: After implementing features
  - *Example*: "Write tests for date parsing edge cases"

- **`/react-native-testing`** — React Native test patterns
  - *When*: Unit/integration tests for React Native

- **`/simplify`** — Code quality review
  - *When*: After implementation, review efficiency

#### 🔍 Code Understanding
- **`/gsd:map-codebase`** — Parallel codebase analysis
  - *When*: Understanding new code areas
  - *Use instead of*: Manual grep/file searching

### 📚 Documentation via Context7 (MCP Server)
For current documentation on libraries/frameworks:
- **React Native** — Latest APIs, patterns, best practices
- **TypeScript** — Type definitions, advanced patterns
- **Node.js/Express** — Backend API and middleware patterns
- **MongoDB** — Database queries and schema design
- **OpenRouter** — Vision chat models for receipt extraction (`receiptAIService`)

*How to use*: Claude automatically fetches latest docs when you ask questions about these.

## Files Not to Modify Without Approval
- Database models (`streakRecord.ts`) — impacts schema
- API signatures (streak endpoints) — impacts frontend
- Environment variables — coordinate with devops

## Next Steps (When Applicable)
1. Test the date fix with real receipt scans
2. Monitor logs for any remaining date mismatches
3. Consider adding "receipt date mismatch" to store dashboard for visibility
4. Document supported date formats in release notes

---

**Questions?** Check MEMORY.md first, then ask the user for clarification.
