# Finder App — Scale Readiness & Production Observability Audit

**Date:** 2026-07-02  
**Workspace:** `d:\adibili\adipelli`  
**Scope:** `apps/find` (React Native / Expo) + `apps/service-backend` (Express / MongoDB)  
**Constraint:** Read-only audit — **no application source files were modified.** Only this report was created/updated.

---

## 1. Executive summary (severity-ranked findings)

| ID | Severity | Finding | Evidence |
|----|----------|---------|----------|
| F-01 | **P0** | **No load test covers real Finder customer flows** (`POST /home/feed`, `GET /home/rewards-summary`, receipt OCR, promo, wallet). Existing k6/Node scripts target **owner** signup → store → cart → purchase. | `apps/service-backend/scripts/load-test/load-test.k6.js`, `run-load-test.ts` |
| F-02 | **P0** | **Receipt OCR is the hard scalability wall** — synchronous OpenRouter vision calls hold HTTP connections **15–120s** per scan. Two paths: `POST /streak/scan` and `POST /purchases/from-receipt-rewards`. | `receiptAIService.ts`, `receiptOcrOpenRouter.ts`; live log sample: AI phase **22.4s** (`terminals/1.txt`) |
| F-03 | **P0** | **`POST /home/feed` is the #1 read-path bottleneck** — fans out to rewards, categories, banners, favorites, geo stores, promo top deals, fallback deals hub logic, GCS URL signing. Slow-path warning at **>3s**; client timeout **45s** with **3 retries** (up to 9× effective load under errors). | `home.ts:200–375`, `useDashboardData.ts:454–478`, `apiConfig.ts:79–90` |
| F-04 | **P1** | **No request correlation ID / distributed tracing** — cannot tie one user action across Winston logs, streak flow logs, and client reports. | No `X-Request-Id` middleware; grep across backend is empty |
| F-05 | **P1** | **Mongo connection pool capped at 10** with no `waitQueueTimeoutMS` — under concurrent geo/search/feed load, operations queue until `bufferTimeoutMS` (~10s) then fail opaquely. | `database/src/index.ts:28–32` |
| F-06 | **P1** | **Global rate limit 100 req / 15 min / IP** — mobile users behind carrier NAT will hit **429** before app logic limits matter. Only explicit bypass: `RATE_LIMIT_DISABLE=1`. | `rateLimiter.ts:15–28` |
| F-07 | **P1** | **Silent degradation on home feed** — geo/deals/promo failures return **200 with empty arrays**, logged via `console.error` only. Production metrics will show “success” while UX is broken. | `home.ts:259–335` |
| F-08 | **P1** | **Promo coin credit uses best-effort `$inc` with swallowed errors** — claim row and user `promoCoins` can diverge under races; aligns with known **promo coin / wallet sync** complaints on client. | `promoMatchService.ts:381–422`; client: `useDisplayCoinBalance.ts` vs feed `rewardsSummary` |
| F-09 | **P1** | **Stale digital receipt list after Coffee Streak scan** — `invalidateDigitalReceiptsCache()` is called from Rewards scan only, **not** Coffee Streak `ScanReceipt.tsx`. | `ReceiptScanModal.tsx:216–217` vs `ScanReceipt.tsx` (coins only) |
| F-10 | **P2** | **Logging is Winston text files, not structured JSON** — mixed with widespread `console.log` in hot paths (home, search, database connect). No APM/Sentry wired in repo. | `logger.ts`; `FYNGO_SECURITY_PRODUCTION.md` |
| F-11 | **P2** | **Single PM2 process, 512MB restart** — no cluster mode in `ecosystem.config.js`; horizontal scale multiplies rate-limit/IP and in-process cache inconsistency. | `packages/config/ecosystem.config.js` |
| F-12 | **P2** | **Load-test config defaults to production API URL** — footgun if run without env override. | `scripts/load-test/config.ts:9` → `https://api.adipelli.com/api/v1/` |
| F-13 | **P2** | **Process survives `uncaughtException`** — logged but no exit; server may serve corrupt state. | `processErrorHandlers.ts:12–14` |
| F-14 | **P2** | **Lat/lng dependency** — search, smart basket, product availability, and full home feed deals require coordinates; store/inventory GETs often omit geo → missing distance/ETA. | `search.ts`, `ProductAvailability/index.tsx:196–207`, `store.ts` memo cache |

