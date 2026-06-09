import type { ComponentType } from 'react';

import {
  BOTTOM_NAV_TABS,
  BOTTOM_NAV_SCAN,
  type BottomNavIconComponent,
} from '@/components/navigation/bottomNavAssets';
import { EMPTY_STATE_ICONS } from '@/components/common/emptyStateAssets';

/**
 * SVG icon registry — Figma MCP exports from `assets/icons/`.
 */
export const FIGMA_ICONS = {
  bottomNav: {
    tabs: BOTTOM_NAV_TABS,
    scan: BOTTOM_NAV_SCAN,
  },
  emptyState: EMPTY_STATE_ICONS,
} as const;

export type FigmaIconComponent = BottomNavIconComponent;
