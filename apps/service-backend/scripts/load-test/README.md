# Load testing – cart-sync application

Scripts to run load tests from a VM terminal: **signup → store setup → inventory** for many users (e.g. 100–1000) to check application performance.

You can use either:

- **Node/TypeScript script** (`run-load-test.ts`) – no extra install, run with `pnpm load-test`.
- **k6** (`load-test.k6.js`) – recommended for real load testing: VUs, duration, thresholds, and HTML report.

---

## Load test database (clone / separate DB)

To avoid creating virtual users and test data in your main database, use a **separate database** (or a clone) for load tests.

### 1. Separate database (recommended)

Use the **same MongoDB cluster** with a **different database name** (e.g. `adipelli_loadtest`).

1. **Add the load-test URI** in your env (e.g. `.env` or PM2 ecosystem):

   - Copy your existing URI and change only the database name at the end:
     - From: `mongodb+srv://user:pass@cluster.mongodb.net/adipelli`
     - To:   `mongodb+srv://user:pass@cluster.mongodb.net/adipelli_loadtest`
   - Set that as `MONGO_LOADTEST_URI` (e.g. in `.env` or export before starting the server).

2. **Start the backend with the load-test DB:**

   ```bash
   NODE_ENV=loadtest pnpm --filter service-backend dev
   ```

   Or with PM2, in your ecosystem file set `NODE_ENV=loadtest` and ensure `MONGO_LOADTEST_URI` is set for that app. The backend reads `MONGO_LOADTEST_URI` when `NODE_ENV=loadtest`.

3. **Run k6** as usual; all signups, stores, and inventory will be created in `adipelli_loadtest`, not in your main DB.

MongoDB Atlas will create the database when the first document is written (e.g. when k6’s setup creates the admin and products).

### 2. Clone production into the load-test DB (optional)

If you want the load-test DB to start with a **copy of production** (e.g. same products/categories), use a dump and restore.

**On a machine that can reach your MongoDB** (Atlas or self-hosted):

1. **Dump** the current database (replace URI and db name with yours):

   ```bash
   mongodump --uri="mongodb+srv://user:pass@cluster.mongodb.net/adipelli" --out=./dump_adipelli
   ```

2. **Restore** into the load-test database:

   ```bash
   mongorestore --uri="mongodb+srv://user:pass@cluster.mongodb.net" --nsFrom="adipelli.*" --nsTo="adipelli_loadtest.*" ./dump_adipelli
   ```

   Or if your dump folder structure is `dump_adipelli/adipelli/`:

   ```bash
   mongorestore --uri="mongodb+srv://user:pass@cluster.mongodb.net" --db=adipelli_loadtest ./dump_adipelli/adipelli
   ```

3. Start the backend with `NODE_ENV=loadtest` and `MONGO_LOADTEST_URI=.../adipelli_loadtest`, then run k6. Virtual users and new data will be created only in `adipelli_loadtest`; production stays unchanged.

### 3. Summary

| Goal | Action |
|------|--------|
| Empty load-test DB (k6 creates admin + products) | Set `MONGO_LOADTEST_URI=.../adipelli_loadtest`, run backend with `NODE_ENV=loadtest`, run k6. |
| Load-test DB as a clone of production | Dump prod → restore into `adipelli_loadtest`; then same as above. |
| Never touch production during load test | Always run the backend with `NODE_ENV=loadtest` and `MONGO_LOADTEST_URI` when running k6. |

---

## Option A: k6 (recommended for real load testing)

### Install k6

**Linux (e.g. GCP VM):**

```bash
sudo gpg -k
sudo gpg --no-default-keyring --keyring /usr/share/keyrings/k6-archive-keyring.gpg --keyserver hkp://keyserver.ubuntu.com:80 --recv-keys C5AD17C747E3415A3642D57D77C6C491D6AC1D69
echo "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" | sudo tee /etc/apt/sources.list.d/k6.list
sudo apt-get update
sudo apt-get install k6
```

