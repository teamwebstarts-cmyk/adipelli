# FYNGO UI — Figma → React Native (Expo)

**UI only.** Pixel-accurate Figma → React Native. No API, auth logic, or backend.

## Run

```bash
pnpm install
pnpm --filter fingo-ui start
# or from repo root:
pnpm start:fingo-ui
```

## Workflow (per screen)

1. User shares Figma frame URL → agent runs **full MCP inspection** (6 steps).
2. Download SVG/PNG/fonts via MCP → `assets/`.
3. Merge tokens into `theme/figmaTheme.ts`, `theme/fonts.ts`, `theme/icons.ts`.
4. Implement screen under `screens/` using `useFigmaScale()` + exact Figma values.
5. Replace placeholder route if the screen was stubbed.

## App structure

```
apps/fingo-ui/
├── App.tsx                 # SafeArea + fonts + navigation root
├── navigation/
│   ├── AppNavigator.tsx    # Auth stack | Main tabs
│   ├── AuthNavigator.tsx   # Screens 01–06, 34
│   ├── MainTabNavigator.tsx
│   ├── HomeNavigator.tsx   # Screens 07–14
│   ├── DealsNavigator.tsx  # Screens 15–20
│   ├── RewardsNavigator.tsx
│   ├── ScanNavigator.tsx
│   └── ProfileNavigator.tsx
├── screens/                # One folder per Figma screen
├── components/
│   ├── common/             # PrimaryButton, InputField, Card
│   └── ui/                 # FigmaScreen, PlaceholderScreen
├── theme/                  # colors, typography, spacing, shadows, figmaTheme
├── hooks/                  # useFigmaScale, useFigmaFonts
└── assets/
    ├── fonts/
    ├── icons/
    └── images/
```

## Asset folders (per screen)

Use **screen-scoped** folders so assets are easy to find:

```
assets/
├── icons/auth/
│   ├── sign-in/          # Figma 504:1328 — icon-email.svg, icon-lock.svg, …
│   └── sign-up/          # Figma 93:432 — icon-name.svg, icon-email.svg, …
└── images/auth/
    ├── sign-in/          # header-bg.png, mascot-fox.png, …
    └── sign-up/          # header-bg.png (shared sunset hero)
```

Register imports in `screens/Auth/authAssets.ts` (Sign In) or `screens/Auth/signUpAssets.ts` (Sign Up).

## Screen inventory (34)

| # | Screen | Route | Status |
|---|--------|-------|--------|
| 01 | Sign In | Auth → SignIn | **Implemented** |
| 02 | Forgot Password | Auth → ForgotPassword | **Implemented** (Figma 504:1472) |
| 03 | Verify OTP | Auth → VerifyOTP | Placeholder |
| 04 | Create New Password | Auth → CreatePassword | Placeholder |
| 05 | Password Reset Success | Auth → PasswordResetSuccess | Placeholder |
| 06 | Sign Up | Auth → SignUp | **Implemented** (Figma 93:432) |
| 07–14 | Home flow | HomeTab stack | Placeholder |
| 15–20 | Deals | DealsTab stack | Placeholder |
| 21–24 | Rewards | RewardsTab stack | Placeholder |
| 25–27 | Scan | ScanTab stack | Placeholder |
| 28–33 | Profile / settings | ProfileTab stack | Placeholder |
| 34 | Splash / Onboarding | Auth → Splash | Placeholder |

## Figma defaults

- Frame: **428 × 926** (Sign Up: **428 × 1003**)
- Primary: `#fe5200`
- Font: **General Sans Variable** — `assets/fonts/GeneralSans-Variable.ttf`
- Scaling: `useFigmaScale()` → `u(n)` for Figma pt values
- Sign Up node: `93:432` | Sign In node: `504:1328`

## Dev toggles

- `navigation/AppNavigator.tsx` → `DEV_INITIAL_ROUTE`: `'Auth'` (default) or `'Main'` to preview tabs.

## Agent rules

See `.cursor/rules/AGENT-READY-PASTE-FIGMA-URL-TO-BEGIN.mdc` — never guess design values; always inspect Figma MCP first.
