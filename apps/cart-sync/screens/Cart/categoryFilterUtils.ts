/** Normalize category labels for comparison (chips vs product.category / API keys). */
export function normalizeCategoryLabel(value: string | undefined | null): string {
  return (value || '').trim().toLowerCase().replace(/_/g, ' ');
}

export function categoriesMatch(
  productCategory: string | undefined | null,
  filterCategory: string,
): boolean {
  if (!filterCategory || filterCategory === 'All') return true;
  return normalizeCategoryLabel(productCategory) === normalizeCategoryLabel(filterCategory);
}

/** Map a filter chip value to the canonical category string stored on products. */
export function resolveCategoryForProductQuery(
  selected: string,
  countKeys: string[],
  catalogNames: string[],
  extraNames: string[] = [],
): string {
  if (!selected || selected === 'All') return selected;

  const candidates = Array.from(
    new Set([...countKeys, ...catalogNames, ...extraNames].filter(Boolean)),
  );

  const exact = candidates.find((c) => c === selected);
  if (exact) return exact;

  const normSelected = normalizeCategoryLabel(selected);
  const caseInsensitive = candidates.find((c) => normalizeCategoryLabel(c) === normSelected);
  if (caseInsensitive) return caseInsensitive;

  return selected;
}

export function normalizeProductFindResponse(products: unknown): any[] {
  if (Array.isArray(products)) return products;
  if (products && typeof products === 'object') {
    const obj = products as { data?: unknown; products?: unknown };
    if (Array.isArray(obj.data)) return obj.data;
    if (Array.isArray(obj.products)) return obj.products;
  }
  return [];
}
