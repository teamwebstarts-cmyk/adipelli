# Find App — Coins, Coffee Streak, Scanner & Referral Review

**Date:** 2026-07-01  
**Type:** Read-only audit + automated tests (no code changed)  
**Who should read this:** You (QA / product) before manual testing on phone

---

## 1. Bottom line (30 seconds)

| Area | Code connected? | Agent tested? | You must test on phone? |
|------|-----------------|---------------|-------------------------|
| **Coins (P1)** | Yes — earn, show, refresh wired | API smoke + code trace | **Yes** — real receipts & balances |
| **Coffee Streak** | Yes — full backend + app flow | Unit tests pass (30 tests) | **Yes** — needs real receipt + AI key |
| **UPC barcode scanner** | Yes — camera → API lookup | Code trace only | **Yes** — real barcode |
| **Referral → 50 coins** | Yes — signup + first scan | Code trace only | **Yes** — 2 accounts |

**Verdict:** Nothing major looks “unplugged” in code. **Physical QA is still required** because Coffee Streak depends on **OpenRouter AI** and real receipts; coins/referral need a real second user.

---

## 2. Coins — what was built vs not built

### Built and connected (P1)

| Feature | Backend | App | Notes |
|---------|---------|-----|-------|
| Unified coin number | `GET /home/rewards-summary` | `useDisplayCoinBalance()` | Formula below |
| Home + headers badge | `loadRewardsSummary` in home feed | `HomeCoinBadge` on all main screens | Same white pill UI |
| Promo earn | `promoMatchService` | Toast + `invalidateCoinCaches()` | Rewards scan **and** Coffee Streak |
| Referral 50 coins | `referralCoins` on User | Badge via same hook | Not wallet USD (default) |
| Rewards receipt scan | `fromReceiptRewards` | `ReceiptScanModal` | Cashback tier + promo + referral |
| Wallet coins row | — | Same hook as headers | Not `USD × 100` anymore |
| Product detail coins | — | `resolveRewardPoints` | Promo earnable display |

**Display formula:**

```text
coins shown = tierPoints(cashback) + promoCoins + referralCoins
```

### Not built (on purpose — future)

| Item | Why it matters |
|------|----------------|
| Spend coins in shop | Coins only accumulate today |
| Coins → USD conversion screen | Deferred |
| Withdraw reduces header coins | Wallet USD is separate |
| Real-time push to Home | Refresh after scan only |
| Home coin tap → Wallet | Badge not clickable |

### Small gaps (won’t break flow, but UX)

| Gap | Risk |
|-----|------|
| No toast when **referral +50** credits | User may not notice badge change |
| Rewards pull-to-refresh doesn’t call `invalidateCoinCaches` | Badge may lag until hook refetches |
| Three “meanings” (display coins vs wallet USD vs tier cashback) | Support confusion — document in Wallet copy |

---

## 3. Coffee Streak — how it works

### User flow

```text
Profile / Coffee Streak enrollments → pick partner store → Streak screen
  → Scan receipt (camera or gallery)
  → POST /streak/scan (multipart image)
  → OpenRouter AI reads receipt
  → Rules pass/fail
  → Streak day +1 (or reject with reason)
  → Optional: promo coins + referral completion + coin badge refresh
```

### AI / model (backend)

- Service: `receiptAIService.ts` → **OpenRouter** vision models  
- Needs env: `OPENROUTER_API_KEY` (+ model list e.g. `OPENROUTER_RECEIPT_AI_MODELS`)  
- Confidence threshold: `STREAK_AI_CONFIDENCE_THRESHOLD` (default **0.60**)  
- If AI returns empty / confidence 0 → `AI_FAILED`

**Agent cannot fully test AI** without your API key + a real receipt photo on device.

### Validation order (if any fails → scan rejected)

| # | Check | Rejection code |
|---|--------|----------------|
| 1 | AI could read receipt | `AI_FAILED` |
| 2 | Store is streak partner | `STORE_NOT_PARTNER` |
| 3 | Streak not stuck on “completed” reward | `ALREADY_SCANNED_TODAY` |
| 4 | No valid scan already today | `ALREADY_SCANNED_TODAY` |
| 5 | Receipt date visible | `DATE_NOT_FOUND` |
| 6 | AI confidence ≥ threshold | `LOW_IMAGE_QUALITY` |
| 7 | Store name matches enrolled store (+ aliases) | `STORE_MISMATCH` |
| 8 | Receipt date = **today** (user timezone) | `DATE_MISMATCH` |
| 9 | Coffee/tea line detected | `COFFEE_NOT_FOUND` |
| 10 | Not duplicate transaction | `DUPLICATE_RECEIPT` |

