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

import { SEARCH_BAR_BORDER } from '@/components/search/searchBarAssets';
import { isCategoryAgeRestricted } from '@/services/ageRestriction';
import BackArrowIcon from '../../../assets/icons/auth/sign_in/icon_back_arrow.svg';
import ExpandDownIcon from '../../../assets/icons/smart_basket/icon_expand_down.svg';
import ExpandUpIcon from '../../../assets/icons/smart_basket/icon_expand_up.svg';
import HeartFilledIcon from '../../../assets/icons/smart_basket/icon_heart_filled.svg';
import HeartOutlineIcon from '../../../assets/icons/smart_basket/icon_heart_outline.svg';
import HelpIcon from '../../../assets/icons/smart_basket/icon_help.svg';
import SearchIcon from '../../../assets/icons/smart_basket/icon_search.svg';
import BasketModalIcon from '../../../assets/icons/smart_basket/icon_basket_modal.svg';
import CompareDiscoveryIcon from '../../../assets/icons/smart_basket/icon_compare_discovery.svg';
import CompareEmptyIcon from '../../../assets/icons/smart_basket/icon_compare_empty.svg';
import CardCartAddIcon from '../../../assets/icons/smart_basket/icon_card_cart_add.svg';
import CartBadgeIcon from '../../../assets/icons/smart_basket/icon_cart_badge.svg';
import CartCountBadgeIcon from '../../../assets/icons/smart_basket/icon_cart_count_badge.svg';
import { FYNGO_COIN_IMAGE } from '@/assets/fyngoCoinImage';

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
  searchBorder: SEARCH_BAR_BORDER,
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
  storeNameLineHeight: 14,
  storeNameColor: '#141414',
  titleTextSize: 16,
  titleTextLineHeight: 20,
  titleMaxLines: 1,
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
  descDisplayLineHeight: 16,
  exclusiveContentGap: 12,
  /** Right inset so text clears overlay heart/cart icons. */
  exclusiveContentPadRight: 26,
  exclusiveTextGap: 2,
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
  elevation: 4,
} as const;

