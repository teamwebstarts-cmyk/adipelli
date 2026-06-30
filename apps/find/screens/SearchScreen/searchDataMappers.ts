import type { ImageSourcePropType } from 'react-native';
import type { IProduct } from '@adipeli/shared-types/src/product';

import type { TrendingProductCardData } from '@/components/trending-product';
import { mapStationToHomeStoreCard, resolveProductImageUri } from '../Dashboard/homeDataMappers';
import type { ProductSuggestion, StationSuggestion } from '../../services/search';
import { resolveImageUrl } from '../../services/utils';
import { getProductPlaceholder } from '../../utils/fallbackImages';
import { resolveFavoriteProductId } from '../../utils/favoriteProductId';

function toProductImage(uri?: string | null): ImageSourcePropType | undefined {
  const resolved = uri ? resolveImageUrl(uri) : null;
  if (resolved && (resolved.startsWith('http') || resolved.startsWith('file'))) {
    return { uri: resolved };
  }
  return undefined;
}

function formatMoney(value?: number | null): string | undefined {
  if (value == null || !Number.isFinite(Number(value))) return undefined;
  return `$${Number(value).toFixed(2)}`;
}

function resolveDiscountBadge(savingsPercent?: number | null, dealLabel?: string): string | undefined {
  if (dealLabel) return dealLabel.slice(0, 12);
  if (savingsPercent != null && savingsPercent > 0) return `${Math.round(savingsPercent)}% off`;
  return undefined;
}

export function mapStationSuggestions(stations: StationSuggestion[]) {
  return stations.map(mapStationToHomeStoreCard);
}

export function mapProductSuggestionToTrending(
  product: ProductSuggestion,
  index: number,
  extras?: {
    storeName?: string;
    price?: number | null;
    originalPrice?: number | null;
    savingsPercent?: number | null;
    points?: number | null;
    favorited?: boolean;
    storeId?: string;
  },
): TrendingProductCardData {
  const title = [product.brand, product.name, product.variant].filter(Boolean).join(' ') || product.name;
  const price = formatMoney(extras?.price);
  const originalPrice = formatMoney(extras?.originalPrice);

  const favId = resolveFavoriteProductId({ productId: product.productId, id: product.id });
  return {
    id: favId || String(index),
    title,
    description: product.category || product.brand || 'Product',
    storeName: extras?.storeName || 'Nearby store',
    image: toProductImage(resolveProductImageUri({ image: product.image })) || getProductPlaceholder(product.id || product.productId || product.name),
    discountBadge: resolveDiscountBadge(extras?.savingsPercent),
    price,
    originalPrice: originalPrice && originalPrice !== price ? originalPrice : undefined,
    // Search results are non-promo data — the coin UI is not rendered
    // for any row. We intentionally do NOT set `points` here so the
    // downstream `TrendingProductCard` hides its coin row (the gate
    // is `!!promoProductId`).
    favorited: extras?.favorited,
    storeId: extras?.storeId,
  };
}

export function mapPopularProductToTrending(product: IProduct & Record<string, unknown>, index: number): TrendingProductCardData {
  const imageRaw = resolveProductImageUri({
    images: product.images,
    image: (product as { image?: string }).image,
  });
  const dealPrice = (product as { dealPrice?: number }).dealPrice;
  const originalPrice = (product as { originalPrice?: number }).originalPrice ?? product.price;
  const savingsPercent = (product as { savingsPercent?: number }).savingsPercent;
  const storeName = (product as { storeName?: string }).storeName || 'Nearby store';

  return {
    id: resolveFavoriteProductId(product as { productId?: string; _id?: string }) || String(index),
    title: [product.brand, product.name, product.sizeOrVariant].filter(Boolean).join(' ') || product.name,
    description: String(product.category || product.description || 'Product').slice(0, 48),
    storeName,
    image: toProductImage(imageRaw) || getProductPlaceholder(String(product._id ?? product.productId ?? product.name)),
    discountBadge: resolveDiscountBadge(savingsPercent, (product as { badgeLabel?: string }).badgeLabel),
    price: formatMoney(dealPrice ?? product.price),
    originalPrice:
      originalPrice != null && dealPrice != null && originalPrice > dealPrice
        ? formatMoney(originalPrice)
        : undefined,
    points:
      (product as { coins?: number }).coins != null && (product as { coins?: number }).coins! > 0
        ? String((product as { coins?: number }).coins)
        : undefined,
    promoProductId:
      (product as { coins?: number }).coins != null && (product as { coins?: number }).coins! > 0
        ? resolveFavoriteProductId(product as { productId?: string; _id?: string }) || String(index)
        : undefined,
    favorited: !!(product as { isFavorited?: boolean }).isFavorited,
    storeId: String((product as { storeId?: string }).storeId ?? ''),
  };
}
