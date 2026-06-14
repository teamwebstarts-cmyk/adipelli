# Google Authentication — Implementation Plan (Find app)

> Status: **DRAFT — awaiting human review.** No code in this document has been written or installed. This is a research-only plan.
> Audience: a senior reviewer who will approve the approach before any engineer touches the repo.
> Date: 2026-06-14.
> Scope: the `apps/find` Expo mobile app (the "Finder" app) in the Adipelli monorepo at `C:/Users/lenovo/source/repos/adipelli`.

---

## 1. Executive Summary

The Find app's existing auth stack — **email + password** with **email OTP verification**, plus a **Google Sign-In** button — is already partially wired end-to-end (frontend button → `authService.authenticate('google', ...)` → backend `POST /auth` with `authType: 'google'` → server verifies the Google ID token with `google-auth-library` → issues the same JWT-shaped `authToken` the email flow returns). However, the frontend Google flow is built on `expo-auth-session` (browser-redirect OAuth), which **Expo's own 2026 guide no longer recommends** for Google — they now point developers to `@react-native-google-signin/google-signin` because `expo-auth-session` has known `redirect_uri_mismatch` issues and is no longer being maintained for Google.

This plan therefore proposes a **migration from `expo-auth-session` to `@react-native-google-signin/google-signin`**, plus a small set of UX hardening items on top of the working backend. The backend is essentially done; the deliverable is largely frontend. The plan also adds an **explicit account-linking screen** because the backend already returns `409 LINK_REQUIRED` when a Google ID token's email matches an existing local-account user, but the UI only shows a toast — it does not let the user actually link the account.

Expected scope: ~3–5 person-days of frontend, ~0.5 person-day of backend polish (mostly logging/rate-limiting), 0.5 person-day for EAS / Google Cloud Console / store submission. Risks are concentrated in (a) the SHA-1 / Play App Signing round-trip for Android and (b) the App Review / Data Safety form for the Play Store. Apple Sign-In is out of scope for this plan (the user prompt did not request it) and is called out in the open-questions section.

---

## 2. Current State Analysis

### 2.1 Project overview

- **Repo**: Adipelli monorepo, `pnpm` workspaces (`pnpm-workspace.yaml` includes `apps/*` and `packages/*`), Turbo-orchestrated (`turbo.json`).
- **Apps**: `apps/find` (Expo mobile, customer-facing), `apps/cart-sync` (Expo mobile, store-owner), `apps/service-backend` (Express + MongoDB), `apps/web-admin`, `apps/web-warehouse`, `apps/web-manufacturer` (Vite + React), `apps/fingo-ui` (Figma-driven UI package), `apps/mobile-auth` (legacy stubs per README), `apps/mobile-customer` and `apps/mobile-owner` (placeholders).
- **Shared packages**: `packages/shared-types` (TypeScript models), `packages/config` (env / theme helpers).
- **Find app specifics** (from `apps/find/package.json` and `apps/find/app.json`):
  - Expo SDK `~54.0.34`, React Native `0.81.5`, React `19.1.0`.
  - TypeScript `~5.9.2`, Jest `29.7` with `jest-expo` and `@testing-library/react-native`.
  - Navigation: `@react-navigation/native` v7 + `native-stack` v7 + `bottom-tabs` v7.
  - Auth deps **already present**: `expo-auth-session ^7.0.11`, `expo-web-browser ^15.0.11`, `axios ^1.6.7`, `@react-native-async-storage/async-storage ^2.2.0`.
  - App IDs:
    - iOS bundle: `com.anonymous.find` (`apps/find/app.json`).
    - Android package: `com.anonymous.find` (`apps/find/app.json`).
    - Expo scheme: `find` (`apps/find/app.json` → `scheme`).
    - EAS project: `1dea6927-f65f-4227-8bc5-6faad7fdf303`.
  - The `name` field is `Find` (display name) and `slug` is `find`.

> ⚠ Note: the user prompt described the existing auth as "phone OTP". The Find app's primary auth is actually **email + password + email OTP verification**. Phone-OTP endpoints do exist on the backend (see `apps/service-backend/src/controller/src/emailVerification.ts` and `helper/sendSms.ts`) and are wired into the user service (`apps/find/services/user.ts` — `sendPhoneVerificationCode`, `verifyPhone`), but there is no phone-OTP sign-in screen in the Find app today. The SignIn / SignUp / ForgotPassword screens all use **email** exclusively. This plan focuses on Google and does not propose any changes to the phone-OTP paths.

### 2.2 Existing auth flow (text diagram)

```
[Cold launch] App.tsx → checkAuthAndOnboarding()
  ├─ if localSession valid (user._id + token)  → initialRoute = "AppTabs" (or "AgeVerification" if !onboardingCompleted)
  └─ if no session                              → Onboarding → sign-in / sign-up

[Sign-in]
  SignIn/index.tsx → handleSubmit()
    authService.authenticate(AuthType.local, { username, password })
      POST {API_BASE}/auth  body: { authType: 'local', username, password }
    ← { authToken, user }
    completeLogin(token, user) → session.start(token) → persist in AsyncStorage
    → navigation.reset("permissions-intro" | "AppTabs")

[Sign-up]
  SignUp/index.tsx → handleSignUpInitiate() → step = 'otp'
    userService.sendVerificationCode(email)   POST {API_BASE}/users/send-verification-code
    user fills 4-digit code → handleVerifyAndRegister()
    userService.verifyEmail(email, otp)        POST {API_BASE}/users/verify-email
    userService.add({...})                    POST {API_BASE}/users
    authService.authenticate('local', ...)    POST {API_BASE}/auth
    → AppTabs

[Forgot password]
  ForgotPassword → userService.sendForgotPasswordCode(email|phone) → VerifyOtp → resetPassword → PasswordResetSuccess

[Google — already present, this is what we are migrating]
  SignIn/index.tsx → handleGoogleSignIn()
    authenticateWithGoogle()                                // utils/googleAuth.ts — see below
      AuthSession.AuthRequest → promptAsync(useProxy: isExpoGo) → Google consent → /token
      → Google userinfo API → { idToken, email, name, picture, ... }
    authService.authenticate(AuthType.google, { idToken, clientApp: 'find' })
      POST {API_BASE}/auth  body: { authType: 'google', idToken, clientApp: 'find' }
    ← { authToken, user } | 409 { code: 'LINK_REQUIRED' }
    completeLogin(token, user) → AppTabs
```

### 2.3 Existing `services/auth.ts` API

`apps/find/services/auth.ts` (14 lines) is intentionally thin and route-agnostic:

```apps/find/services/auth.ts:1-14
import { apiWithAuth, apiWithoutAuth } from "./utils";
import { AuthType, IUser } from "@adipeli/shared-types/src/user";

export class Auth {
  constructor(private readonly mountPath: string) {}

  async authenticate(authType: AuthType, credentials: { [key: string]: any }): Promise<{ authToken: string; user: IUser }> {
    return await apiWithoutAuth.post(`${this.mountPath}`, { authType, ...credentials });
  }

  async getUserInfo() {
    return await apiWithAuth.get(`${this.mountPath}`);
  }
}
```

| Function | Mount path | HTTP | Used by | Notes |
| --- | --- | --- | --- | --- |
| `authenticate(authType, credentials)` | `auth` (from `services/index.ts`) | `POST /auth` | `SignIn`, `SignUp`, `index.tsx` (legacy) | Single endpoint for all `AuthType` values. Body is `{ authType, ...credentials }`. |
| `getUserInfo()` | `auth` | `GET /auth` | (not currently called in the auth screens we surveyed) | Currently un-auth-gated on the server (see backend `apps/service-backend/src/controller/src/authenticate.ts:270-279`). |

The mount path is `auth` (from `services/index.ts:53`), so the base URL is `${API_BASE}/auth`. The `authType` discriminator is the `AuthType` enum from `packages/shared-types/src/user.ts`:

```packages/shared-types/src/user.ts:11-15
export enum AuthType {
  local = 'local',
  google = 'google',
}
```

So the `authenticate` call is a single endpoint with a switch on `authType` server-side. We are **not** adding a new endpoint; we are replacing the *frontend* library that produces the `idToken`, and reusing the existing `authType: 'google'` branch on the backend.

