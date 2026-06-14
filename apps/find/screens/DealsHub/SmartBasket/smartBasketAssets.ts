/**
 * Smart Basket (Find app) — Fyngo UI assets.
 *
 * Source of truth for visuals: Fyngo `smartBasketScreenAssets.ts` (Figma 534/850).
 * Source of truth for behavior: existing /deals-hub/smart-basket endpoints —
 * preserved from the previous SmartBasketSheet implementation.
 *
 * The fyngo-ui uses `SmartBasketProduct` with `image: ImageSourcePropType`,
 * `discountBadge`, `price`, `originalPrice`, `lowestPrice`, `lowestPriceStore`,
 * `otherStores`, `subCategory`, `category`. We re-export that exact shape so
 * the new screens can be drop-in compatible, while also re-declaring the
 * Find-app `ComparisonItem` and `CartLine` types that the rest of the app
 * (useSmartBasket hook, DealsHub navigation) still depends on.
 */
import type { ImageSourcePropType } from 'react-native';

import BackArrowIcon from '../../../assets/icons/auth/sign-in/icon-back-arrow.svg';
import ExpandDownIcon from '../../../assets/icons/smart-basket/icon-expand-down.svg';
import ExpandUpIcon from '../../../assets/icons/smart-basket/icon-expand-up.svg';
import HeartFilledIcon from '../../../assets/icons/smart-basket/icon-heart-filled.svg';
import HeartOutlineIcon from '../../../assets/icons/smart-basket/icon-heart-outline.svg';
import HelpIcon from '../../../assets/icons/smart-basket/icon-help.svg';
import SearchIcon from '../../../assets/icons/smart-basket/icon-search.svg';
import BasketModalIcon from '../../../assets/icons/smart-basket/icon-basket-modal.svg';
import CompareDiscoveryIcon from '../../../assets/icons/smart-basket/icon-compare-discovery.svg';
import CompareEmptyIcon from '../../../assets/icons/smart-basket/icon-compare-empty.svg';
import CardCartAddIcon from '../../../assets/icons/smart-basket/icon-card-cart-add.svg';
import CartBadgeIcon from '../../../assets/icons/smart-basket/icon-cart-badge.svg';
import CartCountBadgeIcon from '../../../assets/icons/smart-basket/icon-cart-count-badge.svg';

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
  /** Coin project is currently undefined; force the displayed value to 0
   *  across every screen and component that uses this token. */
  coinAmount: '0',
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
  cardCollapsedHeight: 186.504,
  cardExpandedHeight: 286.92,
  cardRadius: 15,
  cardBorder: '#ffe6d5',
  cardBg: '#fefefe',
  cardGap: 12,
  cardImageWidth: 110,
  cardImageHeight: 90.198,
  cardImageRadius: 10,
  cardImageLeft: 12,
  cardImageTop: 11.68,
  badgeWidth: 59.196,
  badgeHeight: 20,
  badgeRadius: 3,
  badgeBg: 'rgba(254,82,0,0.83)',
  badgeBorder: 'rgba(254,82,0,0.13)',
  badgeTextSize: 10,
  storeNameSize: 12,
  storeNameColor: '#141414',
  titleTextSize: 16,
  titleTextColor: '#070606',
  descTextSize: 12,
  descTextColor: '#070606',
  descLineHeight: 20,
  descSingleLineHeight: 15.275,
  heartWidth: 18,
  heartHeight: 15,
  /** Back-compat alias for the old Find-app name (used by DealsHubSkeleton). */
  cardContentGap: 12,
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
  /** Figma 534:2363 — exclusive deal compact card */
  exclusiveCardHeight: 115.526,
  exclusiveCardImageHeight: 90.198,
  exclusivePriceStrikeSize: 12,
  exclusivePriceStrikeColor: '#808080',
  exclusiveCartIconWidth: 18,
  exclusiveCartIconHeight: 21,
  exclusiveHeartTop: 0,
  exclusiveCartBottom: 2,
  /** Figma 534:2499 — description box; line-height matches visible row. */
  descDisplayLineHeight: 15,
  exclusiveContentGap: 12,
  /** Right inset so text clears overlay heart/cart icons. */
  exclusiveContentPadRight: 26,
  exclusiveTextGap: 4,
  /** Figma Ellipse 2377 — 12×12, frame top 62.13 / left 394.5 on 428px */
  headerCartBadgeSize: 12,
  headerCartBadgeTop: -0.87,
  headerCartBadgeRight: 0,
  headerCartBadgeTextSize: 8,
  cartBadgeCount: '2',
  /** Cart / summary footer (retained for skeleton compatibility) */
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
    cardCollapsedHeight: 186.504,
    cardExpandedHeight: 286.92,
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

