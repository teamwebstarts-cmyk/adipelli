import type { ImageSourcePropType } from 'react-native';

import { HOME_ASSETS, HOME_DEALS, HOME_ICONS } from '@/screens/Home/homeScreenAssets';
import { TOP_DEALS_GRID } from '@/screens/Home/topDealsListAssets';

import ShareIcon from '@/assets/icons/prodcut details icons/icon-share.svg';
import IconIncludes from '@/assets/icons/prodcut details icons/Group 1171278020-1.svg';
import IconExcludes from '@/assets/icons/prodcut details icons/Group 1171278020.svg';
import IconConditions from '@/assets/icons/prodcut details icons/Group 1171278024.svg';
import BulletDotIcon from '@/assets/icons/prodcut details icons/Ellipse 2365.svg';
import ListCheckIcon from '@/assets/icons/prodcut details icons/icon-list-check.svg';
import BadgeOffIcon from '@/assets/icons/prodcut details icons/badge-off-icon.svg';
import HeroBackBgIcon from '@/assets/icons/prodcut details icons/hero-back-bg.svg';
import HeroBackArrowIcon from '@/assets/icons/prodcut details icons/Vector.svg';
import ChallengeStepActiveRing from '@/assets/icons/prodcut details icons/Ellipse 2351.svg';
import ChallengeStepInactiveRing from '@/assets/icons/prodcut details icons/Ellipse 2351-1.svg';

/** Figma 507:2827 — product / deal detail screen. */
export const PRODUCT_DETAIL_LAYOUT = {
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
  /** Figma 507:3120 — 25% OFF pill */
  badgeHeight: 22,
  badgeOffWidth: 78,
  badgeSpendWidth: 64.313,
  badgeRadius: 200,
  badgeBorderWidth: 1,
  badgeIconSize: 11,
  badgeIconPadLeft: 7.09,
  badgeIconTextGap: 4,
  badgePadRight: 7,
  badgeTextSize: 10,
  badgeTextLineHeight: 12,
  badgeGap: 6.54,
  badgeRowMarginBottom: 10,
  /** Figma 514:3134 — category label (Dispenser). */
  categorySize: 14,
  categoryLineHeight: 33,
  categoryColor: '#808080',
  categoryToTitleGap: 2,
  /** Space from progress bar block to redemption divider. */
  redemptionDividerMarginTop: 8,
  redemptionTitleMarginTop: 10,
  redemptionTitleToItemsGap: 10,
  progressSectionMarginBottom: 8,
  titleSize: 24,
  titleColor: '#141414',
  titleMarginBottom: 10,
  pointsSize: 20,
  coinSize: 16.282,
  progressBarHeight: 10.18,
  progressBarRadius: 10,
  progressTrackColor: '#f6f6f6',
  progressFillColor: '#fe5200',
  progressLabelSize: 14,
  progressLabelColor: '#3f3f3f',
  sectionTitleSize: 18,
  sectionBodySize: 16,
  sectionBodyColor: '#3f3f3f',
  sectionBodyLineHeight: 25,
  challengeCardWidth: 385,
  challengeCardHeight: 176.155,
  challengeCardRadius: 20,
  challengeInnerBorder: 'rgba(255,255,255,0.1)',
  challengeStepSize: 39.326,
  challengeCoinSize: 30,
  challengeStepGap: 34,
  sectionIconSize: 16.064,
  sectionTitleGap: 7.23,
  /** Gap from Includes/Excludes/Conditions heading row to first list item. */
  sectionHeadingToListGap: 8,
  sectionListTextLeft: 16.2,
  sectionListTextLeftWithChecks: 17.55,
  sectionCheckWidth: 10.094,
  sectionCheckHeight: 7.895,
  sectionCheckMarginTop: 8.55,
  sectionDividerColor: '#eeeeee',
  challengeGradient: ['#341cc2', '#fe5200'] as const,
} as const;

export const PRODUCT_DETAIL_IMAGES = {
  hero: require('../../assets/images/product details images/image.png'),
  goldCoin: require('../../assets/images/product details images/ChatGPT Image May 21, 2026, 11_08_18 PM 2.png'),
  silverCoin: require('../../assets/images/product details images/silver_coin 1.png'),
} as const;

export const PRODUCT_DETAIL_ICONS = {
  share: ShareIcon,
  includes: IconIncludes,
  excludes: IconExcludes,
  conditions: IconConditions,
  bullet: BulletDotIcon,
  listCheck: ListCheckIcon,
  badgeOff: BadgeOffIcon,
  heroBackBg: HeroBackBgIcon,
  heroBackArrow: HeroBackArrowIcon,
  challengeStepActiveRing: ChallengeStepActiveRing,
  challengeStepInactiveRing: ChallengeStepInactiveRing,
  heart: HOME_ICONS.heart,
  heartOutline: HOME_ICONS.heartOutline,
} as const;

export type ProductDetailData = {
  id: string;
  title: string;
  shortTitle: string;
  category: string;
  points: string;
  discountBadge: string;
  spendBadge: string;
  image: ImageSourcePropType;
  heroImage: ImageSourcePropType;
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

export const DEFAULT_PRODUCT_DETAIL: ProductDetailData = {
  id: 'detail-yogurt',
  title: 'Greek yogurt honey flavor 32oz',
  shortTitle: 'Greek yogurt honey flavor',
  category: 'Dispenser',
  points: '5000',
  discountBadge: '25% OFF',
  spendBadge: 'Spend $5',
  image: HOME_ASSETS.dealYogurt,
  heroImage: PRODUCT_DETAIL_IMAGES.hero,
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

function gridItemToDetail(item: (typeof TOP_DEALS_GRID)[number]): ProductDetailData {
  const shortTitle = item.title.replace(/\s+32oz$/i, '').replace(/\s+300z$/i, '');
  return {
    ...DEFAULT_PRODUCT_DETAIL,
    id: item.id,
    title: item.title,
    shortTitle,
    points: item.points,
    spendBadge: item.badge,
    image: item.image,
    heroImage: item.image,
    favorited: item.favorited,
  };
}

export function getProductDetail(dealId?: string): ProductDetailData {
  if (!dealId) return DEFAULT_PRODUCT_DETAIL;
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
  return { ...DEFAULT_PRODUCT_DETAIL, id: dealId };
}

/** @deprecated Use getProductDetail */
export const getTopDealDetail = getProductDetail;
