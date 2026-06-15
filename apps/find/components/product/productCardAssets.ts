import type { ImageSourcePropType } from 'react-native';

/**
 * FYNGO product card design tokens — Figma node 507:2374.
 * Single source of truth for border, shadow, sizing, and typography.
 * Do not duplicate these values in screen-level styles.
 */
export const PRODUCT_CARD_LAYOUT = {
  carouselWidth: 180,
  gridWidth: 185,
  height: 190,
  radius: 15,
  padding: 10,
  background: '#fefefe',
  borderWidth: 1,
  borderColor: '#ffe6d5',
  imageRadius: 10,
  carouselImageHeight: 96,
  gridImageHeight: 100,
  badgeWidth: 64.31,
  badgeHeight: 22,
  badgeRadius: 100,
  badgeBg: '#ff5b0d',
  badgeTextSize: 10,
  badgeOffset: 6,
  coinSize: 10,
  pointsSize: 12,
  pointsLineHeight: 15,
  titleSize: 14,
  titleLineHeight: 18,
  titleColor: '#070606',
  pointsColor: '#000000',
  carouselGap: 12,
  gridColumnGap: 14.38,
  gridRowGap: 14.78,
} as const;

/**
 * Figma: 0px 25px 40px -10px rgba(34, 24, 63, 0.06)
 * RN has no spread; blur 40 + lower Android elevation approximates the soft lift.
 */
export const PRODUCT_CARD_SHADOW = {
  shadowColor: '#221B3F',
  shadowOffset: { width: 0, height: 25 } as const,
  shadowOpacity: 0.06,
  shadowRadius: 40,
  elevation: 4,
} as const;

/** Shared product/deal row data — use on every screen that renders ProductCard. */
export type ProductCardData = {
  id: string;
  title: string;
  category?: string;
  points: string;
  badge?: string;
  image?: ImageSourcePropType;
  favorited: boolean;
  storeId?: string;
  dealPrice?: number | null;
  originalPrice?: number | null;
  dealDescription?: string;
  /**
   * Promotional Product flag. When true the card renders a small "PROMO" pill
   * alongside the discount badge. The Finder Home Top Deals carousel only
   * shows cards where this is true (the backend pre-filters via home.ts).
   */
  isPromo?: boolean;
  /** ObjectId of the PromoProduct — used by the product detail gate. */
  promoProductId?: string;
};
