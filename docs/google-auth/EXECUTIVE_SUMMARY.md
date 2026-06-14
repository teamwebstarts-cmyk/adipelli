# Google Auth — Executive Summary

> Companion to [`GOOGLE_AUTH_IMPLEMENTATION_PLAN.md`](./GOOGLE_AUTH_IMPLEMENTATION_PLAN.md). Read the full plan before approving.

## TL;DR

Google sign-in is already partially wired in the Find app (SignIn and SignUp both have a working button that calls the existing `authService.authenticate('google', ...)` and the backend's `POST /auth` Google branch is fully implemented with `google-auth-library`). The frontend implementation, however, is built on **`expo-auth-session`** — a browser-redirect OAuth library that Expo's own 2026 guide no longer recommends for Google, and that is known to break with `redirect_uri_mismatch` errors. The right move is to **migrate the frontend to `@react-native-google-signin/google-signin`** and add a small "Link Account" modal to make the backend's existing `409 LINK_REQUIRED` response actionable. No backend endpoint changes are required for the core flow.

## Key technical decisions

| Decision | Choice | Why |
| --- | --- | --- |
| Library | `@react-native-google-signin/google-signin` (free / legacy version) | Expo SDK 53+ dropped reliable browser-based Google OAuth; official guide points to this SDK. Returns native ID tokens, which the backend already verifies. |
| Backend | **No new endpoint** for the core flow. Existing `POST /auth` (Google branch) handles everything. | The endpoint is already implemented (`apps/service-backend/src/controller/src/authenticate.ts:118-243`), including account creation, role enforcement per `clientApp`, and `409 LINK_REQUIRED` for the email-collision case. |
| Account linking | New `<LinkAccountModal />` + existing `POST /users/me/link/google` endpoint. | Backend link endpoint already exists (`apps/service-backend/src/controller/src/user.ts:44-120`); only the UI is missing. |
| Token storage | Reuse existing `session.start(token)` / `AsyncStorage['authInfo']` path. | No new shape; Google returns the same `{ authToken, user }`. |
| Auth method count | Email + password + Google only. Phone OTP, Apple Sign-In, magic links are out of scope. | Matches the user's prompt. |
| EAS Build path | Dev build required (Google sign-in does **not** work in Expo Go). | Standard for any native module. |
| Feature flag | Gate the new native flow behind `EXPO_PUBLIC_ENABLE_NATIVE_GOOGLE_SIGN_IN` for the first production rollout. | Soft-launch capability. |

## Estimated effort

**~4.75 person-days** (≈ 1 person-week), split roughly as: 2.0 d frontend, 0.5 d backend polish, 0.5 d Firebase/GCP, 0.5 d EAS, 1.0 d QA, 0.25 d store submission. Excludes calendar time for Play / App Store review.

## Top risks (full list in §12 of the plan)

1. **Play App Signing SHA-1 round-trip** — must add all three fingerprints to Firebase *before* the first production release, or sign-in will break for production users.
2. **App Privacy / Data Safety form** — must declare email, name, and user ID collection from Google.
3. **Legacy `passport-google-oauth20` strategy on the backend** is currently inert; safe to leave but worth a follow-up to remove.
4. The user prompt described the existing auth as "phone OTP" — in fact the Find app's primary auth is **email + password**, with **email OTP verification** (and an unused phone-OTP endpoint on the backend). This plan does not introduce or change phone OTP.

## Open questions the human reviewer should answer

See the full plan §12 for details. The four most important:

1. **Firebase project layout** — dedicated `adipelli-find-prod` project, or re-use the existing `cart-sync-owner` project? (Recommend a new project for cleaner audit trail.)
2. **Phase 1 only, or include the optional Profile → Linked-accounts UI** in the same PR? (Recommend phasing.)
3. **Strict Google-email-matches-account-email** on the link flow — keep, or relax? (Recommend keep.)
4. **Staging API URL** — the current `EXPO_PUBLIC_API_BASE_URL` points at a LAN IP. Do we need a hosted staging URL before the external beta?

## Documents in this folder

- [`GOOGLE_AUTH_IMPLEMENTATION_PLAN.md`](./GOOGLE_AUTH_IMPLEMENTATION_PLAN.md) — the full 14-section plan.
