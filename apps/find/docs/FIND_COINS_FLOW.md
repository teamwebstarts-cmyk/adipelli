# Find App — Coins & Rewards Flow (Reference)

**Last updated:** 2026-07-01  
**Audience:** Product, frontend, backend, QA  
**Purpose:** Map how coins earn, display, and refresh across the Find app after the P1 functional coins flow.

> **Companion docs:** [`FIND_QA_REPORT.md`](FIND_QA_REPORT.md), [`FYNGO_DOCS_INDEX.md`](FYNGO_DOCS_INDEX.md)

---

## Unified display balance (header badge)

All header coin badges use the same number via `useDisplayCoinBalance()` → `GET /home/rewards-summary`.

```text
displayCoins = tierDisplayPoints + promoCoins + referralCoins
```

| Component | Formula |
|-----------|---------|
| `tierDisplayPoints` | `bronze×10 + silver×25 + gold×50`, else `totalCashback × 100` |
| `promoCoins` | Integer ledger on `User.promoCoins` |
| `referralCoins` | Integer ledger on `User.referralCoins` |

**Tier unlock (Silver/Gold) still uses USD monthly spend only — promo/referral coins do not unlock tiers.**

After any earn event, screens call `invalidateCoinCaches()` so Home feed + rewards summary refetch together.

---

## Flow diagram (earn → show)

```mermaid
flowchart TB
  subgraph earn [How user earns]
    RS[Rewards receipt scan]
    CS[Coffee Streak receipt scan]
    PR[Promo product on receipt]
    RF[Referral: friend signs up + first scan]
    TK[Admin tasks completed]
  end

  subgraph store [Where it is stored]
    RCT[User.rewardsCashbackByTier USD]
    PC[User.promoCoins]
    RC[User.referralCoins]
    WB[Wallet.balance USD]
  end

  subgraph show [Where Find app shows total coins]
    API[GET /home/rewards-summary]
    HB[Home header badge]
    HDR[Deals / Rewards / Referral / Smart Basket / Play headers]
    WAL[Wallet balance card coins row]
  end

  RS --> RCT
  RS --> PR
  CS --> PR
  PR --> PC
  RF --> RC
  TK --> RCT
  TK --> WB

  RCT --> API
  PC --> API
  RC --> API
  API --> HB
  API --> HDR
  API --> WAL
```

---

## Earn paths (implemented)

### 1. Promo products (Top Deals)

- **Admin:** promo product with `coinReward`, `spendThreshold`, `maxClaims`, active date window
- **Shown on:** Home Top Deals, Deals Hub, Store Detail, Search, Favorites — coin pill when promo + positive points
- **Earn:** receipt scan on **Rewards** (`POST /purchases/from-receipt-rewards`) **or** **Coffee Streak** → `promoMatchService.evaluatePromosForReceipt` → `User.promoCoins += coinReward`
- **UX:** toast via `buildPromoEarningsToastMessage` on both scan paths; `invalidateCoinCaches()` after success

### 2. Referral

- **Screen:** Profile → Invite & Earn
- **Reward:** **50 coins** each to referrer and referred on first qualifying scan (`REFERRAL_COIN_REWARD` / `REFERRAL_WELCOME_COIN`, env-overridable)
- **Storage:** `User.referralCoins` (not wallet USD unless `REFERRAL_PAY_WALLET=true`)
- **Trigger:** `completeReferral` runs after Rewards scan save (and Coffee Streak path where applicable)

### 3. Rewards tab — receipt scan (tier cashback)

- **Credits:** USD into `rewardsCashbackByTier.{bronze|silver|gold}` based on active tier
- **Also:** monthly spend toward Silver ($400) / Gold ($800)
- **Display:** contributes to `tierDisplayPoints` in the unified badge (not wallet USD)

### 4. Tasks (Offers & tasks on Rewards)

- **On complete:** USD to `rewardsCashbackByTier` **and** `Wallet.balance` via `creditWallet`
- Task wallet USD is **separate** from the header coin total in this phase

### 5. Coffee Streak