### 2.4 Token storage and session management

- The session helper is `apps/find/services/sessionManager.ts`. It exports a singleton `session` with `start(token, force?)`, `end()`, `getUser()`, `getToken()`, `hasActiveSession()`, `onInvalidation()`, `refreshUser()`.
- The token is persisted to `@react-native-async-storage/async-storage` under the key `authInfo` (`apps/find/services/sessionManager.ts:7`), as `JSON.stringify({ token, user })`.
- `session.start()` calls `sessionService.add(authToken, force)` → `POST /session` with `{ authToken, force }`, and overwrites the stored `authInfo` with the server's confirmed `{ token, user }`. It retries automatically on `409 SESSION_CONFLICT` with `force=true`.
- `session.hasActiveSession()` validates by calling `userService.get(user._id)` (a `GET /users/:id`) with a 4-second timeout; on `401/403` it clears the session, on network / cold-start errors it keeps the local session.
- 401s from any `apiWithAuth` call are caught by the response interceptor in `services/apiConfig.ts` and they auto-clear the local session + trigger `onInvalidation` callbacks → App.tsx resets the stack to `sign-in` (`apps/find/App.tsx:271-285`).
- Note that there is **no refresh-token flow**: tokens are opaque JWTs that the backend re-issues on `POST /session`. The interceptor simply re-prompts login on 401.

### 2.5 Navigation / gate logic

Root is `apps/find/App.tsx`. There is no auth context provider; the gate is in the `useEffect` at `App.tsx:126-209`:

1. `AsyncStorage.getItem("hasSeenOnboarding")` — first-run vs. returning.
2. `session.getUser() / getToken()` then `session.hasActiveSession(false)` (with a 2-second cache).
3. If `hasActiveSession`:
   - `pushNotificationService.registerPushToken(user._id)`.
   - `user.onboardingCompleted` ? `AppTabs` : `AgeVerification`.
4. Else:
   - Expo Go → `Onboarding`; otherwise `hasSeen === "true"` ? `sign-in` : `Onboarding`.
5. A 12-second `setTimeout` safety net forces `Onboarding` if backend cold-start blocks the validation.

A session-invalidation listener at `App.tsx:271-285` calls `navigationRef.current.reset({ index: 0, routes: [{ name: "sign-in" }] })` whenever the API interceptor clears the session.

Stack declarations (selected) — see `App.tsx:316-322`:

```apps/find/App.tsx:316-322
<Stack.Screen name="Onboarding" component={Onboarding} />
<Stack.Screen name="sign-in" component={SignIn} />
<Stack.Screen name="sign-up" component={SignUp} />
<Stack.Screen name="forget-password" component={ForgotScreen} />
<Stack.Screen name="verify-otp" component={VerifyOtp} />
<Stack.Screen name="create-new-password" component={CreateNewPassword} />
<Stack.Screen name="password-changed-success" component={PasswordResetSuccess} />
```

The two active auth screens are the directory-versioned `screens/Auth/SignIn/index.tsx` (13.7 KB) and `screens/Auth/SignUp/index.tsx` (21 KB). The legacy single-file `screens/Auth/index.tsx` (36 KB) still exists and is reachable from the Figma demo navigation dots at the bottom of that file, but it is not wired into `App.tsx` for any flow. We will not modify the legacy file.

### 2.6 Backend integration points (today)

| # | Method | Path | Body | Response | Used by |
| --- | --- | --- | --- | --- | --- |
| 1 | `POST` | `/auth` | `{ authType: 'google', idToken, clientApp: 'find' }` | `{ authToken, user }` or `409 { code: 'LINK_REQUIRED', email, userId }` | `SignIn.handleGoogleSignIn`, `SignUp.handleGoogleSignUp` |
| 2 | `POST` | `/auth` | `{ authType: 'local', username, password }` | `{ authToken, user }` or `401` | SignIn / SignUp auto-login |
| 3 | `POST` | `/users` | `{ userDetails, referralCode? }` | `{ user, referral? }` | SignUp registration |
| 4 | `POST` | `/users/send-verification-code` | `{ email }` | `{ message, email, expiresIn }` | SignUp (email OTP) |
| 5 | `POST` | `/users/verify-email` | `{ email, otp }` | `{ message, email, verified }` | SignUp (email OTP) |
| 6 | `POST` | `/session` | `{ authToken, force }` | `{ token, user }` | `session.start()` |
| 7 | `DELETE` | `/session` | — | `204` | `session.end()` |
| 8 | `POST` | `/users/me/link/google` | `{ idToken }` | `{ message, userId, email }` | (not yet called from the Find app; intended for the link-account UX) |
| 9 | `GET` | `/users/:id` | — | `IUser` | `session.hasActiveSession()` |

#### `POST /auth` Google branch (server-side, already implemented)

`apps/service-backend/src/controller/src/authenticate.ts:118-243` already:

1. Reads `idToken` and `clientApp` (`req.body.clientApp` or `X-Client-App` header). Accepts `find` or `cart-sync`.
2. Computes the list of accepted Google audiences from env vars (`GOOGLE_WEB_CLIENT_ID`, `GOOGLE_CLIENT_ID`, `GOOGLE_ANDROID_CLIENT_ID`, `GOOGLE_IOS_CLIENT_ID`, `GOOGLE_ANDROID_CLIENT_ID_FIND`, `GOOGLE_IOS_CLIENT_ID_FIND`, `GOOGLE_ANDROID_CLIENT_ID_CARTSYNC`, `GOOGLE_IOS_CLIENT_ID_CARTSYNC`, and the `GOOGLE_ALLOWED_AUDIENCES` CSV).
3. Calls `OAuth2Client.verifyIdToken({ idToken, audience })` from `google-auth-library` (note `audience` is passed as an array or single value).
4. Asserts `payload.sub`, `payload.email`, `payload.email_verified === true`, and `payload.iss` is `accounts.google.com` or `https://accounts.google.com`.
5. Looks up the user by `googleSubject`, `gmailRefreshToken`, or `auth.googleId` (any of the three). If none, looks up by `email`:
   - If the email user is `authType: 'local'`, returns `409 { code: 'LINK_REQUIRED', email, userId }`. **This is the path the Find app does not yet expose a UI for.**
   - Otherwise treats it as the same user.
6. If still no user, creates a new one with `authType: 'google'`, `googleSubject: sub`, `gmailRefreshToken: sub`, `role: clientApp === 'find' ? CUSTOMER : OWNER`.
7. Enforces app-level role safety (`find` ⇒ must be `CUSTOMER`; `cart-sync` ⇒ must NOT be `CUSTOMER`).
8. Calls `addSession(req, user._id, ...)` and `accessTokenizer.generate({ sessionId, userId, authType })` and returns `{ authToken, user }`.

The `addGoogleStrategy` Passport strategy in `apps/service-backend/src/auth/src/config.ts:41-85` is **legacy and unused for the ID-token flow** (it sets up `passport-google-oauth20` with a callback URL `/auth/google/callback` and is not called from the new ID-token branch). We can leave it in place for backward compatibility, or remove it; that is an open question (see §12).

The `/users/me/link/google` endpoint exists (`apps/service-backend/src/controller/src/user.ts:44-120` and route registration at `user.ts:959`). It re-uses the same `google-auth-library` verification + audience list, prevents double-linking, refuses to link a Google subject that already belongs to a different user, and requires the Google email to match the account email. The Find app does not yet call this endpoint.

---

## 3. Target State

### 3.1 Goals & Non-Goals

**Goals**
1. Replace `expo-auth-session` Google flow with `@react-native-google-signin/google-signin` so the Find app uses the **native** iOS / Android sign-in experience (no browser redirect, no `redirect_uri_mismatch` failures).
2. Keep the backend `POST /auth` Google branch unchanged (it already works).
3. Add a real **account-link** screen so the `409 LINK_REQUIRED` response is actionable — the user can sign in with their password, then call `POST /users/me/link/google` to attach Google as a second auth method.
4. Add a `firstName` / display-name fix so the Google user lands in onboarding with a sensible name.
5. Make the existing Google button work on real devices and EAS builds (not only in Expo Go).

