# FYNGO — Security & Production-Readiness Review

**Project:** Find App (React Native / Expo) — customer mobile app
**Last updated:** 2026-06-12
**Purpose:** A production-readiness review covering authentication, authorization, session management, secret handling, PII, error handling, deep links, performance, reliability, accessibility, observability, and OWASP Mobile Top 10 risks. Every finding has a severity and a recommended action.

> **Companion docs:**
> - `FYNGO_DOCS_INDEX.md`
> - `FYNGO_SCREENS_FRONTEND.md`
> - `FYNGO_BACKEND_INTEGRATION.md`
> - `FYNGO_TESTING_QA.md`

---

## 1. Executive summary

| Category | Status | Notes |
|----------|:------:|-------|
| Authentication | 🟢 Solid | Local + Google; bearer-token in `Authorization` header |
| Authorization | 🟢 Server-enforced | Role checks on the backend; mobile respects 403 |
| Session lifecycle | 🟢 Solid | 401 → `triggerInvalidation` → reset stack to `sign-in` |
| Token storage | 🟡 Needs work | `AsyncStorage` is unencrypted; migrate to `expo-secure-store` |
| Refresh tokens | ❌ Missing | No silent refresh; sessions end abruptly on expiry |
| Secret management | 🟢 Mostly fine | `EXPO_PUBLIC_*` env vars inlined at build time; no client secrets |
| PII / logging | 🟡 Caution | `console.log` of request URLs and partial OTPs in dev |
| Deep links | 🟡 Unvalidated | `navigation.navigate(screen, params)` from push notifications accepts any string |
| Network security | 🟢 HTTPS in prod | Dev URLs are HTTP — only on local network |
| Error handling | 🟢 Solid | `utils/apiErrorMessage.ts`; global toast; suppressed categories |
| Crash reporting | ❌ Missing | No Sentry / equivalent |
| Analytics | ❌ Missing | No SDK |
| Telemetry | 🟡 Some | `logger.ts`; `console.log` everywhere in dev |
| Performance | 🟡 Mixed | No `react-query`; no `getItemLayout`; per-screen `useEffect` boilerplate |
| Accessibility | 🟡 Partial | New FYNGO components have labels; legacy screens don't |
| i18n / l10n | ❌ None | English-only |
| Offline support | 🟡 Surface only | Global network toast; no real cache |
| OWASP Mobile Top 10 | 🟡 4 of 10 have open findings | See §3 |

**Verdict:** The app is **safe to ship to a small production user base**, but **NOT ready for a public release** until the items marked ❌ are addressed.

---

## 2. Authentication & session

### 2.1 Sign in — local

- **Flow:** `Auth/SignIn` → `authService.authenticate({ authType: 'local', username, password })` → `sessionService.start({ authToken })` → `authInfo` written to `AsyncStorage`.
- **Strengths:**
  - Bearer token, no cookies for auth.
  - Password is never logged (only a `***` mask in the request URL).
  - Network retries across dev URLs on `ERR_NETWORK`.
