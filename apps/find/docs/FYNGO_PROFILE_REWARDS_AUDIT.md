# FYNGO Profile & Rewards — Audit Confirmation

**Audited:** 2026-06-05  
**Scope:** Profile (Settings tab), Rewards (Play tab), and their navigation sub-flows  
**Method:** Code review vs `apps/fingo-ui` reference, backend service wiring, legacy `git HEAD` comparison, TypeScript compile check

---

## Executive summary

| Area | Main screen FYNGO UI | Backend wired | Sub-flows complete |
|------|---------------------|---------------|-------------------|
| **Profile (Settings)** | ✅ Pass | ✅ Pass | ⚠️ Partial |
| **Rewards (Play)** | ✅ Pass | ✅ Pass | ⚠️ Partial |

**Verdict:** The two **main tab screens** are production-ready for FYNGO layout and live API data. Several **child screens and modals** still use legacy green chrome or demo-only FYNGO sheets. These do not block the main tab experience but must be finished for full pixel parity.

---

## Profile (Settings tab) — detailed audit

### FYNGO UI parity (frame 559:2504)

| Element | Figma / fingo-ui | Find implementation | Status |
|---------|------------------|---------------------|--------|
| Top gradient + `AuthCardBackground` | Yes | Yes | ✅ |
| Title “Settings” + subtitle | Yes | Yes | ✅ |
| Profile card (avatar, name, email, verified, chevron) | Yes | Yes — live `user.name` / `user.email` | ✅ |
| Quick actions: Favorites, Wallet, Invite & Earn | Yes | Yes — routes `favorites`, `wallet`, `referral` | ✅ |
| General menu rows | Terms, Privacy, Rate Us (3 items in fingo-ui assets) | Terms, Privacy, **Help Center**, **Contact**, Rate Us (5 items) | ⚠️ Find has 2 extra legacy rows (styled correctly; not in fingo mock file) |
| Session: Delete Account, Log Out | Yes | Yes | ✅ |
| Skeleton on first load | Not in mock | `ProfileScreenSkeleton` | ✅ enhancement |
| `ProfileAccountSheets` (FYNGO bottom sheets) | Yes | Copied to repo but **not wired** — legacy green modals used | ❌ |

### Backend / logic parity

| Flow | API / service | Status |
|------|-------------|--------|
| Load user | `session.getUser()` | ✅ |
| Refresh on tab focus | `useFocusEffect` | ✅ (fixed this audit) |
| Log out | `session.end()` + `pushNotificationService.unregisterPushToken` → `sign-in` | ✅ |
| Delete account | OTP → `userService.verifyEmail/verifyPhone` → `userService.deleteAccount` | ✅ |
| Change email | `sendVerificationCode` → `updateEmail` → `session.refreshUser` | ✅ (legacy modal UI) |
| Change password | `userService.updatePassword` | ✅ (legacy modal UI) |
| Quick: Favorites | `favorites` stack screen | ✅ route exists |
| Quick: Wallet | `wallet` stack screen | ✅ route exists (green UI inside) |
| Quick: Referral | `referral` stack screen | ✅ route exists (green UI inside) |
| Terms / Privacy / Help / Contact | Stack screens registered in `App.tsx` | ✅ |
| Rate Us | Placeholder info alert | ⚠️ no store / in-app review yet |

### Intentionally removed vs old green Profile (not bugs)

| Old feature | Status | Reason |
|-------------|--------|--------|
| “Rewards & Offers” menu row | Removed | Separate **rewards** bottom tab (FYNGO nav) |
| “Notifications” menu row + toggle | Removed from Profile | `alerts` stack still exists; access via other entry points |
| Coupon badge on Rewards row | Disabled (commented) | Rewards rework — coupons not shown on Profile |

---

## Rewards (Play tab) — detailed audit

### FYNGO UI parity

