# Design System - Adipelli

## Purpose
- This file is the source of truth for front-end UI decisions across Adipelli.
- It exists to keep screens consistent in style, behavior, and logic when building future features.
- Apply this to:
  - `apps/find` (customer-facing app)
  - `apps/cart-sync` (store-facing app)
  - Any UI surface added under `apps/service-backend` ecosystem tools.

## How to Use This File
- Read this file before creating any new screen.
- Follow tokens and patterns first, then adapt for feature-specific needs.
- If a new reusable pattern is introduced, update this file in the same PR.
- If a one-off exception is needed, add a short note to the decisions log.

## Product UI Philosophy
- Utility-first mobile UI with strong visual clarity.
- Friendly but practical tone.
- Fast scanability over decorative complexity.
- Consistent interaction patterns across customer and store apps.

---

## 1) Theme Tokens (Canonical)

### 1.1 Brand Colors
- `primary`: `#166534`
- `primaryLight`: `#15803D`
- `primaryDark`: `#14532D`
- `accent`: `#EA580C`
- `accentLight`: `#F97316`

### 1.2 Semantic Colors
- `success`: `#16A34A`
- `warning`: `#F59E0B`
- `error`: `#DC2626`
- `info`: `#0EA5E9`
- `highlightSecondary` (limited use): `#7C3AED`

### 1.3 Neutral Colors
- Background range: `#F6F8F7`, `#F1F5F9`, `#F8FAFC`
- Card/surface: `#FFFFFF`
- Border default: `#E2E8F0` (alternate subtle: `#EEF2F7`)
- Text primary: `#111827` or `#0F172A`
- Text secondary: `#6B7280` or `#64748B`
- Text muted: `#94A3B8` or `#9CA3AF`

### 1.4 Color Priority Rules
- Primary green = default for main actions and identity.
- Orange = emphasis and momentum states.
- Purple = special highlight only, not base CTA color.
- No new brand hue should be introduced without updating this document.

---

## 2) Typography Contract

### 2.1 Font System
- Current implementation uses platform system fonts (React Native default stack).
- Hierarchy is controlled via size, weight, spacing, and contrast.

### 2.2 Type Scale
- Screen title: `17-20`, weight `800`
- Section/card title: `14-18`, weight `700-900`
- Body copy: `12-14`, weight `500-600`
- Meta/chips/badges: `9-11`, weight `700`

### 2.3 Typography Rules
- One dominant title per screen section.
- Never make supporting text visually stronger than section title.
- KPI numbers can use heavier weight and tighter spacing for prominence.
- Use uppercase labels sparingly for small meta tags only.

---

## 3) Layout, Spacing, Radius, Depth

### 3.1 Spacing Scale
- Base unit: `8`
- Micro step: `4`
- Common values: `4, 8, 10, 12, 14, 16, 18, 24, 32`

### 3.2 Layout Rhythm
- Screen horizontal padding: `14-16`
- Card padding: `16-18`
- Between stacked cards/sections: `10-16`
- Tight horizontal row spacing (icon + text): `4-8`

### 3.3 Radius Scale
- Inputs/small controls: `8-10`
- Buttons/chips: `12-14`
- Cards/sheets: `18-24`
- Circular elements: `999`

### 3.4 Shadow and Elevation
- Use soft shadow on key hierarchy surfaces only:
  - top header container
  - major cards
  - primary CTA
  - modal overlays
- Avoid stacked heavy shadows on nested child blocks.

---

## 4) Motion and Animation Standards

### 4.1 Animation Intent
- Motion should explain state changes, not decorate.
- Use animation to guide attention to what changed.

### 4.2 Easing and Durations
- Entry/slide/fade in: `Easing.out(Easing.cubic)`, `220-500ms`
- Pulse loops: `Easing.inOut(Easing.sin)`, `900-2200ms`
- Tab indicator: `180-260ms`
- Staggered card/item entry delay: `50-90ms` per item

### 4.3 When to Animate
- Screen load entry
- Tab change indicator
- Status transitions (loading/success/error)
- Live indicators and progress emphasis

### 4.4 When Not to Animate
- Do not animate every element on screen.
- Do not run multiple loops unless each has clear state meaning.
- Avoid long blocking transitions before user can act.

---

## 5) Header, Footer, Navigation Patterns

### 5.1 Header Pattern
- Dark primary header background.
- Left: back button in rounded translucent square.
- Center: title and optional subtitle.
- Right: optional contextual badge/summary, otherwise spacer.

### 5.2 Footer Pattern
- Use minimal footer only when useful:
  - powered-by text
  - legal micro text
  - low-priority context
- Footer should never compete with primary action area.

