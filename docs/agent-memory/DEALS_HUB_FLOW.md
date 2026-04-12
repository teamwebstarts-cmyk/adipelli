# Deals Hub Flow

**Purpose:** Current-code reference for how Deals Hub works in FIND today, including navigation, Store Deals, For You, Smart Basket, and how Coffee Streak + rewards receipts feed recommendations.

**Last updated:** 2026-04-11

---

## Production Status

- **Production-shaped:** yes. The flow is wired end to end, typed, and backend/shared-types verification passed.
- **Not “done forever”:** still depends on real store data quality, nearby inventory accuracy, and manual QA across real locations.
- **Important caveats:**
  - direct markdown deals still depend on `StoreProductConfig.dealPrice`
  - basket state is client-only for now
  - full `apps/find` TypeScript still has unrelated pre-existing errors outside Deals Hub

---

## 1) Navigation Flow

```mermaid
flowchart TD
  A[App.tsx Stack Navigator] --> B[AppTabs]
  B --> C[Home tab]
  B --> D[Deals tab]
  B --> E[Rewards tab]
  B --> F[Profile tab]

  D --> G[DealsHubScreen]
  G --> H[Store Deals segment]
  G --> I[For You segment]
  G --> J[Header Basket]

  J --> K[SmartBasketSheet]
  H --> L[DealCard]
  I --> L
  L --> M[DealDetailModal]
  M --> N[station-profile]

  N --> O[StandaloneBottomBar]
  O --> B
```

### Key files

- `apps/find/App.tsx`
- `apps/find/AppTabs.tsx`
- `apps/find/components/BottomBar/index.tsx`
- `apps/find/components/StandaloneBottomBar/index.tsx`
- `apps/find/screens/DealsHub/index.tsx`
- `apps/find/screens/StattionProfile/index.tsx`

### Notes

- Logged-in users land in `AppTabs`.
- Deals Hub is a **tab root**, not a pushed stack route.
- Store/profile/product detail screens use `StandaloneBottomBar` and route back into `AppTabs`.
- The standalone bottom bar now mirrors the main **4-tab** structure: `home`, `deals`, `rewards`, `profile`.

---

## 2) Store Deals Flow

```mermaid
flowchart LR
  A[StoreDealsTab] --> B[dealsHubService.getNearbyDeals]
  B --> C[POST /deals-hub/nearby-deals]

  C --> D[findNearestVerifiedStoreDocs]
  D --> E[Nearby verified stores]
  E --> F[Inventory]
  F --> G[Available productIds]
  G --> H[Product docs]
  H --> I[StoreProductConfig dealPrice rows]
  E --> IA[Active store ad campaigns]

  I --> J[Direct deal cards]
  IA --> JB[Store promotion cards]
  H --> K[Coffee or tea products]
  E --> L[isStreakPartner]
  K --> M[Nearby streak offer cards]

  J --> N[Combined deal list]
  JB --> N
  M --> N

  N -->|if no direct dealPrice deals| O[Coupon fallback]
  O --> P[Fallback offer list]

  N --> Q[Store Deals UI]
  P --> Q
```

### What creates cards

- **`source: "deal"`**
  - from nearby verified stores
  - product is in stock
  - store has `StoreProductConfig.dealPrice > 0`

- **`source: "streak"`**
  - nearby store is `isStreakPartner === true`
  - in-stock product looks like coffee or tea
  - no direct deal card already covers that coffee/tea offer for the same store

- **`source: "campaign"`**
  - nearby store has an active store-scoped `AdCampaign`
  - audience includes customers
  - used for the same store-promo banners shown on the store profile page
  - surfaced in Store Deals, but filtered out of For You and Smart Basket

- **`source: "coupon"`**
  - used as fallback when no direct `dealPrice` deals are available nearby
  - matched using nearby categories/products

### Key files

- `apps/find/screens/DealsHub/StoreDealsTab.tsx`
- `apps/find/services/dealsHub.ts`
- `apps/service-backend/src/controller/src/dealsHub.ts`

---

## 3) For You Flow

```mermaid
flowchart TD
  A[ForYouTab] --> B[dealsHubService.getPersonalized]
  B --> C[POST /deals-hub/personalized]
  C --> D[resolveNearbyDeals]
  D --> E[Deals or fallback offers]

  F[buildUserPurchaseProfile] --> G[topProductNames]
  F --> H[topKeywords]
  F --> I[topCategories]
  F --> J[topBrands]
  F --> K[frequentStoreIds]
  F --> L[avgSpend and historyCount]

  E --> M[Personalized scoring]
  G --> M
  H --> M
  I --> M
  J --> M
  K --> M
  L --> M

  M --> N[basedOnPurchases]
  M --> O[favoriteStores]
  M --> P[trending]

  N --> Q[For You UI]
  O --> Q
  P --> Q
```

### Current profile inputs

- **Valid Coffee Streak receipt scans** from `ReceiptScan`
  - item names
  - derived keywords
  - store frequency
  - spend

- **Rewards / digital receipts** from `Purchase`
  - item names and snapshots
  - derived keywords
  - categories and brands when `productId` maps to a real `Product`
  - spend

### Recent improvement

- Receipt-heavy users used to miss most category/brand signal.
- Deals Hub now also uses **keyword overlap** so Coffee Streak and rewards receipt data can influence recommendations earlier.

