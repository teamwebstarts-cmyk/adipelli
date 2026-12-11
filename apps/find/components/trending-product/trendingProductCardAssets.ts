import type { ImageSourcePropType } from 'react-native';

import StoreIcon from '@/assets/icons/trending_product/store_icon.svg';
import HeartIcon from '@/assets/icons/home_scree/group.svg';
import HeartOutlineIcon from '@/assets/icons/home_scree/group_outline.svg';

export const TRENDING_PRODUCT_CARD_LAYOUT = {
  width: 385,
  height: 115,
  radius: 15,
  background: '#fefefe',
  borderColor: '#ffe6d5',
  imageWidth: 110,
  imageHeight: 90.198,
  imageRadius: 10,
  padLeft: 12,
  imageTop: 11.68,
  imageBottom: 13.12,
  imageToContentGap: 12.73,
  badgeOffsetLeft: 9.12,
  badgeOffsetTop: 9.65,
  badgeHeight: 20,
  badgeWidth: 59.196,
  badgeRadius: 3,
  badgeBg: 'rgba(254,82,0,0.83)',
  badgeBorder: 'rgba(254,82,0,0.13)',
  /** Uniform vertical gap between store, title, category, and price rows. */
  contentRowGap: 2,
  storeIconWidth: 12,
  storeIconHeight: 10,
  storeIconGap: 3.25,
  storeNameSize: 12,
  storeNameLineHeight: 14,
  storeNameColor: '#141414',
  titleWidth: 210,
  titleSize: 16,
  titleColor: '#070606',
  // ponytail: 16px semibold needs >20px line box or descenders (g,y) clip on Android
  titleLineHeight: 22,
  /** Product name: single line, clip overflow (no ellipsis). */
  titleMaxLines: 1,
  descWidth: 247.95,
  descSize: 12,
  descColor: '#070606',
  descLineHeight: 16,
  priceSize: 16,
  priceLineHeight: 20,
  strikeSize: 12,
  strikeLineHeight: 20,
  strikeColor: '#808080',
  strikeGap: 8,
  heartRight: 10.7,
  heartTop: 11.68,
  heartWidth: 20,
  heartHeight: 18,
  /** Match heart icon footprint on the card */
  pointsCoinWidth: 20,
  pointsCoinHeight: 18,
  pointsCoinTextGap: 3.18,
  pointsSize: 16,
  pointsLineHeight: 16,
  cardGap: 12,
} as const;

export const TRENDING_PRODUCT_CARD_SHADOW = {
  shadowColor: '#221B3F',
  shadowOffset: { width: 0, height: 25 } as const,
  shadowOpacity: 0.06,
  shadowRadius: 40,
  elevation: 4,
} as const;

export const TRENDING_PRODUCT_CARD_ICONS = {
  store: StoreIcon,
  heart: HeartIcon,
  heartOutline: HeartOutlineIcon,
} as const;

import { FYNGO_COIN_IMAGE } from '@/assets/fyngoCoinImage';

export const TRENDING_PRODUCT_IMAGES = {
  goldCoin: FYNGO_COIN_IMAGE,
  fallback: require('../../assets/images/search_trending/donut_box.png'),
} as const;

export type TrendingProductCardData = {
  id: string;
  title: string;
  description: string;
  storeName: string;
  image?: ImageSourcePropType;
  discountBadge?: string;
  price?: string;
  originalPrice?: string;
  points?: string;
  favorited?: boolean;
  storeId?: string;
  /**
   * Set when this row is a promotional product. The card uses this as
   * the single source of truth for "is the coin UI shown". When it is
   * undefined the coin icon and the (currently mocked) points number
   * are not rendered at all.
   */
  promoProductId?: string;
};