| Element | Figma / fingo-ui | Find implementation | Status |
|---------|------------------|---------------------|--------|
| Header gradient + title/subtitle | Yes | Yes | ✅ |
| Coin badge (header right) | Mock `2000` | Live cashback from `tasks/wallet` | ✅ data mapped; value is USD cashback not separate “coins” API |
| Help button | Yes | → `rewards-how-it-works` | ✅ |
| Scan receipt banner | Yes | `FyngoScanReceiptBanner` | ✅ |
| Tier journey card | Yes | Live spend + unlock flags ($400 / $800) | ✅ |
| Saved receipts row | Yes | → `digital-receipts` | ✅ |
| Offers & tasks card | Yes | Live `tasks/customer-available` | ✅ |
| Task progress rings | Yes | Mapped from `progressValue` / `progressTarget` | ✅ |
| Pull-to-refresh | — | Orange tint refresh | ✅ |
| Skeleton first load | — | `RewardsScreenSkeleton` | ✅ |
| Guest / non-customer banner | — | Access message from session role check | ✅ |

### Backend / logic parity

| Flow | API | Status |
|------|-----|--------|
| Wallet load | `GET tasks/wallet` | ✅ |
| Tasks load | `GET tasks/customer-available` | ✅ |
| Refresh on tab focus | `useFocusEffect` | ✅ |
| Scan receipt | `rewards-receipt-scan` + `ReceiptScanFlow` | ✅ |
| Locked tier tap | `rewards-locked-tier` | ✅ |
| Task tap | In-screen modal (detail) | ✅ logic OK, UI green |
| Digital receipts | `digital-receipts` | ✅ route; screen green UI |
| Error handling | API message → `accessMessage` | ✅ |

### Rewards sub-screens still on legacy green UI

| Screen | Route | FYNGO ported? |
|--------|-------|---------------|
| How Rewards Work | `rewards-how-it-works` | ❌ green `Header` |
| Locked tier | `rewards-locked-tier` | ❌ green `Header` |
| Receipt scan flow | `rewards-receipt-scan` | ❌ functional; not FYNGO chrome |
| Digital receipts | `digital-receipts` | ❌ green UI |
| Task detail modal | in `Rewards/index.tsx` | ❌ green `#166534` styles |

### Minor logic notes

- **Bronze tier tap** when already on bronze: no navigation (same as before).
- **Task list**: shows all API tasks in FYNGO card (old UI capped at 4 + “View all”). No data loss; layout may grow with many tasks.
- **Coin badge**: no separate coins endpoint in backend; badge shows formatted cashback total.

---

## Related flows (user asked about Station / Product Detail)

| Screen | FYNGO main UI | Backend | Inbound nav |
|--------|---------------|---------|-------------|
| Top Deals Detail (product detail) | ✅ | ✅ `productService.get` | Home, deals, station |
| Product Availability | ❌ green | ✅ inventory API | Scan success, Top Deals Detail “Find in stores” |
| Station Profile | ❌ green | ✅ full store API | Home / search |

---

## TypeScript / build check

`npx tsc --noEmit` in `apps/find`: **no errors in Profile/Rewards production code**. Only pre-existing Jest test typing issues in `__tests__/`.

---

## Confirmation checklist

### Profile main — CONFIRMED ✅
- [x] FYNGO layout matches design system tokens
- [x] Real user name and email on profile card
- [x] All quick actions navigate correctly
- [x] Logout and delete account fully wired to API
- [x] Email/password change logic preserved from legacy
- [x] User data refreshes when returning to Settings tab

### Rewards main — CONFIRMED ✅
- [x] FYNGO layout matches design system tokens
- [x] Wallet and tasks load from API on focus
- [x] Tier journey reflects real monthly spend
- [x] Scan, help, saved receipts, task detail navigation work
- [x] Guest and non-customer states handled

### NOT yet confirmed for full FYNGO parity ❌
- [ ] Profile FYNGO account sheets (replace green modals)
- [ ] Rewards task detail modal FYNGO styling
- [ ] Rewards How It Works / Locked Tier / Digital Receipts / Scan FYNGO screens
- [ ] Wallet, Referral, Favorites sub-screens FYNGO
- [ ] Rate Us → App Store / Play Store link
- [ ] Station Profile + Product Availability FYNGO UI

---

## Recommended next steps (priority)

1. Wire `ProfileAccountSheets` to existing `userService` flows (drop green modals).
2. FYNGO restyle Rewards task detail modal + Digital Receipts list.
3. Port Rewards How It Works + Locked Tier from `fingo-ui/screens/Rewards/shared/`.
4. Station Profile header/product grid FYNGO pass.
