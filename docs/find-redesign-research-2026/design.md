# ADIPELLI DESIGN SYSTEM v2.1

Single source of truth for redesign decisions across:

- `find` (B2C shopper app)
- `cart-sync` (B2B merchant app)

This revision integrates your expanded strategy, then filters it through evidence quality so the result is both ambitious and implementation-safe.

---

## 0) Product and UX philosophy

Core loop:

`discover deals -> shop -> scan/prove purchase -> earn rewards -> better campaigns -> better offers`

Design principles:

1. Utility-first clarity (one primary job per screen)
2. One dominant action per viewport
3. Trust before conversion (show constraints before CTA)
4. Progressive disclosure (show now, reveal on demand)
5. Fast scanability (< 2 seconds to orient)
6. Motion explains state, not decoration

App personality split:

- `find`: warm, reward-driven, lower density
- `cart-sync`: operational, status-first, higher density

---

## 1) Brand colors and semantic logic

Locked brand colors (unchanged):

- `primary` `#166534`
- `primaryLight` `#15803D`
- `primaryDark` `#14532D`
- `accent` `#EA580C`
- `accentLight` `#F97316`
- `highlight` `#7C3AED` (restricted)

Semantic colors:

- `success` `#16A34A`
- `warning` `#F59E0B`
- `error` `#DC2626`
- `info` `#0EA5E9`

Neutrals:

- `bgPrimary` `#F6F8F7`
- `bgSecondary` `#F1F5F9`
- `bgTertiary` `#F8FAFC`
- `surface` `#FFFFFF`
- `borderDefault` `#E2E8F0`
- `borderSubtle` `#EEF2F7`
- `textPrimary` `#111827` or `#0F172A`
- `textSecondary` `#6B7280` or `#64748B`
- `textMuted` `#94A3B8` or `#9CA3AF`

Rules:

- Green = brand and primary actions
- Orange = urgency/reward momentum only
- Purple = exclusive/highlight moments only
- No new hue without system update
- No color-only state signaling

Approved gradients:

- Header: `#166534 -> #14532D`
- Wallet hero: `#166534 -> #15803D`
- Reward progress: `#EA580C -> #F97316`
- Urgency badge: `#EA580C -> #DC2626` (small surfaces only)

---

## 2) Typography system

Use system fonts (iOS SF / Android Roboto) for clarity and rendering performance.

Scale:

- Display (KPI totals): `28-36`, `800-900`, tight tracking
- Screen title: `18-22`, `800`
- Section title: `15-18`, `700`
- Card/body primary: `14-15`, `600`
- Supporting body: `12-13`, `500`
- Meta/chip: `9-11`, `700`, uppercase only for status
- Button label: `14-15`, `700`

Rules:

- One dominant title per section
- Reward/value numbers are highest emphasis
- Supporting text never stronger than title
- Do not use muted text for critical status

---

## 3) Spacing, radius, and depth

Spacing scale: `4, 8, 12, 16, 20, 24, 32`

Layout defaults:

- Screen horizontal padding: `16`
- Card padding: `16` (`12` allowed in `cart-sync` dense rows)
- Bento gap: `10-12`

Radius:

- Inputs: `10`
- Buttons: `12`
- Standard cards: `16`
- Hero cards/sheets: `20-24`
- Pills/chips: `999`

Elevation:

- Level 0: flat
- Level 1: subtle headers/dividers
- Level 2: standard cards and primary CTA
- Level 3: FAB and floating controls
- Level 4: modals/sheets

No heavy nested shadows.

---

## 4) Bento, glass, and modern style usage

### Bento grid (adopted with guardrails)

Use bento for hierarchy, not decoration:

- 1 hero block
- 2-3 supporting KPI blocks
- one task/value block
- then list/rails

Bento is a pattern decision, not a hard mandate for every screen.

### Glassmorphism (controlled)

Allowed:

- wallet/reward hero overlays
- floating context pills
- select toasts/sheets

Not allowed:

- dense lists
- forms
- primary navigation surfaces

### Tactile/neumorphic touches (very limited)

Only for:

- toggle controls
- scan capture button press state

---

## 5) Component contract

### Universal card anatomy

1. title/identity row
2. core value block
3. optional status/action row

### Required components

- HeroCard, KPICard, DealCard, StoreCard, TaskCard
- Primary/Secondary/Tertiary/Danger/Accent buttons
- StatusChip, DistanceChip, PointsPill, NotificationBadge
- SearchField, TextField
- ProgressBar, CircularProgress
- Skeleton, EmptyState, ErrorState, OfflineBanner

### Action hierarchy

- Primary CTA: one max per viewport
- Secondary CTA: optional/reversible
- Tertiary CTA: navigational or low-priority
- Danger CTA: destructive actions only, modal-confirmed

---

## 6) Navigation and templates

Bottom nav: 5 tabs per app, with strong active state and predictable placement.

`find` tabs:
Home / Deals / Rewards / Wallet / Profile

`cart-sync` tabs:
Dashboard / Inventory / Demand / History / Store

Header:

- gradient brand surface
- consistent back affordance
- centered title pattern
- contextual right action or spacer

See `04-screen-patterns-find-app.md` for complete zone-by-zone templates.

---

## 7) Motion and feedback system

Core timings:

- screen enter: `280-320ms`
- tab indicator: `180-220ms`
- card stagger: `60-80ms` per item (first 5 only)
- button press: `~80ms` + spring return
- bottom sheet open: `~320ms`
- skeleton shimmer: `~1200ms`

Reward moments in `find` may use richer celebration animation + haptics.
`cart-sync` should remain functional and minimal.

Respect reduced-motion settings.

---

## 8) Accessibility baseline (non-negotiable)

- WCAG 2.2 target size baseline: 24 with spacing exception
- Product standard target: 44 minimum for key controls
- Contrast compliant text on all action and state surfaces
- state communication = color + icon + text
- screen reader labels on every actionable icon
- dynamic type support without clipping

References:

- https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
- https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html

---

## 9) States: loading, empty, error, offline

Loading:

- skeleton first, not spinner-only for content loads

Empty:

- explain why empty + provide one best next action

Error:

- what failed + retry + fallback path

Offline:

- persistent but non-blocking status banner + cached mode messaging

---

## 10) Personalization and loyalty mechanics

Personalization rules:

- explain why recommendation appears
- allow preference controls (distance/category/notification intensity)
- avoid over-personalizing entire viewport

Loyalty rules:

- always show progress and next milestone
- always show expiry for time-sensitive benefits
- show points and monetary equivalent where feasible
- reward micro-feedback on successful earn events

---

## 11) Evidence confidence notes

This spec includes both:

- high-confidence standards (WCAG, NN/g, Baymard, Material, Deloitte, McKinsey)
- directional trend ideas (bento ubiquity, stylistic trends)

For strict business KPI commitments, use only high-confidence claims.
See `05-claim-validation-notes.md`.

---

## 12) Definition of done

A redesigned screen is complete only if:

- token-compliant (no hardcoded new colors)
- hierarchy-compliant (one dominant action)
- state-complete (loading/empty/error/success)
- accessibility-compliant
- motion-compliant (meaningful and optional)
- analytics-ready (tracks key conversion events)

---

## 13) Do-not list

- Do not create one-off mini themes
- Do not hardcode hex values in feature screens
- Do not use purple as base CTA/nav
- Do not use spinner-only for content loading
- Do not hide expiry, constraints, or redemption conditions
- Do not rely only on color for status
- Do not flood screen with equal-weight CTAs