**Bottom line:** Safe for **1–2 active testers** on a warm backend. At **500–1000 concurrent active Finder users**, expect **`home/feed` timeouts and retries**, **OCR request backlog**, **Mongo pool exhaustion**, **Google Maps API pressure**, and **429 rate limits** — before most business-logic bugs surface. Receipt/promo **idempotency at the DB layer is above average**; **production observability per feature is weak**.

---

## 2. Current architecture (Finder + backend)

### 2.1 Deployment topology (as configured in repo)

```
┌─────────────────────┐     HTTPS/HTTP      ┌──────────────────────────────┐
│  apps/find          │ ──────────────────► │  apps/service-backend :8000  │
│  Expo / React Native│   Bearer JWT        │  Express (single Node proc)  │
└─────────────────────┘                     └──────────────┬───────────────┘
        │                                                  │
        │ AsyncStorage session                             ├── MongoDB (GCP VM)
        │ SWR queryClient cache                            │    DB: adipally_db
        │ lodash memoize (store/inventory)                 ├── GCS (signed URLs)
        └─ Dev: EXPO_PUBLIC_API_BASE_URL                   ├── OpenRouter (receipt OCR)
                                                           └── Google Maps (Places, Distance Matrix)
```

| Component | Config / path | Notes |
|-----------|---------------|-------|
| Database | `packages/config/.env` → `MONGO_DEV_URI` / `MONGO_PROD_URI` | Canonical **GCP Mongo**, database **`adipally_db`** (workspace rule: no Atlas in app env) |
| Process manager | `packages/config/ecosystem.config.js` | PM2, **one** `server` instance, `max_memory_restart: 512M` |
| API mount | `src/index.ts:162` | `/api/v1` with 503 gate until DB + auth ready |
| Auth | JWT Bearer via `Authenticator` middleware | `controller/src/index.ts:80+` |
| Client cache | `apps/find/hooks/query/queryClient.ts` | Inflight dedupe, stale/gc TTLs in `queryKeys.ts` |

### 2.2 Critical Finder user flows → APIs

| Flow | Primary screens / hooks | Backend endpoints | Relative cost |
|------|-------------------------|-------------------|---------------|
| **Auth** | `screens/Auth/*`, `sessionManager.ts` | `POST /auth`, `POST /session`, `DELETE /session` | Low; `authLimiter` 5/15min/IP |
| **Home / feed** | `useDashboardData.ts`, `Dashboard/index.tsx` | `POST /home/feed`, `GET /home/rewards-summary`, banners | **Very high** |
| **Search** | `useSearchScreenData.ts` | `GET /search/`, suggestions, UPC | **High** (Places + `$geoNear` + matrix) |
| **Deals / promo** | `DealsHub/*`, `TopDeals*` | `/deals-hub/*`, `/promo-products/*` | High (`dealsHub.ts` ~1650 lines, up to 250 deals) |
| **Coffee Streak scan** | `CoffeeStreak/ScanReceipt.tsx` | `POST /streak/scan` | **Critical** (OCR 15–120s) |
| **Rewards receipt scan** | `Rewards/ReceiptScanModal.tsx` | `POST /purchases/from-receipt-rewards` | **Critical** (OCR + tier/promo) |
| **Wallet / coins** | `Wallet/*`, `useDisplayCoinBalance.ts` | `GET /wallet/*`, `GET /home/rewards-summary`, `GET /tasks/wallet` | Medium |
| **Favorites** | `Favorites/index.tsx`, `mutations.ts` | `GET/POST/DELETE /favorites/*` | Low |
| **Digital receipts** | `DigitalReceipts/index.tsx` | `GET /purchases/my-digital-receipts` | Low (3m client cache) |

### 2.3 Request lifecycle (backend)

1. Helmet + CORS (`index.ts:47–75`)
2. `apiLimiter` on all `/api/v1/*` (`controller/src/index.ts:46`)
3. Route-specific limiters: auth, password-reset, streak scan
4. `json(processor)` wrapper → `errorHandler` (`middlewareFactory.ts`)
5. **Exception:** `POST /streak/scan` uses inline `try/catch` + `sendControllerError` — bypasses `errorHandler` request-context logging (`streak.ts:454+`)

---

## 3. Test methodology

### 3.1 Static code audit (completed)

