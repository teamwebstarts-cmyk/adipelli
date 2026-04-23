# UX Strategy for Adipelli (Find + Cart-Sync)

## North-star outcomes

`find` must answer this in seconds:
"What is the best savings action near me right now?"

`cart-sync` must answer this in seconds:
"What operational action matters most right now?"

## 1) Primary UX architecture

Use a 3-layer model across both apps:

1. **Now layer (immediate)**: top-value decision now
2. **Session layer (short horizon)**: compare/plan this session
3. **Growth layer (habit)**: retention and lifecycle loops

This prevents overloading users with equal-priority cards.

## 2) Information hierarchy rules

- One hero card max per viewport.
- Max 3 primary actions per screen section.
- Cards must always answer: value + condition + next action.
- Use progressive disclosure:
  - preview on list card,
  - details on tap,
  - terms on demand.

## 3) Dashboard rules

`find`:
- Top = personalization + trust signal.
- Mid = utility-ranked opportunities (distance, savings, expiry).
- Bottom = engagement loops (tasks/streaks/referrals).

`cart-sync`:
- Top = critical status and exceptions.
- Mid = KPI bento and trend context.
- Bottom = activity and low-priority actions.

Recommended card order:

1. Best Near You
2. Expiring Soon
3. For You
4. Wallet Opportunity
5. Engagement Loops

## 4) Card UX anatomy standard

Each deal card should include:

- Store visual + name + distance.
- Savings expression (percent or absolute, not both equally).
- Validity signal (expires, active now, or schedule).
- Constraint summary (min spend/category).
- Primary CTA + optional secondary info CTA.

Do not hide terms behind deep navigation.

## 5) Conversion and operational UX principles

- Avoid forced account friction during early `find` browsing.
- Keep claim/redeem language explicit and consistent.
- Use adaptive error copy with immediate recovery action.
- Keep location permission requests contextual ("for nearby savings").
- In `cart-sync`, use verb-first action labels ("Sync now", "Resolve alerts").

## 6) Loyalty engagement strategy

- Show short-cycle wins (today/this week) and long-cycle progress (monthly).
- Use near-goal copy ("1 more receipt to unlock").
- Prevent reward confusion by always showing:
  - progress,
  - reward amount,
  - next milestone,
  - expiry.

## 7) Notification and interruption strategy

- Trigger by user value, not campaign pressure.
- Priority order:
  1) expiring claimed rewards,
  2) high-relevance nearby offers,
  3) streak/task reminders.
- Add digest option to reduce fatigue.

## 8) Measurement KPIs for redesign quality

Shared KPIs:

- Time-to-first-meaningful-action (TTFMA)
- Error recovery success rate
- 7-day repeat session rate

`find` KPIs:

- Deal detail -> claim conversion
- Wallet view -> redemption conversion
- Reward task completion rate
- Trust indicator interactions (terms, proof, freshness)

`cart-sync` KPIs:

- Alert resolution time
- Sync success rate
- Low-stock intervention rate
- Time from dashboard open -> first action