### 5.3 Navigation Behavior
- Back should be consistent placement and hit area.
- Main CTA should appear in predictable location per screen type.
- Screen transitions should preserve context (no jarring structure changes).

---

## 6) Component Standards

### 6.1 Cards
- White background + subtle border + medium radius + soft shadow.
- Card structure:
  1. title row
  2. core content
  3. optional helper/action row

### 6.2 Buttons and Action Hierarchy
- **Primary CTA**
  - Filled green background
  - White text/icon
  - Used once per main viewport when possible
- **Secondary CTA**
  - Neutral background or outlined style
  - Lower priority than primary
- **Tertiary/Text Action**
  - Inline text or minimal icon+text
  - For optional actions only

### 6.3 Button Logic Rules
- If action advances the main user flow, make it primary.
- If action is optional or reversible, make it secondary.
- If action is informational/navigation-only, make it tertiary.
- Disabled state must remove emphasis (lower contrast, lower shadow).

### 6.4 Inputs and Forms
- Rounded field container with clear border.
- Placeholder readable but lower contrast than entered value.
- Error state requires:
  - visible color change
  - helper text
  - clear recovery action

### 6.5 Chips, Badges, Pills
- Compact, one-line labels.
- Prefer icon+text for statuses.
- Dot+label pattern recommended for live/active/inactive states.

### 6.6 Lists and Rows
- Keep row anatomy consistent:
  - leading visual
  - content block
  - trailing meta/action
- Use subtle dividers where needed.

### 6.7 Modals and Overlays
- Use for high-priority feedback only (processing/success/error/confirmation).
- Must include clear next action.
- Overlay depth should be stronger than base cards.

---

## 7) Screen Templates for Future Screens

### 7.1 Template A: Dashboard Screen
1. Header
2. Status/program summary card
3. KPI cards row
4. Primary workflow card
5. Secondary settings/help blocks
6. Footer note (optional)

### 7.2 Template B: Form/Setup Screen
1. Header
2. Intro helper text
3. Form fields grouped in cards
4. Validation hint area
5. Primary save/continue button
6. Secondary cancel/back action

### 7.3 Template C: Scanner/Camera Screen
1. Overlay header
2. Framing guidance
3. Capture controls fixed bottom
4. Preview state with action sheet
5. Processing/success/error overlays

### 7.4 Template D: List/History Screen
1. Header
2. Filters/tabs (if needed)
3. List card rows
4. Empty state fallback
5. Secondary action/footer

---

## 8) App-Specific Alignment Notes

### 8.1 `find` App
- Keep customer-facing flows emotionally clear and fast.
- Emphasize guidance, progress, and immediate next step.
- Feedback messaging must be simple and actionable.

### 8.2 `cart-sync` App
- Keep store-facing screens operational and confidence-oriented.
- Prioritize status visibility, controls, and management actions.
- Use clearer information density for admin-like tasks.

### 8.3 Shared Between Both Apps
- Same tokens and spacing system.
- Same header pattern.
- Same action hierarchy rules.
- Similar card anatomy and feedback design.

---

## 9) Accessibility and Quality Baseline
- Touch targets: minimum around `44x44`.
- Ensure text contrast against tinted backgrounds.
- Never rely on color only for critical state.
- Pair icon states with text labels.
- Keep key actions reachable and visually obvious.

---

## 10) Implementation Mapping (Current)
- Theme tokens:
  - `apps/find/theme/colors.ts`
  - `apps/cart-sync/theme/colors.ts`
- Major pattern references:
  - `apps/find/screens/CoffeeStreak/index.tsx`
  - `apps/find/screens/CoffeeStreak/ScanReceipt.tsx`
  - `apps/cart-sync/screens/CoffeeStreakProgram/index.tsx`

These files are current pattern references, not feature restrictions.

---

## 11) New Screen Definition of Done
- [ ] Uses approved theme tokens
- [ ] Follows type scale and hierarchy
- [ ] Uses spacing/radius/depth standards
- [ ] Uses proper action priority (primary/secondary/tertiary)
- [ ] Includes loading/empty/error states
- [ ] Includes clear next action after error/success
- [ ] Matches shared header/navigation patterns
- [ ] Updates this design file if adding reusable new pattern

---

## 12) Do Not
- Do not create one-off mini themes per feature.
- Do not mix inconsistent radius scales in the same app.
- Do not invent new button hierarchy rules per screen.
- Do not use icon-only critical actions.
- Do not add animation with no state meaning.

---

## Decisions Log
| Date | Decision | Rationale |
|------|----------|-----------|
| 2026-04-02 | Created global Adipelli design system file | Keep all apps aligned on one UI language and avoid theme/layout drift |
| 2026-04-02 | Expanded design system into implementation handbook | Make future screen creation faster, consistent, and predictable across apps |
