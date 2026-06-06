import type { ImageSourcePropType } from 'react-native';

import StoreIcon from '@/assets/icons/trending-product/store-icon.svg';
import HeartIcon from '@/assets/icons/home scree/Group.svg';
import HeartOutlineIcon from '@/assets/icons/home scree/Group-Outline.svg';

/**
 * Figma 758:2907 — Donut Box card.
 * Figma 731:1359 — coin + points (frame abs → card-relative, card left 22 top 684.08).
 */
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
  contentWidth: 247.95,
  /** Extra breathing room between content rows inside image band */
  contentRowGap: 3,
  storeIconWidth: 12,
  storeIconHeight: 10,
  storeIconGap: 3.25,
  storeNameSize: 12,
  storeNameLineHeight: 14,
  storeNameColor: '#141414',
  titleWidth: 210,
  titleSize: 16,
  titleColor: '#070606',
  titleLineHeight: 18,
  descWidth: 247.95,
  descSize: 12,
  descColor: '#070606',
  descLineHeight: 20,
  priceSize: 16,
  priceLineHeight: 20,
  strikeSize: 12,
  strikeLineHeight: 20,
  strikeColor: '#808080',
  strikeGap: 8,
  heartRight: 10.7,
  heartTop: 11.68,
  heartWidth: 24,
  heartHeight: 20,
  /** Figma 731:1361–1363 — coin + value on price row (right side) */
  pointsCoinWidth: 11.16,
  pointsCoinHeight: 11.69,
  pointsCoinTextGap: 3.18,
  pointsSize: 16,
  pointsLineHeight: 16,
  bottomRowMinHeight: 20,
  cardGap: 10,
} as const;

export const TRENDING_PRODUCT_CARD_SHADOW = {
  shadowColor: '#22183F',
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

export const TRENDING_PRODUCT_IMAGES = {
  chocolateTruffleCake: require('../../assets/images/search-trending/chocolate-truffle-cake.png'),
  freshCroissantCombo: require('../../assets/images/search-trending/fresh-croissant-combo.png'),
  donutBox: require('../../assets/images/search-trending/donut-box.png'),
  energyDrinkCombo: require('../../assets/images/search-trending/energy-drink-combo.png'),
  goldCoin: require('../../assets/images/product details images/ChatGPT Image May 21, 2026, 11_08_18 PM 2.png'),
} as const;

export type TrendingProductCardData = {
  id: string;
  title: string;
  description: string;
  storeName: string;
  image: ImageSourcePropType;
  discountBadge?: string;
  price: string;
  originalPrice?: string;
  points?: string;
  favorited?: boolean;
};
