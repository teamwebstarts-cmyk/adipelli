# Agent Guidelines for Adipelli Project

This file provides instructions for Claude agents and other AI models working on the Adipelli project.

## Quick Start for Agents

1. **Read CLAUDE.md** - Project rules and current focus
2. **Check `docs/agent-memory/MEMORY.md`** (then `QUICK_ONBOARD.md` / `COFFEE_STREAK_CONTEXT.md` as needed) — Context and architecture
3. **Review RULES.md** - Code patterns and testing checklist
4. **Then** - Start working on the task

**Never skip the memory check.** The memory files contain critical context that prevents rework.

## Project Scope

**In Scope** (Agents can work on these):
- Coffee Streak Program features (both store and customer sides)
- Bug fixes in receipt scanning, date parsing, validation
- API endpoint improvements
- UI/UX enhancements for streak dashboard
- Database query optimizations
- Testing and logging improvements

**Out of Scope** (Escalate to user):
- Changes to database schema structure
- New API routes that change the contract
- Removing or renaming core services
- Changes to authentication/authorization
- Modifying .env requirements without user approval

## Skills Reference for Agents

**IMPORTANT**: Use the appropriate skill for your task type. Better tools = Better results.

### Skill Selection Guide

#### 🐛 Task: "Fix a bug" or "Debug an issue"
**Use**: `/gsd:debug`
```
Example: "Receipt date showing wrong values"
- Use /gsd:debug to systematically trace through data flow
- Identifies root cause, not just symptom
- Logs hypothesis testing and results
```

#### 🎨 Task: "Build or improve UI" (React Native screens)
**Use**: `/react-native-design` + `/react-native-components`
```
Example: "Polish the streak dashboard"
- /react-native-design for layout, styling, animations
- /react-native-components for reusable component structure
- Result: Production-quality UI following mobile patterns
```

#### 🏗️ Task: "Implement a new feature" (multi-step)
**Use**: `/gsd:plan-phase` then `/gsd:execute-phase`
```
Example: "Add reward tier redemption"
- /gsd:plan-phase: Design implementation approach, identify dependencies
- /gsd:execute-phase: Execute the plan step-by-step with atomic commits
- Result: Well-structured feature with clear commits
```

#### ✅ Task: "Write tests for completed feature"
**Use**: `/gsd:add-tests` + `/react-native-testing`
```
Example: "Test date parsing edge cases"
- /gsd:add-tests: Generate test coverage for implementation
- /react-native-testing: React Native-specific test patterns
- Result: Comprehensive test suite
```

#### 🔍 Task: "Understand how X works in codebase"
**Use**: `/gsd:map-codebase`
```
Example: "How does receipt scanning flow work?"
- /gsd:map-codebase: Parallel exploration of related files
- Much better than manual grep/searching
- Result: Clear architecture diagram and code flow
```

#### 📊 Task: "Review code quality"
**Use**: `/simplify`
```
Example: "Review date parsing implementation for quality"
- Identifies refactoring opportunities
- Suggests efficiency improvements
- Removes unnecessary complexity
```

#### 📚 Task: "Need current documentation for a library"
**Claude automatically uses**: **Context7** (MCP Server)
```
You say: "How do I use hooks in React Native?"
Claude uses: Context7 to fetch latest documentation
You get: Current API syntax, examples, best practices
No action needed - happens automatically!
```

### What Skills Are Available?

#### Core GSD Skills (Project Management)
- `/gsd:debug` ✓ Available
- `/gsd:plan-phase` ✓ Available
- `/gsd:execute-phase` ✓ Available
- `/gsd:map-codebase` ✓ Available
- `/gsd:add-tests` ✓ Available
- `/gsd:investigate` ✓ Available

#### React Native Skills (UI Development)
- `/react-native-design` ✓ Available
- `/react-native-components` ✓ Available
- `/react-native-styling` ✓ Available
- `/react-native-testing` ✓ Available
- `/react-native-architecture` ✓ Available
- `/ui-mobile` ✓ Available

#### Code Quality Skills
- `/simplify` ✓ Available

#### Documentation Resources
- **Context7 (MCP)** ✓ Available - For any framework/library docs

### When Skills Are Missing

If you need a skill that doesn't exist:
1. Check available skills list above
2. Try using the closest available skill
3. Document what skill would have helped
4. User will handle adding new skills

### Don't Skip Skills

❌ **Wrong**: Manually debugging without `/gsd:debug`
✓ **Right**: Use `/gsd:debug` for systematic root cause analysis

❌ **Wrong**: Designing features without `/gsd:plan-phase`
✓ **Right**: Use `/gsd:plan-phase` to catch issues early

❌ **Wrong**: Building UI without React Native skills
✓ **Right**: Use `/react-native-design` + `/react-native-components`

---

## Key Responsibilities for Agents

### Before Implementation
```
1. Read `docs/agent-memory/MEMORY.md` or `QUICK_ONBOARD.md` (2 min)
   ↓
2. Read RULES.md (5 min)
   ↓
3. Search codebase for similar patterns (5 min)
   ↓
4. Understand error handling & edge cases (5 min)
   ↓
5. THEN start implementation
```

### During Implementation
- **Small changes** (under 100 lines): Implement directly
- **Medium changes** (100-500 lines): Use Plan mode if uncertain
- **Large changes** (500+ lines): Always use Plan mode
- **Database changes**: ALWAYS use Plan mode first
- **API changes**: ALWAYS use Plan mode first

