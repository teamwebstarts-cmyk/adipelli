import type { ImageSourcePropType } from 'react-native';

import { PRODUCT_CARD_SHADOW } from './productCardAssets';

/** Figma 517:4003 — shop detail product grid card (185×200). */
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
  discountBadgeHeight: 20,
  discountBadgeRadius: 3,
  discountBadgeBg: 'rgba(254,82,0,0.83)',
  discountBadgeBorder: 'rgba(254,82,0,0.13)',
  discountTextSize: 10,
  categorySize: 10,
  categoryColor: '#fe5200',
  titleSize: 14,
  titleLineHeight: 18,
  titleColor: '#070606',
  priceSize: 16,
  priceLineHeight: 20,
  priceColor: '#000000',
  originalPriceSize: 12,
  originalPriceColor: '#808080',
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
  image: ImageSourcePropType;
};
