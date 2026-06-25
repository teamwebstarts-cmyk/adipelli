# Find App — Authentication & Session Flow (Reference)

**Last updated:** 2026-06-23 (fixes applied)

> **Status (2026-06-23):** Force login production fix, `/auth` orphan session removed, SignUp 409 handling, sign-in location prompt removed, Bhopal/default fallback removed, permission-once guard, hydration race guard, Home location modal immediate.

> **Companion docs:** [`FYNGO_SECURITY_PRODUCTION.md`](FYNGO_SECURITY_PRODUCTION.md) §2, [`FYNGO_BACKEND_INTEGRATION.md`](FYNGO_BACKEND_INTEGRATION.md), [`FIND_COINS_FLOW.md`](FIND_COINS_FLOW.md), [`FIND_LOCATION_FLOW.md`](FIND_LOCATION_FLOW.md)

---

## Quick answers (Hindi)

| Sawal | Jawab |
|-------|-------|
| User kitni der app mein reh sakta hai? | **Access token ~12 ghante** (JWT). **Server session ~24 ghante** (`lastSeenAt` se). Refresh token **nahi hai** — expire hone par dubara login. |
| Auto logout kab hota hai? | (1) JWT expire (~12h), (2) koi API **401** de → local session clear + sign-in, (3) user Log Out kare, (4) server session delete. Phone par **background timer nahi** hai. |
| Login kitni baar try kar sakte hain? | **5 failed auth requests / IP / 15 min** (`authLimiter`). Successful login count nahi hota. Email/password par **per-account lockout nahi**. |
| Ek account par kitne sessions? | **Ek active session** policy — doosra device/login par **409 SESSION_CONFLICT**. Force login sab clear karta hai. |
| App band / kill karne par? | **Logout nahi hota** jab tak user Log Out na kare. Token `AsyncStorage` mein rehta hai. Server session 24h tak reh sakta hai. |

---

## Quick answers (English)

| Question | Answer |
|----------|--------|
| How long can a user stay logged in? | **12h access JWT** + **24h server session**. No silent refresh. |
| When does auto-logout happen? | JWT expiry, any **401** on protected API, explicit logout, or server session removal. |
| Login attempt limits? | **5 failed auth / IP / 15 min**; OTP and password-reset have separate limits. |
| Sessions per account? | **One active session**; conflict returns **409**; force login clears all. |
| App kill / background? | **Not logout** unless user taps Log Out. |

---

## End-to-end flow diagram

```mermaid
sequenceDiagram
  participant User
  participant SignIn
  participant AuthAPI as POST_auth
  participant SessionAPI as POST_session
  participant Storage as AsyncStorage
  participant App as App.tsx
  participant API as Protected_APIs

  User->>SignIn: email + password
  SignIn->>AuthAPI: authenticate local
  Note over AuthAPI: Creates orphan in-memory session A
  AuthAPI-->>SignIn: authToken + user
  SignIn->>SessionAPI: session.start authToken force?
  Note over SessionAPI: Creates real session B returns accessToken
  SessionAPI-->>SignIn: accessToken + user
  SignIn->>Storage: authInfo token user
  SignIn->>App: reset AgeVerification or AppTabs

  App->>Storage: read authInfo on cold start
  App->>API: GET users id validate
  alt valid user
    App->>User: AppTabs or AgeVerification
  else 401 or missing
    App->>User: sign-in
  end

  API-->>App: 401 on expired token
  App->>Storage: clear authInfo
  App->>User: sign-in
```

---

## Step-by-step flows

### A. Sign In (returning user)

1. `screens/Auth/SignIn/index.tsx` → `authService.authenticate(AuthType.local, { username, password })`
2. Backend `service-backend/.../authenticate.ts` validates password → **`addSession()` creates session A (in-memory only)** → returns `authToken`
3. Client `session.start(authToken, force?)` → POST `session.ts` login:
   - Verifies token → checks Mongo + in-memory for **existing sessions**
   - If conflict and `force=false` → **409 SESSION_CONFLICT**
   - Else creates **session B** → returns **accessToken** (12h JWT) + user
4. Stored: `AsyncStorage.authInfo = { token: accessToken, user }`
5. Route: `onboardingCompleted` → **AppTabs**; else → **AgeVerification**

### B. Sign Up (new user)

1. `SignUp/index.tsx` → `userService.add()` → auto `authenticate` → `session.start()` → **AgeVerification** (after ~1s delay)
2. No 409 force-login handler on sign-up path — first login usually has no conflict

### C. Google Sign In / Sign Up

Same two-step `/auth` → `/session`; Find passes `clientApp: 'find'`. Local-email accounts get **409 LINK_REQUIRED** (must password-login first).

### D. Cold start (app reopen)

`App.tsx` (auth check effect):