export const SMART_BASKET_IMAGES = {
  coin: require('../../../assets/images/smart-basket/coin.png'),
  productCake: require('../../../assets/images/smart-basket/product-cake.png'),
  productCroissant: require('../../../assets/images/smart-basket/product-croissant.png'),
  productDonut: require('../../../assets/images/smart-basket/product-donut.png'),
  productEnergy: require('../../../assets/images/smart-basket/product-energy.png'),
} as const;

export const SMART_BASKET_ICONS = {
  back: BackArrowIcon,
  search: SearchIcon,
  help: HelpIcon,
  heartFilled: HeartFilledIcon,
  heartOutline: HeartOutlineIcon,
  expandDown: ExpandDownIcon,
  expandUp: ExpandUpIcon,
  basketModal: BasketModalIcon,
  compareDiscovery: CompareDiscoveryIcon,
  compareEmpty: CompareEmptyIcon,
  cardCartAdd: CardCartAddIcon,
  cartBadge: CartBadgeIcon,
  cartCountBadge: CartCountBadgeIcon,
} as const;

export const SMART_BASKET_COPY = {
  title: 'Smart Basket',
  subtitleExclusive: 'Handpicked Exclusive Deals',
  subtitleBestPrice: 'Best Price, every Products',
  searchPlaceholder: 'search stores,products...',
  lowestPriceLabel: 'Lowest Price',
  atStorePrefix: 'At ',
  compareNearby: 'Compare Nearby',
  compareEmptyTitle: 'Nothing to Compare yet',
  compareEmptyBody:
    'No Matching products across stores right now. Try again later.',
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

/* -------------------------------------------------------------------------- */
/*  Fyngo UI types — visual contract for SmartBasketProductCard (Screen 1 + 2) */
/* -------------------------------------------------------------------------- */

export type SmartBasketStorePrice = {
  storeName: string;
  price: string;
};

export type SmartBasketProduct = {
  id: string;
  title: string;
  description: string;
  storeName: string;
  image: ImageSourcePropType;
  discountBadge?: string;
  price: string;
  originalPrice?: string;
  lowestPrice: string;
  lowestPriceStore: string;
  inCart?: boolean;
  otherStores?: SmartBasketStorePrice[];
  subCategory: SmartBasketSubCategory;
  category: SmartBasketCategory;
  favorited?: boolean;
};

export const SMART_BASKET_PRODUCTS: SmartBasketProduct[] = [
  {
    id: 'sb-1',
    title: 'Chocolate Truffle Cake',
    description: 'Rich chocolate cake with truffle frosting',
    storeName: 'Zenvista Store',
    image: SMART_BASKET_IMAGES.productCake,
    discountBadge: '25% OFF',
    price: '$12.99',
    originalPrice: '$21.99',
    lowestPrice: '$12.99',
    inCart: true,
    favorited: false,
    lowestPriceStore: 'Fresh Green Market',
    subCategory: 'Candles',
    category: 'Bakery',
  },
  {
    id: 'sb-2',
    title: 'Fresh Croissant Combo',
    description: 'Rich chocolate cake with truffle frosting',
    storeName: 'Zenvista Store',
    image: SMART_BASKET_IMAGES.productCroissant,
    discountBadge: '25% OFF',
    price: '$12.99',
    originalPrice: '$21.99',
    lowestPrice: '$12.99',
    favorited: false,
    lowestPriceStore: 'Fresh Green Market',
    otherStores: [
      { storeName: 'Union Square Store', price: '$12.99' },
      { storeName: 'Heritage Lane', price: '$10.30' },
      { storeName: 'Urban Crown', price: '$10.00' },
    ],
    subCategory: 'Bread',
    category: 'Bakery',
  },
  {
    id: 'sb-3',
    title: 'Donut Box',
    description: 'Assorted glazed donuts - 12 pack',
    storeName: 'Zenvista Store',
    image: SMART_BASKET_IMAGES.productDonut,
    discountBadge: '25% OFF',
    price: '$12.99',
    originalPrice: '$21.99',
    lowestPrice: '$12.99',
    favorited: false,
    lowestPriceStore: 'Fresh Green Market',
    subCategory: 'Coffee',
    category: 'Bakery',
  },
  {
    id: 'sb-4',
    title: 'Energy Drink Combo',
    description: '4-pack energy drinks - boost your day',
    storeName: 'Zenvista Store',
    image: SMART_BASKET_IMAGES.productEnergy,
    discountBadge: '25% OFF',
    price: '$12.99',
    originalPrice: '$21.99',
    lowestPrice: '$12.99',
    favorited: false,
    lowestPriceStore: 'Fresh Green Market',
    subCategory: 'Soda',
    category: 'Limited Deal',
  },
];

/* -------------------------------------------------------------------------- */
/*  Fyngo UI helpers                                                          */
/* -------------------------------------------------------------------------- */

/** Figma 534 — text column width; icons overlay on the right (up to ~247px). */
export function getExclusiveCardTextWidth(
  layout: typeof SMART_BASKET_LAYOUT = SMART_BASKET_LAYOUT,
): number {
  return (
    layout.cardWidth -
    layout.cardImageLeft * 2 -
    layout.cardImageWidth -
    layout.exclusiveContentGap
  );
}

/** Figma 858 — text column width inside best-price card header. */
export function getBestPriceCardTextWidth(
  layout: typeof SMART_BASKET_LAYOUT = SMART_BASKET_LAYOUT,
): number {
  return getExclusiveCardTextWidth(layout);
}

export function parseSmartBasketPrice(price: string): number {
  return parseFloat(price.replace(/[^0-9.]/g, '')) || 0;
}

/** Merge lowest-price store + alternates, dedupe, sort cheapest first. */
export function getProductStorePrices(
  item: SmartBasketProduct,
): SmartBasketStorePrice[] {
  const entries: SmartBasketStorePrice[] = [
    { storeName: item.lowestPriceStore, price: item.lowestPrice },
    ...(item.otherStores ?? []),
  ];

  const byStore = new Map<string, string>();
  for (const entry of entries) {
    const existing = byStore.get(entry.storeName);
    if (
      !existing ||
      parseSmartBasketPrice(entry.price) < parseSmartBasketPrice(existing)
    ) {
      byStore.set(entry.storeName, entry.price);
    }
  }

  return Array.from(byStore.entries())
    .map(([storeName, price]) => ({ storeName, price }))
    .sort(
      (a, b) => parseSmartBasketPrice(a.price) - parseSmartBasketPrice(b.price),
    );
}

export function filterSmartBasketProducts(
  products: SmartBasketProduct[],
  query: string,
  category: SmartBasketCategory,
): SmartBasketProduct[] {
  const q = query.trim().toLowerCase();
  return products.filter((item) => {
    const matchesQuery =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.storeName.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q);
    const matchesCategory =
      category === 'All' || item.category === category;
    return matchesQuery && matchesCategory;
  });
}

