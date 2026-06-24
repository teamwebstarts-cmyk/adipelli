# Adipelli Monorepo

This repository contains the Adipelli product workspace: a shared backend, multiple web apps, and Expo-based mobile apps that all talk to the same API.

## What is here

- `apps/service-backend` - Express API, authentication, MongoDB access, storage integrations, and scheduled jobs.
- `apps/web-admin` - Vite + React admin portal.
- `apps/web-warehouse` - Vite + React warehouse portal.
- `apps/web-manufacturer` - Vite + React manufacturer portal.
- `apps/cart-sync` - Expo mobile app for cart synchronization.
- `apps/find` - Expo mobile app for product and store discovery.
- `packages/shared-types` - Shared TypeScript models and contracts used by the backend and clients.

Note: `apps/mobile-customer` and `apps/mobile-owner` currently contain only `expo-env.d.ts` files in this workspace snapshot. They do not have standalone `package.json` files yet, so they are not runnable packages at the moment.

## Promotional Products (Promo Products)

Admins can mark any product as a "Promotional Product" with a coin reward, a maximum number of claims, a per-claim spend threshold, and a list of conditions. Promos appear on the Finder app's Home "Top Deals" carousel and on the dedicated TopDealsList page. When a user scans a receipt that contains the product (UPC or fuzzy name match), the system silently credits coins to `User.promoCoins` and shows a toast. The product detail screen is gated to promo products only. Admin pages live under "PROMOTION MANAGEMENT" in the sidebar. See `docs/PROMO_PRODUCTS_PLAN.md` for the full design and `docs/PROMO_PRODUCTS_RUNBOOK.md` for the manual E2E steps.

## Prerequisites

- Node.js and pnpm 10.x, matching the workspace package manager version.
- MongoDB access for the backend.
- Expo tooling for the mobile apps if you want to run them on a device or simulator.
- Environment variables for the backend and client apps.

## Install

From the repository root:

```bash
pnpm install
```

If you are changing shared types or want to verify the shared package independently, build it with:

```bash
pnpm --filter @adipeli/shared-types build
```

## Environment setup

Create local `.env` files in the relevant app folders. The exact variables depend on which app you are running.

### Backend

The backend requires a client URL and a MongoDB URI for the current `NODE_ENV`.

Minimum development setup: use **`packages/config/.env`** for Mongo and shared secrets. The canonical database is **GCP MongoDB** (`adipally_db`). Whitelist your public IP on GCP so your machine can connect.

Do **not** put `MONGO_*` overrides in `apps/service-backend/.env` pointing at MongoDB Atlas — that causes missing users, empty categories, and duplicate signups.

Optional `apps/service-backend/.env` (non-Mongo only):

```env
CLIENT_URL=http://localhost:5173
```

Useful optional variables:

- `ALLOWED_ORIGINS` for production CORS restrictions.
- `GOOGLE_MAPS_API_KEY` for Google Maps-related features.
- Google auth audiences/client IDs for backend verification. Recommended vars:
  - `GOOGLE_ALLOWED_AUDIENCES` (comma-separated)
  - `GOOGLE_WEB_CLIENT_ID`
  - `GOOGLE_ANDROID_CLIENT_ID_FIND`, `GOOGLE_IOS_CLIENT_ID_FIND`
  - `GOOGLE_ANDROID_CLIENT_ID_CARTSYNC`, `GOOGLE_IOS_CLIENT_ID_CARTSYNC`
- `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER` for SMS flows.
- `GCS_PROJECT_ID`, `GCS_BUCKET_NAME`, and either `GCS_KEY_FILE` or `GCS_CLIENT_EMAIL` plus `GCS_PRIVATE_KEY` for Google Cloud Storage.

The backend selects the MongoDB URI by environment:

- `development` -> `MONGO_DEV_URI`
- `staging` -> `MONGO_STAGE_URI`
- `loadtest` -> `MONGO_LOADTEST_URI`
- `production` -> `MONGO_PROD_URI`

### Web apps

