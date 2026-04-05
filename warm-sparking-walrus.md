# Plan: Premium ScanReceipt UI Redesign

## Context
The ScanReceipt screen handles coffee receipt scanning for the loyalty streak program in `apps/find`. While the logic and animations are solid, the UI needs a premium, engaging redesign to feel like a top-tier loyalty app. The goal: make every state feel rich, celebratory, and motivating — especially the success state.

**All existing logic is preserved.** This is a pure UI/visual upgrade.

---

## Critical File
`apps/find/screens/CoffeeStreak/ScanReceipt.tsx` — 1904 lines, single-file component

---

## Design System Tokens (consistent with rest of app)
- **Deep green bg**: `#0F2E1A` | **Brand green**: `#166534` | **CTA green**: `#16A34A` | **Bright green**: `#4ADE80`
- **Amber streak**: `#F97316` / `#FDE68A` / `#FCD34D`
- **Slate text**: `#0F172A` (primary) → `#64748B` (muted)
- **Card**: white, `borderRadius: 14–18`, `borderColor: #E2E8F0`, shadow `#0F172A` opacity 0.07

---

## Phase 1 — Camera State

### Changes:
1. **4-panel vignette** — Replace no-op `vignette` View with 4 absolute Views:
   - `vignetteTop`: `height: 160, bg: rgba(15,46,26,0.62)`
   - `vignetteBottom`: `height: 220, bg: rgba(0,0,0,0.70)`
   - `vignetteLeft/Right`: `width: 50, bg: rgba(0,0,0,0.38)`

2. **Corner brackets upgrade**:
   - Size: `30→36px`
   - Color: `#FFFFFF → #22C55E`
   - Add iOS glow: `shadowColor: #22C55E`, `shadowRadius: 12`
   - Add `glowOpacity` Animated.Value (0.4→0.9 pulse, 1400ms offset by 700ms from main pulse)

3. **Scan line upgrade**:
   - Height: `2→3px`, color: `#4ADE80`
   - Add iOS glow: `shadowColor: #4ADE80, shadowOpacity: 0.95, shadowRadius: 14`
   - Add bloom sibling View (height 16, opacity 0.08 green, same Y translation)

4. **`StorePill` component** (new, inline) — floating pill below header:
   - `bg: rgba(15,46,26,0.85)`, `borderRadius: 999`, `borderColor: rgba(34,197,94,0.35)`
   - Coffee icon + storeName text
   - Entry: spring from `translateY: -8 → 0`, `opacity: 0→1`, 200ms delay

5. **Capture button press animation**:
   - New `captureBtnScale` ref in main component
   - `onCapturePressIn` → spring to 0.92, `onCapturePressOut` → spring back to 1.0
   - Wrap button in `Animated.View` with scale transform

6. **Capture bar upgrade**:
   - Background: `rgba(0,0,0,0.55) → rgba(0,0,0,0.72)` + `borderTopLeftRadius: 20, borderTopRightRadius: 20`
   - Replace 3 static tips with a single **cycling tip pill** (`Animated.loop` crossfade every 3s)
   - Store name in amber below button: `fontSize: 11, color: #FCD34D, fontWeight: "600"`
   - Button: add subtle white glow `shadowColor: #FFF, shadowOpacity: 0.25, shadowRadius: 14`

---

## Phase 2 — Preview State

### Changes:
1. **Full-bleed image** — Remove padding from `previewScreen`, make image `absoluteFillObject` (edge-to-edge)

2. **Bottom sheet overlay** — New `previewBottomSheet` View:
   - `position: absolute, bottom: 0, left: 0, right: 0`
   - `bg: rgba(15,22,34,0.88)`, `borderTopRadius: 24`
   - Drag indicator pill at top (36×4, `bg: rgba(255,255,255,0.2)`)

3. **`QualityIndicators` component** (new, inline) — replaces `checklistCard`:
   - 3 tiles in a row: Store Name | Today's Date | Coffee Item
   - Each: `bg: rgba(255,255,255,0.08)`, `borderRadius: 14`, icon + label + pulsing green dot
   - Staggered entry: `opacity: 0→1`, `translateY: 8→0`, delays [0, 80, 160]ms

4. **Button styles**:
   - Retake: `bg: rgba(255,255,255,0.12)`, `borderColor: rgba(255,255,255,0.18)`, white text
   - Submit: add `borderWidth: 1, borderColor: rgba(255,255,255,0.2)`, `paddingVertical: 16`

---

## Phase 3 — Processing State (Dark "AI Mode" theme)

### Changes:
1. **Dark overlay**: `rgba(248,250,252,0.96) → rgba(10,20,14,0.94)`

2. **Dark glass card**:
   - `bg: #0F2E1A`, `borderColor: rgba(34,197,94,0.2)`, `borderRadius: 28`
   - Shadow: `shadowColor: #000, shadowOpacity: 0.45, shadowRadius: 30`

3. **Dual concentric rings**:
   - Inner: existing 8 dots, color `rgba(74,222,128,0.65)` (was `#BBF7D0`), spins clockwise
   - Outer: new 12 dots at radius 54, color `rgba(74,222,128,0.3)`, spins counter-clockwise (new `iconRotateReverse` value at 12s, `outputRange: ["0deg","-360deg"]`)