### Key files

- `apps/find/screens/DealsHub/ForYouTab.tsx`
- `apps/service-backend/src/controller/src/dealsHub.ts`
- `apps/service-backend/src/services/src/userProfileBuilder.ts`

---

## 4) Smart Basket Flow

```mermaid
flowchart TD
  A[DealsHubScreen local basketItems] --> B[SmartBasketSheet]
  B --> C[getSmartBasket lat lng excludeProductIds]
  C --> D[POST /deals-hub/smart-basket]

  D --> E[resolveNearbyDeals]
  D --> F[buildUserPurchaseProfile]

  E --> G[Candidate offers]
  F --> H[Preference signals]
  G --> I[Basket scoring]
  H --> I

  I --> J[Selected basketItems up to limit]
  J --> K[Grouped by store]
  K --> L[SmartBasketSheet UI]

  A --> M[Client merge of added + suggested]
  J --> M
  M --> L
```

### Current scoring behavior

- value-first selection: direct savings + coupon value + cashback
- cashback is part of the basket value calculation, not just a badge
- profile/store preference is only a tie-break
- distance is a late tie-break, not the main selector
- now falls back to non-direct offers when direct deals are absent

### Important detail

- basket state is **local to the DealsHub screen**
- the server returns a suggestion set, but the client merges that with user-added items
- the displayed basket value now includes direct savings, coupon value, and cashback

### Key files

- `apps/find/screens/DealsHub/SmartBasketSheet.tsx`
- `apps/service-backend/src/controller/src/dealsHub.ts`

---

## 5) Digital Receipts + Coffee Streak Data Sources

```mermaid
flowchart LR
  A[Coffee Streak scan] --> B[receiptAIService]
  B --> C[streakService.processReceiptScan]
  C --> D[ReceiptScan validationStatus=valid]
  D --> E[buildUserPurchaseProfile]

  F[Rewards receipt upload] --> G[purchase.ts fromReceiptRewards]
  G --> H[Purchase customer snapshot rows]
  H --> E

  E --> I[/deals-hub/personalized]
  E --> J[/deals-hub/smart-basket]

  H --> K[getCashbackContext]
  K --> L[deal card cashback tier label]
```

### Cache behavior

- purchase profile is cached in memory for 10 minutes
- after the recent changes:
  - valid Coffee Streak scans clear the profile cache
  - rewards/digital receipt uploads clear the profile cache

This makes manual QA much more reliable because new activity is reflected immediately instead of waiting for TTL expiry.

### Key files

- `apps/service-backend/src/services/src/streakService.ts`
- `apps/service-backend/src/controller/src/purchase.ts`
- `apps/service-backend/src/services/src/userProfileBuilder.ts`
- `apps/service-backend/src/services/src/receiptAIService.ts`

---

## 6) Main Files By Responsibility

| Responsibility | File |
|---|---|
| Deals tab registration | `apps/find/AppTabs.tsx` |
| Stack shell / detail screens | `apps/find/App.tsx` |
| Main bottom nav | `apps/find/components/BottomBar/index.tsx` |
| Detail-screen bottom nav | `apps/find/components/StandaloneBottomBar/index.tsx` |
| Deals Hub screen shell | `apps/find/screens/DealsHub/index.tsx` |
| Store Deals UI | `apps/find/screens/DealsHub/StoreDealsTab.tsx` |
| For You UI | `apps/find/screens/DealsHub/ForYouTab.tsx` |
| Smart Basket UI | `apps/find/screens/DealsHub/SmartBasketSheet.tsx` |
| Card + modal UI | `apps/find/screens/DealsHub/DealCard.tsx`, `DealDetailModal.tsx` |
| Client API | `apps/find/services/dealsHub.ts` |
| Backend routes + scoring | `apps/service-backend/src/controller/src/dealsHub.ts` |
| User taste/profile | `apps/service-backend/src/services/src/userProfileBuilder.ts` |
| Coffee Streak receipt persistence | `apps/service-backend/src/services/src/streakService.ts` |
| Rewards receipt persistence | `apps/service-backend/src/controller/src/purchase.ts` |

---

## 7) Current Limitations

- If a nearby store has no `StoreProductConfig.dealPrice`, it will not create a normal markdown card.
- Synthetic streak offers depend on nearby inventory product names/categories being good enough to detect coffee/tea items.
- Basket is not persisted across app restarts or server-side sessions.
- Cashback badge logic is tied to rewards spend, not the full recommendation score.
- Some client detail screens are still stack screens above tabs, so navigation polish depends on `StandaloneBottomBar` consistency.

---

## 8) Manual QA Shortlist

1. Open `Deals` near a location with nearby streak partner stores.
2. Confirm `Store Deals` shows:
   - normal markdown cards when `dealPrice` exists
   - `Coffee Streak offer` cards when a nearby partner has eligible coffee/tea inventory
3. Scan a valid Coffee Streak receipt.
4. Reopen `For You` immediately and confirm recommendations update without waiting for cache expiry.
5. Upload a rewards/digital receipt and repeat.
6. Open a store detail screen from a deal card and confirm the detail-screen bottom bar shows the same **4-tab** structure.
7. Open Smart Basket in a fallback-heavy area and confirm suggestions still appear and savings are reasonable.
