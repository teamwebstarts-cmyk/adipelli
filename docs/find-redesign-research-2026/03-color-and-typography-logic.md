# Color + Typography Logic (Applied to Your Existing Palette)

## 1) Why this logic is needed

Your current palette is solid. The redesign opportunity is not new colors, but stricter role assignment.
Most UI inconsistency comes from uncontrolled color usage, not weak brand colors.

## 2) Practical role mapping

### Identity and action
- `#166534` for primary CTA and active highlights.
- `#14532D` for high-contrast dark containers and pressed states.
- `#15803D` for supporting positive emphasis.

### Urgency and momentum
- `#EA580C` for expiring deals and urgency chips.
- `#F97316` for urgency hover/secondary urgency accents.

### Special program layer
- `#7C3AED` only for exceptional highlights (limited badges/program themes).

## 3) Semantic states (strictly separated)

- Success: `#16A34A`
- Warning: `#F59E0B`
- Error: `#DC2626`
- Info: `#0EA5E9`

Do not mix semantic state colors with marketing accents in the same component.

## 4) Surface strategy

- Keep backgrounds bright and neutral for scan speed.
- Use white cards with subtle border and selective shadow.
- Use tinted surfaces only for distinct state groups (e.g., warning containers).

### Controlled modern effects

- Glassmorphism allowed only on hero overlays (wallet/reward moments).
- Avoid glass surfaces on forms, list rows, and dense operational screens.
- Subtle tactile/neumorphic press states allowed only for toggles and scan capture controls.

## 5) Text hierarchy logic

Each card should have:

1. primary value line (largest contrast and weight),
2. contextual detail line (secondary),
3. meta/state line (small, muted, still legible).

## 6) Recommended type emphasis in deal UI

- Savings amount: strongest weight.
- Deal title/store: second strongest.
- Conditions/meta: medium/low emphasis.
- Tiny legal text must remain readable and tappable if interactive.

## 7) Dual-app typography density

`find`:

- More breathing room, stronger emotional emphasis on reward values.
- Heavier use of display values for streak/wallet/rewards.

`cart-sync`:

- Tighter rows are acceptable.
- Prioritize data scanability over expressive typography.
- Keep labels explicit and compact.

## 8) Dark mode readiness

If dark mode is introduced later:

- Keep semantic role names the same.
- Swap token values per theme, never hardcode component hex.
- Validate all status and CTA contrast in both themes.

Material reference:
- https://m3.material.io/styles/color/roles
