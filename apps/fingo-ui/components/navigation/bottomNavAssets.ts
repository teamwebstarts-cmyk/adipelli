import type { ComponentType } from 'react';

import HomeActiveIcon from '../../assets/icons/Fyng buttom nav icons/Group-3.svg';
import DealsActiveIcon from '../../assets/icons/Fyng buttom nav icons/Group-2.svg';
import PlayActiveIcon from '../../assets/icons/Fyng buttom nav icons/play-controller.svg';
import ProfileActiveIcon from '../../assets/icons/Fyng buttom nav icons/Group.svg';
import ScanIcon from '../../assets/icons/Fyng buttom nav icons/vuesax/bold/scan.svg';
import MiddleScanIcon from '../../assets/icons/Fyng buttom nav icons/middle-scan.svg';
import HomeInactiveIcon from '../../assets/icons/Fyng buttom nav icons/inactive/home.svg';
import DealsInactiveIcon from '../../assets/icons/Fyng buttom nav icons/inactive/deals.svg';
import PlayInactiveIcon from '../../assets/icons/Fyng buttom nav icons/inactive/play-controller.svg';
import ProfileInactiveIcon from '../../assets/icons/Fyng buttom nav icons/inactive/profile.svg';

import type { MainTabParamList } from '@/navigation/types';

export type BottomNavIconComponent = ComponentType<{
  width?: number | string;
  height?: number | string;
}>;

/** Figma 747:1723 — bottom tab bar frame (428×100). */
export const BOTTOM_NAV_LAYOUT = {
  frameWidth: 428,
  barHeight: 100,
  tabRowHeight: 64.62,
  scanButtonWidth: 80.8,
  scanButtonHeight: 70,
  scanButtonTop: -4,
  homeIndicatorWidth: 148.373,
  homeIndicatorHeight: 5.707,
  iconHome: { width: 22.174, height: 22.157 },
  iconDeals: { width: 20, height: 20 },
  iconPlay: { width: 23, height: 23 },
  iconProfile: { width: 18.754, height: 19.587 },
  labelFontSize: 12,
  labelLetterSpacing: 0.12,
  iconToLabelGap: 5,
} as const;

export const BOTTOM_NAV_COLORS = {
  barBackground: '#FFFFFF',
  primary: '#FE5200',
  labelActive: '#191818',
  labelInactive: '#262626',
  scanBorder: '#FFFFFF',
  homeIndicator: 'rgba(143,143,143,0.15)',
} as const;

export type BottomNavTabId = keyof MainTabParamList;

export type BottomNavTabConfig = {
  routeName: BottomNavTabId;
  label: string;
  iconActive: BottomNavIconComponent;
  iconInactive: BottomNavIconComponent;
  iconSize: { width: number; height: number };
  isCenterAction?: boolean;
};

/** Tab order matches Figma left → right (scan is overlaid center). */
export const BOTTOM_NAV_TABS: BottomNavTabConfig[] = [
  {
    routeName: 'HomeTab',
    label: 'Home',
    iconActive: HomeActiveIcon,
    iconInactive: HomeInactiveIcon,
    iconSize: BOTTOM_NAV_LAYOUT.iconHome,
  },
  {
    routeName: 'DealsTab',
    label: 'Deals',
    iconActive: DealsActiveIcon,
    iconInactive: DealsInactiveIcon,
    iconSize: BOTTOM_NAV_LAYOUT.iconDeals,
  },
  {
    routeName: 'ScanTab',
    label: 'Scan',
    iconActive: MiddleScanIcon,
    iconInactive: MiddleScanIcon,
    iconSize: { width: BOTTOM_NAV_LAYOUT.scanButtonWidth, height: BOTTOM_NAV_LAYOUT.scanButtonHeight },
    isCenterAction: true,
  },
  {
    routeName: 'RewardsTab',
    label: 'Play',
    iconActive: PlayActiveIcon,
    iconInactive: PlayInactiveIcon,
    iconSize: BOTTOM_NAV_LAYOUT.iconPlay,
  },
  {
    routeName: 'ProfileTab',
    label: 'Profile',
    iconActive: ProfileActiveIcon,
    iconInactive: ProfileInactiveIcon,
    iconSize: BOTTOM_NAV_LAYOUT.iconProfile,
  },
];

export const BOTTOM_NAV_SCAN = {
  icon: MiddleScanIcon,
} as const;