### After success

- Streak record updated (7-day style cycle; 6 scans + claim day — env `STREAK_CYCLE_DAYS` / `STREAK_REQUIRED_SCANS`)  
- **Promo engine** runs (same as Rewards) → `promoCoins`  
- **Referral** runs only when `newStreak === 1` (first valid scan at that store in current streak)  
- App shows toast if `promoEarnings` in response; always calls `invalidateCoinCaches()` on success  

### Dev / mock mode

- `EXPO_PUBLIC_USE_MOCK_STREAK=1` → mock stores in `streakServiceMock.ts` (no AI)  
- Use only for UI dev, not production QA  

### Automated tests (agent ran today)

| Test file | Result |
|-----------|--------|
| `scanReceiptErrors.test.ts` | **PASS** — all 8 rejection reasons mapped |
| `CoffeeStreak.ui.test.tsx` | **PASS** |
| `streakServiceMock.test.ts` | **PASS** |
| `coffeeStreak.time.test.ts` | **PASS** |

**Total: 30 passed** (coffee/streak related)

### Coffee Streak — problems / what to watch

| Issue | Severity | Notes |
|-------|----------|-------|
| AI / OpenRouter down or wrong model | **High** | All scans fail `AI_FAILED` |
| Receipt not from **today** | Expected reject | `DATE_MISMATCH` |
| Wrong store receipt | Expected reject | `STORE_MISMATCH` |
| No coffee line on receipt | Expected reject | `COFFEE_NOT_FOUND` |
| Referral only on **first streak day** at store | Medium | If first scan is Rewards instead, referral still completes there |
| No referral toast | Low | Coins should still update on badge |

---

## 4. UPC barcode scanner — how it works

### User flow

```text
Search bar scanner icon OR Smart Basket scanner
  → ScanMain screen (expo-camera)
  → Barcode read OR manual UPC entry
  → searchService.getByUpc(upc)
  → GET /search/inventory/by-upc/:upc
  → scan-success (product found) OR scan-error (not found / network / invalid)
```

### Important UX note

| Button | Actually opens |
|--------|----------------|
| **Center orange FAB** | **Rewards & Offers** (receipt rewards) — **not** UPC scanner |
| Search / Smart Basket scanner icon | **UPC product scanner** |

This is intentional in code (`FyngoBottomTabBar.tsx`) but confuses users.

### Validation (app-side)

- UPC length 6–14 digits after stripping non-digits  
- Too short → `scan-error` reason `invalid`  
- API empty product → `not_found`  
- Network errors → `scan-error` reason `network`  

### Automated tests

- **No dedicated Jest test** for `useScanUpcLookup` or ScanMain E2E  
- Agent tested: **code path review only**

### Scanner — problems / what to watch

| Issue | Severity | Notes |
|-------|----------|-------|
| Center FAB ≠ barcode scanner | **UX** | Users tap wrong entry point |
| Camera permission denied | Medium | Permission sheet handles ask/blocked |
| Product not in DB | Expected | `not_found` screen |
| Location for nearby availability | Low | `getByUpc` requests GPS if missing |

**Scanner does not earn coins** — it only finds products. Coins come from **receipt** scans (Rewards / Coffee Streak).

---

## 5. Referral — how it works & coin credit

### Flow

```text
Referrer: Profile → Refer & Earn → share code (e.g. FIND-XXXXXX)

Friend: Sign Up → enter referral code
  → POST /users { userDetails, referralCode }
  → trackReferralSignup → referral status = signed_up

Friend: First qualifying receipt scan
  Path A: Rewards → Scan receipt → fromReceiptRewards → completeReferral
  Path B: Coffee Streak → first valid scan (day 1) → completeReferral

completeReferral:
  → referrer +50 referralCoins (cap 500 lifetime referrer)
  → friend +50 referralCoins
  → referral status = reward_credited
  → Header badge updates (after invalidateCoinCaches)
```

### Coin settings (backend env)

| Variable | Default |
|----------|---------|
| `REFERRAL_COIN_REWARD` | 50 (referrer) |
| `REFERRAL_WELCOME_COIN` | 50 (friend) |
| `REFERRAL_REFERRER_MAX_COINS` | 500 (referrer cap) |
| `REFERRAL_PAY_WALLET` | false (no USD unless `true`) |

### Signup wiring

