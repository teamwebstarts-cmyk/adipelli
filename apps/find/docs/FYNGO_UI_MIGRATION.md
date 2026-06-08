# FYNGO UI → Find App Migration

**Status:** Phase 1 (Auth) — **COMPLETE**  
**Last updated:** 2026-06-05  
**Audience:** AI agents and engineers migrating `apps/fingo-ui` into `apps/find`

---

## 1. Mission

Replace the **Find** customer app frontend (`apps/find`) with the **pixel-perfect FYNGO UI** built in `apps/fingo-ui`, **without breaking backend logic, navigation contracts, or session handling**.

| Do | Do not |
|----|--------|
| Swap layouts, styles, assets, components | Change API endpoints or request shapes |
| Keep existing handlers (`authService`, `session`, etc.) | Remove role checks, Google OAuth, or session conflict flows |
| Preserve route names in `@adipeli/shared-types` | Rename stack routes (`sign-in`, `verify-otp`, …) without updating types |
| Port Figma tokens, fonts, SVG assets | Rewrite backend auth in the Find app |

**Source of truth for visuals:** `apps/fingo-ui` (Figma-derived).  
**Source of truth for behavior:** `apps/find` (production app).

---

## 2. Two apps at a glance

```
┌─────────────────────────────────────┐     ┌─────────────────────────────────────┐
│  apps/fingo-ui  (FYNGO UI shell)    │     │  apps/find  (Production Find app) │
├─────────────────────────────────────┤     ├─────────────────────────────────────┤
│  Orange #fe5200, General Sans       │     │  Green #166534, mint gradient      │
│  Hero image + white card slide-up   │     │  Mint bg + bokeh + white form card │
│  useFigmaScale() 428×926            │     │  Fixed RN styles                   │
│  UI only — mock navigation          │     │  axios + sessionManager + APIs     │
│  AuthNavigator (PascalCase routes)  │     │  Root stack (kebab-case routes)    │
│  34 Figma screens (many done)       │     │  Full product (deals, map, profile)│
└─────────────────────────────────────┘     └─────────────────────────────────────┘
                    │                                        │
                    └────────── MIGRATE UI INTO ─────────────┘
```

### Find app (`apps/find`)

| Item | Detail |
|------|--------|
| Entry | `App.tsx` → root stack |
| Auth routes | `sign-in`, `sign-up`, `forget-password`, `verify-otp`, `create-new-password` |
| Session | `services/sessionManager.ts` (no React Context) |
| Auth API | `services/auth.ts`, `user.ts`, `passwordReset.ts` |
| Shared nav types | `packages/shared-types/src/navigation.ts` |
| Current auth UI | `screens/Auth/*` + `authTheme.tsx` (mint/green) |

### Fingo UI (`apps/fingo-ui`)

| Item | Detail |
|------|--------|
| Entry | `App.tsx` → `AppNavigator` → `AuthNavigator` |
| Auth routes | `SignIn`, `SignUp`, `ForgotPassword`, `VerifyOTP`, `CreatePassword`, `PasswordResetSuccess` |
| Data | Local `useState` only; Sign In resets to `Main` |
| Auth UI module | `screens/Auth/AuthLayout.tsx`, `authFigmaUi.tsx`, `*Assets.ts` |
| Scaling | `hooks/useFigmaScale.ts`, `theme/figmaTheme.ts`, `theme/fonts.ts` |

---

## 3. Migration strategy (safe, screen-by-screen)

### Pattern: **UI shell swap, logic preserved**

For each Find auth screen:

1. **Inventory** — List Fingo UI files (screen, assets, layout constants).
2. **Copy infrastructure** — Fonts, `useFigmaScale`, `figmaTheme`, SVG transformer config (once per phase).
3. **Port shared auth UI** — `AuthLayout`, `authFigmaUi`, asset registries into `apps/find` (or shared package — see §8).
4. **Replace JSX** — Keep Find screen file path and exports; swap render tree to FYNGO layout.
5. **Wire handlers** — Map FYNGO CTAs to existing Find functions (do not copy Fingo mock navigators).
6. **Map navigation** — Fingo route names → Find `RootStackParamList` names (table below).
7. **Verify** — Login, sign-up OTP, forgot password, Google SSO, session conflict, 401 logout.

```text
┌──────────────────┐
│  FYNGO UI layer  │  AuthLayout, authFigmaUi, assets, useFigmaScale
├──────────────────┤
│  Adapter layer   │  Thin glue: loading states, errors, navigation params
├──────────────────┤
│  Find logic      │  UNCHANGED: session, authService, handlers, toasts
└──────────────────┘
```

---

## 4. Phase 1 — Authentication screens only

### 4.1 Screen mapping

