# Fingo UI — Agent workflow

**UI only.** No API, auth logic, state management, or backend. Pixel-accurate Figma → React Native.

## Rules (mandatory)

1. **Never guess design values.** Colors, fonts, spacing, shadows, gradients, border radii, and positions must come from Figma MCP output for that screen.
2. **Ask the user** when anything is missing: custom font files, PNG assets, SVG not exportable via MCP, frame width, or ambiguous layout.
3. **Reuse the theme.** New tokens go in `theme/figmaTheme.ts`, `theme/fonts.ts`, or `theme/icons.ts` once — not duplicated per screen.
4. **SVG first.** Download SVG icons from Figma MCP into `assets/icons/`. Register in `theme/icons.ts`. Do not use icon libraries unless the user approves.
5. **Scaling.** Use `useFigmaScale()` and `u(n, sx)` with `FIGMA_FRAME_WIDTH` (default 428). Match Figma pt values exactly.
6. **One screen at a time.** User shares Figma MCP code per screen. Implement that screen only; merge shared tokens into theme files.

## Folder map

```
apps/fingo-ui/
├── theme/           # Shared colors, fonts, shadows, icon registry
├── assets/
│   ├── fonts/       # .ttf / .otf from Figma
│   ├── icons/       # .svg from Figma MCP
│   └── images/      # .png from Figma MCP
├── screens/         # One folder per Figma screen
├── components/ui/   # Reusable Figma-aligned UI pieces
├── hooks/           # useFigmaScale, useFigmaFonts
└── utils/figmaScale.ts
```

## Per-screen checklist

1. Read Figma MCP output (layout, typography, effects, assets).
2. Download SVG/PNG via MCP → save under `assets/`.
3. Add fonts to `assets/fonts/` and register in `theme/fonts.ts`.
4. Merge new global tokens into `theme/figmaTheme.ts`.
5. Implement screen under `screens/` using exact Figma numbers.
6. Replace placeholder route in `navigation/RootNavigator.tsx` if needed.

## Run

```bash
pnpm --filter fingo-ui start
```

## Fyngo Sign In (93:175)

- Frame: 428 × 926
- Font: General Sans (Variable) — `assets/fonts/GeneralSans-Variable.ttf`
- Primary: `#fe5200`
- Auth assets: `assets/images/auth/*` from Figma MCP

## Starting point

Auth Sign In implemented. Next screens: share Figma MCP node per screen.