| Area | Files reviewed |
|------|----------------|
| Logging | `src/utils/src/logger.ts`, `errorHandler.ts`, `processErrorHandlers.ts` |
| Rate limits | `middleware/src/rateLimiter.ts`, `otpManager.ts` |
| Mongo | `database/src/index.ts`, model indexes under `models/src/` |
| Idempotency | `streakService.ts`, `purchase.ts`, `promoMatchService.ts`, `walletService.ts` |
| Heavy routes | `home.ts`, `search.ts`, `dealsHub.ts`, `purchase.ts`, `streak.ts` |
| Load tests | `scripts/load-test/*`, `scripts/diag-home-feed.ts` |
| Finder client | `apiConfig.ts`, `queryClient.ts`, `useDashboardData.ts`, scan/receipt flows |
| Production gaps doc | `apps/find/docs/FYNGO_SECURITY_PRODUCTION.md` |

### 3.2 Safe runtime checks (completed)

| Check | Result |
|-------|--------|
| `GET http://localhost:8000/health` | **200** — `{"status":"ok","database":"connected","authReady":true}`, **~214ms** |
| Backend dev terminal | Active receipt scan logged **22.4s** OpenRouter AI phase (`[Streak:Flow] scan:ai-done`) |

### 3.3 Load tests **not** executed (documented rationale)

| Test | Why skipped |
|------|-------------|
| `pnpm load-test` (100+ virtual owners) | **Writes** users, stores, inventory to Mongo. Local dev backend uses shared **GCP `adipally_db`** — would pollute real dev data. |
| k6 @ 50–1000 VUs | Same write concern; script targets **owner/cart** flows, not Finder customers. |
| Finder OCR load | OpenRouter cost + rate limits; needs isolated env and/or OCR mock. |

**Safe path documented for future runs** (requires user approval):

```bash
# 1. Set MONGO_LOADTEST_URI to a separate DB name on GCP (e.g. adipally_loadtest)
# 2. Start backend isolated:
NODE_ENV=loadtest pnpm --filter service-backend dev
# 3. Run baseline owner k6 (still not Finder-specific):
cd apps/service-backend
LOAD_TEST_BASE_URL=http://localhost:8000 k6 run --vus 50 --duration 2m scripts/load-test/load-test.k6.js
```

**Critical:** `scripts/load-test/config.ts` defaults `baseUrl` to **`https://api.adipelli.com/api/v1/`** — always set `LOAD_TEST_BASE_URL` explicitly.

---

## 4. Scale simulation results (1 vs 500 vs 1000 users)

*Theoretical projection from architecture, pool size, rate limits, and endpoint fan-out. Not measured benchmarks. Assumes single Node backend + GCP Mongo, `RATE_LIMIT_DISABLE` unset, production-like limits.*

### 4.1 Modeling assumptions

| Parameter | Value | Source |
|-----------|-------|--------|
| Mongo `maxPoolSize` | **10** | `database/src/index.ts:31` |
| API rate limit | **100 req / 15 min / IP** | `rateLimiter.ts:15–17` |
| Home feed client timeout | **45s**, up to **3 attempts** | `apiConfig.ts:83`, `useDashboardData.ts:457` |
| Streak scan limit | **50 / hour / user** | `rateLimiter.ts:64–66` |
| OCR duration | **15–120s** per scan | `apiConfig.ts:89–90`; observed **~22s** AI-only |
| PM2 instances | **1** | `ecosystem.config.js` |
| Typical active session | 1 home open / 3 min, 0.05–0.1 scans / hour | Industry mobile engagement heuristic |

**Little's Law sanity check (Mongo pool):**  
If average DB operation time ≈ 50ms and pool = 10, sustainable concurrent DB-bound throughput ≈ **10 / 0.05 = 200 ops/s** per process — but `home/feed` alone issues **many** sequential/parallel queries per request, so effective user capacity is far lower.

### 4.2 Scenario table

| Scale | Est. concurrent home-feed requests (peak) | Projected behavior |
|-------|------------------------------------------|-------------------|
| **1–2 users** | 1–2 | **Works** on warm DB. Cold start / first `home/feed` may exceed 20s → client shows timeout or retry. Empty deals/stores possible if geo sub-call fails silently. |
| **~50 users** | 15–25 | `home/feed` **p95 ~5–15s**; occasional 45s timeouts. Search usable. **1–2 concurrent OCR scans** acceptable; 5+ scans queue. |
| **~500 users** | 150–250 | **Sustained degradation:** feed p95 **15–45s+**, retry storms multiply load (**3×** per user on errors). **429** for NAT-shared IPs. Mongo CPU elevated; pool wait queues. OCR backlog; event loop latency spikes. |
| **~1000 users** | 300–500 | **Outage-class** without horizontal scale, OCR job queue, feed caching layer, and rate-limit redesign. Connection pool exhaustion → **10s hangs** then `MongoServerSelectionError`-class failures. |

