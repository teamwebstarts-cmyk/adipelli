# 04 - Modern Mobile UI System (2026)

## Design direction

Target style: **high-clarity, high-trust, high-momentum mobile UI**.
Not empty minimalism. Not decorative noise.

## Layout system

- 8pt spacing base with 4pt micro-adjustments.
- Modular card architecture with role-based hierarchy:
  - Hero card (intent/value)
  - Priority cards (actionable opportunities)
  - Support cards (background info)
- One dominant CTA per viewport block.
- Sticky action bars for critical flows (checkout/redeem/confirm).

## Visual hierarchy rules

1. Show primary value first (savings, reward, action outcome).
2. Show confidence metadata second (time, distance, freshness, proof).
3. Show constraints before action (expiry, conditions, limits).
4. Keep microcopy action-first (`Claim`, `Redeem`, `Retry`, `Expand`).

## Typography and readability

- 4-5 main text sizes max per screen.
- Strong contrast between primary and secondary text roles.
- Numeric value prominence for money/points/time.
- Avoid visual parity between labels and actions.

## Motion system

- Press feedback: 80-150ms
- State transitions: 150-250ms
- Panel transitions: 250-400ms
- Motion must communicate state change.
- Respect reduced-motion settings.

## Component patterns that currently work

- sticky search + quick filter chips
- horizontally scrollable high-intent rails
- context cards with confidence indicators
- bottom sheets for advanced controls
- inline validation and inline recovery
- progressive disclosure for dense conditions

## Accessibility baselines

- Minimum touch target:
  - iOS: 44x44
  - Android: 48x48dp
- Color is never the only state indicator.
- Strong contrast on all critical text.
- Screen reader labels for icon-only controls.

## Visual anti-patterns to reject

- overusing loud accent colors on every card
- too many equal-weight tiles with no action priority
- spinner-only loading on content screens
- decorative motion that delays interaction
- hidden constraint details behind deep taps
