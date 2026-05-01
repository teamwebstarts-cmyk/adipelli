# 05 - Android vs iOS Patterns (2026)

## Principle

Keep product logic and information architecture aligned across platforms.
Tune interaction behavior and component feel per platform.

## Android guidance (Material 3 era)

- Favor Material-native component behavior and state transitions.
- Keep touch areas generous and feedback explicit.
- Support dynamic color carefully, but preserve brand-critical identity.
- Allow denser utility grouping for power behavior.

Best fit for:
- operational dashboards
- quick actions
- high-frequency task flows

## iOS guidance (HIG-aligned)

- Use calmer visual rhythm and restrained motion.
- Follow iOS navigation expectations (gesture behavior, modal feel, back flow).
- Prioritize clean hierarchy and content legibility.
- Ensure Dynamic Type resilience.

Best fit for:
- premium trust surfaces
- wallet and rewards visibility
- lower cognitive load on consumer screens

## Shared rules you should not diverge on

- primary tasks and business logic
- naming and copy semantics
- status model (loading/success/error/empty)
- trust and accessibility standards

## Practical implementation note

Design tokens should support platform overrides for:

- motion timing
- shape/radius nuance
- elevation/shadow style
- haptic profile

But core token semantics should remain unified.