### 4.3 Bottleneck ranking at 500+ concurrent active users

1. **Synchronous receipt OCR** (OpenRouter) — no queue, holds worker + connection  
2. **`POST /home/feed`** — multi-subsystem aggregation + GCS signing  
3. **`GET /search`** — Google Places (50 km) + product regex + inventory enrich + Distance Matrix  
4. **`/deals-hub/*`** — multi-store `Inventory.find({ storeId: { $in: ... } })`  
5. **Mongo pool (10)** + single primary (no read replica in config)  
6. **IP-based `apiLimiter`** — false throttling on mobile networks  
7. **Client retry stampede** — `useDashboardData` 3× feed + axios retry + `Connection: close` per request  

### 4.4 Known recent issues (context cross-check)

| Issue | Audit finding | Status |
|-------|---------------|--------|
| Home/feed slowness | Confirmed: multi-call aggregation, 45s timeout, 3 retries, >3s server warn | **Open** — architecture |
| Stale receipt cache | Coffee Streak does **not** call `invalidateDigitalReceiptsCache()` | **Open** — client cache gap |
| Lat/lng required on inventory/search | Product availability blocks without coords; store memo cache serves undistanced records | **Open** — by design, fragile UX |
| Promo coin / wallet sync | Multiple coin sources (feed, rewards-summary, wallet); promo `$inc` best-effort; uneven `invalidateCoinCaches()` | **Partially mitigated** on scan paths, gaps on other earn paths |

---

## 5. Feature-by-feature risk matrix

| Feature | Idempotency / locks | Logging today | Errors surfaced to client? | Scale @500 | Key files |
|---------|---------------------|---------------|----------------------------|------------|-----------|
| **Auth / session** | Session conflict → 409 | `authLimiter` warns | Yes (401/409 codes) | Low | `authenticate.ts`, `session.ts`, `rateLimiter.ts` |
| **Home feed** | Category cache in-process 5 min | `console.warn` if >3s; sub-errors `console.error` | **200 with empty sections** on partial failure | **Critical** | `home.ts`, `useDashboardData.ts` |
| **Rewards summary** | N/A | Via feed / dedicated GET | Yes | Low–medium (duplicate with feed) | `home.ts:377`, `useDisplayCoinBalance.ts` |
| **Search** | N/A | Mixed console/logger | Yes (400 missing params) | **High** | `search.ts` |
| **Deals hub** | Promo integration | Sparse | Yes | **High** | `dealsHub.ts` |
| **Rewards receipt scan** | **Strong** — image hash, strict/loose fingerprint, partial unique indexes | `[fromReceiptRewards]` structured | Yes + duplicate codes | **Critical** (OCR) | `purchase.ts:777+`, `purchase` model indexes |
| **Coffee streak scan** | **Strong** — partial unique on `receiptScan`, optimistic streak update, E11000 restore | `[Streak:Flow]`, `[ReceiptAI]` | 200 `success:false` for business rejects | **Critical** (OCR) | `streak.ts`, `streakService.ts` |
| **Promo match** | CAS on `claimsUsed`; progress unique compound index | `[promoMatch]` partial | Swallowed in streak hook | **Medium** | `promoMatchService.ts` |
| **Wallet / withdraw** | Wallet `userId` unique upsert; **no unique `referenceId`** on transactions | `[wallet]` | Yes | **Medium** (financial) | `walletService.ts`, `wallet.ts` model |
| **Favorites** | Unique `{user, station}` / `{user, productId}` | Minimal | Yes (409 on race via global handler) | Low | `favorite.ts`, `productFavorite.ts` |
| **Digital receipts** | Purchase fingerprints | Minimal | Yes | Low | `purchase.ts`, `DigitalReceipts/index.tsx` |
| **Coupons** | `uniqueCode`, `{couponId, userId}` unique | `coupon.ts` console-heavy | Yes | Low | `couponRedemption.ts` |
| **Referrals** | Code uniqueness on user | `[referral]` | Yes | Low | `referralService.ts` |
| **Notifications / SSE** | N/A | push helper logs | Partial | Low | `sse.ts` (client), `notification.ts` |

