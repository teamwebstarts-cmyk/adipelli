import { PRODUCT_CARD_LAYOUT, type ProductCardData } from '@/components/product';

export const TOP_DEALS_LIST_LAYOUT = {
  frameWidth: 428,
  contentPadX: 22.12,
  contentWidth: 385,
  headerGradientHeight: 470,
  searchBarTop: 20,
  searchBarMarginBottom: 14.79,
  categoryRowMarginBottom: 14,
  rowGap: PRODUCT_CARD_LAYOUT.gridRowGap,
} as const;

export const TOP_DEALS_CATEGORY_ALL = 'All' as const;
export type TopDealsCategory = typeof TOP_DEALS_CATEGORY_ALL | string;

/** Unique category tabs for chips: All first, then A–Z. Hidden when only All. */
export function collectTopDealsCategoryOptions(
  products: readonly Pick<ProductCardData, 'category'>[],
): TopDealsCategory[] {
  const cats = new Set<string>();
  for (const item of products) {
    const cat = item.category?.trim();
    if (cat && cat !== TOP_DEALS_CATEGORY_ALL) cats.add(cat);
  }
  if (cats.size === 0) return [];
  return [TOP_DEALS_CATEGORY_ALL, ...Array.from(cats).sort((a, b) => a.localeCompare(b))];
}

if (__DEV__) {
  console.assert(
    collectTopDealsCategoryOptions([
      { category: 'Bakery' },
      { category: 'Apparel' },
      { category: 'Bakery' },
    ]).join(',') === 'All,Apparel,Bakery',
    '[collectTopDealsCategoryOptions] should list All + sorted unique categories',
  );
}

export { TOP_DEALS_EMPTY_COPY } from '@/components/common/emptyStateAssets';
