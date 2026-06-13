/**
 * Smart Basket (Find app) — Fyngo UI assets.
 *
 * Source of truth for visuals: Fyngo `smartBasketScreenAssets.ts` (Figma 534/850).
 * Source of truth for behavior: existing /deals-hub/smart-basket endpoints —
 * preserved from the previous SmartBasketSheet implementation.
 */
import BackArrowIcon from '../../../assets/icons/auth/sign-in/icon-back-arrow.svg';

export const SMART_BASKET_LAYOUT = {
  frameWidth: 428,
  contentPadX: 21.5,
  contentWidth: 385,
  headerGradientHeight: 470,
  titleSize: 24,
  titleColor: '#101010',
  titleLineHeight: 35,
  subtitleSize: 16,
  subtitleColor: '#020202',
  subtitleOpacity: 0.7,
  subtitleLineHeight: 24,
  backButtonSize: 35,
  backButtonRadius: 10,
  backButtonBorder: '#ffe6d5',
  headerActionSize: 35,
  headerActionRadius: 20,
  coinAmount: '2000',
  coinBadgeWidth: 74.646,
  coinBadgeHeight: 35,
  searchHeight: 60,
  searchRadius: 15,
  searchBorder: '#ffe6d5',
  searchIconSize: 15,
  subCategoryPillHeight: 35,
  subCategoryPillWidth: 85.87,
  subCategoryPillRadius: 100,
  subCategoryPillGap: 8.92,
  subCategoryActiveBg: '#ffe5d9',
  subCategoryActiveBorder: '#fe5200',
  subCategoryActiveText: '#fe5200',
  subCategoryInactiveBg: '#ffffff',
  subCategoryInactiveBorder: '#efefef',
  subCategoryInactiveText: '#3f3f3f',
  subCategoryTextSize: 14,
  categoryChipHeight: 40,
  categoryChipRadius: 8,
  categoryChipGap: 10.48,
  categoryChipActiveBg: '#fe5200',
  categoryChipInactiveBg: '#ffffff',
  categoryChipInactiveBorder: '#e5e5e5',
  categoryChipText: '#474747',
  categoryChipTextSize: 14,
  subCategoryMarginTop: 16,
  categoryMarginTop: 18,
  listMarginTop: 18,
  cardWidth: 385,
  cardCollapsedHeight: 187,
  cardExpandedHeight: 287,
  cardRadius: 15,
  cardBorder: '#ffe6d5',
  cardBg: '#fefefe',
  cardGap: 12,
  cardImageWidth: 110,
  cardImageHeight: 90,
  cardImageRadius: 10,
  cardImageLeft: 12,
  cardImageTop: 12,
  cardContentGap: 12,
  storeNameSize: 12,
  storeNameColor: '#141414',
  titleTextSize: 16,
  titleTextColor: '#070606',
  descTextSize: 12,
  descTextColor: '#070606',
  descLineHeight: 20,
  heartWidth: 18,
  heartHeight: 15,
  dividerColor: '#eeeeee',
  lowestLabelSize: 12,
  lowestLabelColor: '#808080',
  priceSize: 16,
  priceColor: '#000000',
  storeAtSize: 14,
  storeAtColor: '#070606',
  expandButtonSize: 24,
  compareStoreSize: 14,
  compareStoreLineHeight: 20,
  comparePriceSize: 16,
  /** Cart / summary footer */
  cartSummaryHeight: 84,
  cartSummaryRadius: 24,
  cartSummaryBg: '#ffffff',
  cartSummaryBorder: '#ffe6d5',
  cartSummaryTotalLabel: 12,
  cartSummaryTotalValue: 20,
  cartCtaHeight: 52,
  cartCtaRadius: 14,
  cartCtaBg: '#fe5200',
  cartCtaShadow: {
    shadowColor: '#fe5200',
    shadowOffset: { width: 0, height: 8 } as const,
    shadowOpacity: 0.32,
    shadowRadius: 18,
    elevation: 8,
  },
  /** Empty / popular keywords */
  popularChipHeight: 32,
  popularChipRadius: 999,
  popularChipGap: 8,
  popularChipBg: '#ffffff',
  popularChipBorder: '#e2e8f0',
  popularChipText: '#475569',
  popularChipActiveBg: '#fe5200',
  popularChipActiveText: '#ffffff',
  popularChipSize: 12,
  /** Result / single store card */
  singleStoreRadius: 16,
  singleStoreBorder: '#e2e8f0',
  /** Figma 850:3037 — gap between subtitle and search on Best Price screen. */
  bestPriceSubtitleSearchGap: 20,
  /** Figma 534 — category chips directly under search (no sub-category row). */
  exclusiveCategoryMarginTop: 16,
  /** Skeleton-only tuning for Smart Basket screens. */
  skeleton: {
    /** Smart Basket product card collapsed height used for placeholders. */
    cardCollapsedHeight: 186.504,
    cardExpandedHeight: 286.92,
    /** Cart row visual height for the line-item placeholder. */
    cartRowHeight: 116,
    cartRowRadius: 16,
    cartRowBorder: '#ffe6d5',
    cartRowImageSize: 72,
  },
} as const;