---

## 6. Logging & error handling gaps (with file paths)

### 6.1 What exists today

| Capability | Implementation | Path |
|------------|----------------|------|
| Structured-ish Winston | Text format, `debug` level, file + console transports | `apps/service-backend/src/utils/src/logger.ts` |
| Global Express error handler | Logs path, method, query, redacted body (prod) | `middleware/src/errorHandler.ts:13–55` |
| API error codes | `ApiErrorCode`, `buildApiErrorBody` | `utils/src/apiErrors.ts` |
| Feature-prefixed logs | `[fromReceiptRewards]`, `[Streak:Flow]`, `[ReceiptAI]`, `[wallet]`, `[promoMatch]` | Respective service/controller files |
| Rate-limit warnings | IP / user on exceed | `rateLimiter.ts:22–78` |
| Health endpoint | `status`, `database`, `authReady` | `index.ts:165–171` |
| Client error mapping | `getApiErrorUserMessage`, global toast | `apps/find/utils/apiErrorMessage.ts`, `apiConfig.ts` |
| Dev-only flow trace | `EXPO_PUBLIC_COFFEE_STREAK_FLOW_LOG=1` | `apps/find/utils/coffeeStreakFlowLog.ts` |

### 6.2 Gaps (production debugging per feature)

| Gap | Symptom in production | Affected features | Evidence |
|-----|----------------------|-------------------|----------|
| **No correlation / request ID** | Cannot link user report → server log line | All | No middleware; CORS allows no `X-Request-Id` |
| **No HTTP access log** | No per-route latency histogram | All | No morgan/pino-http |
| **Mixed `console.*` + Winston** | Logs split across streams; hard to aggregate | Home, search, DB connect | `home.ts:263–333`, `database/src/index.ts:25–59` |
| **Home feed swallows sub-errors** | User sees empty deals/stores; ops sees 200 OK | Home | `home.ts:259–335` |
| **Streak scan bypasses `errorHandler`** | Less request context on scan failures | Coffee Streak | `streak.ts:454+` custom catch |
| **Promo errors swallowed in streak** | Streak succeeds, coins missing | Promo + Streak | `streakService.ts` promo hook try/catch |
| **`promoMatchService` empty catches** | Silent coin/progress drift | Promo | `promoMatchService.ts:361–422` |
| **`uncaughtException` does not exit** | Zombie process after fatal error | All | `processErrorHandlers.ts:12–14` |
| **`sessionValidator` unused** | Dead code; no extra session audit | Auth | Defined in `sessionValidator.ts`, not mounted |
| **No crash reporting on client** | User bugs lack server correlation | Finder | `FYNGO_SECURITY_PRODUCTION.md` — no Sentry |
| **No APM / metrics** | No p95/p99 per route in prod | All | Not in repo |
| **Log level `debug` globally** | Volume + PII risk in prod | All | `logger.ts:51` |

### 6.3 Error surfacing: swallowed vs surfaced

| Pattern | Example location | Client sees |
|---------|------------------|-------------|
| Thrown `Exception` → `errorHandler` | Most `json()` routes | 4xx/5xx JSON with code |
| Business reject (streak) | `streak.ts:497–519` | 200 `{ success: false, rejectionReason }` |
| Home partial failure | `home.ts` catch blocks | 200 with empty `stores` / `topDeals` |
| Promo best-effort | `promoMatchService.ts` | 200; coins may be wrong |
| GCS sign failure | `home.ts:46–48` | Unsigned URL (may 403 in client) |
| Search history failure | `search.ts` ~179–192 | Empty history (silent) |
| Distance matrix failure | `favorite.ts` ~138–144 | Haversine fallback |

---

## 7. Locking / idempotency gaps

### 7.1 Strong patterns (retain)

| Domain | Mechanism | Indexes / code |
|--------|-----------|----------------|
| **Receipt scans (streak)** | Pre-checks + partial unique indexes + optimistic `findOneAndUpdate` + E11000 restore | `receiptScan.ts:51–66`, `streakService.ts:534–588` |
| **Rewards receipt purchases** | SHA-256 image hash, strict/loose fingerprint, layered duplicate checks | `purchase.ts:65–75`, `purchase.ts:777+` |
| **Promo claims** | Unique `{userId, promoProductId}`; progress `{userId, promoProductId, conditionIndex, windowKey}`; CAS on `claimsUsed` | `promoProductClaim.ts`, `promoProductProgress.ts`, `promoMatchService.ts:403–418` |
| **Wallet creation** | `userId` unique + upsert with E11000 recovery | `wallet.ts:25`, `walletService.ts:129–144` |
| **Favorites** | Unique compound indexes; race → 409 | `favorite.ts:29`, `productFavorite.ts:28` |
| **Coupons** | `uniqueCode`; `{couponId, userId}` | `couponRedemption.ts` |
| **Streak record** | Unique `{userId, storeId}` | `streakRecord.ts:30` |