| FYNGO UI (fingo-ui) | Find app (keep route) | Find file to modify | Backend / behavior to preserve |
|---------------------|----------------------|---------------------|--------------------------------|
| `SignIn` | `sign-in` | `screens/Auth/SignIn/index.tsx` | `authService.authenticate` → `session.start`, Google OAuth, session conflict `CustomAlert`, success modal → `AgeVerification` / `AppTabs`, `UserRole.CUSTOMER` |
| `SignUp` | `sign-up` | `screens/Auth/SignUp/index.tsx` | `sendVerificationCode` → inline OTP step → `verifyEmail` → `users.add` → auto-login; Google sign-up |
| `ForgotPassword` | `forget-password` | `screens/Auth/ForgotPassword/index.tsx` | `passwordReset.sendOTP` → navigate `verify-otp` with `{ email }` |
| `VerifyOTP` | `verify-otp` | `screens/Auth/VerifyOtp/index.tsx` | Client OTP validation → `create-new-password` with `{ email, otp }`; resend OTP |
| `CreatePassword` | `create-new-password` | `screens/Auth/CreateNewPassword/index.tsx` | `passwordReset.resetPassword` → toast → `sign-in` |
| `PasswordResetSuccess` | *(missing today)* | **New screen recommended** | FYNGO has dedicated success screen; Find uses toast only. Add route `password-changed-success` (already in shared types) or keep toast — **product decision** |
| `Splash` | N/A (Find uses `SplashScreen` + `Onboarding`) | Out of Phase 1 | — |

**Sign-up OTP note:** Find uses an **internal step** inside `SignUp/index.tsx`. FYNGO uses a **separate** `VerifyOTP` screen. For pixel parity with Figma sign-up flow, either split Find sign-up into a second route or style the inline OTP step to match FYNGO `VerifyOTP` — **product decision** (default: keep Find flow, apply FYNGO visuals to inline OTP).

### 4.2 Navigation name adapter

| Fingo UI `navigation.navigate` | Find equivalent |
|-------------------------------|-----------------|
| `ForgotPassword` | `forget-password` |
| `VerifyOTP` | `verify-otp` + `{ email }` |
| `CreatePassword` | `create-new-password` + `{ email, otp }` |
| `PasswordResetSuccess` | `password-changed-success` (if implemented) or `sign-in` |
| `SignUp` | `sign-up` |
| `SignIn` | `sign-in` |
| Reset to main app | `AppTabs` or `AgeVerification` (not `Main`) |

### 4.3 Files to port from `fingo-ui` (auth phase)

**Core module (copy or shared package):**

```text
hooks/useFigmaScale.ts
hooks/useFigmaFonts.ts
utils/figmaScale.ts
theme/figmaTheme.ts
theme/fonts.ts
screens/Auth/AuthLayout.tsx
screens/Auth/authFigmaUi.tsx
screens/Auth/authAssets.ts
screens/Auth/signInAssets.ts
screens/Auth/signUpAssets.ts
screens/Auth/forgotPasswordAssets.ts
screens/Auth/verifyOtpAssets.ts
screens/Auth/passwordResetSuccessAssets.ts
assets/fonts/GeneralSans-*.ttf
assets/icons/auth/**
assets/images/auth/**
assets/images/background image this was commen on all screen.png
```

**Find files to keep (logic only):**

```text
services/auth.ts
services/sessionManager.ts
services/session.ts
services/passwordReset.ts
services/user.ts
services/apiConfig.ts
utils/googleAuth.ts
components/Toast.tsx
components/CustomAlert.tsx
screens/Auth/AuthKeyboardAwareScrollView.tsx  → may merge with AuthLayout keyboard behavior
```

**Find files to deprecate after migration:**

```text
screens/Auth/authTheme.tsx      (mint theme)
screens/Auth/styles.ts          (green card styles)
screens/Auth/index.tsx          (legacy monolith — already unused)
```

### 4.4 Dependencies to add to `apps/find`

From `fingo-ui/package.json` (auth-related):

- `react-native-svg` + `react-native-svg-transformer` (SVG icons)
- `expo-font` (General Sans — may already exist)
- Ensure `react-native-keyboard-aware-scroll-view` (Find already uses it)

Update `apps/find/metro.config.js` for SVG transformer if not present.

### 4.5 Per-screen acceptance criteria

- [ ] Visual match to FYNGO Figma frame (colors, spacing, fonts, mascots, icons)
- [ ] `useFigmaScale` applied; no hardcoded 428px widths without `u()`
- [ ] All existing API calls still fire on the same user actions
- [ ] Error toasts / `CustomAlert` still work (session conflict, wrong password, network)
- [ ] Google sign-in/up button triggers `authenticateWithGoogle`
- [ ] Loading states on primary CTAs during API calls
- [ ] Keyboard: fields scroll above keyboard; safe areas respected
- [ ] No new env vars; existing `EXPO_PUBLIC_GOOGLE_*_CLIENT_ID_FIND` unchanged

