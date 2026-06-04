import type { ImageSourcePropType } from 'react-native';

import { HOME_ASSETS, HOME_DEALS, HOME_ICONS } from './homeScreenAssets';
import { TOP_DEALS_GRID } from './topDealsListAssets';

import ShareIcon from '../../assets/icons/top-deals-detail/share.svg';
import IconIncludes from '../../assets/icons/top-deals-detail/icon-includes.svg';
import IconExcludes from '../../assets/icons/top-deals-detail/icon-excludes.svg';
import IconConditions from '../../assets/icons/top-deals-detail/icon-conditions.svg';
import BulletDotIcon from '../../assets/icons/top-deals-detail/bullet-dot.svg';
import ListCheckIcon from '../../assets/icons/top-deals-detail/list-check.svg';
import BadgeOffIcon from '../../assets/icons/top-deals-detail/badge-off-icon.svg';

export const TOP_DEALS_DETAIL_ASSETS = {
  hero: require('../../assets/images/top-deals-detail/hero.png'),
  silverCoin: require('../../assets/images/top-deals-detail/silver-coin.png'),
} as const;

export const TOP_DEALS_DETAIL_ICONS = {
  share: ShareIcon,
  includes: IconIncludes,
  excludes: IconExcludes,
  conditions: IconConditions,
  bullet: BulletDotIcon,
  listCheck: ListCheckIcon,
  badgeOff: BadgeOffIcon,
  coin: HOME_ICONS.coin,
  heart: HOME_ICONS.heart,
  heartOutline: HOME_ICONS.heartOutline,
} as const;

/** Figma 507:2827 — Top Deals detail (428×926). */
export const TOP_DEALS_DETAIL_LAYOUT = {
  frameWidth: 428,
  contentPadX: 21.21,
  contentWidth: 385,
  heroHeight: 400,
  heroOverlayHeight: 239.764,
  headerButtonSize: 35,
  headerButtonRadius: 10,
  headerTop: 39,
  headerSide: 21.21,
  bodyTopPad: 21.63,
  badgeHeight: 22,
  badgeOffWidth: 72.512,
  badgeSpendWidth: 64.313,
  badgeRadius: 200,
  titleSize: 24,
  titleColor: '#141414',
  categorySize: 14,
  categoryColor: '#808080',
  pointsSize: 20,
  progressBarHeight: 10.18,
  progressBarRadius: 10,
  progressTrackColor: '#f6f6f6',
  progressFillColor: '#fe5200',
  progressLabelSize: 14,
  progressLabelColor: '#3f3f3f',
  progressFillRatio: 113.157 / 385,
  sectionTitleSize: 18,
  sectionBodySize: 16,
  sectionBodyColor: '#3f3f3f',
  sectionBodyLineHeight: 25,
  challengeCardWidth: 385,
  challengeCardHeight: 176.155,
  challengeCardRadius: 20,
  challengeInnerBorder: 'rgba(255,255,255,0.1)',
  challengeStepSize: 39.326,
  challengeStepGap: 73.5,
  challengeProgressRatio: 139.652 / 315.709,
  sectionIconSize: 16.064,
  sectionTitleGap: 7.23,
  /** Excludes list text inset (Figma left 37.41 − pad 21.21). */
  sectionListTextLeft: 16.2,
  /** Includes/Conditions: text at 38.76, checks at 21.21 → text starts 17.55 from row. */
  sectionListTextLeftWithChecks: 17.55,
  sectionCheckWidth: 10.094,
  sectionCheckHeight: 7.895,
  sectionCheckGap: 7.46,
  sectionCheckMarginTop: 8.55,
  sectionDividerColor: '#eeeeee',
} as const;

export type TopDealDetail = {
  id: string;
  title: string;
  shortTitle: string;
  category: string;
  points: string;
  discountBadge: string;
  spendBadge: string;
  image: ImageSourcePropType;
  heroImage: ImageSourcePropType;
  borderColor: string;
  favorited: boolean;
  progressCurrent: number;
  progressTarget: number;
  validUntil: string;
  limit: string;
  challengeRedemptions: number;
  challengeCompleted: number;
  includes: readonly string[];
  excludes: readonly string[];
  conditions: readonly string[];
};

export const DEFAULT_TOP_DEAL_DETAIL: TopDealDetail = {
  id: 'detail-yogurt',
  title: 'Greek yogurt honey flavor 32oz',
  shortTitle: 'Greek yogurt honey flavor',
  category: 'Dispenser',
  points: '5000',
  discountBadge: '25% OFF',
  spendBadge: 'Spend $5',
  image: HOME_ASSETS.dealYogurt,
  heroImage: TOP_DEALS_DETAIL_ASSETS.hero,
  borderColor: '#ffe6d5',
  favorited: false,
  progressCurrent: 500,
  progressTarget: 5000,
  validUntil: 'June 15, 2026',
  limit: 'One per customer per week',
  challengeRedemptions: 5,
  challengeCompleted: 2,
  includes: [
    'Fresh Press Farms Olive Oil',
    'Fresh Press Farms Peanut Oil',
    'Fresh press Farms Sunflower Oil',
    'Fresh Press Farms Organic Peach Cider Vinegars',
  ],
  excludes: [
    'Purchase of gift cards',
    'Air Jordans',
    'Converse',
    'Exchanges',
  ],
  conditions: [
    'Activate offer before purchase.',
    'Complete in a single transaction.',
    'Same email required for Fetch & Nike.',
    'Earn 20 pts/$1 on eligible purchases.',
    'Excludes Gift Cards, Air Jordans, Converse,',
    'Hyperice & Exchanges.',
    'Points may take up to 75 days to appear.',
  ],
};

function gridItemToDetail(item: (typeof TOP_DEALS_GRID)[number]): TopDealDetail {
  const shortTitle = item.title.replace(/\s+32oz$/i, '').replace(/\s+300z$/i, '');
  return {
    ...DEFAULT_TOP_DEAL_DETAIL,
    id: item.id,
    title: item.title,
    shortTitle,
    points: item.points,
    spendBadge: item.badge,
    image: item.image,
    heroImage: item.image,
    borderColor: item.borderColor,
    favorited: item.favorited,
  };
}

export function getTopDealDetail(dealId?: string): TopDealDetail {
  if (!dealId) return DEFAULT_TOP_DEAL_DETAIL;
  const fromGrid = TOP_DEALS_GRID.find((d) => d.id === dealId);
  if (fromGrid) return gridItemToDetail(fromGrid);
  const fromHome = HOME_DEALS.find((d) => d.id === dealId);
  if (fromHome) {
    return gridItemToDetail({
      ...fromHome,
      favorited: false,
      id: fromHome.id,
    });
  }
  return { ...DEFAULT_TOP_DEAL_DETAIL, id: dealId };
}
