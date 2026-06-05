import SearchIcon from '@/assets/icons/home scree/Vector-1.svg';
import ScannerIcon from '@/assets/icons/common/search-scanner-icon.svg';

/**
 * FYNGO search field — Figma node 555:7706.
 * Border + shadow match product cards (507:2374).
 */
export const SEARCH_BAR_LAYOUT = {
  width: 385,
  height: 60,
  radius: 15,
  background: '#fefefe',
  borderWidth: 1,
  borderColor: '#ffe6d5',
  iconSize: 20,
  iconPadLeft: 21.5,
  textPadLeft: 59.7,
  textPadRight: 16,
  placeholderSize: 16,
  placeholderColor: '#c7c7c7',
  textColor: '#191818',
  scannerWidth: 31,
  scannerHeight: 23,
  scannerPadRight: 16,
} as const;

/**
 * Figma: 0px 25px 40px -10px rgba(34, 24, 63, 0.06)
 * Matches PRODUCT_CARD_SHADOW — kept inline to avoid barrel import cycles.
 */
export const SEARCH_BAR_SHADOW = {
  shadowColor: '#22183F',
  shadowOffset: { width: 0, height: 25 } as const,
  shadowOpacity: 0.06,
  shadowRadius: 40,
  elevation: 4,
} as const;

export const SEARCH_BAR_ICONS = {
  search: SearchIcon,
  scanner: ScannerIcon,
} as const;

export const SEARCH_BAR_DEFAULT_PLACEHOLDER = 'search stores,products...';
