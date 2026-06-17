import type { ImageSourcePropType } from 'react-native';

/**
 * FYNGO product card design tokens — Figma node 507:2374.
 * Single source of truth for border, shadow, sizing, and typography.
 * Do not duplicate these values in screen-level styles.
 *
 * Note: `height` is intentionally omitted from this token set.
 * `ProductCard` sizes itself to its content so the inner
 * `padding` controls the gap above the image and below the title
 * (both equal `L.padding`). A fixed height previously left an
 * empty band under the product name. The skeleton / placeholder
 * shimmers use `SKELETON_HEIGHT` instead so the loading state
 * still reserves a sensible vertical footprint without affecting
 * the live card.
 */
export const PRODUCT_CARD_LAYOUT = {
  carouselWidth: 180,
  gridWidth: 185,
  radius: 15,
  padding: 10,
  background: '#fefefe',
  borderWidth: 1,
  borderColor: '#ffe6d5',
  imageRadius: 10,
  carouselImageHeight: 96,
  gridImageHeight: 100,
  badgeWidth: 72,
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
 * Reserved vertical footprint for the product card's loading
 * skeleton. Matches the previous 190px design height so the
 * shimmers line up with the eventual live cards and the list
 * doesn't jump as the data arrives. Only used by skeleton
 * components; live `ProductCard` instances size to their content.
 */
export const PRODUCT_CARD_SKELETON_HEIGHT = 190;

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

/**
 * Compact the dollar amount shown on the orange "Spend" pill so big numbers
 * don't overflow the 72px-wide badge. Examples:
 *   formatSpendValue(5)     -> "5"
 *   formatSpendValue(50)    -> "50"
 *   formatSpendValue(2500)  -> "2.5K"
 *   formatSpendValue(50000) -> "50K"
 *   formatSpendValue(1500000) -> "1.5M"
 * Non-finite / negative / zero values fall back to the raw numeric string.
 */
export function formatSpendValue(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value) || value <= 0) return '0';
  const abs = Math.abs(value);
  if (abs < 1_000) return String(Math.round(value));
  if (abs < 1_000_000) {
    const k = value / 1_000;
    const rounded = Math.round(k * 10) / 10;
    return `${Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(1)}K`;
  }
  if (abs < 1_000_000_000) {
    const m = value / 1_000_000;
    const rounded = Math.round(m * 10) / 10;
    return `${Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(1)}M`;
  }
  const b = value / 1_000_000_000;
  const rounded = Math.round(b * 10) / 10;
  return `${Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(1)}B`;
}

/**
 * Build a `Spend $X` badge label. Returns the empty string when the
 * threshold is missing or non-positive, so callers can decide whether
 * to render the pill.
 */
export function formatSpendBadge(threshold: number | null | undefined): string {
  const v = Number(threshold);
  if (!Number.isFinite(v) || v <= 0) return '';
  return `Spend $${formatSpendValue(v)}`;
}

/** Shared product/deal row data — use on every screen that renders ProductCard. */
export type ProductCardData = {
  id: string;
  title: string;
  category?: string;
  /**
   * Coin / points value shown on the card. **Only set for promotional
   * products** (i.e. when `promoProductId` is also set) — the consumer
   * components (`ProductCard`, `TrendingProductCard`,
   * `StoreDealProductCard`) hide the coin UI when `promoProductId` is
   * undefined, so leaving this field off a non-promo card is the
   * correct way to opt out.
   */
  points?: string;
  badge?: string;
  image?: ImageSourcePropType;
  favorited: boolean;
  storeId?: string;
  dealPrice?: number | null;
  originalPrice?: number | null;
  dealDescription?: string;
  /**
   * The ObjectId of the underlying Product. Required when this card is
   * opened from a screen that calls `promoProductService.getByProductId`
   * — that endpoint takes a *product* id, not the PromoProduct's own id.
   * Falls back to `id` for non-promo cards where the two are the same.
   */
  productId?: string;
  /**
   * ObjectId of the PromoProduct — used by the product detail gate.
   * Marked as the special "this is a promo card" signal for any caller
   * that still wants to branch on promo vs non-promo. The product card
   * itself no longer renders a "PROMO" pill — that label was removed in
   * favor of the existing orange "Spend $X" badge.
   */
  promoProductId?: string;
  /** @deprecated kept only so old callers compile. The "PROMO" pill is no
   * longer rendered on the card. Use `promoProductId` to detect a promo. */
  isPromo?: boolean;
};
