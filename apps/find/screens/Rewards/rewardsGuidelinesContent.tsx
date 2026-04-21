import type { ComponentType } from 'react';
import { Layers, Medal, Percent, ListChecks } from 'lucide-react-native';

export type GuidelineBlock = { title: string; lines: string[] };

export const REWARDS_GUIDELINES: {
  sectionTitle: string;
  icon: ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  blocks: GuidelineBlock[];
}[] = [
  {
    sectionTitle: 'Your tiers',
    icon: Layers,
    blocks: [
      {
        title: 'Balances',
        lines: [
          'Bronze, Silver, and Gold each have a cash back balance.',
          'We use your highest unlocked tier for scans. Older tiers show as done.',
        ],
      },
    ],
  },
  {
    sectionTitle: 'Unlock Silver & Gold',
    icon: Medal,
    blocks: [
      {
        title: 'Silver',
        lines: [
          '$400 in reward scans this month (UTC).',
          'Your Bronze balance moves to Silver.',
        ],
      },
      {
        title: 'Gold',
        lines: [
          '$800 in reward scans this month (UTC).',
          'Lower balances roll into Gold.',
        ],
      },
    ],
  },
  {
    sectionTitle: 'Daily cash back',
    icon: Percent,
    blocks: [
      {
        title: 'Rules',
        lines: [
          'Up to once per UTC day per tier, after you hit that tier’s daily target.',
          'Target = enough receipts or spend that day (see rates below).',
        ],
      },
      {
        title: 'Bronze — 0.8%',
        lines: ['10 receipts or $200 that UTC day.'],
      },
      {
        title: 'Silver — 1%',
        lines: ['15 receipts or $300 that UTC day.'],
      },
      {
        title: 'Gold — 1.2%',
        lines: ['20 receipts or $400 that UTC day.'],
      },
    ],
  },
  {
    sectionTitle: 'Offers & tasks',
    icon: ListChecks,
    blocks: [
      {
        title: 'Tasks',
        lines: [
          'Everyone sees the same offers.',
          'Scans and balance use your current tier.',
        ],
      },
    ],
  },
];
