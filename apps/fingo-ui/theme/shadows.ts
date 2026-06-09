import { PRODUCT_CARD_SHADOW } from '@/components/product/productCardAssets';
import { SEARCH_BAR_SHADOW } from '@/components/search/searchBarAssets';
import { FIGMA_SHADOWS } from './figmaTheme';

export const shadows = {
  productCard: PRODUCT_CARD_SHADOW,
  searchBar: SEARCH_BAR_SHADOW,
  card: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  figmaField: FIGMA_SHADOWS.field,
  figmaPrimaryButton: FIGMA_SHADOWS.primaryButtonGlow,
} as const;
