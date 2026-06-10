import type { ImageSourcePropType } from 'react-native';
import type { IProduct } from '@adipeli/shared-types/src/product';

import type { TrendingProductCardData } from '@/components/trending-product';
import { TRENDING_PRODUCT_IMAGES } from '@/components/trending-product';
import { HOME_ASSETS } from '../Dashboard/figma/homeScreenAssets';
import { mapStationToHomeStoreCard } from '../Dashboard/homeDataMappers';
import type { ProductSuggestion, StationSuggestion } from '../../services/search';
import { resolveImageUrl } from '../../services/utils';

const FALLBACK_IMAGES = [
  TRENDING_PRODUCT_IMAGES.fallback,
  HOME_ASSETS.dealBread,
  HOME_ASSETS.dealCake,
  HOME_ASSETS.dealYogurt,
];

function toProductImage(uri?: string | null, index = 0): ImageSourcePropType {
  const resolved = uri ? resolveImageUrl(uri) : null;
  if (resolved && (resolved.startsWith('http') || resolved.startsWith('file'))) {
    return { uri: resolved };
  }
  return FALLBACK_IMAGES[index % FALLBACK_IMAGES.length];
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
  const price = formatMoney(extras?.price) ?? '—';
  const originalPrice = formatMoney(extras?.originalPrice);

  return {
    id: product.id || product.productId || String(index),
    title,
    description: product.category || product.brand || 'Product',
    storeName: extras?.storeName || 'Nearby store',
    image: toProductImage(product.image, index),
    discountBadge: resolveDiscountBadge(extras?.savingsPercent),
    price,
    originalPrice: originalPrice && originalPrice !== price ? originalPrice : undefined,
    points:
      extras?.points != null && extras.points > 0 ? String(Math.round(extras.points)) : undefined,
    favorited: extras?.favorited,
    storeId: extras?.storeId,
  };
}

export function mapPopularProductToTrending(product: IProduct & Record<string, unknown>, index: number): TrendingProductCardData {
  const imageRaw = product.images?.[0] ?? (product as { image?: string }).image;
  const dealPrice = (product as { dealPrice?: number }).dealPrice;
  const originalPrice = (product as { originalPrice?: number }).originalPrice ?? product.price;
  const savingsPercent = (product as { savingsPercent?: number }).savingsPercent;
  const storeName = (product as { storeName?: string }).storeName || 'Nearby store';
  const rewardPoints = (product as { rewardPoints?: number }).rewardPoints;

  return {
    id: String(product._id ?? product.productId ?? index),
    title: [product.brand, product.name, product.sizeOrVariant].filter(Boolean).join(' ') || product.name,
    description: String(product.category || product.description || 'Product').slice(0, 48),
    storeName,
    image: toProductImage(typeof imageRaw === 'string' ? imageRaw : null, index),
    discountBadge: resolveDiscountBadge(savingsPercent, (product as { badgeLabel?: string }).badgeLabel),
    price: formatMoney(dealPrice ?? product.price) ?? '—',
    originalPrice:
      originalPrice != null && dealPrice != null && originalPrice > dealPrice
        ? formatMoney(originalPrice)
        : undefined,
    points: rewardPoints != null && rewardPoints > 0 ? String(Math.round(rewardPoints)) : undefined,
    favorited: !!(product as { isFavorited?: boolean }).isFavorited,
    storeId: String((product as { storeId?: string }).storeId ?? ''),
  };
}
