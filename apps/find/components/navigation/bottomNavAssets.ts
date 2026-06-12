import type { ComponentType } from 'react';

import HomeIcon from '../../assets/icons/bottom-nav/Group-3.svg';
import DealsIcon from '../../assets/icons/bottom-nav/Group-2.svg';
import PlayIcon from '../../assets/icons/bottom-nav/play-controller.svg';
import ProfileIcon from '../../assets/icons/bottom-nav/Group.svg';
import MiddleScanIcon from '../../assets/icons/bottom-nav/middle-scan.svg';

export type AppTabParamList = {
  home: undefined;
  deals: undefined;
  scan: undefined;
  rewards: undefined;
  profile: undefined;
};

export type BottomNavIconComponent = ComponentType<{
  width?: number | string;
  height?: number | string;
  color?: string;
}>;

export const BOTTOM_NAV_LAYOUT = {
  frameWidth: 428,
  barHeight: 100,
  tabRowHeight: 64.62,
  scanButtonWidth: 80.8,
  scanButtonHeight: 70,
  scanButtonTop: -18,
  iconHome: { width: 22.174, height: 22.157 },
  iconDeals: { width: 20, height: 20 },
  iconPlay: { width: 23, height: 23 },
  iconProfile: { width: 18.754, height: 19.587 },
  labelFontSize: 12,
  labelLetterSpacing: 0.12,
  iconToLabelGap: 5,
  labelActiveFontWeight: 600,
} as const;

export const BOTTOM_NAV_COLORS = {
  barBackground: '#FFFFFF',
  primary: '#FE5200',
  iconActive: '#FE5200',
  iconInactive: '#202020',
  labelActive: '#FE5200',
  labelInactive: '#262626',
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
    routeName: 'rewards',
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