export const SMART_BASKET_CARD_SHADOW = {
  shadowColor: '#221B3F',
  shadowOffset: { width: 0, height: 25 } as const,
  shadowOpacity: 0.06,
  shadowRadius: 40,
  elevation: 6,
} as const;

export const SMART_BASKET_ICONS = {
  back: BackArrowIcon,
} as const;

export const SMART_BASKET_COPY = {
  title: 'Smart Basket',
  subtitleExclusive: 'Handpicked Exclusive Deals',
  subtitleBestPrice: 'Best Price, every Products',
  searchPlaceholder: 'search stores,products...',
  lowestPriceLabel: 'Lowest Price',
  atStorePrefix: 'At ',
  cartTitle: 'Your Cart',
  cartSubtitle: 'Review items before checkout',
  cartEmptyTitle: 'Your cart is empty',
  cartEmptyBody: 'Add items from the smart basket to see them here.',
  cartCtaLabel: 'Proceed to Checkout',
  cartItemCountLabel: 'items',
} as const;

export const POPULAR_SEARCH_KEYWORDS = [
  'Candies',
  'Coffee',
  'Bread',
  'Chicken',
  'Soda',
] as const;
export type PopularSearchKeyword = (typeof POPULAR_SEARCH_KEYWORDS)[number];

/** Subcategory pills row on the second screen (Best Price). */
export const SMART_BASKET_SUB_CATEGORIES = [
  'Candles',
  'Coffee',
  'Bread',
  'Soda',
] as const;
export type SmartBasketSubCategory = (typeof SMART_BASKET_SUB_CATEGORIES)[number];

/** Category chips — used on both the first (Exclusive) and second (Best Price) screens. */
export const SMART_BASKET_CATEGORIES = [
  'All',
  'Limited Deal',
  'Cigar',
  'Bakery',
] as const;
export type SmartBasketCategory = (typeof SMART_BASKET_CATEGORIES)[number];

/**
 * The price-comparison shape returned by `/deals-hub/smart-basket/search`.
 * Locally re-declared so the new screens do not need to reach into the
 * SmartBasketSheet's internal types.
 */
export type ComparisonItem = {
  comparisonKey: string;
  productId: string;
  productName: string;
  productImage?: string;
  brand?: string;
  category?: string;
  bestOffer: {
    storeId: string;
    storeName: string;
    effectivePrice: number;
  };
  offers: Array<{
    storeId: string;
    storeName: string;
    effectivePrice: number;
  }>;
};

export type CartLine = {
  comparisonKey: string;
  productId: string;
  productName: string;
  productImage?: string;
  category?: string;
  storeId: string;
  storeName: string;
  price: number;
  quantity: number;
};

export function formatMoney(value?: number | null): string {
  if (value == null || !Number.isFinite(Number(value))) return '$0.00';
  return `$${Number(value).toFixed(2)}`;
}
