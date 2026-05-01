# 02 - Competitor Patterns (Zomato, Flipkart, Amazon + adjacent leaders)

## Goal of this file

Capture reusable UX patterns users repeatedly respond to in high-usage commerce and food apps.
This is pattern extraction, not brand imitation.

## Zomato-style strengths (food delivery)

- **Intent-first home**: search and fast category entry are immediately available.
- **Operational clarity**: delivery estimate and contextual status are highly visible.
- **Low-friction reorder**: users can return to known behavior quickly.
- **Checkout momentum**: sticky continuation controls reduce drop-off.

Common risk to avoid:
- hidden add-ons, confusing fee perception, and manipulative upsell ordering hurt trust long term.

## Flipkart-style strengths (mass commerce India)

- **Broad-catalog navigation tuned for speed** on mixed device/network quality.
- **Trust-first enablement** (historically: payment trust, delivery confidence).
- **Deal-heavy but task-driven modules** for affordability-first users.
- **Practical mobile hierarchy**: categories + offers + utility shortcuts.

Common risk to avoid:
- excessive campaign clutter and weak error clarity can raise cognitive load.

## Amazon-style strengths (global commerce)

- **Predictive personalization depth** for repeat and high-intent behavior.
- **Strong recommendation loops** and contextual reorder paths.
- **Checkout reliability** and high expectation of post-order visibility.
- **System consistency** across enormous catalog surfaces.

Common risk to avoid:
- interface density can feel overwhelming, especially for occasional users.

## Shared patterns users like most

1. A fast path for repeat behavior.
2. Immediate confidence cues (price, ETA, reliability).
3. Visible, reachable primary action.
4. Persistent search/filter state.
5. Post-purchase loop that encourages return.

## Extracted design rules for Adipelli

- Put `best next action` at top of every major screen.
- Keep one dominant CTA in each viewport block.
- Surface constraints early (expiry, min spend, location).
- Make re-engagement obvious (revisit stores, saved deals, active streak).
- Keep checkout/redeem logic legible at a glance.

## Confidence

- Pattern-level direction: **Medium-High**
- App-specific micro-details (without full instrumented teardown): **Medium**
