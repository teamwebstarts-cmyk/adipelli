import type { ImageSourcePropType } from 'react-native';

import StoreIcon from '@/assets/icons/trending-product/store-icon.svg';
import HeartIcon from '@/assets/icons/home scree/Group.svg';
import HeartOutlineIcon from '@/assets/icons/home scree/Group-Outline.svg';

/**
 * Figma 731:1335 — card at frame top 559.06px, left 22px.
 * Text positions converted to card-relative coordinates.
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
  badgeOffsetLeft: 9.11,
  badgeOffsetTop: 9.76,
  badgeHeight: 20,
  badgeWidth: 59.196,
  badgeRadius: 3,
  badgeBg: 'rgba(254,82,0,0.83)',
  badgeBorder: 'rgba(254,82,0,0.13)',
  /** Content column — Figma left 156.72px → 134.72 from card */
  contentLeft: 134.72,
  contentWidth: 247.95,
  /** Store icon — Figma left 156.75px → 134.75 from card */
  storeIconLeft: 134.75,
  storeIconWidth: 12,
  storeIconHeight: 10,
  /** Store name — Figma top 577.2, left 172 → 18.14 / 150 from card */
  storeRowTop: 18.14,
  storeNameLeft: 150,
  storeNameWidth: 180,
  storeNameSize: 12,
  storeNameLineHeight: 12,
  storeNameColor: '#141414',
  /** Product title — top 594.52 → 35.46 */
  titleTop: 35.46,
  titleWidth: 210,
  titleSize: 16,
  titleColor: '#070606',
  titleLineHeight: 16,
  /** Description — top 616.65 → 57.59 */
  descTop: 57.59,
  descWidth: 247.95,
  descSize: 12,
  descColor: '#070606',
  descLineHeight: 20,
  /** Price — top 639.06 → 80 */
  priceTop: 80,
  priceWidth: 47,
  priceSize: 16,
  priceLineHeight: 20,
  /** Strikethrough — top 641.79, left 205.83 → 82.73 / 183.83 */
  strikeTop: 82.73,
  strikeLeft: 183.83,
  strikeWidth: 40.58,
  strikeSize: 12,
  strikeLineHeight: 12,
  strikeColor: '#808080',
  heartRight: 10.7,
  heartTop: 11.68,
  heartWidth: 24,
  heartHeight: 20,
  coinSize: 15,
  pointsSize: 16,
  pointsRight: 22.92,
  pointsBottom: 16.24,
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
