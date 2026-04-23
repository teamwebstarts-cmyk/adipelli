# 06 - Keywords, Techniques, and Component Checklist

## A) Research and strategy keywords

- speed-to-confidence
- trust-first conversion
- one dominant action
- progressive disclosure
- retention loop
- near-goal motivation
- transparent constraints
- ethical persuasion
- anti-dark-pattern UX

## B) UI pattern keywords

- intent zones (reorder / save / explore)
- confidence card
- sticky CTA
- contextual rails
- compact trust metadata
- action-first microcopy
- progressive filter sheet
- error recovery CTA
- post-order next-best action

## C) Visual and styling techniques

- role-based color mapping
- hierarchy-by-contrast
- card density tuning
- semantic status chips
- controlled urgency accents
- glass overlay (restricted use)
- tactile feedback states
- skeleton-first loading
- stateful motion (no ornamental animation)

## D) React Native styling checklist

- `StyleSheet.create` for reusable tokens and style consistency
- minimum 44/48 tap targets
- platform style branching via `Platform.select`
- semantic color tokens only (no random hardcoded hex in feature code)
- pressed/disabled states on every interactive component
- dynamic type and wrapping-safe layout
- safe area handling on all major screens

## E) Components to prioritize in redesign sprint

1. SearchHeader (sticky)
2. ConfidenceCard
3. DealCard (compact + hero variants)
4. RewardProgressCard
5. WalletSummaryCard
6. StatusChip system
7. StickyActionBar
8. ErrorRecoveryPanel
9. SkeletonLoader set
10. NotificationPreferenceControls

## F) Behavioral analytics keywords

- time-to-first-action
- trust-interaction rate
- claim-to-redeem conversion
- reward completion rate
- repeat session interval
- error recovery rate
- dropout stage map
