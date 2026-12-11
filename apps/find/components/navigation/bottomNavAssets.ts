import type { ComponentType } from 'react';

import HomeIcon from '../../assets/icons/bottom_nav/group_3.svg';
import DealsIcon from '../../assets/icons/bottom_nav/group_2.svg';
import PlayIcon from '../../assets/icons/bottom_nav/play_controller.svg';
import ProfileIcon from '../../assets/icons/bottom_nav/group.svg';
import MiddleScanIcon from '../../assets/icons/bottom_nav/middle_scan.svg';

export type DealsRouteParams = {
  /** Open the For You tab instead of Store Deals. */
  tab?: 'forYou';
  /** Lowercase category key to scroll to in For You (matches promo `category`). */
  scrollToCategory?: string;
  lat?: number;
  lng?: number;
};

export type AppTabParamList = {
  home: undefined;
  deals: DealsRouteParams | undefined;
  scan: undefined;
  play: undefined;
  profile: undefined;
};

export type BottomNavIconComponent = ComponentType<{
  width?: number | string;
  height?: number | string;
  color?: string;
}>;

/** Figma bottom-nav frame (428w) — tab item 80.8×44.16, 6px icon–label gap, 12px side inset. */
export const BOTTOM_NAV_LAYOUT = {
  frameWidth: 428,
  horizontalPadding: 12,
  tabItemWidth: 80.8,
  tabRowHeight: 44.16,
  /** Vertical breathing room inside the white bar (Figma bar frame ≈ 100px tall). */
  barTopPadding: 10,
  /** Gap between labels and bottom edge / home indicator. */
  barBottomPadding: 14,
  scanButtonWidth: 80.8,
  scanButtonHeight: 70,
  /** Lift FAB above tab row; tuned for 44.16 row + barTopPadding. */
  scanButtonTop: -28,
  iconHome: { width: 22.174, height: 22.157 },
  iconDeals: { width: 20, height: 20 },
  iconPlay: { width: 23, height: 23 },
  iconProfile: { width: 18.754, height: 19.587 },
  labelFontSize: 12,
  labelLineHeight: 14,
  labelLetterSpacing: 0.12,
  iconToLabelGap: 6,
  labelActiveFontWeight: 600,
} as const;

export const BOTTOM_NAV_COLORS = {
  barBackground: '#FFFFFF',
  primary: '#FE5200',
  iconActive: '#FE5200',
  iconInactive: '#202020',
  labelActive: '#FE5200',
  labelInactive: '#484C52',
} as const;

export type BottomNavTabId = keyof AppTabParamList;

export type BottomNavTabConfig = {
  routeName: BottomNavTabId;
  label: string;
  icon: BottomNavIconComponent;
  iconSize: { width: number; height: number };
  isCenterAction?: boolean;
};

export const BOTTOM_NAV_TABS: BottomNavTabConfig[] = [
  {
    routeName: 'home',
    label: 'Home',
    icon: HomeIcon,
    iconSize: BOTTOM_NAV_LAYOUT.iconHome,
  },
  {
    routeName: 'deals',
    label: 'Deals',
    icon: DealsIcon,
    iconSize: BOTTOM_NAV_LAYOUT.iconDeals,
  },
  {
    routeName: 'scan',
    label: 'Scan',
    icon: MiddleScanIcon,
    iconSize: { width: BOTTOM_NAV_LAYOUT.scanButtonWidth, height: BOTTOM_NAV_LAYOUT.scanButtonHeight },
    isCenterAction: true,
  },
  {
    routeName: 'play',
    label: 'Play',
    icon: PlayIcon,
    iconSize: BOTTOM_NAV_LAYOUT.iconPlay,
  },
  {
    routeName: 'profile',
    label: 'Profile',
    icon: ProfileIcon,
    iconSize: BOTTOM_NAV_LAYOUT.iconProfile,
  },
];

export const BOTTOM_NAV_SCAN = {
  icon: MiddleScanIcon,
} as const;
