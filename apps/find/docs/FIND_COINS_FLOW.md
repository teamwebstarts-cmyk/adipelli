# Find App — Coins & Rewards Flow (Reference)

**Last updated:** 2026-06-23  
**Audience:** Product, frontend, backend, QA  
**Purpose:** Map how “coins” earn, display, and cash out across the Find app — what works, what is broken, and what to fix next.

> **Companion docs:** [`FYNGO_DOCS_INDEX.md`](FYNGO_DOCS_INDEX.md), [`FYNGO_PROFILE_REWARDS_AUDIT.md`](FYNGO_PROFILE_REWARDS_AUDIT.md), [`FIND_AUTHENTICATION_FLOW.md`](FIND_AUTHENTICATION_FLOW.md), [`FIND_LOCATION_FLOW.md`](FIND_LOCATION_FLOW.md)

---

## Important: “Coins” are not one thing

The UI uses one coin icon everywhere, but **three separate balances** exist on the backend:

| Storage | Currency | Used for |
|---------|----------|----------|
| `User.rewardsCashbackByTier` (bronze / silver / gold) | **USD cashback** | Receipt scans (Rewards tab), tier unlock |
| `User.promoCoins` | **Integer promo coins** | Promo-product receipt matches |
| `Wallet.balance` | **USD** | Referrals, task payouts, PayPal withdraw |

The **header coin number** is a **display score**, not wallet USD:

```text
badge = computeDisplayPoints(bronze, silver, gold) + promoCoins
```

Formula (`service-backend/src/controller/src/helper/homeEnrichment.ts`):

- `tierPoints = bronze×10 + silver×25 + gold×50`
- else fallback: `totalCashback × 100`
- `promoCoins` added on top (`service-backend/src/controller/src/home.ts`)

**Tier (bronze/silver/gold) uses cashback only — promo coins do not unlock tiers.**

---

## Flow diagram (earn → show → cash out)

```mermaid
flowchart TB
  subgraph earn [How user earns]
    RS[Rewards receipt scan]
    CS[Coffee streak / store receipt scan]
    PR[Promo product on receipt]
    TK[Admin tasks completed]
    RF[Referral friend signs up + first scan]
  end

  subgraph store [Where it is stored]
    RCT[User.rewardsCashbackByTier USD]
    PC[User.promoCoins]
    WB[Wallet.balance USD]
  end

  subgraph show [Where Find app shows it]
    HB[Home coin badge]
    PCard[Product card coin pill]
    PD[Top Deals / product detail]
    RW[Rewards Play tab badge]
    WAL[Wallet balance card]
  end

  subgraph out [Cash out]
    PP[PayPal withdraw]
  end

  RS --> RCT
  CS --> PR
  PR --> PC
  TK --> RCT
  TK --> WB
  RF --> WB

  RCT --> HB
  PC --> HB
  RCT --> RW
  WB --> WAL
  WB --> PP

  PC --> PCard
  PC --> PD
```

---

## How you GET coins / value

### 1. Rewards tab — receipt scan

- **Screen:** Play → Rewards → Scan receipt → `purchaseRewardsService.fromReceiptRewards` → `POST /purchases/from-receipt-rewards`
- **Credits:** USD into `rewardsCashbackByTier.{bronze|silver|gold}` based on active tier
- **Also:** monthly spend toward Silver ($400) / Gold ($800) unlock
- **Does NOT** credit `Wallet.balance` directly

### 2. Promo products (Top Deals)

- **Admin:** promo product with `coinReward`, `spendThreshold`, `maxClaims`
- **Shown on:** Home Top Deals, Deals Hub, Store Detail, Search, Favorites — coin pill when `promoProductId` + positive points
- **Earn:** receipt scan (Rewards or Coffee Streak path) → `promoMatchService` → `User.promoCoins += coinReward`
- **Toast:** Coffee Streak scan handles `promoEarnings` toast; Rewards scan path may not surface the same UX everywhere

### 3. Tasks (Offers & tasks on Rewards)

- **API:** `GET /tasks/customer-available`, progress via receipt/task rules
- **On complete:** USD to **both** `rewardsCashbackByTier` **and** `Wallet.balance` via `creditWallet`

### 4. Referral

- **Screen:** Profile → Invite & Earn → `referralService`
- **Credits:** USD to **Wallet** (`REFERRAL_BONUS` transaction) — not `promoCoins`, not tier buckets

### 5. Coffee Streak

- **Purpose:** streak enrollment / store coffee deals (not a separate coin ledger)
- **Coin tie-in:** same receipt pipeline can trigger **promo coin** earnings when receipt matches a promo SKU

---

## Where coins APPEAR in the UI

| Location | Data source | Status |
|----------|-------------|--------|
| **Home header** | `home feed → rewardsSummary.coins` | Live (`useDashboardData.ts`) |
| **Deals / Smart Basket / Play empty / Coffee Streak headers** | Hardcoded `'0'` in layout assets | Not live |
| **Rewards (Play) header badge** | `formatCoinBalance()` | **Always `'0'`** — TODO stub |
| **Referral header badge** | Hardcoded `'0'` | Not live |
| **Product cards** | `coinReward × maxClaims` (promo only) | Live display; earn on scan |
| **Product detail** | Promo progress + coin chips | Partial; `resolveRewardPoints` still returns `0` |
| **Wallet balance card** | `availableBalance × 100` shown as “coins” | **USD cents**, different math than home badge |

