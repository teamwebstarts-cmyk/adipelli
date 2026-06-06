/**
 * FYNGO Search Bar System (Figma 555:7706)
 *
 * Every screen with a store/product search field MUST use `FyngoSearchBar`
 * from `@/components/search`. Do not duplicate border, shadow, or input chrome.
 *
 * - Tap-only (Home): `<FyngoSearchBar u={u} onPress={...} />`
 * - Editable: `<FyngoSearchBar u={u} value={q} onChangeText={setQ} width={385} />`
 * - With scanner: add `onScannerPress`
 */

export { FyngoSearchBar } from './FyngoSearchBar';
export { SearchSectionTitle } from './SearchSectionTitle';
export type { FyngoSearchBarProps } from './FyngoSearchBar';
export {
  SEARCH_BAR_DEFAULT_PLACEHOLDER,
  SEARCH_BAR_ICONS,
  SEARCH_BAR_LAYOUT,
  SEARCH_BAR_SHADOW,
} from './searchBarAssets';