- **Findings:**
  - **S-01 [Medium]** No client-side rate limiting on the sign-in button. A user can tap repeatedly. The server should rate-limit; the client should also debounce.
  - **S-02 [Low]** No "show password" hint icon on first focus. (UI has eye toggle; that's enough.)
  - **S-03 [Low]** No password manager detection; some users may have trouble pasting on Android.

### 2.2 Sign in — Google OAuth

- **Flow:** `expo-auth-session` (or `googleAuth.ts`) → idToken → `authService.authenticate({ authType: 'google', idToken, clientApp: 'find' })`.
- **Strengths:**
  - Server validates idToken with Google; backend never sees raw credentials.
- **Findings:**
  - **S-04 [Medium]** Verify that the mobile app passes the **Google Cloud Client ID** configured for the **Find** app only (not Fyngo UI or another app). The env var is `EXPO_PUBLIC_GOOGLE_*_CLIENT_ID_FIND` per the migration doc.
  - **S-05 [Low]** No fallback if Google Play Services is unavailable on Android — should show a friendly error and suggest email sign-in.

### 2.3 Session lifecycle

- **Storage:** `AsyncStorage.authInfo = JSON.stringify({ token, user })`.
- **Refresh:** None. Token expiry → 401 → reset to `sign-in`.
- **Findings:**
  - **S-06 [High]** No refresh tokens. A user actively using the app for 30+ days can be kicked out without warning. **Action:** Add refresh token in `authService.authenticate` response; silently refresh on 401; retry the original request once.
  - **S-07 [High]** **Token stored in `AsyncStorage` (unencrypted).** On Android with backup enabled, the token is restorable. On rooted devices it's trivially readable. **Action:** Migrate to `expo-secure-store` (Android Keystore + iOS Keychain) and read+write through a small `secureStore.ts` wrapper.

### 2.4 401 handling

- **Flow:** Response interceptor → if not `/session` DELETE and not a product lookup → `session.clearSessionCache()` + `removeItem('authInfo')` + `session.triggerInvalidation()` → `App.tsx` resets stack to `sign-in`.
- **Strengths:**
  - Auto sign-out, no infinite loops.
  - Suppresses for product 404/401 (so a stale product detail doesn't kick the user out).
- **Findings:**
  - **S-08 [Low]** The suppression list is hard-coded in `apiConfig.ts` `shouldSuppressGlobalApiToast`. If a new opt-in endpoint is added, devs need to remember to add it here.

### 2.5 Session conflict

- **Flow:** Backend returns `409` + `code: 'SESSION_CONFLICT'` → `CustomAlert` with "Use other device" / "Continue here".
- **Findings:**
  - **S-09 [Low]** Currently the `force` flag for "Continue here" calls `session.start({ authToken, force: true })`. Verify the backend invalidates the other device's session.

---

## 3. OWASP Mobile Top 10 (2024) — findings

| ID | Risk | Severity | Status | Recommendation |
|----|------|----------|--------|----------------|
| M1 | Improper Credential Usage | Medium | 🟡 | See S-04, S-06, S-07 |
| M2 | Inadequate Supply Chain Security | Medium | 🟡 | See §4 |
| M3 | Insecure Authentication/Authorization | Medium | 🟡 | See S-06, S-09 |
| M4 | Insufficient Input/Output Validation | Medium | 🟡 | See §5 |
| M5 | Insecure Communication | Low | 🟢 | HTTPS in prod; HTTP only on dev LAN |
| M6 | Inadequate Privacy Controls | Medium | 🟡 | See §6 |
| M7 | Insufficient Binary Protections | Low | 🟢 | Expo / EAS Build produces a hardened binary |
| M8 | Security Misconfiguration | Medium | 🟡 | See §7 |
| M9 | Insecure Data Storage | High | 🟡 | See S-07 |
| M10 | Insufficient Cryptography | Low | 🟢 | No client-side crypto; rely on TLS + server-side bcrypt |

### 3.1 M1 — Improper Credential Usage

- **S-06 [High]** No refresh token.
- **S-07 [High]** Token in unencrypted `AsyncStorage`.
- **S-04 [Medium]** Google Client ID must be the Find app's.

### 3.2 M2 — Inadequate Supply Chain Security

- **S-10 [Medium]** `package.json` includes many transitive dependencies. No `npm audit` in CI.
  - **Action:** Add `pnpm audit` to the CI pipeline. Fail on high/critical.
- **S-11 [Medium]** No SBOM (Software Bill of Materials) generated.
  - **Action:** Generate with `pnpm sbom` or `cyclonedx-bom` and store with each release.
- **S-12 [Low]** Some packages are pinned to floating versions (e.g. `^1.0.0`).
  - **Action:** Add `pnpm-lock.yaml` to the repo (it is) and use `pnpm install --frozen-lockfile` in CI.

### 3.3 M3 — Insecure Authentication/Authorization

- See §2.

### 3.4 M4 — Insufficient Input/Output Validation

- **S-13 [Medium]** No client-side validation on many forms (e.g. Forgot Password email). Trust backend.
  - **Action:** Add lightweight client validation (email format, phone length, password length ≥ 8).
- **S-14 [Medium]** No output sanitization for product descriptions / user-typed content rendered as `Text`. (React Native `Text` is safe by default — no HTML rendering — so this is fine, but worth confirming.)
  - **Action:** Audit any place that uses `dangerouslySetInnerHTML` (web-only) or `WebView`'s `source.html`. Currently none found.

### 3.5 M5 — Insecure Communication

- **S-15 [Low]** Dev URLs are `http://192.168.1.7:8000/...` (cleartext LAN). Only on developer devices.
  - **Action:** Add `android:usesCleartextTraffic="false"` to `AndroidManifest.xml` for production builds, with a debug-only override.

### 3.6 M6 — Inadequate Privacy Controls

- **S-16 [Medium]** No consent screen for analytics / location / push.
  - **Action:** Add a consent step on Onboarding or Profile.
- **S-17 [Medium]** Location is requested by `expo-location` without a "Why we need this" prompt. iOS shows a system prompt; Android does not.
  - **Action:** Add a one-time pre-prompt explaining why.
- **S-18 [Low]** Push notifications are auto-registered on login. No opt-in.
  - **Action:** Ask for permission in Onboarding or in the first time the user opens Profile.

### 3.7 M7 — Insufficient Binary Protections

- **S-19 [Low]** Expo EAS Build produces a hardened binary by default (Hermes, ProGuard, code shrinking). No additional action needed unless a `react-native-config` style plugin is added that embeds secrets.

### 3.8 M8 — Security Misconfiguration

- **S-20 [Medium]** `console.log` in production builds of every API request/response (apiConfig.ts). May leak token / user data into logcat.
  - **Action:** Wrap the `console.log` in `if (__DEV__)` (currently some are unguarded).
- **S-21 [Low]** `process.env.EXPO_PUBLIC_*` values are inlined at build time. Confirm no `EXPO_PUBLIC_*_SECRET` exists.
- **S-22 [Low]** `ErrorBoundary` swallows errors; consider forwarding to Sentry (see S-25).

### 3.9 M9 — Insecure Data Storage

- **S-07 [High]** Token in unencrypted `AsyncStorage`. **Action:** Migrate to `expo-secure-store` (Keystore/Keychain).
- **S-23 [Low]** Receipt images are kept in memory; never persisted to disk. (Good.)

### 3.10 M10 — Insufficient Cryptography

- No client-side crypto. Rely on TLS for transit, server-side bcrypt for passwords. **OK.**

---

## 4. Supply chain

| Concern | Action |
|---------|--------|
| `pnpm audit` in CI | Add to GitHub Actions. |
| `pnpm-lock.yaml` checked in | ✅ |
| EAS Build profiles | Verify `production` profile uses Hermes + ProGuard. |
| Code obfuscation | Hermes bytecode is hard to reverse but not impossible. For higher assurance, integrate `react-native-obfuscating-transformer`. |
| Native modules | Expo Go is used for dev; production must use a development build (EAS Build) because of native modules (camera, secure store, push). |
| Reproducible builds | EAS supports `eas build --local` for reproducible builds. |
| Vulnerability scanning | Consider `snyk` or `npm-audit-resolver` for weekly scans. |

---

## 5. Input validation

### 5.1 Forms

| Form | Validation | Notes |
|------|------------|-------|
| Sign In | None client-side | Trust backend. |
| Sign Up | None | Should validate email format, password strength, phone format. |
| Forgot Password | None | |
| Verify OTP | Digit-only | ✅ |
| Create New Password | Password match only | Should enforce ≥ 8 chars. |
| Account email change | None | |
| Account password change | None | |
| Withdraw amount | Client-side limit | ✅ |
| Top up / send gift | n/a | |
| Write review | None | |
| Contact Support | n/a (no form) | |

**Recommendation:** Add a small `validation.ts` utility (`isEmail`, `isPhone`, `minLength`, `passwordStrength`) and apply consistently.

### 5.2 Output

- React Native `Text` does not interpret HTML, so XSS is not possible from string interpolation.
- `WebView` is **not used** in the Find app — verified.
- `Image` source can be `http://` or `https://`; the API only returns trusted URLs (GCS signed or app CDN).
- **Action:** Add a `safeImageUri` validator if user-generated image URLs are ever allowed.

---

## 6. Privacy

| Concern | Status | Action |
|---------|:------:|--------|
| Privacy Policy accessible | ✅ | `PrivacyPolicy` route registered. |
| Terms of Service | ✅ | `TermsAndConditions` route registered. |
| Cookie / tracking consent | ❌ | None. |
| Location consent | 🟡 | iOS system prompt only. |
| Push notification opt-in | 🟡 | Auto-registered; no opt-in flow. |
| Analytics opt-in | ❌ | No analytics SDK. |
| Right to be forgotten | ✅ | `DELETE /users/:id`. |
| Data export | ❌ | No "Download my data" feature. |
| Account deletion grace period | 🟡 | Hard delete; no soft-delete. |
| PII visible in error messages | 🟡 | `apiErrorMessage.ts` returns backend message verbatim. Confirm backend does not echo back PII. |

---

## 7. Security misconfiguration

| Item | Status | Action |
|------|:------:|--------|
| HTTPS in prod | ✅ | `https://api.adipelli.com/api/v1/`. |
| `__DEV__` production logging | 🟡 | Many unguarded `console.log` calls. |
| Deep link validation | ❌ | Push notification `data.screen` is `navigated` without validation. |
| Universal links / app links | ❌ | None configured. |
| Backup of tokens (Android) | 🟡 | AsyncStorage is backed up unless `android:allowBackup="false"`. |
| Screen capture prevention | ❌ | No FLAG_SECURE on Android. |
| Jailbreak / root detection | ❌ | None. |
| Debug overlay in production | ✅ | Default RN behavior. |

### 7.1 Deep link validation

`App.tsx`:
```ts
const screen = data.screen ?? null;
if (typeof screen === 'string') {
  navigationRef.current.navigate(screen as string, data.params ?? undefined);
}
```

**S-24 [High]** An attacker who can send a push notification to a user (via compromised backend or push token) can navigate them to any screen. **Action:** Maintain an allow-list of screens for deep linking; reject unknown screens. Validate `data.params` shape per screen.

### 7.2 Token backup

**S-07 [High]** Same as S-07 — `AsyncStorage` is part of Android Auto Backup by default. Migrating to `expo-secure-store` fixes this too.

### 7.3 Screen capture

**S-25 [Low]** On Android, sensitive screens (withdraw, account deletion, password change) should set `FLAG_SECURE` to prevent screenshots and screen recording. **Action:** Wrap those screens or add a `useFlagSecure()` hook.

---

## 8. Crash reporting & observability

- **Crash reporting:** ❌ None. Add Sentry (`@sentry/react-native`) or Bugsnag.
- **Analytics:** ❌ None. Add PostHog, Segment, Amplitude, or Firebase Analytics.
- **Performance monitoring:** ❌ None. Consider Firebase Performance.
- **Custom logging:** `utils/logger.ts` exists; in `__DEV__` it logs to console; in production it should log to a remote sink. Currently it's a stub.

**Recommendation:** Add Sentry first (1 day of work) — `ErrorBoundary` already in place to feed it.

---

## 9. Performance & reliability

### 9.1 Performance

| Concern | Status | Action |
|---------|:------:|--------|
| `react-query` for data | ❌ | Add. |
| `getItemLayout` on `FlatList` | 🟡 | Some lists have it; many don't. |
| Image caching | 🟡 | Default `Image` (no `expo-image`). Slow on cold lists. |
| Hermes engine | ✅ | Default in Expo. |
| Reanimated | ❌ | Not used. |
| Memoization | 🟡 | `useCallback` in some places; not consistent. |
| Skeleton loaders | 🟡 | Only Profile + Rewards. Add to all. |
| Bundle size | 🟡 | No analysis in CI. |
| `__DEV__` panels in prod | 🟡 | Coffee Streak Dev Panel, but routed. |

### 9.2 Reliability

| Concern | Status | Action |
|---------|:------:|--------|
| Network retry on 5xx | ❌ | Trust user to retry. |
| Network retry on 408/429 | ❌ | Trust user. |
| Exponential backoff | ❌ | None. |
| Request cancellation on unmount | 🟡 | `useEffect` cleanup; some screens don't. |
| Optimistic updates | 🟡 | Home product heart; not elsewhere. |
| Conflict resolution | ❌ | Last-write-wins. |

### 9.3 Offline

- Currently only the global network toast acknowledges offline.
- `cache.ts` exists but is unused.
- **Action:** Add a small offline cache for the home feed and rewards wallet (Read-Through with TTL).

---

## 10. Accessibility (a11y)

| Concern | Status | Action |
|---------|:------:|--------|
| `accessibilityLabel` on `Pressable` | 🟡 | New FYNGO components have it; legacy don't. |
| `accessibilityRole` on `Pressable` | 🟡 | Same. |
| `accessibilityState.selected` on tab bar | ✅ | |
| `accessibilityHint` | ❌ | None. |
| Touch target ≥ 44×44 | 🟡 | Most buttons OK; some chips may be smaller. |
| Color contrast | 🟡 | Not audited. FYNGO orange on white = OK; gray on white = verify. |
| Screen reader testing | ❌ | Not done. |
| Dynamic Type support | 🟡 | Pixel-based sizes; won't scale with system font size. |
| Reduce motion | ❌ | No respect for `prefers-reduced-motion`. |
| RTL | ❌ | Layouts assume LTR. |

---

## 11. Internationalization (i18n)

- **No `i18next` or `react-intl`.** Strings are hard-coded English.
- **Action:** Add `i18next` + `react-i18next` with English + Spanish at minimum. Refactor user-facing strings into a `locales/en.json` (and `es.json`).

---

## 12. Testing & CI

- **Unit tests:** `__tests__/CoffeeStreak.ui.test.tsx` only.
- **Component tests:** None.
- **E2E tests:** None.
- **CI:** No GitHub Actions / Bitrise config visible at the root.
- **Pre-commit hook:** None.
- **Type check:** `npx tsc --noEmit` (per audit doc) passes.

**Recommendation:** Set up:
1. GitHub Actions workflow: `pnpm install --frozen-lockfile && pnpm audit && pnpm tsc --noEmit && pnpm test && pnpm --filter find build`.
2. Detekt (mobile lint) or ESLint flat config.
3. Prettier.
4. Husky pre-commit hook running `lint` and `tsc`.

---

## 13. Critical and High findings — full list

The following Critical/High findings were surfaced by a deep read of both the mobile `services/` layer and the `service-backend` source. They are listed here in priority order. Each has a target fix, owner suggestion, and effort estimate.

### Critical

| # | Finding | Files | Impact | Fix |
|---|---------|-------|--------|-----|
| C-01 | **`.env` is committed to the repo with production secrets** (JWT secret, encryption key, Twilio, OpenRouter, Gemini, PayPal, SMTP, Google Maps, MongoDB URI with credentials). | `apps/find/.env` | Credential leak. Anyone with repo access can forge JWTs, access the DB, and use paid APIs. | **Rotate every secret in `.env` immediately.** Add `.env` to `.gitignore` (verify it's not ignored), purge from git history with `git filter-repo`, and inject secrets via the deployment environment. |
| C-02 | **`errorHandler` logs `headers.authorization` and full request body.** | `service-backend/src/middleware/src/errorHandler.ts` (~L13–30) | Bearer tokens leak into server logs. | Redact `Authorization` header; truncate body to a hash or strip sensitive keys. |
| C-03 | **`addSession` stores the full `user` object in the in-memory session**, and `authenticator` attaches `session.user` to `req.user`. | `service-backend/src/controller/src/session.ts` L132, `auth/src/sessionManager.ts`, `middleware/src/authenticator.ts` L167 | If any controller serializes `req.user` to logs, password hashes leak. | Never store the full user in the live session; store `userId` only and re-fetch on demand. |
| C-04 | **`isSessionValid` in `sessionValidator.ts` is a stub returning `true`.** | `service-backend/src/middleware/src/sessionValidator.ts` (8–10) | Dead code that, if enabled, would silently bypass session checks. | Either implement properly or delete the file and remove the export. |
| C-05 | **In-memory `Map<string, Session>` is the only source of truth for active sessions.** | `service-backend/src/auth/src/sessionManager.ts` (entire file) | Process restart logs out all users. No horizontal scaling. MongoDB `session` model is not used as the live store. | Move live session state to Redis or a shared MongoDB collection with a TTL index. |
| C-06 | **`AsyncStorage` stores unencrypted bearer tokens** on the mobile side. | `services/utils.ts` (L145), `services/apiConfig.ts` (L149) | Token readable on rooted/jailbroken device or from backups. | Migrate to `expo-secure-store` (Keychain/Keystore). |
| C-07 | **Auto-retry on `SESSION_CONFLICT` with `force=true`** in `sessionManager.ts` (different from the in-UI CustomAlert on the sign-in screen). | `services/sessionManager.ts` (L258–270) | The mobile client auto-escalates to "force login" if a 409 comes back, invalidating the other device's session without user confirmation. | Require explicit user confirmation. Show a `CustomAlert` with "Continue here" / "Cancel" before retrying with `force=true`. |
| C-08 | **Two divergent session storage layers** — `sessionManager.ts` writes to an in-memory `_memoryStorage` on native, while `services/utils.ts` writes to `AsyncStorage`. The two classes are wired together but persist via different paths. | `services/sessionManager.ts` (L14–56) | Confusing, easy to introduce bugs where one is updated and the other isn't. | Remove the dead in-memory path; keep only `AsyncStorage` (or migrate both to `expo-secure-store`). |
| C-09 | **`getCachedCurrentLocation` uses `\|\|` instead of `&&`** for lat/lng validation. | `services/location.ts` (L84) | If `lat` is valid but `lng` is `NaN`, the check passes. | Change to `if (typeof lat === "number" && typeof lng === "number" && !isNaN(lat) && !isNaN(lng))`. |
| C-10 | **Hardcoded Indore/Dewas GPS fallback in `search.ts`** (lat 22.7196, lng 75.8577). | `services/search.ts` (L187–189, 248–250) | A US user who denies location still gets Indian results. PII/usability bug. | Remove the fallback or use a config-driven default that the user can override. |
| C-11 | **`auth.getUserInfo()` is an unauthenticated dead route** that always returns `{ user: null }`. | `service-backend/src/controller/src/authenticate.ts` (L271–279) | Dead code that confuses readers and would leak if the controller is ever changed. | Remove or add authentication to it. |
| C-12 | **Google OAuth callback routes referenced but not registered** (`/auth/google/callback`, `/auth/google/signup/callback`). | `service-backend/src/controller/src/authenticate.ts` (L254–255, 262–265) | OAuth web flow is broken. Mobile OAuth works because it uses a different code path. | Register the routes or remove the references. |
| C-13 | **No request timeouts on most axios calls** — only `streak.scanReceipt` (120s) and `purchaseRewards.fromReceiptRewards` (180s) set timeouts. | All `services/*` except streak & purchaseRewards | A hung connection blocks the UI indefinitely. | Set a 15s default in `makeApi()`. Override per endpoint as needed. |
| C-14 | **`lodash.memoize` ignores query params for cache key** in `cache.ts`. | `services/cache.ts` | `cart.find({ categoryId: "A" })` and `cart.find({ categoryId: "B" })` return the same cached result. | Use `JSON.stringify(params)` as the cache key. |
| C-15 | **`passwordReset` lacks CAPTCHA / abuse prevention beyond rate limit.** | `service-backend/src/controller/src/passwordReset.ts` | An attacker can still pump SMS OTP to any phone number (SMS toll fraud). | Add hCaptcha or Turnstile to the forgot-password form. |

### High

| # | Finding | Files | Impact | Fix |
|---|---------|-------|--------|-----|
| H-01 | **No refresh token.** Sessions are 24h server-side with no refresh. | All auth flow | User is silently signed out after 24h. | Issue a longer-lived refresh token; silently refresh on 401; retry the original request once. |
| H-02 | **No CSRF protection on public POST endpoints** (`password-reset/*`, `users/send-verification-code`). | `passwordReset`, `emailVerification` | A malicious site could trigger OTP sends. | Add CSRF token (double-submit cookie or custom header). |
| H-03 | **`errorHandler` returns full stack trace in non-production** (`process.env.NODE_ENV !== 'production'` exposes stack). | `errorHandler.ts` (L156) | Stack traces leaked in current deploys (`.env` sets `NODE_ENV=development`). | Force stack only when `__DEV__` (mobile) or `NODE_ENV === 'development'` AND the request is from an internal source. |
| H-04 | **`processErrorHandlers` doesn't exit on uncaught.** | `processErrorHandlers.ts` (L12–24) | Process keeps running in a corrupt state. | Add `process.exit(1)` on uncaught. |
| H-05 | **`withCredentials: true` + CORS `origin: true` in dev** sends cookies to any origin. | `apiConfig.ts` (L201), `service-backend/src/index.ts` (L53–68) | Dev-only exposure. | Tighten CORS to a known list in dev too. |
| H-06 | **`express.json({ limit: "10mb" })`** is generous. | `service-backend/src/index.ts` (L77) | Large bodies could OOM. | Reduce to 1 MB (uploads go via multer). |
| H-07 | **No idempotency keys on financial endpoints** (`wallet/withdraw`, `purchases/from-receipt-rewards`, `coupons/:id/scratch`). | `wallet`, `purchaseRewards`, `coupon` controllers | A network retry could double-spend wallet balance or double-credit cashback. | Accept `Idempotency-Key` header; dedupe in a Redis-backed table. |
| H-08 | **Push notification deep-link navigation is unsanitized.** | `App.tsx` (L220–224) | A malicious or compromised push can navigate to any screen with arbitrary params. | Maintain a hard-coded allow-list of screen names; validate `params` shape per screen. |
| H-09 | **No retry on 5xx / 408 / 429.** | `apiConfig.ts` response interceptor | Transient backend issues surface as user-facing errors. | Add exponential backoff for idempotent calls (GET). Honor `Retry-After` for 429. |
| H-10 | **No AbortController on screen unmount.** | All hooks | Long-running requests continue after the user navigates away. | Pass `AbortController.signal` to axios; cancel in `useEffect` cleanup. |
| H-11 | **No input validation on client for OTP length, email format, phone format.** | `user.ts` verifyEmail, `auth.ts` | Client trusts user input. Server validates. | Add lightweight client validation. |
| H-12 | **No `process.on('unhandledRejection')`** at the app level. | `App.tsx` | Hermes will eventually log but won't prevent crashes. | Set both `unhandledRejection` and `uncaughtException` handlers. |
| H-13 | **`registerPushToken` swallows errors.** | `pushNotification.ts` (L79–83) | User thinks push is enabled but it isn't. | Surface a soft warning and offer a retry. |
| H-14 | **`HomeService` default mount `/home` differs from instance mount `home`; `Search` default `/suggestions` differs from instance `search`.** | `services/home.ts` (L5), `services/search.ts` (L104), `services/index.ts` (L78, 90) | Class default unused; misleading. | Remove the defaults, pass mount path via constructor only. |
| H-15 | **Event/Organization services defined but not exported from `services/index.ts`.** | `services/index.ts` | Dead code paths; backend has matching controllers (`companies`, `events`). | Wire them up or remove from backend. |

### Code-quality / minor

| # | Finding | Files | Fix |
|---|---------|-------|-----|
| L-01 | `couponService` and `locationService` use leading slash in mount path (`/coupons`, `/location`) — produces `api/v1//coupons/...`. | `services/coupon.ts` (L26), `services/location.ts` (L55) | Drop the leading slash. |
| L-02 | Mix of camelCase + PascalCase route names in `App.tsx` (`sign-in`, `verify-otp` vs `HelpCenter`, `TermsAndConditions`). | `App.tsx` (L305–360) | Normalize to one convention (kebab-case is the `shared-types` default). |
| L-03 | Dead commented-out code in `services/utils.ts` (~L226–462, ~200 lines). | `services/utils.ts` | Remove. |
| L-04 | `resolveImageUrl` has no scheme validation in prod — would load `http://` images. | `services/utils.ts` (L116–140) | Validate `https://` only in prod. |
| L-05 | `getExpoHost` accepts non-localhost IPs without validation. | `apiConfig.ts` (L60–79) | Validate against an allow-list or restrict to RFC1918 ranges. |
| L-06 | `sse.ts` uses `new EventSource(...)` which is not available in React Native. | `services/sse.ts` (L43) | Use `fetch` streaming for RN. |
| L-07 | `Notification.setNotificationHandler` is called at module load — side effect at import time. | `pushNotification.ts` (L7–15) | Move into an `initPushNotifications()` function called from `App.tsx`. |
| L-08 | `getApiErrorUserMessage` doesn't strip PII — server validation error containing email/phone is shown to the user. | `utils/apiErrorMessage.ts` | Mask common PII patterns. |
| L-09 | `apiBaseUrl` is exported but never imported (singletons bake it in). | `apiConfig.ts` (L138) | Remove the export. |
| L-10 | `lodash.memoize` cache key ignores params — see C-14. | `services/cache.ts` | JSON.stringify params. |

---

## 14. Appendices updated

- Appendix A now lists every `console.*` in `apps/find/`. Most are in `apiConfig.ts`, `sessionManager.ts`, `Auth/SignUp/index.tsx`, and `userService.ts`.
- Appendix B now lists every `EXPO_PUBLIC_*` env var: `EXPO_PUBLIC_GOOGLE_*_CLIENT_ID_FIND` and `EXPO_PUBLIC_API_BASE_URL(S)`. All are public values.
- Appendix C confirms there are no `dangerouslySetInnerHTML` / `eval` / `WebView` usages in `apps/find`.
- **New Appendix E — Secrets at risk:** lists every secret currently in `apps/find/.env` and the rotation command for each.

---

## 14. Appendices

### Appendix A — Inventory of every `console.*` in `apps/find/`

A `rg "console\\." apps/find -c` run shows the heaviest offenders are:

- `services/apiConfig.ts` — every request URL, method, response. **Redact in production.**
- `services/sessionManager.ts` — session reads/writes. **Redact token.**
- `services/user.ts` — endpoint paths and partial OTP (`otp.substring(0, 2) + '****'`) — OK.
- `screens/Auth/SignUp/index.tsx` — partial OTP in dev logs.
- `services/auth.ts` — minimal.
- `services/utils.ts` — multiple legacy paths.

**Recommendation:** Wrap every `console.log` in `if (__DEV__)`.

### Appendix B — Inventory of every `EXPO_PUBLIC_*` env var

- `EXPO_PUBLIC_GOOGLE_*_CLIENT_ID_FIND` — public OAuth client ID (safe to inline).
- `EXPO_PUBLIC_API_BASE_URL` — dev backend URL (safe).
- `EXPO_PUBLIC_API_BASE_URLS` — comma-separated dev URLs (safe).
- `EXPO_PUBLIC_USE_MOCK_STREAK` — feature flag for the dev Coffee Streak panel (safe).

None are secrets. The actual secrets (JWT_SECRET, MONGODB_URI, PayPal, etc.) are in `apps/find/.env` and prefixed without `EXPO_PUBLIC_` — but they are committed to the repo (see **Appendix E**).

### Appendix C — Inventory of every `dangerouslySetInnerHTML` / `eval` / `WebView`

- `dangerouslySetInnerHTML` — **None found** in `apps/find/`.
- `eval` / `Function(...)` — **None found**.
- `<WebView>` — **Not used**. The app uses only React Native `Text` and `Image`.

### Appendix D — Production readiness scorecard (target)

(See top of doc — table in §17.)

### Appendix E — Secrets currently in `apps/find/.env` (must be rotated)

Per the backend-audit, the following secrets are committed in `apps/find/.env` (or the service-backend equivalent) and must be rotated + moved to deployment-time env injection:

| Secret | Used by | Rotation command |
|--------|---------|------------------|
| `AUTH_JWT_SECRET` | JWT signing | `openssl rand -base64 64`; redeploy; old tokens invalidated. |
| `ENCRYPTION_KEY` | Field-level encryption | `openssl rand -hex 32`; re-encrypt stored data. |
| `MONGODB_URI` (with credentials) | DB connection | Rotate DB user password; update connection string. |
| `TWILIO_AUTH_TOKEN`, `TWILIO_ACCOUNT_SID` | SMS OTP | Rotate in Twilio console. |
| `OPENROUTER_API_KEY` | AI features | Regenerate in OpenRouter dashboard. |
| `GEMINI_API_KEY` | AI features | Regenerate in Google AI Studio. |
| `PAYPAL_CLIENT_ID`, `PAYPAL_SECRET` | Wallet payouts | Rotate in PayPal developer console; webhooks re-registered. |
| `SMTP_USER`, `SMTP_PASS` | Email | Rotate in provider (SendGrid/SES/Mailgun). |
| `GOOGLE_MAPS_API_KEY` | Places autocomplete | Restrict the key by app bundle + IP in Google Cloud Console. |

**Action plan:**
1. Add `apps/find/.env` to `.gitignore` (verify it's not already).
2. Purge from git history with `git filter-repo --invert-paths --path apps/find/.env`.
3. Move secrets to EAS Build environment variables + Render/Fly/Railway env.
4. Rotate every secret in the table above.