**Home coin badge is not tappable** — no navigation to Wallet.

---

## How you SPEND / CONVERT

- **Promo coins:** accumulate only; **no in-app spend** on products today
- **Cashback / wallet USD:** Profile → Wallet → link PayPal → Withdraw
  - Min/max/daily limits (env-driven, default $20–$50)
  - Transactions: `CASHBACK`, `REFERRAL_BONUS`, `WITHDRAWAL`, etc.
- **There is no “coins → dollars” conversion screen** — display points and promo coins are **not** withdrawable; only **wallet USD** is

```mermaid
flowchart LR
  subgraph notWithdrawable [Not withdrawable as USD today]
    DP[Display points on badge]
    PROMO[promoCoins]
  end
  subgraph withdrawable [Withdrawable]
    WUSD[Wallet USD balance]
  end
  WUSD --> PayPal
```

---

## What works today

- Home coin badge wired to real API (`rewardsSummary.coins`)
- Promo products end-to-end: admin → Top Deals → card pill → receipt match → `promoCoins` → home badge additive
- Unified coin asset `FYNGO_COIN_IMAGE` + `FyngoCoinImage` component
- Consistent promo coin math on cards: `coinReward × maxClaims`
- Wallet: real PayPal link + withdraw + transaction history (USD)
- Rewards main screen: live tier journey + tasks from API

---

## What is broken / confusing

- **One icon, three meanings:** display points vs promo coins vs wallet USD×100
- **Home badge ≠ Wallet balance** — receipt cashback updates badge formula but not wallet; user may see coins on Home and $0 withdrawable
- **Most headers still show `0`** (Deals, Referral, Rewards Play, Smart Basket)
- **Rewards Play badge stub** always `0` despite real cashback in tasks/wallet
- **Wallet “coins” = `balance × 100`** — looks like home badge but is different unit
- **Product detail** reward points hardcoded `0` in mapper TODO
- **No global coin refresh** after scan — home feed must refetch to update badge
- **promoCoins** don’t affect tier; users may think scanning promos unlocks Silver/Gold
- Referral copy mentions “wallet” but header coin shows `0`

---

## Pending improvements

| Priority | Task | Files |
|----------|------|-------|
| P1 | Shared coin badge hook from home feed `rewardsSummary`; replace hardcoded `0` on Deals/Rewards/Referral/Smart Basket | Multiple screen headers |
| P1 | Wallet screen: show USD clearly or align display formula with home badge + user-facing copy | `Wallet/index.tsx` |
| P2 | Product decision: credit receipt cashback to `Wallet.balance` or document badge-vs-wallet split | Backend + docs |
| P2 | Invalidate home feed / `rewardsSummary` after receipt scan and promo earn | `useDashboardData.ts`, scan screens |
| P3 | Make `HomeCoinBadge` tappable → Wallet or Rewards | `homeFigmaUi.tsx` |
| P3 | Fix `resolveRewardPoints` TODO in `productDetailMappers.ts` | Product detail |
| P3 | Optional: Socket / push handler for `promo:earned` on Home tab (backend may emit; Find app has no listener) | **Missing today** |

---

## Quick screen → coin connection map

- **Home** — badge live; Top Deals pills show earnable promo coins
- **Deals Hub** — badge `0`; deals cards may show prices only (store deals), For You uses promo cards
- **Smart Basket** — badge `0`; cart unrelated to coins
- **Store Detail** — product grid coins from promo mapping
- **Top Deals Detail** — promo progress, spend threshold, coin reward
- **Play / Rewards** — earn via scan + tasks; badge broken (`0`)
- **Coffee Streak** — scan can earn promo coins + toast
- **Profile → Wallet** — USD balance, withdraw
- **Profile → Referral** — earns wallet USD; UI coin `0`
- **Search / Favorites** — promo coin pills on promo products

---

## Key files

| Area | Files |
|------|--------|
| Badge formula (backend) | `service-backend/.../home.ts`, `homeEnrichment.ts` |
| Promo earn | `service-backend/.../promoMatchService.ts` |
| Receipt cashback | `service-backend/.../purchase.ts` |
| Wallet / withdraw | `walletService.ts`, `screens/Wallet/index.tsx` |
| Home badge (frontend) | `screens/Dashboard/useDashboardData.ts` |
| Rewards stub | `screens/Rewards/rewardsDataMappers.ts` |
| Product coin display | `homeDataMappers.ts`, `ProductCard.tsx` |

---

## Known gaps / missing pieces

| Gap | Notes |
|-----|-------|
| No refresh token for coins API | Unrelated to coins ledger but affects session during long scans |
| No real-time coin push to Home | Backend may emit events; Find app does not subscribe |
| No unified `GET /rewards/summary` for all headers | Home uses `home/feed`; other screens hardcode `0` |
| Promo earn toast parity | Coffee Streak has it; Rewards scan path inconsistent |
| In-app spend for promo coins | Not implemented — accumulate only |
