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
import { resolveImageUrl } from '../../services/utils';

const PLACEHOLDER_IMAGE: ImageSourcePropType = require('../../assets/images/mascot-fox.png');

function formatPoints(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value) || value <= 0) return '0';
  if (value >= 1000) return `${Math.round(value / 100) / 10}k`;
  return String(Math.round(value));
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
    return { uri: resolveImageUrl(item.productImage) };
  }
  if (item.storeImage) {
    return { uri: resolveImageUrl(item.storeImage) };
  }
  return undefined;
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
