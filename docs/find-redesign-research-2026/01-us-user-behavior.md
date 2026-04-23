# US User Behavior Model (Find + Cart-Sync)

## 1) Core Reality in US retail apps (2026)

US users treat retail apps as decision accelerators, not browsing toys.
They expect:

- Fast orientation in ~3-5 seconds.
- Obvious savings value without deep tapping.
- High trust signals before they commit to a store/offer.
- Personalization that feels useful, not creepy.
- Checkout/redeem flows with low cognitive load.

## 2) Practical user segments for `find`

### A. Value Maximizers (high intent, high comparison)
- Compare offers quickly, low patience for clutter.
- Need: clear "best deal near you now" ranking, trustable price proof.
- Risk: churn if deals feel old, irrelevant, or hard to redeem.

### B. Routine Shoppers (habit-driven)
- Revisit same store set weekly.
- Need: shortcut to repeat stores + personalized recurring rewards.
- Risk: if app feels like work every session.

### C) Reward Gamers (engagement-driven)
- Motivated by streaks, milestones, progress loops.
- Need: visible progress, near-goal nudges, celebratory feedback.
- Risk: confusion if reward rules are unclear.

### D) Convenience First (time-constrained)
- Wants the fastest path to "save now".
- Need: one-screen clarity, minimal filters, fewer decisions.
- Risk: abandonment on form friction or hidden details.

## 3) Trust drivers for US users in deal apps

Trust is a conversion lever, not just branding.

- Show proof density: "updated X min ago", "redeemed today", rating volume.
- Make constraints explicit: "In-store only", "Ends tonight", "Min spend".
- Avoid bait patterns: no hidden conditions after tap.
- Show transparent wallet math: earned, pending, available, expiry.

## 4) Personalization expectations

From recent loyalty trend datasets, users accept personalization when value is clear.

- Younger cohorts are highly willing to share data for better rewards.
- Personalization must explain itself: "Because you shop at X".
- Control knobs should exist:
  - notification intensity,
  - preferred categories,
  - max travel distance.

## 5) What users dislike (high churn causes)

- Dense dashboards with no clear first action.
- Too many equal-looking cards.
- Weak typography contrast and low scannability.
- CTA color overuse (everything shouting).
- Reward progress buried under generic promotions.

## 6) `cart-sync` operator behavior model (US stores)

Primary operator segments:

### A) Control-first managers
- Need instant status (sync, stock, demand) without digging.
- Prefer dense but structured KPI layouts.

### B) Workflow executors
- Need clear next operational action (sync now, add stock, resolve alerts).
- Abandon flows with ambiguous labels or hidden dependencies.

### C) Multi-tasking owners
- Need confidence and exception highlighting.
- Prefer alert-first dashboards over exploratory visualizations.

Operator trust requirements:

- explicit sync state,
- clear timestamping,
- obvious error remediation path.

## 7) Design implications for Adipelli apps

- Lead every screen with one "next best action".
- Split cards into clear tiers: hero, priority, background.
- Use semantic statuses consistently (active, expiring, redeemed, failed).
- Keep one-tap path for nearby deal -> claim/redeem details.
- Build "confidence before action" UI blocks (terms + validation + store proof).
- In `cart-sync`, place exceptions before summaries (low stock, failed sync, pending approvals).
