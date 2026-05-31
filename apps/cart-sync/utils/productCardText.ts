/** Category + variant line for product list/grid cards. */
export function formatProductCardSubtitle(parts: {
  category?: string | null;
  sizeOrVariant?: string | string[] | null;
}): string {
  const category = String(parts.category ?? '')
    .replace(/_/g, ' ')
    .trim();
  const rawVariant = parts.sizeOrVariant;
  const variant = Array.isArray(rawVariant)
    ? rawVariant.filter(Boolean).join(', ')
    : String(rawVariant ?? '').trim();

  const segments: string[] = [];
  if (category) segments.push(category);
  if (variant) segments.push(variant);
  return segments.join(' • ');
}

export function formatProductCardSkuLabel(sku?: string | null): string {
  const value = String(sku ?? '').trim();
  return value ? `SKU: ${value}` : '';
}

export const PRODUCT_CARD_TITLE_LINES = 2;
export const PRODUCT_CARD_SUBTITLE_LINES = 1;
export const PRODUCT_CARD_SKU_LINES = 1;
