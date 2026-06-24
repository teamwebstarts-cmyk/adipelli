import type { ImageSourcePropType } from 'react-native';

import { HOME_ASSETS, HOME_ICONS } from '@/screens/Dashboard/figma/homeScreenAssets';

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
import DirectionsIcon from '@/assets/icons/store-details/directions.svg';
import ShareOrangeIcon from '@/assets/icons/store-details/icon-share-orange.svg';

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
  /** Figma 507:3120 — discount pill (hug content, not fixed width) */
  badgeHeight: 22,
  badgeOffMinWidth: 78,
  badgeSpendMinWidth: 64.313,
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
  /**
   * Thumbnail preview strip rendered at the bottom of the hero
   * carousel. Each tile is a small rounded rectangle showing a scaled
   * preview of the corresponding hero image. The active tile (matching
   * `activeIndex`) is highlighted with a brand-orange border and full
   * opacity; the inactive tiles are dimmed to indicate they're not in
   * focus. Tap-to-jump is enabled on every tile.
   */
  thumbSize: 56,
  thumbGap: 8,
  thumbRadius: 8,
  thumbBorderWidth: 2,
  thumbInactiveOpacity: 0.55,
  thumbStripBottom: 16,
  thumbStripSidePad: 16,
  /**
   * Auto-advance interval for the hero carousel, in milliseconds. The
   * timer pauses while the user is touching the carousel and resumes a
   * full interval after they release.
   */
  carouselAutoplayMs: 3500,
  /** Sticky bottom redeem bar — matches Store Detail action row (758:2868). */
  actionBarPadX: 21.21,
  actionBarPadTop: 12,
  actionBarPadBottom: 12,
  actionBarPrimaryHeight: 60,
  actionBarPrimaryRadius: 13,
  actionBarSecondaryWidth: 63.441,
  actionBarSecondaryHeight: 60,
  actionBarSecondaryRadius: 10,
  actionBarGap: 11,
  actionBarBorderColor: '#eeeeee',
  actionBarPrimaryBg: '#fe5200',
  actionBarLabelSize: 16,
  actionBarDirectionsIconSize: 22,
  actionBarShareIconWidth: 22.58,
  actionBarShareIconHeight: 18.9,
  actionBarShareBorder: '#ffe6d5',
} as const;

import { FYNGO_COIN_IMAGE } from '@/assets/fyngoCoinImage';

export const PRODUCT_DETAIL_IMAGES = {
  hero: require('../../assets/images/product details images/image.png'),
  goldCoin: FYNGO_COIN_IMAGE,
  silverCoin: FYNGO_COIN_IMAGE,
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
  directions: DirectionsIcon,
  shareOrange: ShareOrangeIcon,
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
  image: ImageSourcePropType | undefined;
  /**
   * Single hero image. Kept for back-compat with callers that only know
   * about one image; new code should read `heroImages` which always
   * contains at least one entry.
   */
  heroImage: ImageSourcePropType | undefined;
  /**
   * Ordered list of hero images. When the underlying promo has 2+ images
   * the detail screen renders a swipeable carousel; when it has exactly
   * one (or none) the single-image hero is shown as before. The hero
   * container is always the same fixed aspect ratio so the screen does
   * not reflow between slides.
   */
  heroImages: readonly ImageSourcePropType[];
  favorited: boolean;
  progressCurrent: number;
  progressTarget: number;
  validUntil: string;
  limit: string;
  /**
   * @deprecated v3 — kept for legacy callers. Use `challengeClaimsUsed` and
   * `challengeMaxClaims` instead. The challenge card now reads from the
   * per-promo claim record.
   */
  challengeRedemptions: number;
  /** @deprecated v3 — use `challengeClaimsUsed`. */
  challengeCompleted: number;
  /** Claims used in the current promo. */
  challengeClaimsUsed: number;
  /** Total max claims the promo allows. */
  challengeMaxClaims: number;
  /** True when `challengeClaimsUsed >= challengeMaxClaims`. */
  challengeIsComplete: boolean;
  /** Lifetime coins earned from this promo. */
  challengeTotalEarned: number;
  /** Per-claim coin reward. */
  challengeCoinReward: number;
  includes: readonly string[];
  excludes: readonly string[];
  conditions: readonly string[];
};

export const DEFAULT_PRODUCT_DETAIL: ProductDetailData = {
  id: 'detail-yogurt',
  title: 'Greek yogurt honey flavor 32oz',
  shortTitle: 'Greek yogurt honey flavor',
  category: 'Dispenser',
  // Mocked defaults are now safe: the `points` value is `'0'` so the
  // `ProductDetailPointsProgress` block stays hidden until a real
  // promo record is loaded (`deal.points` is overwritten by the
  // route mapper with the actual coin reward × remaining claims).
  points: '0',
  discountBadge: '25% OFF',
  spendBadge: 'Spend $5',
  image: undefined,
  heroImage: undefined,
  heroImages: [],
  favorited: false,
  progressCurrent: 0,
  progressTarget: 0,
  validUntil: 'June 15, 2026',
  limit: 'One per customer per week',
  // Defaults are zeros so the challenge card (gated on
  // `gate === "active"` in `TopDealsDetail`) never renders for the
  // mock default. Real values are populated by `mapDealRouteToProductDetail`
  // from the per-promo claim record.
  challengeRedemptions: 0,
  challengeCompleted: 0,
  challengeClaimsUsed: 0,
  challengeMaxClaims: 0,
  challengeIsComplete: false,
  challengeTotalEarned: 0,
  challengeCoinReward: 0,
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
