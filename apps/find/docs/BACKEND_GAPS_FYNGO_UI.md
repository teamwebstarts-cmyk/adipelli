# Backend Gaps — FYNGO UI Migration (Find App)

**Purpose:** Track API / data gaps between FYNGO Figma UI and the Find backend.  
**Audience:** Backend engineers + frontend agents wiring new screens.  
**Last updated:** 2026-06-08 (Home backend implemented)

---

## Status legend

| Status | Meaning |
|--------|---------|
| ✅ Wired | Find app uses endpoint; backend complete |
| 🟡 Partial | Works but needs admin/content data |
| 🔴 Missing | Not implemented yet |
| ⚪ Frontend-only | No backend needed |

---

## Home / Dashboard — IMPLEMENTED

### New endpoints (Phase 2)

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/home/feed` | POST | Aggregated home data (single call) |
| `/favorites/products/toggle` | POST | Favorite deal/product cards |
| `/favorites/products/check/:productId` | GET | Check product favorite state |
| `/stores/nearby-stores` | POST | Extended: `categoryIds`, `categoryNames`, `storeTypes`, `storeFilter` |

### `POST /home/feed` body

```json
{
  "lat": 17.385,
  "lng": 78.486,
  "radius": 100000,
  "storeLimit": 20,
  "dealLimit": 6,
  "storeFilter": "gas_station",
  "categoryId": "<categoryObjectId>"
}
```

### `POST /home/feed` response sections

| Section | Source | Status |
|---------|--------|--------|
| `rewardsSummary` | User wallet + notifications count | ✅ |
| `categories` | `Category` collection with `heroImageUrl`, `illustrationKey`, `filterKey` | ✅ |
| `banners` | Active ad campaigns | ✅ |
| `topDeals` | Deals hub + `badgeLabel`, `rewardPoints`, `isFavorited` | ✅ |
| `stores` | Nearby stores + `storeType`, `promoLabel` | ✅ |
| `storeFilters` | Dynamic from nearby store types | ✅ |

### Schema extensions

**Category** (`ICategory`):
- `heroImageUrl` — GCS illustration URL (signed in API)
- `illustrationKey` — FYNGO fallback key (`grocery`, `bakery`, …)
- `filterKey` — store filter mapping
- `sortOrder` — home chip order

**Store** (`IStore` response):
- `storeType` — enum (`gas_station`, `convenience_store`, …)
- `promoLabel` — card badge text

**Deal card** (`IDealCard`):
- `badgeLabel`, `rewardPoints`, `isFavorited`, `minSpend`

**New collection:** `ProductFavorite` — user + productId

### Seed script

Run against dev DB to populate category illustration keys:

```bash
pnpm --filter service-backend exec ts-node scripts/seed-home-category-images.ts
```

Set `heroImageUrl` per category via admin `PATCH /categories/:id` when GCS assets are uploaded.

### Remaining home items (low priority)

| Item | Status | Notes |
|------|--------|-------|
| Category "View All" screen | 🔴 | Navigate to dedicated list or search |
| `GET /deals-hub/home-top-deals` | ⚪ | Covered by `/home/feed` |
| AdMob on home | ⚪ | Product decision |
| FYNGO bottom tab bar | ✅ | `FyngoBottomTabBar` in Find |

---

## Location flow — WIRED (no new APIs)

| UI element | Status | Endpoint / service | Notes |
|------------|--------|-------------------|-------|
| Autocomplete search | ✅ | `GET /location/autocomplete` | `locationService.searchOnce` |
| Place details | ✅ | `GET /location/place-details` | `fetchPlaceDetailsOnce` |
| Recent locations | ✅ | `GET/POST/DELETE /users/:id/recent-locations` | `getRecentLocations`, `addRecentLocation`, `removeRecentLocation` |
| Current location (GPS) | ✅ | Expo `expo-location` + reverse geocode | Client-side |
| Map picker confirm | ✅ | Reverse geocode + `setCurrentLocation` | Client-side |
| Directions / navigation | ✅ | `GET /location/directions` | `NavigationScreen` unchanged |

No backend changes required for Phase 4 location UI.

---

## My Favorites — IMPLEMENTED

The frontend Favorites screen matches the FYNGO UI design and includes both **Stores** and **Products** tabs, both of which are fully live-wired to the backend database.

### New endpoints (Favorites Phase)

| Endpoint | Method | Purpose | Status |
|----------|--------|---------|--------|
| `/favorites/products` | GET | Retrieve user's favorite products (populated and signed images) | ✅ Wired |

### Verification list
- [x] Stores tab is live-wired via `GET /favorites` and supports live un-favoriting.
- [x] Products tab is live-wired via `GET /favorites/products` and supports live toggling.

---

## My Wallet & Withdraw — WIRED (no new APIs)

The frontend My Wallet and Withdraw screens match the FYNGO UI design and are fully integrated with the existing backend wallet/PayPal APIs (`walletService`).

### Existing endpoints (Wallet Phase)

| Endpoint | Method | Purpose | Status |
|----------|--------|---------|--------|
| `/wallet/balance` | GET | Retrieve user wallet balance, limits, and PayPal status | ✅ Wired |
| `/wallet/transactions` | GET | Retrieve user transaction history | ✅ Wired |
| `/wallet/paypal/link` | POST | Link user PayPal email address | ✅ Wired |
| `/wallet/paypal/link` | DELETE | Disconnect linked PayPal email address | ✅ Wired |
| `/wallet/paypal/status` | GET | Retrieve user PayPal status | ✅ Wired |
| `/wallet/withdraw` | POST | Request withdrawal payout | ✅ Wired |

### Verification list
- [x] Wallet screen shows live balance (cashback points mapped to coins: `availableBalance * 100`).
- [x] Payout account card links, disconnects, edits PayPal email, and handles Ready state badge.
- [x] Limits card shows daily limits progress, used limits, minimum and maximum request caps.
- [x] Recent transactions shows live transaction logs mapped to FYNGO UI cards.
- [x] Withdraw screen enforces validation limits and triggers payouts via `/wallet/withdraw` upon verification modal confirm.

---

## Changelog

| Date | Screen | Change |
|------|--------|--------|
| 2026-06-10 | Wallet | Documented Wallet & Withdraw screen integration |
| 2026-06-08 | Home | Initial gap analysis |
| 2026-06-08 | Home | Implemented `/home/feed`, product favorites, store filters, category fields, deal enrichment |
| 2026-06-05 | Location | Documented existing location APIs — no new endpoints needed |
| 2026-06-05 | Bottom nav | FYNGO tab bar; wallet moved to Profile stack only |