/* -------------------------------------------------------------------------- */
/*  Find-app-specific types (kept for useSmartBasket + DealsHub navigation)   */
/* -------------------------------------------------------------------------- */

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

/* -------------------------------------------------------------------------- */
/*  Live-data helpers                                                          */
/* -------------------------------------------------------------------------- */

import { resolveImageUrl as resolveImageUrlHelper } from '../../../services/utils';

/**
 * Convert a list of `ComparisonItem` (from the backend) into the
 * `SmartBasketProduct` shape consumed by the figma UI cards.
 *
 * Filters out any comparison item that does NOT have a usable price
 * (per the user requirement: only show products that have a price).
 */
export function comparisonItemsToProducts(
  items: ComparisonItem[],
  options?: { max?: number; fallbackImage?: ImageSourcePropType },
): SmartBasketProduct[] {
  if (!Array.isArray(items)) return [];
  const max = options?.max ?? items.length;
  const fallbackImage = options?.fallbackImage ?? SMART_BASKET_IMAGES.productCake;
  const out: SmartBasketProduct[] = [];
  for (const item of items) {
    const mapped = comparisonItemToProduct(item, fallbackImage);
    if (mapped) out.push(mapped);
    if (out.length >= max) break;
  }
  return out;
}

/* -------------------------------------------------------------------------- */
/*  Live-data adapter (ComparisonItem → SmartBasketProduct)                   */
/* -------------------------------------------------------------------------- */