---

## 5. Backend integration map (do not break)

```text
Sign In
  POST /auth { authType: local, username, password }
  POST /session { authToken, force? }
  → AsyncStorage authInfo { token, user }

Sign Up
  POST /users/send-verification-code
  POST /users/verify-email
  POST /users { userDetails }
  → same auth + session as sign-in

Forgot password
  POST /password-reset/forgot-password
  → verify-otp (client) → create-new-password
  POST /password-reset/reset-password
  → sign-in + toast

Google
  POST /auth { authType: google, idToken, clientApp: 'find' }
  → session.start
```

**401 handling:** `apiConfig.ts` clears session → `session.triggerInvalidation()` → `App.tsx` resets to `sign-in`.

---

## 6. Recommended implementation order (auth)

1. **Infrastructure** — fonts, `useFigmaScale`, `figmaTheme`, metro SVG, font gate in `App.tsx`
2. **Shared auth UI** — `AuthLayout` + `authFigmaUi` + `authAssets`
3. **Sign In** — highest traffic; validates full pipeline
4. **Forgot Password** → **Verify OTP** → **Create Password** → **Password Reset Success**
5. **Sign Up** (including inline OTP styling)
6. **Regression pass** — full auth flows on device + API error paths

---

## 7. Future phases (out of scope for Phase 1)

| Phase | Area | Fingo UI location |
|-------|------|-------------------|
| 2 | Onboarding / splash | `Splash`, Find `Onboarding/` |
| 3 | Main tabs + Home | `MainTabNavigator`, `screens/Home/` |
| 4 | Deals / Smart Basket | `screens/Deals/` |
| 5 | Rewards | `screens/Rewards/` |
| 6 | Scan | `screens/Scan/` |
| 7 | Profile / settings | `screens/Profile/` |

---

## 8. Architecture decisions (pending product confirmation)

| # | Question | Options | Recommendation |
|---|----------|---------|----------------|
| A | Where to host shared FYNGO UI code? | (1) Copy into `apps/find` (2) `packages/fingo-ui-core` | Start with copy into `apps/find/screens/Auth/figma/`; extract package when Phase 2+ repeats patterns |
| B | Password reset success | Dedicated screen vs toast | Implement FYNGO `PasswordResetSuccess` + register `password-changed-success` route (type already exists) |
| C | Sign-up OTP | Separate route vs inline step | Keep inline step; style like FYNGO VerifyOTP to avoid backend/nav changes |
| D | Brand name in UI | "Find" vs "FYNGO" | Confirm with product — Figma says FYNGO |
| E | Login success | Find uses modal; FYNGO goes straight to app | Keep Find modal behavior; optionally restyle modal to FYNGO |
| F | Age verification / interest onboarding | Pre-main flow | Keep existing Find screens; restyle in Phase 2 |

---

## 9. Agent workflow checklist

When implementing one auth screen:

1. Read **this document** and the target Find screen (`index.tsx`) for handlers.
2. Read the matching FYNGO screen and `*Assets.ts` in `apps/fingo-ui`.
3. Do **not** copy FYNGO `navigation` or `goToHome()` mocks.
4. Do **not** edit `.cursor/rules/AGENT-READY-PASTE-FIGMA-URL-TO-BEGIN.mdc` or Figma MCP rules.
5. Port UI only; run `pnpm --filter find start` and test against `https://api.adipelli.com` or local backend.
6. Document screen status in §10 below.

---

## 10. Progress tracker

| Screen | UI ported | Logic wired | QA |
|--------|-----------|-------------|-----|
| Infrastructure (fonts, scale, svg) | ✅ | — | ⬜ device |
| AuthLayout + authFigmaUi | ✅ | — | ⬜ device |
| Sign In | ✅ | ✅ | ⬜ device |
| Sign Up (+ OTP step) | ✅ | ✅ | ⬜ device |
| Forgot Password | ✅ | ✅ | ⬜ device |
| Verify OTP (reset) | ✅ | ✅ | ⬜ device |
| Create New Password | ✅ | ✅ | ⬜ device |
| Password Reset Success | ✅ | ✅ | ⬜ device |

---

## 11. Related paths quick reference

```text
apps/find/App.tsx
apps/find/screens/Auth/
apps/find/services/sessionManager.ts
packages/shared-types/src/navigation.ts

apps/fingo-ui/screens/Auth/
apps/fingo-ui/navigation/AuthNavigator.tsx
apps/fingo-ui/theme/figmaTheme.ts
apps/fingo-ui/AGENTS.md          ← FYNGO UI shell docs (do not replace)
```
