# 07 - Adipelli Redesign Directives (Action Plan)

## Objective

Translate 2026 research into concrete redesign actions for `find` and `cart-sync`.

## Phase 1: Foundation hardening (must-do first)

1. Lock token usage and hierarchy rules.
2. Standardize component states (loading, empty, error, success).
3. Enforce tap-target and contrast audits.
4. Define trust metadata contract for all actionable cards.

Done when:
- every major component has state variants
- no critical action lacks clear constraints
- accessibility baseline checks pass

## Phase 2: High-impact UX upgrades

### For `find`

- Build an intent-zoned home:
  - Reorder / Continue
  - Save now
  - Explore new
- Add confidence cards to top opportunities.
- Surface streak and reward progress with clear next milestone.
- Keep wallet value and expiry visibility one tap away.

### For `cart-sync`

- Move exception-first status to top of dashboard.
- Put sync confidence and remediation actions in first fold.
- Improve dense operational rows with explicit action verbs.
- Keep low-stock and pending-risk panels impossible to miss.

## Phase 3: Growth loop refinement (ethical)

1. Build near-goal nudges with transparent logic.
2. Add smart but user-controlled reminder settings.
3. Add post-action next-best-step modules.
4. Audit and remove manipulative urgency or hidden pressure patterns.

## Direct competitor-inspired rules

- From Zomato-like flow: preserve momentum from browse to order/claim.
- From Flipkart-like flow: optimize for mixed-device performance and trust.
- From Amazon-like flow: strengthen repeat behavior loops and recommendation clarity.

## Delivery checklist for redesign coverage

- [ ] Every key screen has one dominant CTA
- [ ] Trust metadata exists before user commits
- [ ] Constraints are visible before confirmation
- [ ] Reward loops are clear and non-confusing
- [ ] Error recovery path is explicit and immediate
- [ ] Android/iOS interaction nuances are implemented
- [ ] Analytics events are mapped to key behavior milestones

## Confidence and risk note

- High confidence: accessibility, trust-first UX, action hierarchy, state system.
- Medium confidence: exact competitor micro-pattern transfer without full live teardown.
- Recommendation: run a small screenshot + usability verification sprint next for live app-level precision.

## Primary references used in this deep pack

- [WCAG 2.2 Target Size Minimum](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)
- [WCAG 2.2 Target Size Enhanced](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html)
- [Material Design 3](https://m3.material.io/)
- [Material 3 Expressive Guidance](https://m3.material.io/blog/building-with-m3-expressive)
- [Baymard Mobile UX](https://baymard.com/blog/mobile-ux-ecommerce)
- [NN/g Ecommerce Product UX](https://www.nngroup.com/articles/ecommerce-product-pages/)
- [NN/g Mobile UX Study Guide](https://www.nngroup.com/articles/mobile-ux-study-guide/)
- [FTC Dark Patterns Report](https://www.ftc.gov/reports/bringing-dark-patterns-light)