| Signup method | Referral code sent? |
|---------------|---------------------|
| Email Sign Up screen | **Yes** — optional field |
| Google / other SSO | **Check manually** — may **not** pass code unless UI added |

### Automated tests

- **No Jest test** for full referral → coins E2E  
- Agent: code trace + backend routes return **401** when up (auth required) ✓

### Referral — problems / what to watch

| Issue | Severity | Notes |
|-------|----------|-------|
| Friend never scans receipt | **High** | No coins — status stays `signed_up` |
| Friend’s first scan is invalid (coffee rules fail) | Medium | Referral not completed until **valid** scan |
| Referrer at 500 coin cap | Low | Friend still gets 50; referrer gets 0 |
| Old referrals in DB | Low | `rewardAmount` may show legacy USD on old rows |
| No “+50 coins” toast | Low | Badge should still change |

---

## 6. Master comparison table

| Flow | Built? | Connected end-to-end? | Agent automated test | Needs your phone? | Main risk |
|------|--------|----------------------|----------------------|-------------------|-----------|
| Coin badge all screens | ✅ | ✅ | Code + partial Jest | ✅ verify numbers | Stale badge if no refresh |
| Promo → coins (Rewards scan) | ✅ | ✅ | Code trace | ✅ real promo receipt | Promo SKU mismatch |
| Promo → coins (Coffee scan) | ✅ | ✅ | Code trace | ✅ same | AI + coffee rules |
| Referral signup | ✅ | ✅ | Code trace | ✅ 2nd account | SSO without code |
| Referral → 50 coins | ✅ | ✅ | Code trace | ✅ first valid scan | No scan = no coins |
| Coffee Streak AI scan | ✅ | ✅ | 30 unit tests | ✅ real receipt | OpenRouter / lighting |
| UPC scanner | ✅ | ✅ | None | ✅ real barcode | Wrong entry (center FAB) |
| Wallet withdraw USD | ✅ | Separate from coins | — | ✅ PayPal path | User thinks coins = cash |
| Coin spend / convert | ❌ | N/A | — | — | Future product |

---

## 7. What you should test manually (priority order)

### Coins (15 min)

1. [ ] Home badge = Deals = Referral = Smart Basket = Wallet coins row  
2. [ ] Rewards scan (promo receipt) → toast + badge up  
3. [ ] Pull-to-refresh Home → same number  

### Coffee Streak (15 min)

4. [ ] Enrolled partner store + **today’s coffee receipt** → streak +1  
5. [ ] Wrong store / old date / no coffee → friendly error (not crash)  
6. [ ] After success, badge updates  

### Referral (20 min — 2 phones/accounts)

7. [ ] Friend signs up **with code** on Sign Up screen  
8. [ ] Friend **first valid scan** (Rewards or Coffee)  
9. [ ] Both accounts badge **+50** (or +100 total if starting from 0)  

### Scanner (5 min)

10. [ ] Open scanner from **Search** (not center FAB)  
11. [ ] Known product barcode → success screen  
12. [ ] Junk code → error screen  

---

## 8. Fix later (only if manual QA finds issues)

| Priority | Item |
|----------|------|
| P2 | Referral earn toast (“+50 coins”) |
| P2 | Wallet copy: coins ≠ withdrawable USD |
| P2 | `invalidateCoinCaches` on Rewards/Referral pull-to-refresh |
| P3 | Home badge tap → Wallet |
| P3 | Referral code on Google signup |
| P3 | E2E tests (Detox/Maestro) for scan + referral |

---

## 9. Related docs

- [`FIND_COINS_FLOW.md`](FIND_COINS_FLOW.md) — coin architecture  
- [`COINS_P1_IMPLEMENTATION_PLAN.md`](COINS_P1_IMPLEMENTATION_PLAN.md) — what shipped in P1  
- [`FIND_QA_REPORT.md`](FIND_QA_REPORT.md) — pass/fail checklist  

---

## 10. Agent test log (this session)

| Command / check | Result |
|-----------------|--------|
| `pnpm --filter find test --testPathPattern=scanReceiptErrors\|CoffeeStreak\|streakServiceMock` | **30/30 PASS** |
| `GET /api/v1/home/rewards-summary` | **401** (route exists, needs auth) |
| `GET /api/v1/streak/partner-stores` | **401** (route exists, needs auth) |
| RN app on device | **Not run** (agent has no phone) |
| OpenRouter receipt AI | **Not run** (needs key + image) |

**No code was modified** for this review — documentation only.
