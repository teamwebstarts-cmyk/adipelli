# FIND APP — Mock Data Layer

A switchable mock-mode that intercepts every `apiWithAuth` / `apiWithoutAuth`
HTTP call and returns rich, realistic mock data so the Fyngo Find app can be
run end-to-end without a live backend.

## What's in here

```
mockMode.ts           # Toggle + runtime helpers
mockData/             # All mock data generators
  images.ts           # Hot-linkable image URLs
  categories.ts       # 15+ categories
  stores.ts           # 30+ stores (cafes, gas, grocery, etc.)
  products.ts         # 30+ products with prices, stock, discounts
  deals.ts            # 30+ deals
  banners.ts          # 8+ ad banners
  notifications.ts    # 20+ notifications
  wallet.ts           # Balance, 30+ transactions, 15+ withdrawals
  favorites.ts        # Favorite stores & products
  referral.ts         # Stats + 20+ referral history items
  rewards.ts          # Wallet, 40 earn/redeem txns, 4 tiers
  coffeeStreak.ts     # 30+ enrollment records
  reviews.ts          # 30+ reviews across stores
  tasks.ts            # 20+ reward tasks
  search.ts           # Suggestions, history, results
  promoProducts.ts    # 30+ top-deals promo cards
  receipts.ts         # 30+ digital receipts
  auth.ts             # Sign-in, sign-up, OTP, etc.
  homeFeed.ts         # Assembles IHomeFeedResponse
  dealsHub.ts         # Assembles deals-hub responses
  helpers.ts          # Id/random/coord helpers
  index.ts            # Re-exports for convenient single-import
```

## How to use

**It's already on by default.** Launch the app and you'll see
a banner in the console:

```
[FIND APP] Mock data mode ACTIVE — all API calls return mock data.
```

### To turn it off

Edit `apps/find/services/mockMode.ts` and set:

```ts
export const MOCK_CONFIG = {
  enabled: false,
  logRequests: false,
};
```

Or at runtime:

```ts
import { disableMockMode } from "./services/mockMode";
disableMockMode();
```

You can also set `EXPO_PUBLIC_FIND_MOCK_MODE=0` in your `.env`.

### To enable request logging

```ts
MOCK_CONFIG.logRequests = true;
```

Every intercepted request will be logged to the console.

## How it works

1. `apiConfig.ts` creates the axios instance via `makeApi()`.
2. When `MOCK_CONFIG.enabled` is true, the mock adapter is installed
   on both `apiWithAuth` and `apiWithoutAuth` via
   `api.defaults.adapter = mockAxiosAdapter`.
3. The adapter (in `mockAdapter.ts`) pattern-matches the request URL
   + method and dispatches to a handler that returns synthetic data.
4. Handlers live in `mockData/` — each module is responsible for one
   feature area.

## Architecture rules

- **DO NOT** modify any screen file. The mock layer is opt-in via
  `MOCK_CONFIG.enabled` and is otherwise invisible.
- **DO NOT** modify the backend. We never hit a real network in mock mode.
- The mock layer lives only in `apps/find/services/`. The Find app's
  service classes (`auth.ts`, `store.ts`, etc.) are untouched.
- The auth bootstrap writes a fake `authInfo` to `AsyncStorage` on
  first launch so `session.hasActiveSession()` returns true without
  any real network calls.

## Switching to a different fake identity

Edit `MOCK_USER` in `mockData/auth.ts` — name, email, location, etc.
This affects every screen that reads user state.

## Adding new mock endpoints

1. Add a handler to `mockAdapter.ts` matching the URL pattern.
2. Add a data generator in `mockData/`.
3. Re-export from `mockData/index.ts`.

That's it — no service files need to be touched.