4. **Progress track between steps**:
   - 2px vertical line behind step dots column
   - Unfilled: `rgba(255,255,255,0.08)`, Filled: `#16A34A`
   - `trackFillHeight` Animated.Value grows on phase change (uses `useNativeDriver: false` — layout prop)

5. **AI badge** — new amber pill above title: "AI Analysis" + Zap icon

6. **Color updates for dark theme**:
   - `processingTitle/Subtitle`, `stepLabel/Active/Done`, `stepRowActive`, `stepDot` — all updated for dark bg (see StyleSheet table above)

---

## Phase 4 — Success State (Celebratory)

### Changes:
1. **Particle burst** — 8 animated "confetti dots":
   - `PARTICLE_TARGETS` constant (8 fixed positions + colors: orange/amber/green/white)
   - `particleAnims` ref: array of `{x, y, op}` Animated.Values
   - Animate after checkScale spring: spring to target XY + fade opacity 1→0 at 700ms
   - Renders as `position: absolute` inside `resultIconArea`

2. **`StreakMilestoneCard` component** (new, inline) — replaces `streakUpdatePill`:
   - Amber card: `bg: #FFFBEB, borderColor: #FDE68A, borderRadius: 18`
   - Title: Flame icon + "Day X of 7" in `fontWeight: "900", color: #92400E`
   - 7 dot progress track — filled circles for completed days, empty for remaining
   - Current day dot: spring scale 0→1.15→1 on mount
   - Footer: "X more days to your reward" in `color: #B45309, fontSize: 12`
   - Entry: `milestoneY` (12→0) + `milestoneOp` (0→1), 450ms delay

3. **Outer halo ring** behind success circle:
   - 116×116 circle, `borderWidth: 3, borderColor: rgba(34,197,94,0.25)`
   - Scale: 0.8→1, opacity: 0→0.6, simultaneous with `checkScale`

4. **CTA upgrades**:
   - Primary: add `borderWidth: 1, borderColor: rgba(255,255,255,0.2)`, `paddingVertical: 16`, Flame icon prefix
   - Ghost: add `borderWidth: 1.5, borderColor: #E2E8F0, borderRadius: 14`

---

## Phase 5 — Error State (Helpful & Clear)

### Changes:
1. **`FIX_STEPS` map** (new constant) — 6 error types × 3 fix steps each

2. **`FixStepRow` component** (new, inline) — numbered step row:
   - Numbered circle with `color: accent.label`, staggered entry animation (slideX + opacity)
   - Replaces plain `helperText` paragraph in `helperCard`

3. **Error icon shape**: `borderRadius: 28 → 48` (full circle, softer feel)
   - Add outer ring at 116×116 behind the circle (same accent border color, opacity 0.5)

4. **Smart CTA labels** — new `getErrorCTALabel(type)` helper:
   - `store/date/duplicate`: "Back to Streak" (ArrowRight icon)
   - `coffee/image/generic`: "Retake Photo" (Camera icon)

5. **Badge text** — error-type-aware labels:
   - `store`: "Store Mismatch" | `date`: "Date Issue" | `coffee`: "Item Not Found"
   - `image`: "Photo Quality" | `duplicate`: "Already Counted" | `generic`: "Scan Failed"

---

## New Animated Values Summary

| Component | New Ref | Type | Usage |
|-----------|---------|------|-------|
| `ScanReceiptScreen` | `captureBtnScale` | Value(1) | Press-in/out scale on capture button |
| `StorePill` | `storePillY`, `storePillOp` | Value(-8), Value(0) | Entry spring animation |
| `QualityIndicators` | `tileOp0/1/2` | Value(0) ×3 | Staggered tile fade+slide |
| `ProcessingScreen` | `iconRotateReverse`, `trackFillHeight` | Value(0) ×2 | Counter-spin ring, progress track |
| `SuccessScreen` | `milestoneY`, `milestoneOp`, `particleAnims[]` | mixed | Milestone card entry + confetti |

---

## Implementation Notes

- **`useNativeDriver: false`** only for `trackFillHeight` (layout/height property)
- **All other new animations**: `useNativeDriver: true` (transform + opacity only)
- **No new imports needed** — all icons already imported, all RN primitives already imported
- **Android**: Shadow/glow degrades gracefully (iOS-only); visual still premium without glow
- **Single file only** — no new files, no refactoring of services or navigation

---

## Verification

1. Start dev server: `npx expo start` in `apps/find/`
2. Navigate: any store → Coffee Streak → "Scan Today's Receipt"
3. Check each state:
   - Camera: green glowing brackets, animated StorePill appears, capture button scales on press
   - Preview: full-bleed photo, dark bottom sheet, quality indicator tiles
   - Processing: dark overlay, dual rings, growing track as phases advance
   - Success: particles burst, milestone card shows day progress
   - Error: numbered fix steps, smart CTA label, rounded icon circle
4. Test on both iOS (shadows/glow visible) and Android (degraded gracefully)
