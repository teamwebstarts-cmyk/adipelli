import type { NavigationProp } from '@react-navigation/native';

export type ProductDetailNavParams = {
  productId: string;
  storeId?: string;
  productName?: string;
  category?: string;
  dealPrice?: number | null;
  originalPrice?: number | null;
  dealDescription?: string;
  productDescription?: string;
  badgeLabel?: string;
  rewardPoints?: string | number;
  favorited?: boolean;
  /** When set, routes to the promo detail screen instead of normal product detail. */
  promoProductId?: string;
};

export function parsePriceLabel(label?: string | null): number | null {
  if (!label) return null;
  const n = Number(String(label).replace(/[^0-9.]/g, ''));
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function pricesFromShopCard(item: {
  price?: string;
  originalPrice?: string;
}): { dealPrice?: number | null; originalPrice?: number | null } {
  const original = parsePriceLabel(item.originalPrice);
  const display = parsePriceLabel(item.price);
  if (original != null && display != null && display < original) {
    return { dealPrice: display, originalPrice: original };
  }
  return { originalPrice: display ?? original ?? null, dealPrice: null };
}

/** Catalog product ObjectId — never the composite FlatList `id` (`promoId-index`). */
export function resolveDetailProductId(item: { productId?: string }): string | undefined {
  const pid = item.productId?.trim();
  return pid || undefined;
}

function buildDetailPayload(params: ProductDetailNavParams, productId: string) {
  return {
    productId,
    storeId: params.storeId,
    productName: params.productName,
    category: params.category,
    dealPrice: params.dealPrice,
    originalPrice: params.originalPrice,
    dealDescription: params.dealDescription,
    productDescription: params.productDescription,
    badgeLabel: params.badgeLabel,
    rewardPoints: params.rewardPoints,
    favorited: params.favorited,
  };
}

/** Promo products → `top-deals-detail`; everything else → `normal-product-detail`. */
export function openProductDetail(
  navigation: NavigationProp<Record<string, object | undefined>>,
  params: ProductDetailNavParams,
): void {
  const productId = resolveDetailProductId(params);
  if (!productId) return;

  const payload = buildDetailPayload(params, productId);
  const promoProductId = params.promoProductId?.trim();

  if (promoProductId) {
    navigation.navigate('top-deals-detail', payload);
    return;
  }

  navigation.navigate('normal-product-detail', payload);
}

/** Params for `normal-product-detail` when promo gate fails or card is stale. */
export function normalDetailParamsFromRoute(params: ProductDetailNavParams) {
  const productId = resolveDetailProductId(params);
  if (!productId) return null;
  return buildDetailPayload(params, productId);
}

if (__DEV__) {
  console.assert(parsePriceLabel('$5.00') === 5, '[productDetailNav] parsePriceLabel');
  console.assert(resolveDetailProductId({ productId: '  abc  ' }) === 'abc');
  console.assert(resolveDetailProductId({ productId: '' }) === undefined);
}
