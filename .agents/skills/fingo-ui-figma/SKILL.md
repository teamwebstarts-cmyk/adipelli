---
name: fingo-ui-figma
description: Pixel-accurate Figma-to-React-Native for apps/fingo-ui. UI only — no backend. Use when implementing Figma screens in Fingo UI, adding theme tokens, or downloading Figma assets via MCP.
---

# Fingo UI — Figma implementation

Read `apps/fingo-ui/AGENTS.md` before any change.

## Scope

- **In scope:** UI layout, styling, fonts, SVG/PNG assets, navigation shells, placeholders.
- **Out of scope:** API calls, auth/session, business logic, tests unless requested.

## Workflow

1. User provides Figma MCP code for **one screen**.
2. Extract: frame size, colors, typography, spacing, shadows, gradients, asset URLs/nodes.
3. Save assets to `apps/fingo-ui/assets/icons/` (SVG) or `assets/images/` (PNG).
4. Update `theme/figmaTheme.ts`, `theme/fonts.ts`, `theme/icons.ts` for reusable tokens.
5. Implement screen with `useFigmaScale()` — use exact Figma pt values via `u()`.
6. **Ask user** if font file, asset, or spec is missing — do not invent substitutes.

## Key files

| File | Purpose |
|------|---------|
| `utils/figmaScale.ts` | `FIGMA_FRAME_WIDTH`, `u()`, `figmaScale()` |
| `hooks/useFigmaScale.ts` | `{ sx, u, screenWidth }` per screen |
| `theme/figmaTheme.ts` | Colors, shadows, gradients, radii |
| `theme/fonts.ts` | Font families + expo-font requires |
| `theme/icons.ts` | SVG component registry |

## Fyngo design system (from Sign In 93:175)

| Token | Value |
|-------|-------|
| Frame | 428 × 926 |
| Primary | `#fe5200` |
| Title | `#000e12` |
| Label | `#282727` |
| Placeholder | `#c7c7c7` |
| Border | `#dddddd` |
| Field radius | 13px |
| Card top radius | 30px |
| Font | General Sans Variable (`GeneralSans-Variable.ttf`) |
| Weights | 400 Regular, 500 Medium, 600 Semibold |

Assets live in `assets/images/auth/` — always export from Figma MCP, never substitute icons.
