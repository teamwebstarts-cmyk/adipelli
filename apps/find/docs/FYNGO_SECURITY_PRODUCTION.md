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

## 13. Concrete action plan (priority order)

| # | Action | Severity | Effort | Owner |
|---|--------|----------|--------|-------|
| 1 | Migrate token storage to `expo-secure-store` (S-07, M9) | High | 1 day | Mobile |
| 2 | Implement refresh token + retry on 401 (S-06) | High | 2 days | Mobile + Backend |
| 3 | Allow-list screens for push deep-link (S-24) | High | 0.5 day | Mobile |
| 4 | Add Sentry (S-25, S-22) | Medium | 1 day | Mobile |
| 5 | Strip `console.log` from production (S-20) | Medium | 0.5 day | Mobile |
| 6 | Add `react-query` for data fetching | Medium | 3 days | Mobile |
| 7 | Add idempotency keys on financial writes | Medium | 2 days | Backend + Mobile |
| 8 | Add `pnpm audit` to CI (S-10) | Medium | 0.5 day | DevOps |
| 9 | Add form validation (S-13) | Medium | 1 day | Mobile |
| 10 | Add privacy / location / push consent (S-16–S-18) | Medium | 1 day | Product + Mobile |
| 11 | Disable `AsyncStorage` backup in production (M9) | High | 0.25 day | Mobile |
| 12 | Add `useFlagSecure` to sensitive screens (S-25) | Low | 0.25 day | Mobile |
| 13 | Add `i18next` + English + Spanish | Medium | 2 days | Mobile |
| 14 | Migrate remaining 11 legacy-green screens (UI parity) | Medium | 5 days | Mobile |
| 15 | Add CI guard for legacy green color literals | Low | 0.25 day | DevOps |

---

## 14. Appendix A — Inventory of every `console.*` in `apps/find/`

(Filled in by audit. Representative sample — full list would need a `rg "console\\." apps/find -c` run. The significant offenders are in `apiConfig.ts`, `sessionManager.ts`, `Auth/SignUp/index.tsx`, `userService.ts`. Recommendation: wrap all with `if (__DEV__)`.)

---

## 15. Appendix B — Inventory of every `EXPO_PUBLIC_*` env var

(Filled in by audit. Per the migration doc: `EXPO_PUBLIC_GOOGLE_*_CLIENT_ID_FIND` and `EXPO_PUBLIC_API_BASE_URL` / `EXPO_PUBLIC_API_BASE_URLS`. None of these are secrets; they are public OAuth client IDs and dev URLs. Safe to inline.)

---

## 16. Appendix C — Inventory of every `dangerouslySetInnerHTML` / `eval` / `WebView`

(Audited — none found in `apps/find`. The app uses only React Native `Text` for content display. No `WebView` component is used.)

---

## 17. Appendix D — Production readiness scorecard (target)

| Category | Current | Target |
|----------|:-------:|:------:|
| Auth + session | 70% | 95% |
| Token storage | 40% | 100% |
| Secret management | 90% | 100% |
| PII / privacy | 60% | 90% |
| Error handling | 85% | 95% |
| Crash reporting | 0% | 100% |
| Analytics | 0% | 80% |
| Performance | 50% | 80% |
| Accessibility | 50% | 90% |
| i18n | 0% | 80% |
| Offline | 20% | 60% |
| Test coverage | 10% | 60% |
| CI/CD | 20% | 90% |
| UI parity (FYNGO) | 60% | 100% |