### 7.2 Weak / missing (scale + multi-instance)

| Domain | Issue | Risk at 500+ users | Recommendation (plan only) |
|--------|-------|-------------------|---------------------------|
| **Wallet credits** | `referenceId` indexed but **not unique**; `creditWallet` is read-modify-write without transaction | Duplicate credits on webhook retry | Unique sparse index on `{referenceId, referenceType}`; idempotent upsert |
| **Promo coin `$inc`** | Not in same Mongo transaction as claim row; errors swallowed | User sees wrong coin balance | Mongo multi-doc transaction or outbox pattern |
| **Wallet withdraw** | Balance debit + withdrawal row — needs atomicity review | Double withdraw race | Transaction + distributed lock (Redis) |
| **Favorites toggle** | find-then-save (no upsert) | Rare 409 — acceptable | Optional `findOneAndUpdate` upsert |
| **OCR + persist** | Long HTTP holds connection; no idempotency token on client retry | Duplicate scan attempts hit rate limit / duplicate indexes (OK) but load amplifies | Async job queue with `scanJobId` |
| **Home category cache** | Per-process, 5 min TTL | Inconsistent categories across PM2 instances | Redis cache |
| **OTP rate limit** | In-memory per process | Ineffective with 2+ nodes | Redis-backed limiter |
| **Rate limiter store** | In-memory (express-rate-limit default) | Per-instance limits; uneven under LB | Redis store for limiter |
| **No Redis / no transactions** | Mongo-only concurrency | OK for **single instance**; breaks with horizontal scale | Redis locks + transactions where needed |

---

## 8. Recommended additions ONLY (plan — no code changes made)

These are **new** artifacts/services to add in a future implementation phase:

### 8.1 Observability

1. **Request ID middleware** — generate UUID, attach to `req`, response header `X-Request-Id`, inject into all `logger.*` calls.
2. **JSON log transport** for production (Cloud Logging / Loki compatible).
3. **HTTP access middleware** — `{ requestId, method, path, status, durationMs, userId, feature }`.
4. **Sentry** (or equivalent) on backend + Finder app with `requestId` breadcrumb.
5. **Optional APM** (Datadog, New Relic) for route-level p95/p99.
6. **Client debug hook** — display last `X-Request-Id` in error toast (dev/support builds).

### 8.2 Scale & resilience

7. **Finder-specific k6 script** — customer login → `home/feed` → `rewards-summary` → search → favorites (read-heavy); separate OCR suite capped at 5 VUs.
8. **Dedicated load-test DB** — `NODE_ENV=loadtest` + `MONGO_LOADTEST_URI` on GCP (separate DB name).
9. **OCR job queue** (Bull/BullMQ + Redis) — `POST` returns `202 { jobId }`, poll `GET /scans/:jobId`; decouples OpenRouter from HTTP pool.
10. **Redis** — shared rate-limit store, category/banner cache, optional distributed locks.
11. **Mongo tuning** — raise `maxPoolSize` with measurement; set `waitQueueTimeoutMS: 5000`; index audit on hot queries.
12. **PM2 cluster** or multiple containers behind LB with **per-user** rate limits (not just IP).
13. **Feed CDN / edge cache** — short TTL for anonymous portions of home feed by geo tile (advanced).

### 8.3 Operational

14. **Fix load-test default URL** in `config.ts` to `http://localhost:8000` (future change).
15. **Alerting** — slow `home/feed` >3s rate, pool exhaustion, OCR error rate, 429 rate.
16. **Runbook doc** — map `rejectionReason` / `ApiErrorCode` → feature owner.

---

## 9. Open questions for user (answer before implementation)

