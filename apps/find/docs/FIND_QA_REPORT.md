# Find App — QA Report

**Date:** 2026-07-01  
**Scope:** Automated checks (CI-level) + code audit + backend smoke. No device UI run (agent cannot drive the RN app on your phone).

---

## Automated results (ran today)

| Check | Result |
|-------|--------|
| Jest (`pnpm --filter find test`) | **55 pass / 3 fail** — `p4SessionCache.test.ts` (session mock / `onInvalidation`) |
| Coffee Streak UI test | **Pass** |
| Scan receipt errors test | **Pass** |
| Backend up (`localhost:8000`) | **Up** (401 on unauthenticated `/categories` — expected) |
| TypeScript (`tsc --noEmit`) | **14 errors** (pre-existing; Smart Basket, Auth, RouteNavigation, etc.) |
| Coin assets | **OK** — `gold-coin-badge` @1x/@2x/@3x + `gole coins.png` split wired |

---

## Issues by category (fix priority)

### P1 — Coins & rewards (functional)

**Status (2026-07-01):** P1 implementation landed in code — **re-run physical script below** to confirm on device.

| Issue | Status | Notes |
|-------|--------|-------|
| Header badges hardcoded **0** | **Fixed** | `useDisplayCoinBalance()` on Deals, Rewards, Referral, Smart Basket, Play empty, Coffee Streak |
| Product detail points **0** | **Fixed** | `productDetailMappers.ts` — `resolveRewardPoints`, remaining claims |
| Home badge ≠ Wallet coins row | **Fixed** | Wallet uses same `useDisplayCoinBalance()` (not `USD × 100`) |
| No coin refresh after scan | **Fixed** | `invalidateCoinCaches()` on Rewards + Coffee Streak scan; Home pull-to-refresh |
| Rewards scan promo earn | **Fixed** | Backend `fromReceiptRewards` + toast on Rewards scan modal |
| Referral = wallet $5 | **Fixed** | 50 coins → `referralCoins`; copy updated in `referralScreenAssets.ts` |
| Three meanings, one icon | **Partial** | Unified **display** total; wallet USD withdraw still separate (documented in `FIND_COINS_FLOW.md`) |

### P2 — UX / navigation

| Issue | Evidence | Impact |
|-------|----------|--------|
| Center FAB → **Rewards**, not scanner | `FyngoBottomTabBar.tsx` | Users may expect barcode scan on orange button |
| Home coin badge **not tappable** | `HomeCoinBadge` is plain `View` | No quick path to Wallet (QA doc expected tap → wallet) |
| Play tab = empty “Upcoming soon” | `PlayEmptyScreen` | Dead tab except profile entry |

### P3 — Engineering / CI

| Issue | Evidence |
|-------|----------|
| `p4SessionCache.test.ts` failing | `session.onInvalidation` undefined in test harness |
| `tsc --noEmit` 14 errors | Unrelated to coins; blocks strict CI if enabled |
| E2E coverage | No Detox/Maestro — manual only |

### OK — Coin UI (recent work)

- Badge uses `gold-coin-badge` (@1x/@2x/@3x) — smooth at ~24px
- Rewards tier gold + product-detail claimed steps use full `gole coins.png`
- `FyngoCoinImage` → badge asset; tier `Image` → full gold asset

---

## Your turn — physical / device tests

Use a **real phone** + **dev build**. Backend + GCP Mongo must be running; IP whitelisted if needed.

### What to have ready

- [ ] Test account (logged in on device — e.g. `nirbhayhiwse37@gmail.com` if same DB)
- [ ] Second account (referral + session conflict) — optional
- [ ] **Paper receipt** with line items matching a **promo product** in Top Deals
- [ ] **Coffee receipt** for an **enrolled** coffee-streak store
- [ ] **Product with barcode** (packaged goods)
- [ ] Location set (GPS or manual) so Home shows stores/deals
- [ ] PayPal sandbox email — optional (withdraw)

### Quick physical script (~20 min)

**Coins**
1. [ ] Home badge: number loads, coin looks smooth (not pixelated)
2. [ ] Rewards (center FAB): header badge matches Home after app open
3. [ ] Top Deals card: coin pill on promo product
4. [ ] Product detail: coin row + challenge steps show earnable / remaining claims
5. [ ] After Rewards receipt scan: badge + toast update **without** manual refresh (or after brief refetch)
6. [ ] Wallet coins row matches Home badge

**Scanner**
7. [ ] Search or Smart Basket → open **UPC scanner** (not center FAB)
8. [ ] Scan valid barcode → success screen
9. [ ] Scan junk → error → retry

**Coffee streak**
10. [ ] Profile → Coffee Streak → pick enrollment
11. [ ] Scan receipt → streak updates + promo toast if applicable

**Rewards receipt**
12. [ ] Rewards → Scan receipt → digital receipts list
13. [ ] Tier progress bar moves

**Referral** (needs 2nd person/device)
14. [ ] Friend signs up with your code + first scan → **+50 coins** on both badges

### Pass / fail log (fill in)

| # | Pass? | Notes |
|---|-------|-------|
| 1 | | |
| 2 | | |
| 3 | | |
| 4 | | |
| 5 | | |
| 6 | | |
| 7 | | |
| 8 | | |
| 9 | | |
| 10 | | |
| 11 | | |
| 12 | | |
| 13 | | |
| 14 | | |

---

## Suggested next engineering work

1. ~~Wire shared `rewardsSummary` hook to all header badges~~ (done)
2. ~~Fix `resolveRewardPoints` on product detail~~ (done)
3. ~~Invalidate caches after receipt scan + promo earn~~ (done)
4. Physical QA on device (script above)
5. Fix `p4SessionCache.test.ts` mock for `session.onInvalidation`
6. Optional P3: Home coin badge tappable → Wallet; real-time `promo:earned` push