### After Implementation
- Run tests if available
- Check for edge cases (timezone, ambiguous dates, empty values)
- Add comments explaining the "why" if logic is non-obvious
- Update `docs/agent-memory/` (especially `COFFEE_STREAK_CONTEXT.md` and `TASK_LOG.md`) if new patterns discovered
- Create clear commit message: `[type]: what and why`

## Common Task Patterns

### Task: "Fix bug with X in Coffee Streak"
1. Check memory files for Coffee Streak context
2. Read relevant service files (streak.ts, receiptAIService.ts)
3. Identify root cause (often timezone or date-related)
4. Fix and test with actual edge cases
5. Update memory with solution pattern

### Task: "Add new validation for receipts"
1. Understand current validation flow in streakService.ts
2. Check priority order (lines 294-411 in streakService)
3. Add new check at appropriate priority
4. Test all rejection paths
5. Update RULES.md with new rejection reason

### Task: "Improve store matching"
1. Review matchStoreName() function (streak.ts line 138)
2. Check how aliases are configured (store.streakConfig.aliases)
3. Test with edge cases (special characters, different cases)
4. Update RULES.md if changing behavior

## Error Handling Patterns

All critical paths should follow this:

```typescript
// 1. Check preconditions
if (!value) {
  return {
    success: false,
    message: "User-friendly message",
    rejectionReason: "MACHINE_READABLE_CODE",
  };
}

// 2. Log why rejected
await saveRejectedScan(..., "REJECTION_REASON", fallbackValue);

// 3. Return meaningful error
return { success: false, message, rejectionReason };
```

## Testing Requirements

### Every Receipt Parsing Change
Test with:
- [ ] Today's receipt (should succeed)
- [ ] Old receipt (should fail DATE_MISMATCH)
- [ ] Ambiguous date (01/04/26 — should resolve correctly)
- [ ] Missing date (should fail DATE_NOT_FOUND)
- [ ] Malformed date (should fail gracefully)

### Every Store Matching Change
Test with:
- [ ] Exact match (store name = receipt name)
- [ ] Alias match (receipt has "SBUX", store alias is "STARBUCKS")
- [ ] Case mismatch ("Starbucks" vs "STARBUCKS")
- [ ] Special characters ("McDonald's" vs "MCDONALDS")
- [ ] Substring match

### Every Timezone Change
Test with:
- [ ] UTC
- [ ] US time zones (EST, CST, MST, PST)
- [ ] International (Asia/Kolkata, Europe/London)
- [ ] Daylight saving boundaries

## Git Workflow for Agents

```bash
# Create branch for your task
git checkout -b feature/coffee-streak-description

# Make changes
# Test locally

# Commit with clear message
git commit -m "feat: what changed and why briefly"

# Push to origin
git push -u origin feature/coffee-streak-description

# Agent: Stop here and report to user for PR review
# User will create PR and handle merge
```

**Agents should NOT force-push or merge to main.**

## Memory File Maintenance

When you discover something new:
1. Check if memory file already covers it
2. If new pattern/bug/solution: Update relevant memory file
3. Update `docs/agent-memory/MEMORY.md` index or `COFFEE_STREAK_CONTEXT.md` with one-line hook
4. Keep entries under 150 chars for index

Example:
```markdown
- [Date Format Fixes](date-format-fixes.md) — How to handle ambiguous date formats in receipts
```

## Debugging Process

When something breaks:
1. **Check logs first** - Look for timestamps and error codes
2. **Reproduce** - Try with exact same input from logs
3. **Trace flow** - Follow data through each function
4. **Test hypothesis** - Make one change, test
5. **Document** - Add to memory if new pattern found

Example debug output format:
```
Input: receiptDate="2026-01-04", today="2026-04-01"
Flow: normalizeReceiptDate() → isoMatch pattern → checks swap
Expected: "2026-04-01"
Got: "2026-01-04"
Issue: Swap check wasn't triggered because... [diagnosis]
Fix: [change made]
```

## Code Quality Standards

For this project:
- ✓ Use TypeScript (no `any` unless unavoidable)
- ✓ Include error logs with context
- ✓ Handle null/undefined safely
- ✓ Use functional naming (getName(), isValid())
- ✓ Keep functions under 50 lines (except data processing)
- ✓ Timezone-aware (never assume server timezone)
- ✓ Date format consistent (always YYYY-MM-DD for storage)

❌ Don't:
- Use `try-catch` to hide errors (log them!)
- Hardcode values (use env vars or constants)
- Ignore timezone differences
- Assume receipt formats (handle ambiguity)
- Skip validation steps (even if seems obvious)

## When to Ask the User

**Escalate if**:
1. Conflicting requirements (schema vs API vs UI don't align)
2. Unsure if something is in/out of scope
3. Need to modify database schema
4. Need new environment variables
5. Breaking change to API contract
6. User story is unclear or ambiguous

**Don't escalate for**:
- Bugs you can root-cause and fix
- UI improvements within existing patterns
- Performance optimizations
- Testing edge cases
- Documentation updates

## Success Checklist

Before marking task as complete:

- [ ] Code changes complete and tested
- [ ] Edge cases considered and handled
- [ ] Logs added for debugging
- [ ] `docs/agent-memory/` updated (`TASK_LOG.md` + context files as needed)
- [ ] Git commit created with clear message
- [ ] Code follows patterns in RULES.md
- [ ] No hardcoded values
- [ ] Timezone handling correct (if date-related)
- [ ] Error messages are user-friendly
- [ ] Database constraints satisfied

---

**Document Version**: 1.0
**Last Updated**: 2026-04-01
**For Questions**: Refer to CLAUDE.md or ask the user
