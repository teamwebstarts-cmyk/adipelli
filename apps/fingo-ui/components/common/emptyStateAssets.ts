import SearchEmptyIcon from '../../assets/icons/common/search-empty-icon.svg';
import SearchScannerIcon from '../../assets/icons/common/search-scanner-icon.svg';

export const EMPTY_STATE_ASSETS = {
  mascot: require('../../assets/icons/commen empty screeen image.png'),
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
  searchBarRadius: 13,
  searchBarBorder: '#fe5200',
  searchIconPadLeft: 21.6,
  searchTextPadLeft: 59.7,
  searchDividerLeft: 163.81,
  searchScannerPadRight: 16,
  mascotWidth: 178.909,
  mascotHeight: 198.286,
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

/** Figma 517:3482 — Top Deals empty state copy. */
export const TOP_DEALS_EMPTY_COPY = {
  title: 'Oops! No Deals Found',
  description: 'Looks like there are no active deals at the moment.',
  searchPlaceholder: 'search for area, street name...',
} as const;

/** Figma 517:3516 — Top Deals search field (empty / list header). */
export const TOP_DEALS_SEARCH_BAR = {
  height: 60,
  radius: 15,
  backgroundColor: '#fefefe',
  borderColor: '#f3e8e8',
  placeholderColor: '#c7c7c7',
  textColor: '#191818',
  iconPadLeft: 16,
  textPadLeft: 48,
} as const;
