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

export const PRODUCT_CARD_TITLE_LINES = 1;
export const PRODUCT_CARD_SUBTITLE_LINES = 1;
export const PRODUCT_CARD_SKU_LINES = 1;

/** Formats a numeric price value safely, using US locale and capping extremely large values to a maximum of 6 digits (999,999.99) to keep UI clean. */
export function formatSafeNumericValue(amount: number | undefined | null): string {
  if (amount === undefined || amount === null || !Number.isFinite(amount)) {
    return '0.00';
  }
  let numericAmount = Number(amount);
  if (Math.abs(numericAmount) > 999999.99) {
    numericAmount = 999999.99;
  }
  return numericAmount.toFixed(2);
}

/** Formats currency safely with dollar symbol, using US locale and capping extremely large values to a maximum of 6 digits (999,999.99) to keep UI clean. */
export function formatSafeCurrency(amount: number | undefined | null): string {
  if (amount === undefined || amount === null || !Number.isFinite(amount)) {
    return '$0.00';
  }
  let numericAmount = Number(amount);
  let hasPlus = false;
  if (Math.abs(numericAmount) > 999999.99) {
    return '$999,999.9+';
  }
  const formatted = numericAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `$${formatted}`;
}



