export const LOCKED_TIER_COPY = {
  silver: {
    title: 'Silver locked',
    subtitle: 'Spend to unlock',
    introKicker: 'How to unlock',
    introGradient: ['#F1F5F9', '#E2E8F0'] as const,
    introIconGradient: ['#475569', '#64748B'] as const,
    introBody: 'Spend $400 on reward receipt scans this calendar month (UTC) to unlock Silver.',
    bullets: [
      'Bronze balance moves to Silver when you unlock.',
      'Then use the Silver tab for that balance.',
    ],
  },
  gold: {
    title: 'Gold locked',
    subtitle: 'Top tier',
    introKicker: 'How to unlock',
    introGradient: ['#FFFBEB', '#FEF3C7'] as const,
    introIconGradient: ['#A16207', '#CA8A04'] as const,
    introBody: 'Spend $800 on reward receipt scans this calendar month (UTC) to unlock Gold.',
    bullets: [
      'Lower balances roll into Gold when you unlock.',
      'This month’s scans count toward the $800 goal.',
    ],
  },
} as const;

export type LockedTierModalKey = keyof typeof LOCKED_TIER_COPY;
