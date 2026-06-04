import type { ImageSourcePropType } from 'react-native';

import { HOME_ASSETS } from './homeScreenAssets';

/** Figma 507:2664 — Top Deals list screen layout (428×926). */
export const TOP_DEALS_LIST_LAYOUT = {
  frameWidth: 428,
  contentPadX: 22.12,
  contentWidth: 385,
  headerGradientHeight: 470,
  titleSize: 24,
  titleColor: '#101010',
  searchBarTop: 32.28,
  searchBarMarginBottom: 14.79,
  gridTop: 14.79,
  cardWidth: 185,
  cardHeight: 190,
  columnGap: 14.38,
  rowGap: 14.78,
} as const;

export type TopDealItem = {
  id: string;
  title: string;
  points: string;
  badge: string;
  image: ImageSourcePropType;
  borderColor: string;
  favorited: boolean;
};

/** Grid data — Figma 507:2664 (6 cards, 2 columns). */
export const TOP_DEALS_GRID: TopDealItem[] = [
  {
    id: 'grid-1',
    title: 'Greek yogurt honey flavor 32oz',
    points: '5000',
    badge: 'Spend $5',
    image: HOME_ASSETS.dealYogurt,
    borderColor: '#ffe6d5',
    favorited: true,
  },
  {
    id: 'grid-2',
    title: 'Wheat bread split top 200Z',
    points: '200',
    badge: 'Spend $5',
    image: HOME_ASSETS.dealBread,
    borderColor: '#ffe6d5',
    favorited: false,
  },
  {
    id: 'grid-3',
    title: 'Red velvet cake flavor top 300z',
    points: '5000',
    badge: 'Spend $5',
    image: HOME_ASSETS.dealCake,
    borderColor: '#ffe6d5',
    favorited: true,
  },
  {
    id: 'grid-4',
    title: 'Wheat bread split top 200Z',
    points: '200',
    badge: 'Spend $5',
    image: HOME_ASSETS.dealCake,
    borderColor: '#ffe6d5',
    favorited: false,
  },
  {
    id: 'grid-5',
    title: 'Greek yogurt honey flavor 32oz',
    points: '5000',
    badge: 'Spend $5',
    image: HOME_ASSETS.dealYogurt,
    borderColor: '#e3e3e5',
    favorited: true,
  },
  {
    id: 'grid-6',
    title: 'Wheat bread split top 200Z',
    points: '200',
    badge: 'Spend $5',
    image: HOME_ASSETS.dealBread,
    borderColor: '#ffe6d5',
    favorited: false,
  },
];
