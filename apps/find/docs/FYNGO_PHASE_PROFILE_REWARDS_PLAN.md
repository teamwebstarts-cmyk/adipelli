# FYNGO Phase 6–8 — Profile, Rewards, Station Profile, Product Availability

**Goal:** Pixel-accurate FYNGO orange UI with production backend wiring. No mock data on shipped screens.

---

## Phase 6 — Rewards (Play tab)

### FYNGO screens (fingo-ui reference)
| Screen | Find route | Backend |
|--------|------------|---------|
| Rewards main | Tab `rewards` | `GET tasks/wallet`, `GET tasks/customer-available` |
| How Rewards Work | `rewards-how-it-works` | Static copy (OK) |
| Scan Receipt | `rewards-receipt-scan` | `POST purchases/from-receipt-rewards` |
| Digital / Saved Receipts | `digital-receipts` | `GET purchases/my-digital-receipts` |
| Receipt Detail | (in digital receipts) | `GET purchases/customer-receipt/:id` |
| Silver / Gold tier modals | `rewards-locked-tier` | Wallet unlock flags from `tasks/wallet` |
| Task detail modal | In-screen modal | Task progress from API |

### Data mapping (`REWARDS_MOCK` → API)
| FYNGO field | API source |
|-------------|------------|
| `coinBalance` | `wallet.balance` (cashback) formatted |
| `tierProgressRatio` | Derived from spend toward next tier |
| `tierSpendRemaining` | Wallet tier thresholds |
| `silverUnlockCurrent/Goal` | Task progress on silver unlock task |
| Task rows | `listAllAvailable()` filtered by tier |
| Saved receipts count | `my-digital-receipts` length |

### Remaining after main screen
- [x] Rewards main — FYNGO UI + `tasks/wallet` + `customer-available` wiring
- [x] Skeleton loader on Rewards main
- [ ] Port `SavedReceipts` FYNGO list (or restyle `DigitalReceipts`)
- [ ] Port `ScanReceipt` FYNGO chrome (wire existing `RewardsReceiptScanScreen` logic)
- [ ] Port tier modals to FYNGO `RewardsTierModalContent`
- [ ] Restyle task detail modal to FYNGO orange (still green chrome)

---

## Phase 8 — Profile (Settings tab)

### FYNGO layout (559:2504)
- Header: Settings + subtitle
- Profile card → account sheets (email / password)
- Quick actions: Favorites, Wallet, Invite & Earn
- General: Terms, Privacy, Help, Contact, Rate Us
- Session: Delete Account, Log Out

### Find backend wiring
| Action | Service | Endpoint |
|--------|---------|----------|
| Load user | `session.getUser()` | Session |
| Logout | `session.end()` + push unregister | — |
| Delete account | OTP → `userService.deleteAccount` | `DELETE users/:id` |
| Change email | `sendVerificationCode` → `updateEmail` | `POST users/send-verification-code`, `POST users/update-email` |
| Change password | `updatePassword` | `PUT users/:userId/password` |

### Find stack routes (quick actions + general)
| FYNGO action | Find route |
|--------------|------------|
| My Favorites | `favorites` |
| My Wallet | `wallet` |
| Invite & Earn | `referral` |
| Terms | `TermsAndConditions` |
| Privacy | `PrivacyPolicy` |
| Help Center | `HelpCenter` |
| Contact | `ContactSupport` |
| Rate Us | Store link (TBD) / in-app review |

### Sub-screens still on legacy green UI (future phases)
- Wallet (`screens/Wallet`) — port `MyWallet` FYNGO
- Referral (`screens/Referral`) — port FYNGO Referral
- Referral History — port FYNGO
- Favorites — port `MyFavourites` FYNGO
- Help / Terms / Privacy / Contact — port `ProfileInfoDocumentScreen` FYNGO

---

## Phase 7 — Station Profile (partial)

### Already done
- Product taps → `top-deals-detail` (FYNGO product detail)
- Full API: store, inventory, reviews, favorites, ads, gas prices

### Remaining (green chrome)
- [ ] Hero header + store card → FYNGO `shopDetailFigmaUi` patterns
- [ ] Product grid → `ProductCard` / `ShopProductCard` FYNGO components
- [ ] Review modal → FYNGO ratings UI
- [ ] Remove `#166534` from `StattionProfile/index.tsx` + `styles.ts`

---

## Product Detail vs Product Availability

| Screen | Purpose | Route | Status |
|--------|---------|-------|--------|
| **Top Deals Detail** | FYNGO deal/product marketing detail (hero, badges, includes) | `top-deals-detail`, `product-details` | ✅ FYNGO + `productService.get` |
| **Product Availability** | List of **stores** that stock a product near user | `product-availability` | Green UI; API wired; nav from scan + detail |

### Wire Product Availability
- [x] Scan success → “Find in stores” → `product-availability`
- [x] Top Deals Detail → “Find in stores” CTA
- [ ] Migrate Product Availability screen UI to FYNGO
- `searchService.getByProductId` already used in screen

---

## Asset inventory (copied this session)
- `assets/icons/settingicons/`
- `assets/images/settings/profile-avatar.png`
- `assets/icons/rewards/`, `assets/images/rewards/`
- `assets/images/reword and offeres image/`
- `components/common/ProductCardShadowShell.tsx`
- `screens/Profile/settingsFigmaUi.tsx`, `settingsScreenAssets.ts`, `profileAccount*.tsx`
- `screens/Rewards/shared/*`
- `components/scan-receipt-banner/*`

---

## Verification checklist
- [x] Profile main: FYNGO layout + real name/email; logout/delete wired (modals legacy)
- [ ] Profile: FYNGO account sheets for email/password (replace legacy modals)
- [x] Rewards main: FYNGO layout; coin badge from wallet; tasks from API; scan/receipts nav
- [ ] Rewards: wallet balance matches API on device; task detail modal FYNGO polish
- [ ] Station: open from home → products → top-deals-detail
- [ ] Product availability: reachable from scan success with `productId`
- [ ] No `#166534` on Profile + Rewards main screens
- [ ] Skeleton loaders on Profile/Rewards initial load