- Read local `token` + `user`
- `session.hasActiveSession()` → GET `/users/:id` with bearer token (4s timeout)
- **401/403** → clear storage → sign-in
- **Network/503** → **keeps local session** (optimistic) — user may see app then get kicked on first API call
- **12s boot timeout** → conservative logged-out route

### E. Logout

`Profile/index.tsx` → `session.end()` → DELETE `/session` (clears **all** user sessions server-side) + removes `authInfo` + `triggerInvalidation()` → App resets to sign-in

### F. After login — effect on whole app

- `authInfo` attached to every API via `apiConfig.ts` `Authorization: Bearer`
- Home feed, deals, wallet, rewards, profile use authed APIs
- Push token registered on login (`pushNotification.ts`)
- React Query cache keyed on user id
- 401 anywhere (except suppressed paths) → global logout

---

## Token & session timing

| Layer | Duration | Config / code |
|-------|----------|---------------|
| Intermediate `authToken` (between `/auth` and `/session`) | **12h** in practice | `accessTokenizer` in `authenticate.ts` — **not** the 2m `authTokenizer` in `packages/config/settings.json` |
| `accessToken` (stored in app) | **12h** | `authentication.accessToken.jwtOptions.expiresIn` |
| Server session (in-memory + Mongo) | **24h** | `SESSION_TTL_MS` in `service-backend/.../auth/src/sessionManager.ts` |
| Client session check cache | **2s** | `SESSION_CHECK_CACHE_MS` in `services/sessionManager.ts` |
| Boot auth timeout | **12s** | `App.tsx` |

**No refresh token** — see `FYNGO_SECURITY_PRODUCTION.md` S-06.

---

## Reported bug: “Session active but can’t login”

**Symptom:** App back / kill → feels logged out → login again → **SESSION_CONFLICT** → **Force Login doesn’t work** in production.

### Bug 1 — Force login broken in production (P0)

In `SignIn/index.tsx`, `completeLogin` only passes `force: true` in `__DEV__`:

```typescript
if (__DEV__) {
  await session.start(authToken, true);
} else {
  await session.start(authToken);  // force=false in production
}
```

409 handler calls `completeLogin` without force — user taps “Yes, Force Login” → same 409 again.

**Fix:** `session.start(authToken, true)` when user confirms force login.

### Bug 2 — Orphan server sessions (P1)

`/auth` creates **session A** before client calls `/session` for **session B**. App kill mid-flow or Mongo session from prior login → next login hits **409**. Backend only auto-clears **3-second** recent in-memory orphans; **Mongo sessions survive up to 24h**.

**Fix options:** Stop `addSession()` in `/auth`; use short-lived `authTokenizer` only; or default force on same-device re-login.

### Bug 3 — Local vs server desync (P2)

`hasActiveSession()` validates by **GET user profile**, not session registry. Local `authInfo` cleared by 401 while server session remains → sign-in screen but server says “already logged in.”

### Bug 4 — Optimistic boot on network errors (P2)

Transient failure during boot validation returns `true` (`sessionManager.ts`) → brief AppTabs then 401 cascade.

---

## Recommended fixes (not yet implemented)

| Priority | Fix | Files |
|----------|-----|-------|
| P0 | Force login passes `force: true` in production | `SignIn/index.tsx`, Google 409 if added |
| P1 | Remove `addSession()` from `/auth`; use `authTokenizer` only | `authenticate.ts` |
| P1 | SignUp: handle 409 + force same as SignIn | `SignUp/index.tsx` |
| P2 | `hasActiveSession`: don’t treat user GET as session proof | `sessionManager.ts` |
| P2 | Product copy: killing app ≠ logout | UX copy |

---

## Open / closed checklist

| Item | Status |
|------|--------|
| 401 → auto logout | Closed (works) |
| Logout clears all server sessions | Closed |
| Logout fires `triggerInvalidation()` | Closed (in `session.end()`) |
| Refresh token / silent renew | **Open / missing** |
| Secure token storage (`expo-secure-store`) | **Open** |
| Force login in production | **Fixed** |
| Orphan `/auth` sessions | **Fixed** |
| SignUp / Google 409 force handler | **Fixed** |
| Single-device session policy | By design (409) |
| Per-account login lockout | **Open** (IP-only rate limit) |

---

## Key files

| Area | Path |
|------|------|
| Client session | `apps/find/services/sessionManager.ts` |
| Sign in | `apps/find/screens/Auth/SignIn/index.tsx` |
| Sign up | `apps/find/screens/Auth/SignUp/index.tsx` |
| Boot routing | `apps/find/App.tsx` |
| 401 interceptor | `apps/find/services/apiConfig.ts` |
| Backend login | `service-backend/.../controller/src/session.ts` |
| Backend auth | `service-backend/.../controller/src/authenticate.ts` |
| Session store | `service-backend/.../auth/src/sessionManager.ts` |
| Rate limits | `service-backend/.../middleware/src/rateLimiter.ts` |
| JWT config | `packages/config/settings.json` |