1. **Production topology:** Single GCP VM for API + Mongo, or separate DB host / multiple API instances / Cloud Run?
2. **Load test permission:** May we run k6 against a **dedicated `adipally_loadtest` database** on GCP (no writes to `adipally_db`)?
3. **Target concurrency:** Is “500 users” **500 concurrent active sessions** or 500 DAU with ~50 peak concurrent?
4. **SLO targets:** Acceptable `home/feed` p95? (e.g. <3s vs <10s)
5. **OCR budget:** OpenRouter spend cap at peak — queue scans (async) vs add API keys / models?
6. **APM budget:** Sentry free tier sufficient, or Datadog/GCP Cloud Monitoring?
7. **Rate limit policy:** Higher limits for authenticated Finder users vs anonymous? Per-user instead of per-IP?
8. **Downtime tolerance:** Is brief read-only degradation acceptable vs hard errors on partial feed failure?
9. **Multi-region:** India-only vs global (Maps latency, OCR model availability)?
10. **Digital receipts:** Should Coffee Streak scans appear in Digital Receipts list immediately (product decision → drives cache invalidation fix)?

---

## 10. Prioritized roadmap

### P0 — Before ~500 real Finder users

| # | Item | Rationale |
|---|------|-----------|
| 1 | **Finder customer k6 suite** on isolated loadtest DB | Measure real bottleneck; current scripts miss feed/OCR |
| 2 | **Request ID + structured logs + access middleware** | Required to debug production per feature |
| 3 | **OCR async queue design** | Removes #1 scalability wall |
| 4 | **Mongo pool + index audit** | `maxPoolSize: 10` likely too low for feed fan-out |
| 5 | **Rate limit redesign** | Per-user JWT key; higher ceiling for authenticated reads |
| 6 | **Stop silent home feed failures** | Log + metric + optional `partialFailures` in response (future) |

### P1 — Production observability

| # | Item |
|---|------|
| 7 | Sentry on backend + Finder |
| 8 | Per-route timing metrics exported to Prometheus/Cloud Monitoring |
| 9 | Redis for rate limits + shared caches |
| 10 | Mongo transaction for promo claim + coin credit |
| 11 | Unique `referenceId` on wallet transactions |
| 12 | `invalidateDigitalReceiptsCache()` on Coffee Streak success (client fix — when approved) |

### P2 — Scale polish

| # | Item |
|---|------|
| 13 | PM2 cluster / horizontal pod autoscaling |
| 14 | Read replica for analytics / heavy deals queries |
| 15 | CDN for signed GCS URLs |
| 16 | Client: pass `X-Request-Id` in support reports |
| 17 | E2E smoke (Maestro/Detox) in CI per `FYNGO_TESTING_QA.md` |

---

## Appendix A — Existing tooling inventory

| Tool | Path | Covers Finder? |
|------|------|----------------|
| Node load test | `apps/service-backend/scripts/load-test/run-load-test.ts` | No (owner setup) |
| k6 load test | `apps/service-backend/scripts/load-test/load-test.k6.js` | Partial (search/nearby in journey, not feed/OCR) |
| Home feed diag | `apps/service-backend/scripts/diag-home-feed.ts` | Yes (manual, needs credentials) |
| Home feed hang debug | `apps/service-backend/scripts/debug-home-feed-hang.ts` | Yes |
| Receipt dedupe cleanup | `apps/service-backend/scripts/cleanup-duplicate-receipts.ts` | Maintenance |
| Coffee streak reset | `apps/service-backend/scripts/reset-coffee-streak.ts` | Maintenance |
| Finder query cache | `apps/find/hooks/query/queryClient.ts` | Client-side dedupe |
| Production readiness doc | `apps/find/docs/FYNGO_SECURITY_PRODUCTION.md` | Checklist (crash reporting missing) |

## Appendix B — Mongo indexes (high-signal summary)

See `apps/service-backend/src/models/src/` — key uniques documented in section 7. Geo: `store.location.geo` 2dsphere. Purchase receipt partial uniques on `customerId` + fingerprint fields. Receipt scan partial uniques on valid scans only.

## Appendix C — Frontend parallel load on Home open

On dashboard mount / refresh, typical parallel calls:

- `POST /home/feed` (45s timeout, up to 3 retries)
- `GET /home/rewards-summary` via `useDisplayCoinBalance` (30s stale)
- Ad campaigns / store-special banners
- Favorite product ID set

Under load, this **multiplies** backend pressure per user session. Client inflight dedupe (`queryClient.ts:93–100`) helps identical keys only — not cross-endpoint storms.

---

*Report generated without modifying application source in `apps/` or `packages/`. Implementation requires separate approval.*