/**
 * Map a backend `ComparisonItem` (from `/deals-hub/smart-basket/search`) to the
 * fyngo `SmartBasketProduct` shape that the existing UI cards consume.
 *
 * Behavior:
 *  - Drops the comparison key if the best offer has no usable price, so the
 *    card is never rendered with `$0.00`.
 *  - Sorts the other offers ascending (cheapest first) and shows the top
 *    three as alternates.
 *  - Maps a textual `category` to the closest static `SmartBasketCategory`.
 */
export function comparisonItemToProduct(
  item: ComparisonItem,
  fallbackImage: ImageSourcePropType = SMART_BASKET_IMAGES.productCake,
): SmartBasketProduct | null {
  if (!item || !item.comparisonKey) return null;
  const best = item.bestOffer;
  if (!best || !Number.isFinite(best.effectivePrice) || best.effectivePrice <= 0) {
    return null;
  }
  const offerList = (item.offers || []).filter(
    (o) => o && Number.isFinite(o.effectivePrice) && o.effectivePrice > 0,
  );
  const bestStoreName = best.storeName || best.storeId || 'Nearby store';
  const priceStr = formatMoney(best.effectivePrice);
  // Highest reference price among the other offers → used as strike-through.
  const originalPriceStr = offerList.length
    ? formatMoney(
      offerList.reduce((acc, o) => Math.max(acc, o.effectivePrice), 0),
    )
    : undefined;
  const otherStores: SmartBasketStorePrice[] = offerList
    .filter((o) => String(o.storeId) !== String(best.storeId))
    .sort((a, b) => a.effectivePrice - b.effectivePrice)
    .slice(0, 3)
    .map((o) => ({ storeName: o.storeName || o.storeId, price: formatMoney(o.effectivePrice) }));

  return {
    id: item.comparisonKey,
    title: item.productName || 'Untitled product',
    description: item.brand ? `Brand: ${item.brand}` : item.category || 'Best price comparison',
    storeName: bestStoreName,
    image: (() => {
      const resolved = resolveImageUrlHelper(item.productImage);
      return resolved ? { uri: resolved } : fallbackImage;
    })(),
    discountBadge: undefined,
    price: priceStr,
    originalPrice: originalPriceStr,
    lowestPrice: priceStr,
    lowestPriceStore: bestStoreName,
    otherStores,
    subCategory: 'Coffee',
    category: mapCategory(item.category),
  };
}

function mapCategory(input?: string | null): SmartBasketCategory {
  if (!input) return 'All';
  const normalized = input.toString().toLowerCase();
  if (normalized.includes('bakery') || normalized.includes('bread') || normalized.includes('cake')) {
    return 'Bakery';
  }
  if (normalized.includes('cigar') || normalized.includes('tobacco')) {
    return 'Cigar';
  }
  if (normalized.includes('limited') || normalized.includes('deal')) {
    return 'Limited Deal';
  }
  return 'All';
}

/* -------------------------------------------------------------------------- */
/*  Mock data + dev toggle — for testing the smart basket UI without backend   */
/* -------------------------------------------------------------------------- */

/**
 * Mock `ComparisonItem` rows. Used when the developer has enabled the mock
 * toggle (see `useSmartBasketMockToggle` and `__DEV__` checks below) so the
 * screens can be exercised without a live backend.
 */
