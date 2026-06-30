import type { ImageSourcePropType } from 'react-native';

import { PRODUCT_CARD_SHADOW } from './productCardAssets';

/** Figma 517:4003 — shop detail grid card (185×200). */
export const SHOP_PRODUCT_CARD_LAYOUT = {
  width: 185,
  height: 200,
  radius: 15,
  padding: 10,
  background: '#fefefe',
  borderWidth: 1,
  borderColor: '#ffe6d5',
  imageWidth: 165,
  imageHeight: 110,
  imageRadius: 10,
  badgeOffsetLeft: 8.68,
  badgeOffsetTop: 7.68,
  discountBadgeWidth: 59.196,
  discountBadgeHeight: 20,
  discountBadgeRadius: 3,
  discountBadgeBg: 'rgba(254,82,0,0.83)',
  discountBadgeBorder: 'rgba(254,82,0,0.13)',
  discountTextSize: 10,
  /** Image bottom → category top (Figma 1108.65 → 1116.83). */
  imageToCategoryGap: 8.18,
  categorySize: 10,
  /** ≥ font size so descenders (g, y) are not clipped. */
  categoryLineHeight: 12,
  categoryColor: '#fe5200',
  /** Category bottom → title top (Figma 1126.22 → 1131.53). */
  categoryToTitleGap: 3.31,
  titleSize: 14,
  titleLineHeight: 18,
  titleColor: '#070606',
  /** Tightened — price sits slightly higher without changing card height. */
  titleToPriceGap: 3,
  priceSize: 16,
  priceLineHeight: 20,
  priceColor: '#000000',
  originalPriceSize: 12,
  /** Match price row height so strike aligns vertically with main price. */
  originalPriceLineHeight: 20,
  originalPriceColor: '#808080',
  priceToStrikeGap: 2.1,
  columnGap: 10.9,
  rowGap: 11.38,
} as const;

export { PRODUCT_CARD_SHADOW as SHOP_PRODUCT_CARD_SHADOW };

export type ShopProductCardData = {
  id: string;
  title: string;
  category: string;
  price: string;
  originalPrice: string;
  discountLabel: string;
  image?: ImageSourcePropType;
  description?: string;
  favorited?: boolean;
  /** Slug for favorites API when distinct from `id` (Mongo _id). */
  productId?: string;
};
