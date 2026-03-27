# Adipelli — Feature Documentation

This folder contains implementation planning and audit reports for new features.

## Coffee Streak Reward Feature

| Document | Description | Read When |
|----------|-------------|-----------|
| [IMPLEMENTATION_TODO_LIST.md](./IMPLEMENTATION_TODO_LIST.md) | **Start here.** Phase-by-phase checklist, critical rules, common bugs, alternative tools | Before writing any code |
| [UI_AND_SCHEMA_INTEGRATION_GUIDE.md](./UI_AND_SCHEMA_INTEGRATION_GUIDE.md) | Exact UI components per screen, database schemas with Mongoose code, navigation changes, what NOT to touch | When building UI or models |
| [RECEIPT_SCANNING_DEEP_DIVE.md](./RECEIPT_SCANNING_DEEP_DIVE.md) | AI Vision via OpenRouter — how the receipt scan works, model options, system prompt, response schema, cost | When building ReceiptAIService |
| [COFFEE_STREAK_REWARD_IMPLEMENTATION_REPORT.md](./COFFEE_STREAK_REWARD_IMPLEMENTATION_REPORT.md) | Full architecture — API design, business logic, risk analysis, testing plan, state machine | Full overview / architecture decisions |

## Recommended Reading Order

1. **IMPLEMENTATION_TODO_LIST.md** — read the Critical Rules section first
2. **RECEIPT_SCANNING_DEEP_DIVE.md** — understand the AI approach (it's been tested)
3. **UI_AND_SCHEMA_INTEGRATION_GUIDE.md** — exact schemas and component specs
4. **COFFEE_STREAK_REWARD_IMPLEMENTATION_REPORT.md** — full detail for any specific area

## Notes

- No existing production code was changed to create these documents
- All file paths are relative to the repo root (`adipelli/`)
- The `testing/receipt-comparison/` folder contains the proven AI receipt extraction script — run it on real receipts before building Phase 1
