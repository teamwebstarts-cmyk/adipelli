# Load testing – cart-sync application

Scripts to run load tests from a VM terminal: **signup → store setup → inventory** for many users (e.g. 100–1000) to check application performance.

## Prerequisites

- Backend API running (e.g. `pnpm start:backend` or your VM URL).
- From repo root or `apps/service-backend`: `pnpm install` (axios is already a backend dependency).

## Quick start (full run)

From **repo root**:

```bash
# Default: 100 users, concurrency 10, backend at http://localhost:8000
pnpm --filter service-backend load-test
```

From **apps/service-backend**:

```bash
pnpm load-test
```

This will:

1. **Seed**: Create one admin user and 5 products.
2. **Load**: For each of the configured users (default 100):
   - Sign up (owner, email verification skipped for load test).
   - Exchange auth token for session (Bearer).
   - Create one store.
   - Add inventory for each seeded product.

At the end you get a short **report** with success counts and latencies (p50, p95, p99) per phase: signup, session, store, inventory.

## Configuration (environment variables)

| Variable | Default | Description |
|----------|---------|-------------|
| `LOAD_TEST_BASE_URL` | `http://localhost:8000` | API base URL (use your VM URL when testing on VM). |
| `LOAD_TEST_NUM_USERS` | `100` | Number of virtual users (e.g. `100` or `1000`). |
| `LOAD_TEST_CONCURRENCY` | `10` | How many users to run in parallel. |
| `LOAD_TEST_SEED_PRODUCTS` | `5` | Number of products to seed (each user adds these to their store inventory). |
| `LOAD_TEST_SKIP_VERIFICATION` | `true` | Use `emailVerified: true` on signup (load test only). Set `false` to require real email verification. |
| `LOAD_TEST_SEED_ONLY` | - | If `true`, only run seed (admin + products) and print product IDs, then exit. |
| `LOAD_TEST_LOAD_ONLY` | - | If `true`, skip seed and use existing product IDs (requires `LOAD_TEST_PRODUCT_IDS`). |
| `LOAD_TEST_PRODUCT_IDS` | - | Comma-separated product IDs when using `LOAD_TEST_LOAD_ONLY=true`. |

## Examples

**VM: 500 users, backend at VM host**

```bash
LOAD_TEST_BASE_URL=https://your-vm-host.example.com LOAD_TEST_NUM_USERS=500 pnpm --filter service-backend load-test
```

**1000 users, higher concurrency**

```bash
LOAD_TEST_NUM_USERS=1000 LOAD_TEST_CONCURRENCY=20 pnpm --filter service-backend load-test
```

**Seed once, then run load only (e.g. after restarting server)**

```bash
# 1) Seed and get product IDs
LOAD_TEST_SEED_ONLY=true pnpm --filter service-backend load-test
# Copy the printed LOAD_TEST_PRODUCT_IDS=... line.

# 2) Run load only with those IDs
LOAD_TEST_LOAD_ONLY=true LOAD_TEST_PRODUCT_IDS=id1,id2,id3,id4,id5 pnpm --filter service-backend load-test
```

**Different user counts for comparison**

```bash
LOAD_TEST_NUM_USERS=100  pnpm --filter service-backend load-test
LOAD_TEST_NUM_USERS=500  pnpm --filter service-backend load-test
LOAD_TEST_NUM_USERS=1000 pnpm --filter service-backend load-test
```

## What is measured

- **Signup**: POST `/api/v1/users` (owner, with `emailVerified: true`).
- **Session**: POST `/api/v1/session` (exchange auth token for Bearer).
- **Store**: POST `/api/v1/stores` (one store per user).
- **Inventory**: POST `/api/v1/inventories` (per product per user).

The report shows success counts and latency percentiles (p50, p95, p99) for each phase so you can compare performance across different user counts and environments (e.g. local vs VM).

## Notes

- Rate limiters on `/auth` and `/session` may throttle under high concurrency; adjust `LOAD_TEST_CONCURRENCY` or relax limiters in dev if needed.
- For repeatable runs against a fresh DB, reset the database between full runs if you need unique users each time.
- Seed creates one admin and N products; each load run creates N new owner users, each with one store and inventory entries for all seeded products.