- Streak enrollment / store coffee deals
- Same promo + referral pipeline as Rewards when receipt is processed

---

## Where coins appear (current)

| Location | Data source | Status |
|----------|-------------|--------|
| **Home header** | `home feed → rewardsSummary.coins` | Live; invalidated on pull-to-refresh |
| **Deals / Smart Basket / Play empty / Coffee Streak / Referral / Rewards headers** | `useDisplayCoinBalance()` | Live |
| **Wallet balance card (coins row)** | `useDisplayCoinBalance()` | Live (same total as headers) |
| **Product cards** | `coinReward × maxClaims` (promo) | Live display |
| **Product detail** | `resolveRewardPoints` + promo progress | Live |

**Implemented (coin withdrawal):** `COINS_PER_USD` env (default 100 → $1); withdraw screen shows USD from coins; PayPal-only payout; coins locked on request and badge drops via `coinsRedemptionPending` / `coinsRedeemed`.

**Deferred:** real-time push to Home (socket).

---

## Coin → USD withdrawal

| Setting | Env | Default |
|---------|-----|---------|
| Coins per $1 | `COINS_PER_USD` (backend), `EXPO_PUBLIC_COINS_PER_USD` (display fallback) | `100` |
| Min / max / daily USD | `MIN_WITHDRAWAL_AMOUNT`, `MAX_WITHDRAWAL_AMOUNT`, `DAILY_WITHDRAWAL_LIMIT` | 20 / 50 / 50 |

- **Available balance** on Withdraw = `withdrawableCoins / COINS_PER_USD` (from `GET /wallet/balance`).
- **Badge total** = gross earned coins minus `coinsRedeemed` and `coinsRedemptionPending`.
- **Payout** = linked PayPal email only (Wallet → Payout account).
- **Confirm sheet** replaces fake OTP; shows amount, coins, rate, masked PayPal.

Backend: `services/src/coinConversion.ts`, `userDisplayCoins.ts`, `walletService.ts` (`coinsDebited` on withdrawal).

Frontend: `screens/Withdraw/`, `utils/coinConversion.ts`.

---

## Key frontend files

| Area | Files |
|------|--------|
| Unified badge hook | `hooks/useDisplayCoinBalance.ts` |
| Earn toast | `utils/promoEarningsToast.ts` |
| API | `services/home.ts` → `getRewardsSummary()` |
| Scan refresh | `screens/Rewards/ReceiptScanModal.tsx`, `screens/CoffeeStreak/ScanReceipt.tsx` |
| Home refresh | `screens/Dashboard/useDashboardData.ts` (`invalidateCoinCaches` on pull-to-refresh) |
| Referral copy | `screens/Referral/referralScreenAssets.ts` (50 coins) |

---

## Key backend files

| Area | Files |
|------|--------|
| Summary API | `controller/src/home.ts` → `loadRewardsSummary`, `GET /home/rewards-summary` |
| Promo earn | `services/src/promoMatchService.ts`, `promoProductService.ts` (`activePromoMongoFilter`) |
| Rewards scan + promo | `controller/src/purchase.ts` → `fromReceiptRewards` |
| Referral coins | `services/src/referralService.ts` |
| User fields | `models/src/user.ts` → `promoCoins`, `referralCoins`, `coinsRedeemed`, `coinsRedemptionPending` |
| Coin → USD | `services/src/coinConversion.ts`, `userDisplayCoins.ts`, `walletService.ts` |

---

## What is still confusing / out of scope (P1)

- **Promo coins** cannot be spent in-app yet — withdraw redeems total display coins via PayPal
- **No real-time socket** — badges update after scan completes + cache invalidation, not live push
- **Home badge not tappable** — no navigation to Wallet (P3)

---

## QA checklist (physical)

See [`FIND_QA_REPORT.md`](FIND_QA_REPORT.md) — verify:

1. Scan promo receipt on Rewards path → toast + badge increases on Home and Deals without manual app restart
2. Referral second account first scan → both accounts +50 coins in badge
3. Wallet coins row matches Home badge after earn
4. Product detail shows correct remaining claims / earnable coins for active promo
