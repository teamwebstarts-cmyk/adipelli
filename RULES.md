# Project Rules & Patterns

## Code Organization
```
apps/
├── cart-sync/           # Store dashboard (React Native)
│   ├── screens/CoffeeStreakProgram/  # Owner dashboard
│   ├── screens/StreakManagement/     # Management features
│   └── services/streak.ts            # API calls to backend
├── find/                # Customer app (React Native)
│   ├── screens/CoffeeStreak/         # User dashboard
│   └── services/streak.ts            # API calls to backend
└── service-backend/     # Node.js backend
    └── src/
        ├── controller/streak.ts      # API routes
        ├── services/streakService.ts # Business logic
        ├── services/receiptAIService.ts  # Gemini AI integration
        └── models/streakRecord.ts    # Database schema
```

## Key Patterns

### 1. Data Flow: Receipt Scanning
```
User Camera → Upload Image → Backend /streak/scan
  ↓
Gemini AI analyzes (with today's date context)
  ↓
receiptAIService extracts: store, date, items, confidence
  ↓
streakService validates & processes:
  - Store match check
  - Date match check (today only)
  - Coffee detected check
  - Duplicate check
  ↓
streakRecord updated in DB
  ↓
Response sent to frontend with status
```

### 2. Timezone Handling
**Always use `getTodayInTimezone(userTimezone)`**

```typescript
// ✓ CORRECT
const today = getTodayInTimezone(user.timezone);
const aiResult = await analyzeReceipt(imageDataUrl, today);

// ✗ WRONG
const today = new Date().toISOString().split('T')[0];  // Uses server timezone!
const aiResult = await analyzeReceipt(imageDataUrl);   // No date context
```

### 3. Ambiguous Date Resolution
When date could be interpreted multiple ways (01/04/26):
1. Pass `today` to AI prompt for context
2. In parsing, try both interpretations
3. Prefer the one matching today
4. Fall back to MM/DD (US format)

### 4. Error Rejection Reasons
```typescript
enum RejectionReason {
  AI_FAILED,              // Image quality too poor
  STORE_NOT_PARTNER,      // Store doesn't support streaks
  STORE_MISMATCH,         // Store name doesn't match
  DATE_MISMATCH,          // Receipt date ≠ today
  DATE_NOT_FOUND,         // Couldn't read date
  COFFEE_NOT_FOUND,       // No coffee/tea items
  LOW_IMAGE_QUALITY,      // Confidence < threshold
  DUPLICATE_RECEIPT,      // Same transaction, same store
  ALREADY_SCANNED_TODAY,  // Already valid scan today
}
```

Each rejection reason maps to user-friendly message + store notification.

## Testing Checklist

### Receipt Date Scenarios to Test
- [ ] Receipt from today (should succeed)
- [ ] Ambiguous date matching today (01/04/26 for April 1st — should succeed)
- [ ] Old receipt (should fail with DATE_MISMATCH)
- [ ] Leap year dates (Feb 29)
- [ ] Year boundary (Dec 31 → Jan 1)
- [ ] Timezone boundary (11:59 PM in one TZ = next day in another)

### API Response Fields
Every `/streak/scan` response should include:
```json
{
  "success": boolean,
  "message": string,
  "rejectionReason": string | null,
  "dayNumber": number | null,
  "streakCompleted": boolean,
  "status": {
    "store": { _id, name, photos, location, isStreakPartner },
    "streak": {
      "currentStreak", "longestStreak", "totalCompletedCycles",
      "status", "lastScanDate", "canScanToday", "daysRemaining",
      "maxDays", "completedDays", "today"
    }
  }
}
```

## Database Constraints

### streakRecord Collection
```
Index: userId + storeId (unique)
Fields:
  - currentStreak: number
  - longestStreak: number
  - totalCompletedCycles: number
  - status: "active" | "completed" | "redeemed" | "expired"
  - lastScanDate: date (YYYY-MM-DD)
  - streakStartDate: date
  - rewardIssuedAt: date
```

### receiptScan Collection
```
Unique Index: normalizedTxnId + storeId + receiptDate
Fields:
  - validationStatus: "valid" | "rejected"
  - rejectionReason: string
  - receiptDate: YYYY-MM-DD (must match DB constraint)
  - confidence: 0-1
```

⚠️ **Important**: The unique index includes `receiptDate`, so when `receiptDate` is null, duplicate key errors can occur with the same `normalizedTxnId` + `storeId`. Always ensure date is extracted or use fallback.

## Performance Considerations
- OpenRouter receipt vision: typically a few seconds (120s client timeout in `receiptAIService`)
- Database queries: Use `.lean()` for read-only operations
- Rate limiting: `/streak/scan` has rate limiter (check streakScanLimiter middleware)
- Image upload: Max 5MB (STREAK_IMAGE_MAX_SIZE_MB)