**Non-Goals (out of scope for this plan)**
- Apple Sign-In (separate work stream).
- Phone-OTP sign-in (the backend already has it; the Find app simply does not expose a phone screen).
- Backend changes beyond a small observability/rate-limit polish.
- A web / `cart-sync` implementation (this plan only changes the Find app; the cart-sync screen is a copy-and-adapt exercise that the reviewer can do once the Find app lands).

### 3.2 User flow (text diagram, target state)

```
[Sign-in screen]                    [Sign-up screen]
   │ tap "Continue with Google"       │ tap "Continue with Google"
   ▼                                  ▼
[GoogleSignin.signIn() — native sheet on iOS/Android, browser fallback not used]
   │ returns { idToken, user: { email, name, photo, id, ... } }
   ▼
authService.authenticate('google', { idToken, clientApp: 'find' })
   │
   ├─ 200 { authToken, user } ──► session.start() ──► AppTabs / AgeVerification
   │
   ├─ 409 { code: 'LINK_REQUIRED', email, userId }
   │     │
   │     ▼
   │   [Link Account modal]
   │     "An account already exists for <email>. Sign in with your
   │      password to link Google to it."
   │     [ Sign in with password ] → falls back to the email/password
   │                                 form with email pre-filled
   │                                 and a `linking: true` flag
   │     [ Use a different account ] → re-prompt Google with hint=email
   │     [ Cancel ]                → close modal
   │
   ├─ 401 / 403  → toast "Sign-in failed"
   ├─ 5xx        → toast "Server error, try again"
   └─ user cancellation → silent (no toast)
```

### 3.3 Account-linking rules

The backend already enforces the rules below; we are codifying them in the UI:

| Pre-condition | Backend behaviour | UI behaviour |
| --- | --- | --- |
| Google email matches an existing `authType: 'google'` user | Sign them in. | Normal flow. |
| Google email matches an existing `authType: 'local'` user | `409 LINK_REQUIRED`. | Show the Link Account modal (§3.2). |
| Google `sub` matches an existing user with a different email | The current code looks up by `sub` *first* and signs that user in — there is no `sub` collision check. | Backend behaviour is "sub wins"; UI does nothing special. (Open question: do we tighten this? See §12.) |
| Brand-new Google account | Creates `authType: 'google'` with `role: 'customer'`. | Normal flow → `AgeVerification` (onboarding not yet completed). |
| User denies the `email` scope in the Google sheet | Backend rejects with `400` "Google email is not verified". | Toast: "Google sign-in needs your email. Please allow and try again." |
| Network failure on `authService.authenticate` | Network error from axios. | Toast: existing network-error message from `apiConfig.ts`; do not clear the local session. |

### 3.4 New / modified screens

- **No new screen** in the stack — we add a `<LinkAccountModal />` as a local modal inside `SignIn/index.tsx` and `SignUp/index.tsx`, presented with the existing `CustomAlert` component pattern (already used for `SESSION_CONFLICT` in `SignIn/index.tsx:170-189`).
- **`SignIn/index.tsx`** — replace the call to `authenticateWithGoogle()` with a new `signInWithGoogleNative()` helper. No layout changes.
- **`SignUp/index.tsx`** — wire the existing `handleGoogleSignUp` (already implemented) to the new native helper. No layout changes.
- **`Profile/index.tsx`** — add a "Linked accounts" row that shows whether Google is linked, and lets the user link / unlink. (Optional, gated behind a feature flag; see §11.)
- **`authFigmaUi.tsx`** — `GoogleCta` is already a Figma-spec button. No change.

### 3.5 Backend contract (target state — *mostly unchanged*)

| Endpoint | Request | Response | Status |
| --- | --- | --- | --- |
| `POST /auth` (Google branch) | `{ authType: 'google', idToken, clientApp: 'find' }` | `200 { authToken, user }` / `400` / `401` / `409 { code: 'LINK_REQUIRED', email, userId }` | **Already shipped; no change.** |
| `POST /users/me/link/google` | `{ idToken }` (auth required) | `200 { message, userId, email }` / `400` / `401` / `409` (subject already linked elsewhere) | **Already shipped; new client call from the link modal.** |

The frontend will pass `idToken` only — never `accessToken` — because the backend verifier is the Google **ID token** (`payload.sub`, `email_verified`, `iss`). This is what the current implementation already does and must continue doing.

---

## 4. Library / SDK Selection

### Options considered

| Library | Maintenance status (mid-2026) | UX | Works in Expo Go? | Native modules? | ID token output? | Recommendation for this app |
| --- | --- | --- | --- | --- | --- | --- |
| **`@react-native-google-signin/google-signin`** | Actively maintained (free legacy + paid Universal). 1M+ weekly downloads. | **Native** iOS sheet + Android Credential Manager. No browser redirect. | **No** — requires dev client. | Yes. | Yes (`signIn.idToken`). | ✅ **Use this.** |
| `expo-auth-session` (current implementation) | **No longer recommended for Google** per Expo's own 2026 guide. Known `redirect_uri_mismatch` and `auth.expo.io` issues. | Browser redirect. | Yes (via `auth.expo.io` proxy) — but unstable. | No. | Yes (manual `https://oauth2.googleapis.com/token` exchange). | ❌ Migrate away. |
| `expo-google-sign-in` | **Deprecated** since Expo SDK 38, no longer maintained. | Native. | No. | Yes. | Yes. | ❌ Do not use. |
| `react-native-app-auth` | Maintained but lower-level; not the Expo recommendation. | Browser in-app tab. | Yes. | Yes. | No (access token only by default). | ❌ Not aligned with Expo guidance. |

### Final choice

**`@react-native-google-signin/google-signin`** (the free / legacy version is sufficient for our needs; Universal Sign-In is paid and not required for the basic Google Sign-In we are using).

**Reasoning specific to this app:**