export const SMART_BASKET_IMAGES = {
  coin: FYNGO_COIN_IMAGE,
  productCake: require('../../../assets/images/smart_basket/product_cake.png'),
  productCroissant: require('../../../assets/images/smart_basket/product_croissant.png'),
  productDonut: require('../../../assets/images/smart_basket/product_donut.png'),
  productEnergy: require('../../../assets/images/smart_basket/product_energy.png'),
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

/** Category chips — "All" plus any category present in live product data. */
export const SMART_BASKET_CATEGORY_ALL = 'All' as const;
export type SmartBasketCategory = typeof SMART_BASKET_CATEGORY_ALL | string;

/** Legacy static list (Figma mocks); live UI builds tabs from product data. */
export const SMART_BASKET_CATEGORIES = [
  SMART_BASKET_CATEGORY_ALL,
  'Limited Deal',
  'Bakery',
] as const;

/* -------------------------------------------------------------------------- */
/*  Fyngo UI types — visual contract for SmartBasketProductCard (Screen 1 + 2) */
/* -------------------------------------------------------------------------- */

export type SmartBasketStorePrice = {
  storeId: string;
  storeName: string;
  price: string;
  /** Shown with strikethrough when higher than `price`. */
  originalPrice?: string;
};

export type SmartBasketProduct = {
  id: string;
  productId: string;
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
    productId: 'sb-1',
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
    productId: 'sb-2',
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
      { storeId: 'mock-union-square', storeName: 'Union Square Store', price: '$12.99' },
      { storeId: 'mock-heritage-lane', storeName: 'Heritage Lane', price: '$10.30' },
      { storeId: 'mock-urban-crown', storeName: 'Urban Crown', price: '$10.00' },
    ],
    subCategory: 'Bread',
    category: 'Bakery',
  },
  {
    id: 'sb-3',
    productId: 'sb-3',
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
    productId: 'sb-4',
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

/** Figma 534 — text column width; reserve space for the heart overlay on the right. */
export function getExclusiveCardTextWidth(
  layout: typeof SMART_BASKET_LAYOUT = SMART_BASKET_LAYOUT,
): number {
  return (
    layout.cardWidth -
    layout.cardImageLeft * 2 -
    layout.cardImageWidth -
    layout.exclusiveContentGap -
    layout.exclusiveContentPadRight
  );
}

/** @deprecated Use `numberOfLines` + `ellipsizeMode="tail"` on the card Text instead. */
export function trimSmartBasketCardTitle(title: string, maxChars: number = 22): string {
  const trimmed = title.trim();
  if (trimmed.length <= maxChars) return trimmed;
  const words = trimmed.split(/\s+/);
  while (words.length > 1 && words.join(' ').length > maxChars) {
    words.pop();
  }
  return words.join(' ');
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
    {
      storeId: item.lowestPriceStore,
      storeName: item.lowestPriceStore,
      price: item.lowestPrice,
    },
    ...(item.otherStores ?? []),
  ];

  const byStore = new Map<string, SmartBasketStorePrice>();
  for (const entry of entries) {
    const storeKey = entry.storeId || entry.storeName;
    const existing = byStore.get(storeKey);
    if (
      !existing ||
      parseSmartBasketPrice(entry.price) < parseSmartBasketPrice(existing.price)
    ) {
      byStore.set(storeKey, {
        storeId: entry.storeId || entry.storeName,
        storeName: entry.storeName,
        price: entry.price,
      });
    }
  }

  return Array.from(byStore.values()).sort(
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
      category === SMART_BASKET_CATEGORY_ALL || item.category === category;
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
    originalPrice?: number | null;
    dealPrice?: number | null;
    source?: string;
  };
  offers: Array<{
    storeId: string;
    storeName: string;
    effectivePrice: number;
    originalPrice?: number | null;
    dealPrice?: number | null;
    source?: string;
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

/** List/original price for strikethrough when it beats the effective shelf price. */
export function resolveOfferOriginalPrice(
  effectivePrice: number,
  listOriginal?: number | null,
): string | undefined {
  const orig = Number(listOriginal);
  if (!Number.isFinite(orig) || orig <= effectivePrice) return undefined;
  return formatMoney(orig);
}

/** Newest cart additions first (last pushed key wins top). */
export function cartKeysNewestFirst(keys: readonly string[]): string[] {
  return [...keys].reverse();
}

/** Build a comparison row from a Smart Basket cart line (nav params / local cart). */
export function cartLineToComparisonItem(
  line: Omit<CartLine, 'quantity'>,
): ComparisonItem {
  const price = Number(line.price);
  const effectivePrice = Number.isFinite(price) && price > 0 ? price : 0;
  const offer = {
    storeId: line.storeId || 'unknown',
    storeName: line.storeName || 'Nearby store',
    effectivePrice,
  };
  return {
    comparisonKey: line.comparisonKey,
    productId: line.productId,
    productName: line.productName,
    productImage: line.productImage,
    category: line.category,
    bestOffer: offer,
    offers: effectivePrice > 0 ? [offer] : [],
  };
}

/** Prefer live API rows; fall back to items passed from Screen 1 navigation. */
export function resolveCartComparisonItems(
  cartKeys: readonly string[],
  comparisonItems: ComparisonItem[],
  seedLines: Array<Omit<CartLine, 'quantity'>> = [],
): ComparisonItem[] {
  const liveByKey = new Map(comparisonItems.map((item) => [item.comparisonKey, item]));
  const seedByKey = new Map(seedLines.map((line) => [line.comparisonKey, line]));
  const out: ComparisonItem[] = [];
  const seen = new Set<string>();

  for (const key of cartKeys) {
    if (!key || seen.has(key)) continue;
    seen.add(key);
    const live = liveByKey.get(key);
    if (live) {
      out.push(live);
      continue;
    }
    const seed = seedByKey.get(key);
    if (seed) out.push(cartLineToComparisonItem(seed));
  }

  return out;
}

/* -------------------------------------------------------------------------- */
/*  Live-data helpers                                                          */
/* -------------------------------------------------------------------------- */

import { resolveImageUrl as resolveImageUrlHelper } from '../../../services/utils';
import { getProductPlaceholder } from '../../../utils/fallbackImages';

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
 *  - Preserves the backend `category` label for filter chips (title-cased).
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
  const maxOtherEffective = offerList
    .filter((o) => String(o.storeId) !== String(best.storeId))
    .reduce((acc, o) => Math.max(acc, o.effectivePrice), 0);
  const originalPriceStr =
    resolveOfferOriginalPrice(best.effectivePrice, best.originalPrice) ??
    (maxOtherEffective > best.effectivePrice ? formatMoney(maxOtherEffective) : undefined);

  let discountBadge: string | undefined = undefined;
  const refForBadge = parseSmartBasketPrice(originalPriceStr ?? '');
  if (refForBadge > best.effectivePrice) {
    const percent = Math.round(((refForBadge - best.effectivePrice) / refForBadge) * 100);
    if (percent > 0) discountBadge = `${percent}% OFF`;
  }
  const otherStores: SmartBasketStorePrice[] = offerList
    .filter((o) => String(o.storeId) !== String(best.storeId))
    .sort((a, b) => a.effectivePrice - b.effectivePrice)
    .slice(0, 3)
    .map((o) => ({
      storeId: String(o.storeId),
      storeName: o.storeName || o.storeId,
      price: formatMoney(o.effectivePrice),
      originalPrice: resolveOfferOriginalPrice(o.effectivePrice, o.originalPrice),
    }));

  return {
    id: item.comparisonKey,
    productId: String(item.productId || item.comparisonKey),
    title: item.productName || 'Untitled product',
    description: normalizeSmartBasketCategory(item.category),
    storeName: bestStoreName,
    image: (() => {
      const resolved = resolveImageUrlHelper(item.productImage);
      return resolved ? { uri: resolved } : getProductPlaceholder(item.comparisonKey || item.productName);
    })(),
    discountBadge,
    price: priceStr,
    originalPrice: originalPriceStr,
    lowestPrice: priceStr,
    lowestPriceStore: bestStoreName,
    otherStores,
    subCategory: 'Coffee',
    category: mapCategory(item.category),
  };
}

function normalizeSmartBasketCategory(input?: string | null): SmartBasketCategory {
  const raw = input?.toString().trim();
  if (!raw) return SMART_BASKET_CATEGORY_ALL;
  return raw
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

/** ponytail: pass-through labels; only collapses empty → All (no static bucket list). */
function mapCategory(input?: string | null): SmartBasketCategory {
  return normalizeSmartBasketCategory(input);
}

/** Unique category tabs for chips: All first, then A–Z. */
export function collectSmartBasketCategoryOptions(
  products: readonly Pick<SmartBasketProduct, 'category'>[],
): SmartBasketCategory[] {
  const cats = new Set<string>();
  for (const item of products) {
    const cat = item.category;
    if (cat && cat !== SMART_BASKET_CATEGORY_ALL && !isCategoryAgeRestricted(cat)) {
      cats.add(cat);
    }
  }
  if (cats.size === 0) return [];
  return [SMART_BASKET_CATEGORY_ALL, ...Array.from(cats).sort((a, b) => a.localeCompare(b))];
}

/** Screen 1 showcase — up to 10 deal/promo products (no compare UI). */
export const SMART_BASKET_SHOWCASE_MAX = 10;
export const SMART_BASKET_SHOWCASE_MIN = 5;
/** @deprecated use SMART_BASKET_SHOWCASE_MAX */
export const SMART_BASKET_HANDPICKED_TARGET = SMART_BASKET_SHOWCASE_MAX;

/** True when the row is a promo, deal, coupon, or has measurable savings. */
export function isSmartBasketDealItem(item: ComparisonItem): boolean {
  const best = item.bestOffer;
  if (!best || !Number.isFinite(best.effectivePrice) || best.effectivePrice <= 0) return false;

  const bestSource = String(best.source || '').toLowerCase();
  if (bestSource === 'promo' || bestSource === 'deal' || bestSource === 'coupon') return true;

  const dealPrice = Number(best.dealPrice);
  const originalPrice = Number(best.originalPrice);
  if (Number.isFinite(dealPrice) && dealPrice > 0 && Number.isFinite(originalPrice) && originalPrice > dealPrice) {
    return true;
  }

  const maxOfferPrice = (item.offers || []).reduce(
    (mx, offer) => Math.max(mx, offer.effectivePrice),
    best.effectivePrice,
  );
  if (maxOfferPrice > best.effectivePrice) return true;

  for (const offer of item.offers || []) {
    const source = String(offer.source || '').toLowerCase();
    if (source === 'promo' || source === 'deal' || source === 'coupon') return true;
    const oDeal = Number(offer.dealPrice);
    const oOrig = Number(offer.originalPrice);
    if (Number.isFinite(oDeal) && oDeal > 0 && Number.isFinite(oOrig) && oOrig > oDeal) return true;
  }

  return false;
}

export function mergeComparisonItems(
  existing: ComparisonItem[],
  incoming: ComparisonItem[],
): ComparisonItem[] {
  const map = new Map<string, ComparisonItem>();
  for (const item of existing) map.set(item.comparisonKey, item);
  for (const item of incoming) map.set(item.comparisonKey, item);
  return [...map.values()];
}

function rankHandPickedProduct(product: SmartBasketProduct, item: ComparisonItem): number {
  const offers = (item.offers || []).filter(
    (o) => o && Number.isFinite(o.effectivePrice) && o.effectivePrice > 0,
  );
  const distinctPrices = new Set(offers.map((o) => o.effectivePrice)).size;
  let score = 0;
  const bestSource = String(item.bestOffer?.source || '').toLowerCase();
  if (bestSource === 'promo') score += 120;
  else if (bestSource === 'deal' || bestSource === 'coupon') score += 80;
  if (product.discountBadge) score += 100;
  if (offers.length > 1 && distinctPrices > 1) score += 80;
  else if (offers.length > 1) score += 40;
  if (product.originalPrice) score += 20;
  if (product.price && product.price !== '$0.00') score += 10;
  return score;
}

/**
 * Build Screen 1 showcase cards — priced products only, no compare UI.
 * Priority: user-pinned (search) → backend defaultKeys → promo/deal/multi-store rank.
 */
export function buildSmartBasketShowcaseProducts(
  items: ComparisonItem[],
  defaultKeys: readonly string[] = [],
  options?: {
    max?: number;
    min?: number;
    dealsOnly?: boolean;
    pinnedKeys?: readonly string[];
    fallbackImage?: ImageSourcePropType;
  },
): SmartBasketProduct[] {
  return pickSmartBasketHandPickedProducts(items, defaultKeys, {
    target: options?.max ?? SMART_BASKET_SHOWCASE_MAX,
    min: options?.min ?? SMART_BASKET_SHOWCASE_MIN,
    dealsOnly: options?.dealsOnly ?? true,
    pinnedKeys: options?.pinnedKeys,
    fallbackImage: options?.fallbackImage,
  });
}

/**
 * Pick showcase cards for Smart Basket screen 1.
 */
export function pickSmartBasketHandPickedProducts(
  items: ComparisonItem[],
  defaultKeys: readonly string[] = [],
  options?: {
    target?: number;
    min?: number;
    dealsOnly?: boolean;
    pinnedKeys?: readonly string[];
    fallbackImage?: ImageSourcePropType;
  },
): SmartBasketProduct[] {
  const target = options?.target ?? SMART_BASKET_SHOWCASE_MAX;
  const dealsOnly = options?.dealsOnly ?? true;
  const fallbackImage = options?.fallbackImage ?? SMART_BASKET_IMAGES.productCake;
  const byKey = new Map<string, SmartBasketProduct>();
  const itemByKey = new Map<string, ComparisonItem>();

  for (const item of items) {
    if (dealsOnly && !isSmartBasketDealItem(item)) continue;
    const mapped = comparisonItemToProduct(item, fallbackImage);
    if (!mapped) continue;
    byKey.set(mapped.id, mapped);
    itemByKey.set(mapped.id, item);
  }

  const picked: SmartBasketProduct[] = [];
  const seen = new Set<string>();
  const take = (key: string) => {
    if (seen.has(key) || picked.length >= target) return;
    const product = byKey.get(key);
    if (!product) return;
    seen.add(key);
    picked.push(product);
  };

  for (const key of defaultKeys) take(key);

  const ranked = [...byKey.entries()]
    .filter(([key]) => !seen.has(key))
    .map(([key, product]) => ({
      key,
      score: rankHandPickedProduct(product, itemByKey.get(key)!),
    }))
    .sort((a, b) => b.score - a.score);

  for (const row of ranked) {
    if (picked.length >= target) break;
    take(row.key);
  }

  // ponytail: no plain-price fallback when dealsOnly — upgrade path is widen radius / promo feed
  if (!dealsOnly) {
    for (const [key] of byKey) {
      if (picked.length >= target) break;
      take(key);
    }
  }

  return picked;
}

// ponytail: fails if deal+multi-store items stop ranking above plain price rows
if (__DEV__) {
  const sample: ComparisonItem = {
    comparisonKey: 'dev:deal',
    productId: 'p1',
    productName: 'Sample Promo',
    bestOffer: {
      storeId: 'a',
      storeName: 'Store A',
      effectivePrice: 5,
      originalPrice: 10,
      dealPrice: 5,
      source: 'deal',
    },
    offers: [
      { storeId: 'a', storeName: 'Store A', effectivePrice: 5, originalPrice: 10, dealPrice: 5, source: 'deal' },
      { storeId: 'b', storeName: 'Store B', effectivePrice: 8, originalPrice: 10 },
    ],
  };
  const plain: ComparisonItem = {
    comparisonKey: 'dev:plain',
    productId: 'p2',
    productName: 'Plain Item',
    bestOffer: { storeId: 'c', storeName: 'Store C', effectivePrice: 4 },
    offers: [{ storeId: 'c', storeName: 'Store C', effectivePrice: 4 }],
  };
  const ranked = pickSmartBasketHandPickedProducts([plain, sample], [], { dealsOnly: true });
  console.assert(ranked.length === 1 && ranked[0]?.id === 'dev:deal', '[pickSmartBasketHandPickedProducts] dealsOnly should drop plain rows');
  const seeded = resolveCartComparisonItems(
    ['seed:1'],
    [],
    [{ comparisonKey: 'seed:1', productId: 'p9', productName: 'Seeded', storeId: 's1', storeName: 'Store', price: 3, quantity: 1 }],
  );
  console.assert(seeded.length === 1, '[resolveCartComparisonItems] should fall back to nav seed');
  console.assert(
    cartKeysNewestFirst(['a', 'b', 'c'])[0] === 'c',
    '[cartKeysNewestFirst] last added key should be first',
  );
  console.assert(
    resolveOfferOriginalPrice(15, 35) === '$35.00',
    '[resolveOfferOriginalPrice] should format strikethrough original',
  );
  console.assert(
    resolveOfferOriginalPrice(15, 10) == null,
    '[resolveOfferOriginalPrice] should skip when original <= effective',
  );
  console.assert(
    mapCategory('apparel') === 'Apparel',
    '[mapCategory] should preserve API category labels',
  );
  console.assert(
    collectSmartBasketCategoryOptions([
      { category: 'Bakery' },
      { category: 'Apparel' },
      { category: 'All' },
    ]).join(',') === 'All,Apparel,Bakery',
    '[collectSmartBasketCategoryOptions] should list All + sorted categories',
  );
}