## Environment Variables

### Required for Coffee Streak
```
OPENROUTER_API_KEY=...                    # Receipt vision (required for AI extraction)
# Prefer OPENROUTER_RECEIPT_AI_MODELS=... # Comma-separated chain, tried in order (no model IDs hardcoded in code)
# Or OPENROUTER_RECEIPT_AI_MODEL=...      # Single model
# Or MODEL + OPENROUTER_RECEIPT_AI_FALLBACK_MODELS=...  # Primary + fallbacks (env only)
STREAK_MAX_DAYS=7                         # Streak target
STREAK_AI_CONFIDENCE_THRESHOLD=0.60       # Min AI confidence
STREAK_IMAGE_MAX_SIZE_MB=5
```

### Optional
```
STREAK_CONFIG_ALIASES=[]        # Default store aliases
```

## Skills & Tools for This Project

### Skills by Task Type

#### When Debugging Issues
```
Task: "Fix bug in date parsing"
→ Use: /gsd:debug
→ This skill uses systematic debugging with root cause analysis
→ Traces through data flow, logs, and hypothesis testing
```

#### When Building UI (React Native)
```
Task: "Improve streak dashboard UI"
→ Use: /react-native-design (for styling/layout)
→ Use: /react-native-components (for reusable parts)
→ These skills provide mobile UI patterns and React Native best practices
```

#### When Planning Features
```
Task: "Add reward redemption feature"
→ Use: /gsd:plan-phase (plan first)
→ Use: /gsd:execute-phase (then implement)
→ These ensure step-by-step implementation with clear dependencies
```

#### When Writing Tests
```
Task: "Test date parsing edge cases"
→ Use: /gsd:add-tests (generates test coverage)
→ Use: /react-native-testing (for React Native specific tests)
```

#### When Understanding Code
```
Task: "How does receipt scanning work?"
→ Use: /gsd:map-codebase (parallel analysis)
→ This explores codebase systematically instead of manual grep
```

#### When Reviewing Code Quality
```
Task: "Review date parsing implementation"
→ Use: /simplify (code quality and efficiency review)
→ Identifies refactoring opportunities and quality issues
```

### Getting Current Documentation

For framework/library documentation, Claude automatically uses **Context7** (MCP Server):
- Ask: "How do I use X in React Native?" → Gets latest docs
- Ask: "What's the current Gemini API syntax?" → Gets up-to-date examples
- No manual searching needed - always current

### Skills Not Yet in Workspace

**If you need a skill that doesn't exist:**
1. Check if gstack has it (gstack-* skills)
2. Check if superpowers has it (superpowers-* skills)
3. Document the gap in ISSUES section below
4. Escalate to user for guidance

**Current gaps**: (None identified - add as discovered)

---

## Common Issues & Solutions

### Issue: E11000 Duplicate Key Error
**Cause**: Same `normalizedTxnId` + `storeId` + `receiptDate`
**Fix**: Ensure `receiptDate` is always set (use `today` as fallback)
**Where**: `saveRejectedScan()` in streakService.ts line 191

### Issue: Receipt Date Mismatch Error
**Cause**: Gemini misread ambiguous date OR timezone mismatch
**Fix**:
1. Verify user's timezone is set
2. Pass `today` to `analyzeReceipt()`
3. Check logs for what Gemini returned vs what we expected

### Issue: Store Not Matching
**Cause**: Store aliases not configured correctly
**Fix**:
1. Check store's `streakConfig.aliases` array
2. Aliases should be space-separated: "SBUX STARBUCKS COFFEE"
3. Test with `matchStoreName()` function logic

## Development Workflow

### Adding a New Feature
1. Create branch: `git checkout -b feature/coffee-streak-xyz`
2. Update memory/RULES if pattern is new
3. Implement feature
4. Test with real data (not mocks)
5. Create commit with clear message
6. Create PR with before/after examples
7. Merge to main after review

### Debugging Workflow
1. Check logs for rejection reason
2. Look at `receiptAI` debug logs to see what Gemini returned
3. Check `streakService` logs for validation failures
4. Verify timezone is passed correctly
5. Test date parsing with the exact value from logs

### Code Review Focus Areas
- [ ] Date/timezone handling correct?
- [ ] Error messages user-friendly?
- [ ] Database constraints satisfied?
- [ ] Logging includes context for debugging?
- [ ] No hardcoded values (use env vars)?
- [ ] Memory files updated?

---

**Last Updated**: 2026-04-01
**Version**: 1.0
**Maintained By**: Claude & AI Agents