export const SMART_BASKET_MOCK_COMPARISON_ITEMS: ComparisonItem[] = [
  {
    comparisonKey: 'mock-1',
    productId: 'prod-cake-001',
    productName: 'Chocolate Truffle Cake',
    brand: 'Sweet Avenue',
    category: 'Bakery',
    productImage: undefined,
    bestOffer: {
      storeId: 'store-1',
      storeName: 'Verde Market',
      effectivePrice: 12.99,
    },
    offers: [
      { storeId: 'store-1', storeName: 'Verde Market', effectivePrice: 12.99 },
      { storeId: 'store-2', storeName: 'Heritage Lane', effectivePrice: 14.5 },
      { storeId: 'store-3', storeName: 'Urban Crown', effectivePrice: 15.0 },
    ],
  },
  {
    comparisonKey: 'mock-2',
    productId: 'prod-croissant-001',
    productName: 'Fresh Croissant Combo',
    brand: 'Daily Bake',
    category: 'Bakery',
    productImage: undefined,
    bestOffer: {
      storeId: 'store-2',
      storeName: 'Heritage Lane',
      effectivePrice: 9.5,
    },
    offers: [
      { storeId: 'store-2', storeName: 'Heritage Lane', effectivePrice: 9.5 },
      { storeId: 'store-1', storeName: 'Verde Market', effectivePrice: 10.0 },
      { storeId: 'store-3', storeName: 'Urban Crown', effectivePrice: 11.5 },
    ],
  },
  {
    comparisonKey: 'mock-3',
    productId: 'prod-donut-001',
    productName: 'Glazed Donut Box (12 pk)',
    brand: 'Sweet Avenue',
    category: 'Bakery',
    productImage: undefined,
    bestOffer: {
      storeId: 'store-3',
      storeName: 'Urban Crown',
      effectivePrice: 7.25,
    },
    offers: [
      { storeId: 'store-3', storeName: 'Urban Crown', effectivePrice: 7.25 },
      { storeId: 'store-1', storeName: 'Verde Market', effectivePrice: 8.0 },
    ],
  },
  {
    comparisonKey: 'mock-4',
    productId: 'prod-energy-001',
    productName: 'Energy Drink 4-pack',
    brand: 'BoostX',
    category: 'Limited Deal',
    productImage: undefined,
    bestOffer: {
      storeId: 'store-1',
      storeName: 'Verde Market',
      effectivePrice: 5.49,
    },
    offers: [
      { storeId: 'store-1', storeName: 'Verde Market', effectivePrice: 5.49 },
      { storeId: 'store-2', storeName: 'Heritage Lane', effectivePrice: 6.0 },
      { storeId: 'store-3', storeName: 'Urban Crown', effectivePrice: 6.5 },
    ],
  },
];

/**
 * Reads a runtime/compile-time flag to decide whether to use the mock data
 * path instead of the live backend. Three sources, in order of precedence:
 *   1. `globalThis.__FYNGO_SMART_BASKET_MOCK__` (set in tests / dev tools)
 *   2. `process.env.FYNGO_SMART_BASKET_MOCK` (set in CI / shell)
 *   3. Defaults to `false` (live backend).
 */
export function shouldUseSmartBasketMock(): boolean {
  try {
    const g: any = typeof globalThis !== 'undefined' ? (globalThis as any) : undefined;
    if (g && g.__FYNGO_SMART_BASKET_MOCK__ === true) return true;
  } catch {
    /* noop */
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const env = (typeof process !== 'undefined' ? (process as any)?.env : undefined) || {};
    if (env?.FYNGO_SMART_BASKET_MOCK === '1' || env?.FYNGO_SMART_BASKET_MOCK === 'true') {
      return true;
    }
  } catch {
    /* noop */
  }
  return false;
}

/**
 * Lets a developer flip the mock toggle at runtime (handy for QA). Sets a
 * global flag that the rest of the screens read on every render.
 */
export function setSmartBasketMock(enabled: boolean): void {
  try {
    (globalThis as any).__FYNGO_SMART_BASKET_MOCK__ = enabled;
  } catch {
    /* noop */
  }
}