1. Expo SDK 53+ explicitly removed reliable browser-based Google OAuth support. An Expo maintainer is on record (Expo issue #38666) that they no longer maintain any library for browser-based Google auth. The official guide redirects users to `@react-native-google-signin/google-signin`.
2. The current `utils/googleAuth.ts` already implements the entire browser flow manually (PKCE, code exchange, userinfo fetch), and that manual flow is exactly the one that breaks because `auth.expo.io` is no longer reliable. The fix is to drop the manual OAuth dance and use the native SDK.
3. The backend already verifies Google **ID tokens** and the new SDK returns ID tokens natively. The backend contract does not change.
4. The native SDK requires an EAS dev client / preview / production build. The Find app already uses `expo-dev-client` (`apps/find/package.json:32`), so the workflow is in place.

**Risk to call out**: the free / public version of `@react-native-google-signin/google-signin` is built on the *legacy* Android Google Sign-In SDK, which Google has signalled it may deprecate. For our purposes (sign-in only, not the Universal APIs) this is acceptable in 2026. If/when we need Universal Sign-In (Credential Manager + Sign In With Google for Web), we will revisit pricing.

---

## 5. Frontend Implementation Plan

> The reviewer should read §5 as a *checklist* for the implementer, not as the final code. No diffs are included.

### 5.1 Dependencies to add

| Package | Where | Purpose | Version pinning |
| --- | --- | --- | --- |
| `@react-native-google-signin/google-signin` | `apps/find/package.json` (dependencies) | Native Google sign-in | "verify latest at install time" — current latest is compatible with Expo SDK 54. See https://www.npmjs.com/package/@react-native-google-signin/google-signin. |

**No removals required.** We can leave `expo-auth-session` and `expo-web-browser` in the lockfile — they are still used by other code paths (e.g. `expo-web-browser` is invoked from `utils/googleAuth.ts` via `WebBrowser.maybeCompleteAuthSession()`). Once `utils/googleAuth.ts` is deleted in this work, run `pnpm install` to allow pruning.

### 5.2 `app.json` plugin additions

Add the following to `apps/find/app.json` inside the existing `plugins` array:

```apps/find/app.json:15-45 (illustrative — appended)
plugins: [
  /* …existing plugins… */
  [
    "@react-native-google-signin/google-signin",
    {
      "iosUrlScheme": "<REVERSED_CLIENT_ID from GoogleService-Info.plist>"
    }
  ]
]
```

`iosUrlScheme` is required only for iOS native sign-in. The implementer must read it from the `GoogleService-Info.plist` `REVERSED_CLIENT_ID` key.

> Note: if the project uses Firebase (recommended path in the Expo guide), the same plugin block is still required. Firebase-specific fields are then configured via the `google-services` Gradle plugin and the iOS pod, which the `@react-native-google-signin/google-signin` plugin does not set up by itself. See §7.

### 5.3 New files to create

| Path | Purpose |
| --- | --- |
| `apps/find/utils/googleAuth.native.ts` | New native Google sign-in helper. Exports `signInWithGoogleNative(): Promise<{ idToken: string; email: string; name?: string; picture?: string; sub: string }>`. Throws `GoogleSigninError` with the SDK's typed errors. |
| `apps/find/components/LinkAccountModal.tsx` | Reusable modal presented when the backend returns `409 LINK_REQUIRED`. Props: `visible`, `email`, `onSignInWithPassword()`, `onUseDifferentAccount()`, `onCancel()`. |
| `apps/find/__tests__/utils/googleAuth.native.test.ts` | Unit tests: env var fallback, error mapping (cancelled → typed `UserCancelledError`). |

> We intentionally **delete** `apps/find/utils/googleAuth.ts` as part of this change. A grep confirms only two callers (`SignIn/index.tsx:16` and `SignUp/index.tsx:15`), so the migration is contained.

### 5.4 Files to modify

| Path | What changes |
| --- | --- |
| `apps/find/package.json` | Add `@react-native-google-signin/google-signin`. |
| `apps/find/app.json` | Add the config plugin entry from §5.2. No new permissions. |
| `apps/find/index.tsx` (root) | No change. |
| `apps/find/App.tsx` | No change — gate logic is unchanged. |
| `apps/find/screens/Auth/SignIn/index.tsx` | Replace the call to `authenticateWithGoogle()` with `signInWithGoogleNative()`. Replace the `LINK_REQUIRED` toast with a `LinkAccountModal` open. |
| `apps/find/screens/Auth/SignUp/index.tsx` | Same change as SignIn. |
| `apps/find/services/auth.ts` | **No change** — `authService.authenticate(AuthType.google, { idToken, clientApp })` already does the right thing. |
| `apps/find/services/sessionManager.ts` | **No change** — token storage path stays. |
| `apps/find/services/apiConfig.ts` | **No change** — `EXPO_PUBLIC_API_BASE_URL` env var is reused. |
| `apps/find/utils/googleAuth.ts` | **Delete** after the migration. |
| `apps/find/services/user.ts` | Add a thin wrapper `linkGoogleAccount(idToken)` that calls `apiWithAuth.post('users/me/link/google', { idToken })`. The backend endpoint already exists. |
| `apps/find/screens/Profile/index.tsx` | (Optional, feature-flagged) Add a "Linked accounts" section. See §11. |
| `apps/find/.env` and `apps/find/.env.local` | Add `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID_FIND` if not already present (it is in `.env.local.example` only; see §9). |
| `apps/find/.gitignore` | Add `google-services.json` and `GoogleService-Info.plist` if we choose the "treat as secret" path in §5.5 (otherwise they can be committed). |

### 5.5 Native config (Firebase vs. raw Google Cloud)

**Recommended path: Firebase**, because (a) the Expo guide favours it, (b) the resulting `google-services.json` and `GoogleService-Info.plist` are easier to round-trip with EAS Secrets, and (c) the `react-native-google-mobile-ads` package already in the Find app uses a Firebase project (`cart-sync-owner` per `apps/find/.env:30`) — we can either re-use that project (for unified GCP billing) or create a separate `find-app` project (cleaner audit trail).

| File | Path inside the find app | Gitignored? | EAS delivery |
| --- | --- | --- | --- |
| `google-services.json` | `apps/find/google-services.json` (project root, sibling to `app.json`) | **Either approach is OK**; the Expo guide says these files "do not contain sensitive values" and can be committed. Recommend **committing** them in this repo for the dev/staging values and using EAS Secrets for production overrides. | If gitignored: upload via `eas env:create` as a `FILE` type and reference in `eas.json` `env`. |
| `GoogleService-Info.plist` | `apps/find/ios/GoogleService-Info.plist` (created on first native build, or pre-placed) | Same as above. | Same as above. |

> If the team does not want a Firebase dependency, the alternative is to configure the OAuth client IDs **only** in Google Cloud Console and use the SDK's `configure({ webClientId, iosClientId })` method without any Firebase files. The Expo guide documents this as the "Without Firebase" path.

### 5.6 Code structure for the new Google sign-in function

```ts
// apps/find/utils/googleAuth.native.ts (signature only — no full code)
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

export interface GoogleNativeUser {
  idToken: string;
  sub: string;
  email: string;
  name?: string;
  picture?: string;
}

export function configureGoogleSignIn(): void; // idempotent; reads env, calls GoogleSignin.configure({...})
export async function signInWithGoogleNative(): Promise<GoogleNativeUser>;
export class GoogleUserCancelledError extends Error {}
export class GoogleMissingClientIdError extends Error {}
export class GoogleInProgressError extends Error {}
export class GooglePlayServicesError extends Error {}

// Module-level side effect: configure on import.
configureGoogleSignIn();
```

Configuration logic (no env values shown):

- `webClientId`: `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID_FIND` (fallback `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`).
- `iosClientId`: `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID_FIND` (fallback `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`).
- `offlineAccess`: `false` (we do not need a refresh token; the backend issues our own JWT).
- `forceCodeForRefreshToken`: `false`.

`signInWithGoogleNative()` must:

1. Call `GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true })` on Android.
2. Call `await GoogleSignin.signIn()` — returns `{ type: 'success', data: { idToken, user: { email, name, photo, id } } }` or `{ type: 'cancelled' }` (the public/legacy API) / throws (the Universal API).
3. Map SDK errors to our typed errors:
   - `statusCodes.SIGN_IN_CANCELLED` → `GoogleUserCancelledError` (callers must silently swallow).
   - `statusCodes.IN_PROGRESS` → `GoogleInProgressError`.
   - `statusCodes.PLAY_SERVICES_NOT_AVAILABLE` → `GooglePlayServicesError`.
   - Anything else → rethrow.
4. On `Constants.executionEnvironment === 'storeClient'` (Expo Go) the SDK will throw — we surface a friendly message: "Google sign-in is not available in Expo Go. Please use a development build."

### 5.7 UI changes

**Sign-in screen** (`apps/find/screens/Auth/SignIn/index.tsx`):
- No layout changes.
- `handleGoogleSignIn()` (already at line 214) — change the import from `authenticateWithGoogle` to `signInWithGoogleNative`, and:
  - Catch `GoogleUserCancelledError` → no-op.
  - On `errorCode === 'LINK_REQUIRED'`, set `linkModalOpen = true` and `linkModalEmail = err.response.data.email` instead of the current `showAlert` toast.
  - Add `<LinkAccountModal visible={linkModalOpen} email={linkModalEmail} onSignInWithPassword={...} onUseDifferentAccount={async () => { await GoogleSignin.signOut(); /* retry */ }} onCancel={...} />` to the JSX.

**Sign-up screen** (`apps/find/screens/Auth/SignUp/index.tsx`):
- Mirror the SignIn change at the existing `handleGoogleSignUp` (line 258).
- Same `<LinkAccountModal />` (the component is shared).

**LinkAccountModal** (new file `apps/find/components/LinkAccountModal.tsx`):
- Use the existing `Modal` from React Native with the same `CustomAlert` style tokens (`authStyles`).
- Copy: "An account already exists for **{email}**." / "Sign in with your password to link Google to your account. We'll add Google as a sign-in option so you can use either next time."
- Buttons: primary "Sign in with password", secondary "Use a different account" (calls `GoogleSignin.signOut()` then re-runs `signInWithGoogleNative()`), text "Cancel".
- On "Sign in with password" the modal closes and the form below the divider switches to a password field with the email pre-filled; the `Sign In` button is re-purposed to call `handleSubmit` and then `userService.linkGoogleAccount(idToken)` after success.

**Profile → Linked accounts** (optional, see §11):
- Show "Google: linked / not linked". A "Link" / "Unlink" button calls `userService.linkGoogleAccount(idToken)` or `DELETE /users/me/link/google` (the latter is a *new* endpoint; see §6.7).

### 5.8 Token storage

**No change.** The existing `session.start(token)` path stores `{ token, user }` in `AsyncStorage` under the `authInfo` key (see `apps/find/services/sessionManager.ts:7, 245`). The new code path produces the same `{ authToken, user }` shape from `authService.authenticate('google', ...)` and goes through the same `completeLogin()` helper in `SignIn/index.tsx:111-134`.

---

## 6. Backend Implementation Plan

> The backend is already implemented. The items below are either confirmations of work that does not need to be re-done, or small polish items that the reviewer can decide to defer.

### 6.1 New endpoints

**None required for the core Google sign-in flow.** The existing `POST /auth` (Google branch) handles everything.

If the reviewer wants the optional "Unlink Google" UI in Profile (§5.7), the implementer should add:

- `DELETE /users/me/link/google` — body: none. Clears `googleSubject` and `gmailRefreshToken` on the current user. Returns `204` on success, `400` if the user has no other auth method (i.e. only Google and trying to unlink it). Pre-condition: user must already be authenticated (sits behind the JWT middleware).

### 6.2 Google ID token verification (already done)

- Library: `google-auth-library` (already in `package.json` of the backend). `OAuth2Client.verifyIdToken({ idToken, audience })`.
- The audiences list is built by `getGoogleAudiences()` (`authenticate.ts:18-39`) from `GOOGLE_WEB_CLIENT_ID`, `GOOGLE_CLIENT_ID`, `GOOGLE_ANDROID_CLIENT_ID`, `GOOGLE_IOS_CLIENT_ID`, `GOOGLE_ANDROID_CLIENT_ID_FIND`, `GOOGLE_IOS_CLIENT_ID_FIND`, `GOOGLE_ANDROID_CLIENT_ID_CARTSYNC`, `GOOGLE_IOS_CLIENT_ID_CARTSYNC`, and the `GOOGLE_ALLOWED_AUDIENCES` CSV.
- `audience` is passed as an array to `verifyIdToken`, which checks the `aud` claim against any of them.
- After verification the server asserts `payload.sub`, `payload.email`, `payload.email_verified === true`, and `payload.iss ∈ { 'accounts.google.com', 'https://accounts.google.com' }`.

**Polish item** (recommended): log the verified `payload.aud` and the matched env var at `info` level so we can diagnose `aud` mismatches quickly. Also handle the case where `audiences.length === 0` (currently throws `500` — acceptable, but consider mapping to `503` so monitoring can alert differently).

### 6.3 User provisioning logic (already done)

- Look up by `googleSubject` OR `gmailRefreshToken` OR legacy `auth.googleId` (any of the three).
- If none, look up by `email`. If `authType === 'local'`, return `409 LINK_REQUIRED`.
- If still none, create a new user with `authType: 'google'`, `googleSubject: sub`, `gmailRefreshToken: sub`, `emailVerified: true`, `role: clientApp === 'find' ? CUSTOMER : OWNER`, and a generated `userCode`.

**Polish item** (recommended): backfill `auth.googleId` on the user document for the legacy field, so the OR query works for older users that pre-date `googleSubject`.

### 6.4 Account linking rules (already done)

The `linkGoogleAccount` controller (`apps/service-backend/src/controller/src/user.ts:44-120`) enforces:
- Same user must be authenticated.
- `idToken` must be present and verify against the allowed audiences.
- `payload.email_verified` must be true.
- The user must not already have a `googleSubject` (idempotency check).
- The Google `sub` must not already be linked to a different user.
- The Google `email` must match the account's `email` (case-insensitive).

**Open question**: should we relax the "Google email must match account email" rule? Right now it prevents linking a Google account whose email differs from the Find account email. This is the right default for security but is annoying for users with multiple Google accounts. Decision left to reviewer.

### 6.5 Returning the same JWT / session shape

The Google branch already calls `addSession(req, user._id, ...)` + `accessTokenizer.generate({ sessionId, userId, authType: 'google' })` — i.e. the same code path as the email/password branch. No change needed.

### 6.6 Rate limiting, abuse prevention

**Recommended additions** (small, self-contained):

- Wrap the `POST /auth` Google branch in a per-IP + per-`sub` rate limit (e.g. 20 attempts / 5 min) using the existing `otpManager.checkRateLimit` pattern in `apps/service-backend/src/controller/src/helper/otpManager.ts:43-95`. Reuse the same Redis (or in-memory) bucket.
- Reject `idToken` whose `nbf` (not-before) or `iat` (issued-at) is more than 10 minutes in the past — Google ID tokens are short-lived and a long-lived one is suspicious.
- Add a `console.warn` for any `LINK_REQUIRED` response so we can graph "link attempts per day".

### 6.7 Logging / observability

- The existing code already logs `[Auth][Google] Created new user` / `Logged in existing user` / `Link required` with `{ userId, role, clientApp, email, issuer }`. Confirm in production that these show up in whatever log aggregator the team uses (Datadog / CloudWatch / GCP Cloud Logging).
- Add a structured metric for each outcome (`success_new_user`, `success_existing_user`, `link_required`, `invalid_token`, `email_unverified`, `audience_mismatch`, `unknown_error`) so we can build a dashboard for §11.4.

### 6.8 Environment variables (backend)

Already in `fake.env` and the Find app's `.env`:

| Var | Purpose | Required? |
| --- | --- | --- |
| `GOOGLE_WEB_CLIENT_ID` | Web OAuth client ID (Expo Go / dev). | Yes (for dev). |
| `GOOGLE_WEB_CLIENT_SECRET` | Web OAuth client secret (used only by the legacy Passport strategy in `addGoogleStrategy`). | Yes if that strategy is kept. |
| `GOOGLE_ANDROID_CLIENT_ID` | Android OAuth client ID (generic). | Optional. |
| `GOOGLE_IOS_CLIENT_ID` | iOS OAuth client ID (generic). | Optional. |
| `GOOGLE_ANDROID_CLIENT_ID_FIND` | Android OAuth client ID for the Find app. | Yes. |
| `GOOGLE_IOS_CLIENT_ID_FIND` | iOS OAuth client ID for the Find app. | Yes. |
| `GOOGLE_ANDROID_CLIENT_ID_CARTSYNC` | Same for Cart-Sync (not in scope for this plan). | Yes (production). |
| `GOOGLE_IOS_CLIENT_ID_CARTSYNC` | Same for Cart-Sync. | Yes (production). |
| `GOOGLE_ALLOWED_AUDIENCES` | CSV of additional accepted audiences. | Optional. |

**Open question**: should we remove the unused `passport-google-oauth20` strategy (`apps/service-backend/src/auth/src/config.ts:41-85`)? It is currently a no-op when `GOOGLE_WEB_CLIENT_ID` / `GOOGLE_WEB_CLIENT_SECRET` are unset, so it is safe to leave; but it adds attack surface. Recommend leaving it for now (low risk) and removing in a future cleanup.

---

## 7. Google Cloud / Firebase Console Setup

### Step-by-step (Firebase method — recommended)

1. **Create a Firebase project** at https://console.firebase.google.com/. Name: `adipelli-find-prod`. Enable Google Analytics: yes.
2. **Add an Android app** to the Firebase project:
   - Package name: `com.anonymous.find` (matches `apps/find/app.json`).
   - App nickname: `Find (Android)`.
   - SHA-1 / SHA-256:
     - **For EAS dev / preview builds**: run `eas credentials --platform android` and copy the SHA-1 of the *upload keystore* (this is what EAS uses to sign dev/preview builds).
     - **For Play Store builds**: after the first upload, go to Play Console → Setup → App signing and copy the *App signing key* SHA-1, *Upload key* SHA-1, and *App signing key* SHA-256. Add all of them in Firebase → Project Settings → Android app → "Add fingerprint".
   - Download `google-services.json` and place it at `apps/find/google-services.json`.
3. **Add an iOS app** to the Firebase project:
   - Bundle ID: `com.anonymous.find`.
   - App nickname: `Find (iOS)`.
   - Download `GoogleService-Info.plist`. Open it in a text editor; copy `REVERSED_CLIENT_ID` into the `iosUrlScheme` in `app.json` (see §5.2). Place the file at `apps/find/ios/GoogleService-Info.plist` (or in EAS Secrets — see §8.3).
4. **Enable Google Sign-In** in Firebase → Authentication → Sign-in method → Google → Enable. Set the project's public-facing name (e.g. "Find").
5. **OAuth consent screen** in Google Cloud Console (auto-created from Firebase):
   - User type: External.
   - App name: "Find by Adipelli".
   - Support email: pick a team address.
   - Scopes: `openid`, `.../auth/userinfo.email`, `.../auth/userinfo.profile`. Do **not** request additional scopes (e.g. `drive`, `gmail`) — we do not need them.
   - Test users (during dev): add the team Google accounts.
6. **Web OAuth client**: even though we use the native SDK, `google-auth-library` on the server verifies the ID token's `aud` against the *client ID that requested it*. So we still need a Web client. Firebase creates one automatically; its client ID is the one in `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID_FIND` and `GOOGLE_WEB_CLIENT_ID` (server).
7. **Verify client IDs**:
   - Android: opens the Android sheet using the Android `client_id` from `google-services.json` (`client_info.mobilesdk_app_id` is not the same as the OAuth client; the OAuth client ID is in `oauth_client.client_id`).
   - iOS: opens the iOS sheet using the iOS `client_id` from `GoogleService-Info.plist` (`CLIENT_ID` key, **not** `REVERSED_CLIENT_ID`).
   - The implementer must read the right field — this is a common pitfall.

### Without Firebase (alternative)

- Skip the Firebase project. Configure three OAuth clients directly in Google Cloud Console (Web, Android, iOS) under APIs & Services → Credentials.
- For Android, you must still add the SHA-1 fingerprints.
- For iOS, you must add the bundle ID.
- The `webClientId` you pass to `GoogleSignin.configure` is the Web OAuth client ID — this is what `google-auth-library` on the server will check against.

---

## 8. EAS Build & Submission Configuration

### 8.1 `app.json` / `app.config.js` plugin entries

Already covered in §5.2. The implementer should also confirm:

- `ios.bundleIdentifier`: `com.anonymous.find` (already set).
- `android.package`: `com.anonymous.find` (already set).
- `scheme`: `find` (already set) — required for the link-account flow to come back to the app after a Google web fallback.
- No additional `ios.infoPlist` keys are needed for the native Google sign-in (the `iosUrlScheme` is set by the config plugin).
- The Find app **does not** need a `universalLinks` setup; the Google SDK uses the URL scheme.

### 8.2 `eas.json` build profiles and file injection

Current `apps/find/eas.json`:

```json
{
  "cli": { "version": ">= 16.0.0", "appVersionSource": "local" },
  "build": {
    "development": { "developmentClient": true, "distribution": "internal" },
    "preview":     { "distribution": "internal", "android": { "buildType": "apk" } },
    "production":  { "android": { "buildType": "app-bundle" } }
  },
  "submit": {
    "production": {
      "android": { "serviceAccountKeyPath": "./google-services.json" }
    }
  }
}
```

Recommended additions (illustrative — do not apply until reviewed):

```apps/find/eas.json (target)
{
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "env": {
        "EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID_FIND": "@find-google-web-client-id-dev",
        "EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID_FIND": "@find-google-android-client-id-dev",
        "EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID_FIND": "@find-google-ios-client-id-dev"
      }
    },
    "preview": {
      "distribution": "internal",
      "android": { "buildType": "apk" },
      "env": {
        "EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID_FIND": "@find-google-web-client-id-staging",
        "EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID_FIND": "@find-google-android-client-id-staging",
        "EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID_FIND": "@find-google-ios-client-id-staging"
      }
    },
    "production": {
      "android": { "buildType": "app-bundle" },
      "env": {
        "EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID_FIND": "@find-google-web-client-id-prod",
        "EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID_FIND": "@find-google-android-client-id-prod",
        "EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID_FIND": "@find-google-ios-client-id-prod"
      }
    }
  }
}
```

> The repo's `apps/find/.env` already has dev values. We add EAS-managed staging/prod values for safer environment hygiene.

### 8.3 EAS Secrets for sensitive values

If we choose the "treat config files as secrets" path (§5.5), upload the files via:

```
eas env:create --name FIND_GOOGLE_SERVICE_INFO_PLIST --type file --value ./path/to/GoogleService-Info.plist --environment production
eas env:create --name FIND_GOOGLE_SERVICES_JSON --type file --value ./path/to/google-services.json --environment production
```

…then reference them in `eas.json` `build.production.env` as `GOOGLE_SERVICE_INFO_PLIST: "@FIND_GOOGLE_SERVICE_INFO_PLIST"`. The EAS Build runner will materialise them at build time.

### 8.4 iOS

- Confirm the bundle ID matches `com.anonymous.find` in App Store Connect.
- No special `Info.plist` keys are required for native Google sign-in.
- Test on a real device — the simulator can do most flows but Google sign-in is more reliable on a real device.
- App Store Connect submission: declare "Sign in with Google" under App Privacy → Sign in Methods. The Data Safety form needs to declare that we receive the user's email and name (see §11.3).

### 8.5 Android

- Confirm the package name matches `com.anonymous.find` in Play Console.
- After first upload, fetch the App Signing Key SHA-1 from Play Console (Setup → App integrity → App signing) and add it to Firebase (Project Settings → Android app → Add fingerprint) — this is critical for production. The Expo guide calls this out explicitly.
- Use a Play Internal Testing track first to test the SHA-1 setup before promoting to production.

### 8.6 Build verification commands

```
pnpm --filter find start:clear                   # dev server (Expo Go cannot test Google)
eas build --platform ios --profile development   # dev build with native Google sign-in
eas build --platform android --profile development
eas build --platform ios --profile preview
eas build --platform android --profile preview
eas build --platform ios --profile production
eas build --platform android --profile production
eas submit --platform ios --latest                # only after a green QA pass
eas submit --platform android --latest --track internal
```

---

## 9. Environment Variables & Secrets

### Frontend (`apps/find/.env` / `apps/find/.env.local` / EAS)

| Var | Example | Env | Required? |
| --- | --- | --- | --- |
| `EXPO_PUBLIC_API_BASE_URL` | `http://10.104.229.60:8000/api/v1/` | dev | Yes (already present) |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID_FIND` | `…apps.googleusercontent.com` | dev / staging / prod | **Yes** (already in `.env` line 107) |
| `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID_FIND` | `…apps.googleusercontent.com` | dev / staging / prod | **Yes** (already in `.env` line 107) |
| `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID_FIND` | `…apps.googleusercontent.com` | dev / staging / prod | **Yes** (already in `.env` line 108) |

> The values in `apps/find/.env` already point at the **same** GCP project as `apps/find/.env.local` does (237635410193-…) so the dev / staging work can proceed. The reviewer should confirm these are still the right values as of 2026 (they were last edited 2026-05-07).

### Backend (`apps/service-backend/.env` / `fake.env`)

| Var | Env | Required? |
| --- | --- | --- |
| `GOOGLE_WEB_CLIENT_ID` | dev / staging / prod | Yes |
| `GOOGLE_WEB_CLIENT_SECRET` | dev / staging / prod | Only if the legacy `passport-google-oauth20` strategy is kept |
| `GOOGLE_ANDROID_CLIENT_ID_FIND` | dev / staging / prod | Yes (for the Find app audience allow-list) |
| `GOOGLE_IOS_CLIENT_ID_FIND` | dev / staging / prod | Yes |
| `GOOGLE_ALLOWED_AUDIENCES` | dev / staging / prod | Optional (CSV of extra allowed audiences) |

> The repo's `fake.env` (root) currently leaves these blank with the value `GOOGLE_ANDROID_CLIENT_ID_FIND=…` already filled. The implementer should set the rest in `apps/service-backend/.env` for the actual backend deployment.

---

## 10. Testing Strategy

### 10.1 Unit tests (frontend)

- `apps/find/utils/googleAuth.native.test.ts` (new):
  - `signInWithGoogleNative()` returns the right shape from a mocked `GoogleSignin.signIn()`.
  - `statusCodes.SIGN_IN_CANCELLED` → `GoogleUserCancelledError` (typed).
  - `statusCodes.PLAY_SERVICES_NOT_AVAILABLE` → `GooglePlayServicesError`.
  - Missing `EXPO_PUBLIC_GOOGLE_*` env vars → `GoogleMissingClientIdError` *with the correct platform-specific name* (Android vs iOS).
  - Calling `configureGoogleSignIn()` twice is idempotent.
- `apps/find/components/LinkAccountModal.test.tsx` (new): renders, "Sign in with password" callback fires, "Use a different account" callback fires, "Cancel" callback fires.
- Extend `apps/find/__tests__/services/auth.test.ts` (if it exists) to cover the `authService.authenticate('google', { idToken, clientApp: 'find' })` happy path and the `409 LINK_REQUIRED` path.

### 10.2 Manual dev testing

- **Google Sign-In does NOT work in Expo Go.** Use a dev build:
  - `eas build --platform ios --profile development --local` (or `--simulator` for iOS simulator).
  - `eas build --platform android --profile development` (download the APK; install on a device or emulator).
- In dev, `EXPO_PUBLIC_GOOGLE_*_CLIENT_ID_FIND` are read from the env baked into the build. After changing the env, rebuild.

### 10.3 QA matrix

| Scenario | Expected | Notes |
| --- | --- | --- |
| New user signs in with Google for the first time | Creates a new `authType: 'google'` user, lands on `AgeVerification`. | Backend returns `200`. |
| Returning Google user signs in again | Returns existing user, lands on `AppTabs` (or `AgeVerification` if first run). | Backend returns `200`. |
| Google email matches an existing local-account user | `409 LINK_REQUIRED` → `<LinkAccountModal>` opens. | Modal flow. |
| User taps "Use a different account" in the link modal | `GoogleSignin.signOut()` is called, then the Google sheet re-appears. If they pick a different account, sign-in proceeds normally. | Manual account switch. |
| User cancels the Google consent sheet | Silent — no toast, no nav change. | `GoogleUserCancelledError`. |
| User denies the `email` scope | Toast: "Google sign-in needs your email. Please allow and try again." | Backend rejects. |
| Backend returns 5xx | Toast: "Sign-in failed. Please try again." | Do not clear the local session. |
| No network | Existing "Please check your internet" toast from the API interceptor. | `apiConfig.ts` handles. |
| User signs in with Google, then opens Profile → Linked accounts | Shows "Google: linked". | Optional §5.7 path. |
| User signs in with Google, then taps "Unlink" with no other auth method | Backend rejects with `400` "Cannot unlink the only auth method". | Prevents lockout. |

### 10.4 Real device testing

- Test on a real iPhone (the iOS simulator's Google sign-in is fine for most flows but lacks the real Keychain integration).
- Test on a real Android phone (emulator's Google Play Services may not have the user's Google account).
- Test on a tablet (the Find app's `ios.supportsTablet: true` means it ships for iPad).

### 10.5 Google's test accounts

- Use the OAuth consent screen's "Test users" list during dev (see §7). Add each team member's Google account.
- For staging / production, the OAuth consent screen must be in "In production" status before external users can sign in (Google requires a verification step for sensitive scopes — but `openid`, `email`, `profile` are not sensitive, so verification is not strictly required; only the "Publish App" button needs to be clicked).

---

## 11. Deployment Plan

### 11.1 Dev → Staging → Production rollout

1. **Dev** — internal team. Use a dev build with the dev OAuth client IDs (already in `.env`).
2. **Staging** — internal team + beta testers. Use a preview build with the staging OAuth client IDs (set up in §8.2). Beta distribution via `eas submit --platform android --track internal` and TestFlight.
3. **Production** — phased rollout via Play Console (Android) and phased release on App Store Connect (iOS). 10% → 50% → 100% over ~7 days.

### 11.2 Feature flag strategy

**Recommend gating the new native flow behind a remote config flag** for the first production rollout. The existing `appOwnership === 'expo'` branch in `utils/googleAuth.ts:32` is a precedent for runtime-branching the auth path.

Suggested flag: `EXPO_PUBLIC_ENABLE_NATIVE_GOOGLE_SIGN_IN` (string `"1"` to enable, default `"0"`). Stored in EAS Secrets (env-scoped to production). Read in `utils/googleAuth.native.ts` and short-circuit to a "Google sign-in is rolling out — please use email" toast if disabled.

Alternative: use the existing `__DEV__` flag — but that requires a production app release to test, which is not what we want for a "soft launch".

### 11.3 Play Store / App Store submission checklist

**Play Console**
- App content → Data safety:
  - Account info → Email address (collected, not shared with third parties, required for sign-in, encrypted in transit, deletable on request).
  - Account info → Name (collected, not shared, required, encrypted, deletable).
  - Account info → User IDs (collected: the Google `sub`, not shared, required, encrypted, deletable).
- App content → Sign-in method: "Google Sign-In".
- App content → App access: account creation is gated behind Google consent; no manual account access is required.
- Release → Production: include a release note that mentions Google sign-in.

**App Store Connect**
- App Privacy → Sign in Methods: "Google".
- App Privacy → Data Types: same three as above.
- App Review information: a demo account for the reviewer to use (team Google account in the OAuth consent screen's "Test users" list).

### 11.4 Post-launch monitoring

Metrics to watch (assumes a Datadog / CloudWatch dashboard is in place):
- `auth_google_total{outcome}` — count by `success_new_user` / `success_existing_user` / `link_required` / `invalid_token` / `email_unverified` / `audience_mismatch` / `unknown_error` / `cancelled`.
- `auth_google_p95_latency_ms` — server-side latency for the `POST /auth` Google branch.
- `auth_google_client_error_rate` — SDK errors per session (cancelled vs real).
- `auth_google_account_link_success_rate` — `link_required` events that subsequently lead to a successful `POST /users/me/link/google`.
- `auth_google_unlink_total{outcome}` — if the unlink endpoint is added.

SLOs (recommended):
- 99% of `POST /auth` (Google) calls return in < 1.5s.
- 99.5% of attempts end in `success_*` (excludes `cancelled` and `link_required`).
- Zero `unknown_error` for any 15-minute window (page on-call).

---

## 12. Risks, Edge Cases, Open Questions

### Risks

| Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- |
| Play App Signing changes the SHA-1 fingerprint in production and breaks Google sign-in for users who downloaded before the change. | Medium (happens to ~30% of new apps per the Expo guide). | High (no one can sign in). | Add **all three** fingerprints to Firebase (EAS upload key SHA-1, EAS upload key SHA-256, Play App Signing key SHA-1, Play App Signing key SHA-256) before the first production release. |
| The free / public `@react-native-google-signin/google-signin` is built on the legacy Android SDK, which Google may deprecate. | Medium. | Medium. | Pin the version. Plan a migration to Universal Sign-In (paid) when we need Credential Manager. |
| Apple's App Review flags "Sign in with Google" as a third-party login that bypasses the iOS-native Sign in with Apple requirement. | Low — Google sign-in alone is permitted for non-Apple-only auth. | Medium. | If we ever add Apple Sign-In, we must offer it as a peer to Google (Apple's App Review rule 4.8). Not in this plan. |
| The `redirect_uri_mismatch` failure mode from the old `expo-auth-session` flow is now in some users' muscle memory. | Low. | Low. | Old `utils/googleAuth.ts` is deleted. Migration is silent. |
| Backend `GOOGLE_ALLOWED_AUDIENCES` is a CSV — easy to typo. | Medium. | High. | Add a startup assertion in the backend (`apps/service-backend/src/index.ts`) that fails fast if any audience is malformed. |

### Edge cases

- **User denies `email` scope**: caught by the backend (`email_verified` false) and surfaced as a toast. We do not offer a fallback to "Sign in with phone" because phone-OTP sign-in is not in the Find app.
- **User has no Google account on iOS**: this is not a real scenario on iOS (iOS always has iCloud; the Google SDK falls back to web sign-in if no Google account is on the device, but that does require `expo-web-browser` to be present). The native SDK handles this transparently.
- **Backend's Google verification endpoint is down**: the SDK still returns an `idToken`; the backend `verifyIdToken` call throws. The user sees a toast and is bounced to the password fallback. We do **not** cache the Google user data on the client.
- **Privacy**: we store on the user document: `email`, `name`, `emailVerified: true`, `googleSubject`, `gmailRefreshToken: sub` (legacy field, currently set to the same value as `googleSubject` — see §6.3 polish item), `profile.picture`. We do **not** store: phone, contacts, calendar, drive, any other Google scopes. The Data Safety form should reflect this exactly.
- **Google account deletion**: when a user revokes our app from their Google account, the next sign-in attempt will fail with an invalid `idToken` (Google returns `invalid_token`). The user sees a toast; no automatic cleanup happens. We could add a server-side cron that revokes our local user when Google's `people.get` for the user's `sub` returns 404, but this is out of scope for this plan.

### Open questions for the human reviewer

1. **Firebase vs. raw GCP**: do we set up a dedicated Firebase project for the Find app, or re-use `cart-sync-owner`? My recommendation is a dedicated project (`adipelli-find-prod`) for cleaner audit trail and per-app OAuth consent screen branding.
2. **Remove the legacy `passport-google-oauth20` strategy** in `apps/service-backend/src/auth/src/config.ts:41-85`? It is a no-op without `GOOGLE_WEB_CLIENT_ID/SECRET` set, so leaving it in is safe. Recommend: leave for now, file a follow-up.
3. **Enforce Google-email-matches-account-email** in the link flow? The current code in `user.ts:101-108` does. Relaxing it would let a user with a Find account linked to `alice@gmail.com` link a Google account that signs in as `bob@gmail.com`. Security impact is medium; UX impact is positive for users with multiple Google accounts. Recommend: keep the strict check for now.
4. **Phase 1 only, or include Profile → Linked accounts UI**? The Profile work is genuinely useful but adds surface area. Recommend: ship Phase 1 (SignIn/SignUp + LinkAccountModal) first, then schedule Phase 2 (Profile) in a separate PR.
5. **Apple Sign-In**: out of scope here. Apple requires it for apps that exclusively use third-party sign-in (i.e. if Find ever had *no other* sign-in option, Apple would force us to add it). Today Find has email/password, so we are fine. Flag this as a future ticket.
6. **Dev URL routing during preview**: the current `EXPO_PUBLIC_API_BASE_URL` points at a LAN IP (`http://10.104.229.60:8000/api/v1/`). For a tester outside the dev's Wi-Fi, this will fail. Recommend: produce a hosted staging URL (e.g. `https://staging-api.adipelli.com/api/v1/`) before the external beta.
7. **What happens to phone-OTP sign-in?** The user prompt says "phone OTP authentication", but the Find app does not actually have a phone-OTP sign-in screen — only email+password + Google. Phone OTP is supported by the backend (Twilio) and is used for account deletion. Is there a phone-OTP sign-in screen being built in parallel that we should not duplicate? Need to confirm with the team.

---

## 13. Timeline Estimate

Rough effort in person-days, assuming one mid-level engineer:

| Phase | Effort | Notes |
| --- | --- | --- |
| **Frontend** — install dep, add config plugin, write `googleAuth.native.ts`, refactor SignIn / SignUp, add LinkAccountModal, delete `googleAuth.ts`, add Profile Linked-accounts (optional). | 2.0 d | The plugin + SDK setup is the slowest part (rebuilds). |
| **Backend** — none required for happy path. Polish: rate limit, log the verified `aud`, metric counters, `DELETE /users/me/link/google`. | 0.5 d | Mostly observability. |
| **Google Cloud / Firebase** — create project, OAuth client IDs, download configs, add SHA-1s. | 0.5 d | Includes the back-and-forth with Play Console after the first upload. |
| **EAS Build** — wire up dev/staging/prod env, optionally convert config files to EAS Secrets. | 0.5 d | One cycle of `eas build` failures is normal. |
| **QA** — internal + TestFlight + Play internal testing. | 1.0 d | Spread over 3–4 calendar days (waits on build pipeline + Play Store review). |
| **Store submission** — Data Safety / Privacy / Sign-in method forms. | 0.25 d | |
| **Rollout** — feature-flag 10% → 50% → 100% over 7 days. | 0.5 d (mostly async) | |
| **Total** | **~4.75 person-days** (~ 1 person-week) | Excluding waiting time on Play Console / App Store review. |

If we add the optional Phase 2 (Profile → Linked accounts), add 0.5 d.

---

## 14. References

Documentation that the implementer should bookmark and re-verify at install time:

- Expo — [Using Google authentication](https://docs.expo.dev/guides/google-authentication/) — the canonical Expo guide for the SDK we are choosing.
- `@react-native-google-signin/google-signin` — [Installation docs](https://react-native-google-signin.github.io/docs/install) and [Expo without Firebase](https://react-native-google-signin.github.io/docs/setting-up/expo#expo-without-firebase).
- `expo-auth-session` — current package docs ([Expo AuthSession](https://docs.expo.dev/versions/latest/sdk/auth-session)). The note at the top of the page explicitly says "we recommend using a library supplied by your identity provider … use `@react-native-google-signin/google-signin` for Google authentication". This is the basis for our migration.
- Expo — [Authentication in Expo and React Native apps](https://docs.expo.dev/develop/authentication/).
- Google Cloud — [Setting up OAuth 2.0](https://support.google.com/cloud/answer/6158849).
- Google Cloud — [Verifying ID tokens (server-side)](https://cloud.google.com/nodejs/docs/reference/google-auth-library/latest/google-auth-library/tokenclient).
- `google-auth-library` (Node.js) — npm page for reference; the backend already uses it via `OAuth2Client.verifyIdToken`.
- EAS Build — [Configuration with `eas.json`](https://docs.expo.dev/build/eas-json/).
- EAS Secrets — [`eas env:create`](https://docs.expo.dev/eas/environment-variables/).
- Play Console — [App signing key certificate fingerprint](https://support.google.com/googleplay/android-developer/answer/9842756).
- App Store Connect — [Sign in with Apple requirement (4.8)](https://developer.apple.com/app-store/review/guidelines/#sign-in-with-apple) — only relevant if Apple Sign-In is added later.
- Clerk — [Native vs. Browser OAuth in Expo (2026)](https://clerk.com/articles/native-vs-browser-oauth-in-expo-a-decision-guide-for-social-login) — useful third-party summary of why `expo-auth-session` is no longer the recommendation for Google.
- Stack Overflow — [`expo-auth-session` redirect URI mismatch in 2025/2026](https://stackoverflow.com/questions/79833457/expo-google-oauth-with-expo-auth-session-redirect-uri-mismatch-and-flowname-gen) — corroborates the migration rationale.

In-repo files the reviewer should also open:

- `apps/find/services/auth.ts`
- `apps/find/services/sessionManager.ts`
- `apps/find/services/apiConfig.ts`
- `apps/find/utils/googleAuth.ts` (to be deleted)
- `apps/find/screens/Auth/SignIn/index.tsx`
- `apps/find/screens/Auth/SignUp/index.tsx`
- `apps/find/App.tsx`
- `apps/find/app.json`
- `apps/find/eas.json`
- `apps/find/.env` and `.env.local.example`
- `apps/find/package.json`
- `apps/service-backend/src/controller/src/authenticate.ts`
- `apps/service-backend/src/controller/src/user.ts` (link endpoint at line 959)
- `apps/service-backend/src/auth/src/config.ts` (legacy Passport strategy, optional cleanup)
- `packages/shared-types/src/user.ts` (`AuthType` enum and `IUser.googleSubject`)
- `README.md` (high-level repo description, env var guidance)
- `fake.env` (root — see line 23-34 for the pre-populated Google env var slots)