- `apps/web-admin` expects `VITE_API_BASE_URL`, usually `http://localhost:8000/api/v1`.
- `apps/web-warehouse` expects `VITE_BACKEND_URL`, and may also use `VITE_GOOGLE_CLIENT_ID`.
- `apps/web-manufacturer` expects `VITE_BACKEND_URL`.

Example:

```env
VITE_API_BASE_URL=http://localhost:8000/api/v1
VITE_BACKEND_URL=http://localhost:8000/api/v1
VITE_GOOGLE_CLIENT_ID=your-google-client-id
```

### Expo apps

- `apps/cart-sync` uses `EXPO_PUBLIC_API_BASE_URL` and Google auth variables:
  - `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID_CARTSYNC`
  - `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID_CARTSYNC`
  - optional fallback `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID_CARTSYNC`
- `apps/find` uses `EXPO_PUBLIC_API_BASE_URL` and Google auth variables:
  - `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID_FIND`
  - `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID_FIND`
  - optional fallback `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID_FIND`

Example:

```env
EXPO_PUBLIC_API_BASE_URL=http://localhost:8000/api/v1
EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID_FIND=your-find-android-client-id
EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID_FIND=your-find-ios-client-id
EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID_CARTSYNC=your-cartsync-android-client-id
EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID_CARTSYNC=your-cartsync-ios-client-id
```

## Run the apps

### Full local stack

The root dev script starts the backend plus the three web apps that currently have workspace packages:

```bash
pnpm dev
```

This runs:

- `web-admin`
- `web-warehouse`
- `web-manufacturer`
- `service-backend`

If you want the backend by itself:

```bash
pnpm --filter web-admin dev
```

If you want each web app by itself:
pnpm --filter service-backend dev
```bash
-
pnpm --filter web-warehouse dev
pnpm --filter web-manufacturer dev
```

If you want the Expo apps by themselves:

```bash
pnpm --filter cart-sync start
pnpm --filter find start
```

Expo also supports platform-specific commands where available:

```bash
pnpm --filter cart-sync web
pnpm --filter cart-sync android
pnpm --filter cart-sync ios
pnpm --filter find web
pnpm --filter find android
pnpm --filter find ios
```

## Build, lint, and test

From the repository root:

```bash
pnpm build
pnpm lint
pnpm test
```

`pnpm build` uses Turbo to build the workspace packages in dependency order. `pnpm lint` runs the workspace lint pipeline. `pnpm test` only succeeds for packages that have a real test script; the backend currently ships with a placeholder test command.

## Troubleshooting

- If the backend exits immediately with `CLIENT_URL is not defined in the .env file`, set `CLIENT_URL` in the backend environment file.
- If the backend reports missing production variables, set `MONGO_PROD_URI`, `AUTH_JWT_SECRET`, and `CLIENT_URL` before starting it in production mode.
- If the backend cannot connect to MongoDB, verify the `MONGO_DEV_URI` or `MONGO_PROD_URI` value and confirm the database is reachable from your machine.
- If a web app loads but API calls fail, confirm the app is pointing at `http://localhost:8000/api/v1` and that the backend is actually running.
- If an Expo app starts but cannot reach the API, set `EXPO_PUBLIC_API_BASE_URL` and restart with a clean cache. For cart-sync, `pnpm --filter cart-sync start:clear` is the quickest reset.
- If a feature fails only when you use it, the likely cause is a missing optional integration variable such as Google Maps, GCS, Twilio, or Google auth credentials.
- If `pnpm dev` fails on the mobile customer or owner scripts, that is expected in this workspace snapshot because those packages do not currently exist as runnable app packages.

## Quick launch order

If you are starting everything manually, use this order:

1. Install dependencies with `pnpm install`.
2. Configure the backend and client `.env` files.
3. Start the backend with `pnpm --filter service-backend dev`.
4. Start the web apps or run `pnpm dev` for the main local stack.
5. Start Expo apps only after the API is reachable.

## API endpoints

- Backend base URL: `http://localhost:8000`
- Backend API prefix: `/api/v1`
- Health check: `http://localhost:8000/health`

If you need to inspect implementation details, the backend entry point is `apps/service-backend/src/index.ts` and the shared configuration loader is `apps/service-backend/src/utils/src/config.ts`.