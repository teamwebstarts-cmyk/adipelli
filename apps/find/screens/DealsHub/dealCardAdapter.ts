/**
 * Maps backend `IDealCard` rows into the FYNGO `ProductCardData` shape
 * consumed by `ProductCard` and `ProductCardCarousel` in `apps/find`.
 *
 * This keeps the UI free of duplicated formatting logic and ensures a single
 * source of truth for "$", "k", badge text, etc. across Home, Deals, and Top Deals.
 */
import type { ImageSourcePropType } from 'react-native';
import type { IDealCard } from '@adipeli/shared-types/src/dealsHub';
import type { ProductCardData } from '../../components/product/productCardAssets';
import type { StoreDealProductCardData } from '../../components/product/StoreDealProductCard';
import { resolveImageUrl } from '../../services/utils';
import { getProductPlaceholder } from '../../utils/fallbackImages';

const PLACEHOLDER_IMAGE: ImageSourcePropType = require('../../assets/images/mascot-fox.png');

function formatPoints(_value: number | null | undefined): string {
  // TODO: replace with real coin value once backend coin logic is implemented
  return '0';
}

function formatBadge(item: IDealCard): string | undefined {
  if (item.badgeLabel && item.badgeLabel.trim()) return item.badgeLabel;
  if (item.couponName && item.couponName.trim()) return item.couponName;
  if (item.source === "streak") return "Coffee Streak";
  if (item.source === "campaign") return "Special Offer";
  if (typeof item.savingsPercent === "number" && item.savingsPercent > 0) return `${item.savingsPercent}% OFF`;
  return undefined;
}

function resolveImage(item: IDealCard): ImageSourcePropType | undefined {
  if (item.productImage) {
    const uri = resolveImageUrl(item.productImage);
    if (uri && (uri.startsWith('http') || uri.startsWith('file'))) {
      return { uri };
    }
  }
  if (item.storeImage) {
    const uri = resolveImageUrl(item.storeImage);
    if (uri && (uri.startsWith('http') || uri.startsWith('file'))) {
      return { uri };
    }
  }
  const fallbackId = String(item.productId ?? item.storeId ?? item.productName ?? '');
  return getProductPlaceholder(fallbackId);
}

export function dealCardToProductCardData(
  item: IDealCard,
  isFavorited: boolean,
  imageFallback: ImageSourcePropType = PLACEHOLDER_IMAGE
): ProductCardData {
  return {
    id: `${String(item.storeId)}:${String(item.productId)}`,
    title: item.productName,
    category: item.brand || item.category,
    points: formatPoints(item.rewardPoints),
    badge: formatBadge(item),
    image: resolveImage(item) || imageFallback,
    favorited: isFavorited,
    storeId: String(item.storeId),
    dealPrice: item.dealPrice,
  };
}

/**
 * Maps an `IDealCard` row into the Store-Deals-only `StoreDealProductCardData`
 * shape. Used **only** by the Store Deals tab — its card variant shows the
 * store name + icon in the row below the image (instead of the generic coin)
 * and a price row at the bottom that hides when the product has no price.
 */
export function dealCardToStoreDealProductCardData(
  item: IDealCard,
  isFavorited: boolean,
  imageFallback: ImageSourcePropType = PLACEHOLDER_IMAGE
): StoreDealProductCardData {
  return {
    id: `${String(item.storeId)}:${String(item.productId)}`,
    title: item.productName,
    badge: formatBadge(item),
    image: resolveImage(item) || imageFallback,
    favorited: isFavorited,
    storeName: item.storeName,
    storeId: String(item.storeId),
    // `originalPrice` is sometimes `null` from the API — pass it through
    // as-is so the card can decide whether to show the price row.
    originalPrice: item.originalPrice,
    dealPrice: item.dealPrice,
    points: formatPoints(item.rewardPoints),
  };
}
