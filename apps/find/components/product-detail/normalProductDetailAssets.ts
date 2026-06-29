import type { ImageSourcePropType } from 'react-native';

/** Figma — normal (non-promo) product detail screen. */
export const NORMAL_PRODUCT_DETAIL_LAYOUT = {
  dealCardRadius: 20,
  dealCardHeight: 132,
  dealCardPadX: 16,
  dealCardPadY: 14,
  dealCardBorderColor: '#ffe6d5',
  /** Watermark star — flush to card right border (Rewards spend card geometry). */
  dealCardStarWidth: 189.71,
  dealCardStarHeight: 112.08,
  dealCardStarRight: 0,
  dealCardStarTop: 8,
  dealCardStarOpacity: 0.4,
  dealBadgeHeight: 22,
  dealBadgeRadius: 100,
  dealPriceSize: 24,
  dealOriginalSize: 14,
  dealCaptionSize: 14,
  dealCaptionLineHeight: 22,
  sectionGap: 24,
  headerHeartWidth: 24,
  headerHeartHeight: 20,
  heroPlaceholderBg: '#fefefe',
} as const;

/** Unmasked star path — RewardsSpendSummaryCard / Figma deal banner. */
export const DEAL_INFO_STAR_PATH =
  'M89.347 -67.4658L109.778 -1.64183L178.694 -2.55129L122.406 37.2207L144.567 102.483L89.347 61.2391L34.1274 102.483L56.2886 37.2207L-0.000137329 -2.55129L68.9158 -1.64183L89.347 -67.4658Z';

export type NormalProductDetailData = {
  id: string;
  title: string;
  shortTitle: string;
  category: string;
  points: string;
  heroImages: readonly ImageSourcePropType[];
  favorited: boolean;
  dealPrice: number | null;
  originalPrice: number | null;
  dealBadge: string;
  dealCaption: string;
  productDescription: string;
  hasDeal: boolean;
};

export const NORMAL_PRODUCT_DETAIL_COPY = {
  dealInfoTitleBold: 'Deal',
  dealInfoTitleRegular: 'Info',
  dealCaption: 'Grab this offer while it is still active at this store.',
  descriptionTitleBold: 'Product',
  descriptionTitleRegular: 'Description',
  defaultBadge: 'LIMITED DEAL',
} as const;