**macOS:** `brew install k6`  
**Windows:** `choco install k6` or see [k6 install](https://k6.io/docs/get-started/installation/).

### Run k6

From **apps/service-backend** (or repo root with correct path to script):

```bash
# Default: 20 VUs, 1 minute, BASE_URL=http://localhost:8000
k6 run scripts/load-test/load-test.k6.js
```

**With options (VM / real load):**

```bash
BASE_URL=http://localhost:8000 k6 run --vus 50 --duration 2m scripts/load-test/load-test.k6.js
BASE_URL=http://localhost:8000 k6 run --vus 100 --duration 5m scripts/load-test/load-test.k6.js
```

**Ramp-up (stages):** edit `options` in `load-test.k6.js` or override:

```bash
k6 run --vus 50 --duration 5m --stage 1m:10,2m:50,2m:0 scripts/load-test/load-test.k6.js
# 1 min: 10 VUs, 2 min: 50 VUs, 2 min: ramp down to 0
```

**Skip seed (use existing product IDs):**

```bash
BASE_URL=http://localhost:8000 PRODUCT_IDS=id1,id2,id3,id4,id5 k6 run --vus 30 --duration 1m scripts/load-test/load-test.k6.js
```

**Full journey (what k6 runs per VU)**

1. **Store setup:** Signup → Session → Create store → Add inventory (all products).
2. **Find app (1):** Search (`GET /search`), nearby stores (`POST /stores/nearby-stores`), nearby products (`POST /products/nearby-popular`).
3. **Cart:** Add items to cart (`POST /carts`).
4. **Purchase:** Create order (`POST /purchases`).
5. **Purchase history:** List orders (`GET /purchases?ownerId=...`).
6. **Find app (2):** Search again (`GET /search`).

This gives load on store setup, Find (search/nearby), cart, purchase, and history in one run.

**k6 environment variables**

| Variable | Default | Description |
|----------|---------|-------------|
| `BASE_URL` | `http://localhost:8000` | API base URL (no `/api/v1`). |
| `VUS` | `20` | Virtual users (or use `--vus N`). |
| `DURATION` | `1m` | Test duration (or use `--duration 30s`). |
| `PRODUCT_IDS` | - | Comma-separated product IDs; if set, seed is skipped. |
| `SEED_PRODUCTS` | `5` | Number of products to create in setup when not using PRODUCT_IDS. |
| `FIND_LAT` | `17.385` | Latitude for Find app (search, nearby). |
| `FIND_LNG` | `78.4867` | Longitude for Find app (search, nearby). |

**HTML report (optional):**

```bash
k6 run --out json=results.json scripts/load-test/load-test.k6.js
# Then use k6-reporter or Grafana Cloud to visualize; or
k6 run --out html=report.html scripts/load-test/load-test.k6.js  # k6 0.48+
```

---

## Option B: Node/TypeScript script

**Prerequisites:** Backend API running; `pnpm install` in repo root or `apps/service-backend`.

### Quick start (full run)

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
- **Find app**: GET `/api/v1/search` (search), POST `/api/v1/stores/nearby-stores`, POST `/api/v1/products/nearby-popular`.
- **Cart**: POST `/api/v1/carts` (add items).
- **Purchase**: POST `/api/v1/purchases` (create order).
- **Purchase history**: GET `/api/v1/purchases?ownerId=...`.

The k6 report shows checks (e.g. `find search ok`, `cart ok`, `purchase ok`) and HTTP latency so you can compare performance across different user counts and environments (e.g. local vs VM).

## Notes

- Rate limiters on `/auth` and `/session` may throttle under high concurrency; adjust `LOAD_TEST_CONCURRENCY` or relax limiters in dev if needed.
- For repeatable runs against a fresh DB, reset the database between full runs if you need unique users each time.
- Seed creates one admin and N products; each load run creates N new owner users, each with one store and inventory entries for all seeded products.
