import SearchEmptyIcon from '../../assets/icons/common/search-empty-icon.svg';
import SearchScannerIcon from '../../assets/icons/common/search-scanner-icon.svg';

export const EMPTY_STATE_ASSETS = {
  mascot: require('../../assets/icons/commen empty screeen image.png'),
  /** Figma 517:3589 — ground line under mascot. */
  bottomLine: require('../../assets/images/empty-state/mascot-bottom-line.png'),
  /** Figma 839:1498 — sparkle accent near mascot. */
  sparkle: require('../../assets/images/empty-state/mascot-sparkle.png'),
} as const;

export const EMPTY_STATE_ICONS = {
  search: SearchEmptyIcon,
  scanner: SearchScannerIcon,
} as const;

/** Figma 507:2567 — Search empty screen layout (428×926). */
export const SEARCH_EMPTY_LAYOUT = {
  frameWidth: 428,
  contentPadX: 21.5,
  contentWidth: 385,
  headerGradientHeight: 470,
  titleTop: 88.79,
  titleSize: 24,
  titleColor: '#101010',
  searchBarTop: 32.29,
  searchBarHeight: 60,
  searchBarRadius: 15,
  searchBarBorder: '#ffe6d5',
  searchIconPadLeft: 21.5,
  searchTextPadLeft: 59.7,
  searchDividerLeft: 163.81,
  searchScannerPadRight: 16,
  mascotWidth: 178.909,
  mascotHeight: 198.286,
  bottomLineWidth: 264.961,
  bottomLineHeight: 2,
  bottomLineMarginTop: 0,
  sparkleWidth: 28,
  sparkleHeight: 28,
  sparkleOffsetTop: 52,
  sparkleOffsetRight: 38,
  emptyTitleSize: 24,
  emptyTitleColor: '#000e12',
  emptyTitleLineHeight: 30,
  emptyDescSize: 16,
  emptyDescColor: '#020202',
  emptyDescOpacity: 0.7,
  emptyDescLineHeight: 24,
  emptyDescMaxWidth: 267,
} as const;

export const SEARCH_EMPTY_COPY = {
  defaultTitle: 'No Results Found',
  descriptionPrefix: "We couldn't find anything matching ",
  descriptionSuffix: '. Try different keywords or check your spelling.',
} as const;

/** Figma 517:3533 — Search screen empty (no history). */
export const SEARCH_RECENT_EMPTY_COPY = {
  title: 'No recent searches',
  description:
    'Your search  history will appear here. Start exploring to find products and stores nearby!',
  searchPlaceholder: 'Zenvista Store',
} as const;

/** Select Location — empty recent locations (same mascot block as Search). */
export const SELECT_LOCATION_EMPTY_COPY = {
  title: 'No recent locations',
  description:
    'Your saved locations will appear here. Search for an area or choose a spot on the map!',
} as const;

/** Figma 517:3482 — Top Deals empty state copy. */
export const TOP_DEALS_EMPTY_COPY = {
  title: 'Oops! No Deals Found',
  description: 'Looks like there are no active deals at the moment.',
  searchPlaceholder: 'search deals...',
} as const;

/** Store Deals tab — no products in range. */
export const STORE_DEALS_EMPTY_COPY = {
  title: 'No deals yet',
  description: 'Nothing in range right now. Try again later or widen your search area.',
} as const;

/** CoffeeStreak — store is not a streak partner. */
export const COFFEE_STREAK_NON_PARTNER_COPY = {
  title: 'Streaks Not Available',
  description:
    'This store is not a streak partner yet. Try a different store or check back soon.',
} as const;

/** Wallet — no transactions yet. */
export const WALLET_EMPTY_COPY = {
  title: 'No Transactions Yet',
  description: 'Invite friends to start earning rewards and your activity will show up here.',
} as const;

/** Digital Receipts — saved receipts empty. */
export const DIGITAL_RECEIPTS_EMPTY_COPY = {
  title: 'No Receipts Yet',
  description:
    'Tap scan receipt above. Scans save here and count towards rewards.',
} as const;

/** Smart Basket — no products searched. */
export const SMART_BASKET_EMPTY_COPY = {
  title: 'Search a product',
  description:
    'Type a product name above and tap to compare prices across nearby stores.',
} as const;

/** Smart Basket — no stores in range. */
export const SMART_BASKET_NO_STORES_COPY = {
  title: 'No Stores Nearby',
  description:
    'We could not find stores near your location. Try updating your location or search for a product.',
} as const;

/** @deprecated Use SEARCH_BAR_LAYOUT from `@/components/search`. */
export const TOP_DEALS_SEARCH_BAR = {
  height: 60,
  radius: 15,
  backgroundColor: '#fefefe',
  borderColor: '#ffe6d5',
  placeholderColor: '#c7c7c7',
  textColor: '#191818',
  iconPadLeft: 21.5,
  textPadLeft: 59.7,
} as const;
