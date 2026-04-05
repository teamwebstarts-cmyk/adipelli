# Glossary (Coffee Streak + Adipelli)

| Term | Meaning |
|------|---------|
| **FIND** | Customer-facing React Native app (`apps/find`) |
| **Cart-sync** | Store owner app (`apps/cart-sync`) |
| **Service-backend** | Node/Express API (`apps/service-backend`) |
| **Coffee Streak** | Program: N consecutive days (default 7) of valid receipt scans per user per store → free coffee reward, owner confirms |
| **Streak partner** | Store with `isStreakPartner` true; shows in FIND and accepts scans |
| **Aliases** | `streakConfig` strings to match merchant name lines on receipts |
| **Receipt scan** | One upload attempt; may be valid or rejected with `rejectionReason` |
| **Timezone** | User’s timezone for defining “today”; stored on user model where applicable |
| **ISO date** | `YYYY-MM-DD` for APIs and persistence |
| **Parent / child agent** | Orchestrator vs worker; shared context via `docs/agent-memory/` |
