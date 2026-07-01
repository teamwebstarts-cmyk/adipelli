# Coins P1 — Implementation Plan & Status

**Goal:** One real coin total everywhere; earn from promos + referrals; auto-refresh after scan.  
**Deferred:** coin↔USD conversion, withdraw reducing display coins, real-time push.

---

## Architecture (locked)

```text
displayCoins = tierPoints(cashback tiers) + promoCoins + referralCoins
```

- **API:** `GET /home/rewards-summary` (also embedded in `POST /home/feed`)
- **Frontend hook:** `useDisplayCoinBalance()` + `invalidateCoinCaches()`
- **Referral:** 50 coins each (`referralCoins`), not wallet USD (unless `REFERRAL_PAY_WALLET=true`)

---

## Flow checklist

| Flow | Backend | Frontend | Status |
|------|---------|----------|--------|
| Unified badge API | `loadRewardsSummary` + `referralCoins` on User | `homeService.getRewardsSummary` | ✅ |
| Promo earn — Coffee Streak | `evaluatePromosForReceipt` | Scan + toast + invalidate | ✅ |
| Promo earn — Rewards scan | `fromReceiptRewards` calls promo + referral | `ReceiptScanModal` toast + invalidate | ✅ |
| Referral +50 coins | `referralService` → `referralCoins` | Copy + badge via hook | ✅ |
| Header badges (all screens) | — | `useDisplayCoinBalance` wired | ✅ |
| Wallet coins row | — | Same hook (not USD×100) | ✅ |
| Product detail earnable coins | — | `resolveRewardPoints` fixed | ✅ |
| Home pull-to-refresh | — | `invalidateCoinCaches` in `useDashboardData` | ✅ |
| Promo date filter hardening | `activePromoMongoFilter` | — | ✅ |
| Physical QA | — | User device script in `FIND_QA_REPORT.md` | ⏳ |

---

## Earn → refresh sequence

1. User scans receipt (Rewards or Coffee Streak).
2. Backend saves purchase, runs `evaluatePromosForReceipt`, `completeReferral`.
3. Response includes `summary.promoEarnings` where applicable.
4. App shows toast if coins credited; calls `invalidateCoinCaches()`.
5. All screens using `useDisplayCoinBalance` refetch; Home feed invalidated for pull path.

---

## Files touched (reference)

**Backend:** `user.ts` model, `home.ts` controller, `purchase.ts`, `referralService.ts`, `promoProductService.ts`, `promoMatchService.ts`, `shared-types/home.ts`, `shared-types/user.ts`

**Find app:** `useDisplayCoinBalance.ts`, `promoEarningsToast.ts`, `home.ts` service, screen headers, `Wallet/index.tsx`, `productDetailMappers.ts`, `useDashboardData.ts`, `referralScreenAssets.ts`

**Docs:** `FIND_COINS_FLOW.md`, `FIND_QA_REPORT.md`

---

## Out of scope (P2+)

- Coin spend in catalog
- USD withdraw tied to display coins
- Socket listener for live badge updates
- Home badge tap → Wallet
