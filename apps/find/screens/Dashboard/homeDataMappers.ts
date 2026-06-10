import type { ImageSourcePropType } from 'react-native';
import type { ICategory } from '@adipeli/shared-types/src/category';
import type { IDealCard } from '@adipeli/shared-types/src/dealsHub';

import type { ProductCardData } from '@/components/product';
import type { StationSuggestion } from '../../services/search';
import { resolveImageUrl } from '../../services/utils';
import { isGasStationStation } from './dashboardHelpers';
import type { CategoryIllustrationKey } from '@adipeli/shared-types/src/category';
import { HOME_ASSETS, HOME_CATEGORIES } from './figma/homeScreenAssets';

const ILLUSTRATION_ASSETS: Record<CategoryIllustrationKey, (typeof HOME_CATEGORIES)[number]['image']> = {
  grocery: HOME_ASSETS.categoryGrocery,
  snacks: HOME_ASSETS.categorySnacks,
  bakery: HOME_ASSETS.categoryBakery,
  dairy: HOME_ASSETS.categoryDairy,
  drinks: HOME_ASSETS.categoryDairy,
  coffee: HOME_ASSETS.categoryBakery,
  sweets: HOME_ASSETS.categorySnacks,
  frozen: HOME_ASSETS.categoryGrocery,
  other: HOME_ASSETS.categoryGrocery,
};
import type { HomeStoreCardData, HomeStoreCardVariant } from './figma/homeStoreCardAssets';

const FALLBACK_STORE_IMAGE = HOME_ASSETS.storeRetailInline;

function toImageSource(uri?: string | null, fallback: ImageSourcePropType = FALLBACK_STORE_IMAGE): ImageSourcePropType {
  const resolved = uri ? resolveImageUrl(uri) : null;
  if (resolved && (resolved.startsWith('http') || resolved.startsWith('file'))) {
    return { uri: resolved };
  }
  return fallback;
}

function formatRating(rating: StationSuggestion['rating']): string {
  const value = typeof rating === 'number' ? rating : Number(rating);
  if (!Number.isFinite(value) || value <= 0) return '–';
  return value.toFixed(1);
}

function resolveGasPrice(station: StationSuggestion): string | undefined {
  const prices = (station as { effectiveGasStationPrices?: Record<string, number | null> }).effectiveGasStationPrices;
  const pick =
    prices?.regularCash ??
    prices?.midgradeCash ??
    prices?.dieselCash ??
    prices?.regularCredit ??
    (station as { effectiveGasStationPrice?: number }).effectiveGasStationPrice ??
    station.gasStationPrice;
  if (pick == null || !Number.isFinite(Number(pick))) return undefined;
  return Number(pick).toFixed(2);
}

function resolveStoreVariant(station: StationSuggestion, isGas: boolean): HomeStoreCardVariant {
  if (isGas) return 'gas-station';
  if (station.time && station.time !== '–') return 'retail-time';
  return 'retail-inline';
}

export function mapStationToHomeStoreCard(station: StationSuggestion): HomeStoreCardData {
  const isGas = isGasStationStation(station);
  const gasPrice = resolveGasPrice(station);
  const promo = (station as { isStreakPartner?: boolean }).isStreakPartner
    ? 'Free Coffee'
    : undefined;

  return {
    id: station.id,
    name: station.name,
    image: toImageSource(station.image as string | undefined),
    promo,
    status: station.openNow ? 'Open' : 'Closed',
    rating: formatRating(station.rating),
    distance: station.distance || '–',
    eta: station.time && station.time !== '–' ? station.time.replace(/\s*drive/i, '').trim() : undefined,
    gasPrice,
    variant: resolveStoreVariant(station, isGas),
  };
}

function resolveDealBadge(deal: IDealCard): string | undefined {
  if (deal.savingsPercent != null && deal.savingsPercent >= 1) {
    return `${Math.round(deal.savingsPercent)}% OFF`;
  }
  const label = deal.badgeLabel?.trim();
  if (label && (/%\s*off/i.test(label) || /^spend\s*\$/i.test(label))) {
    return label;
  }
  if (deal.couponType === 'percentage' && deal.couponValue != null && deal.couponValue > 0) {
    return `${Math.round(deal.couponValue)}% OFF`;
  }
  return undefined;
}

const MAX_DISPLAY_POINTS = 50_000;

function clampDisplayPoints(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.min(Math.round(value), MAX_DISPLAY_POINTS);
}

function resolveProductPoints(deal: IDealCard, index: number): string {
  if (deal.rewardPoints != null && deal.rewardPoints > 0) {
    return String(clampDisplayPoints(deal.rewardPoints));
  }
  if (deal.dealPrice != null && deal.dealPrice > 0) {
    return String(clampDisplayPoints(deal.dealPrice * 10));
  }
  if (deal.originalPrice != null && deal.originalPrice > 0) {
    return String(clampDisplayPoints(deal.originalPrice * 10));
  }
  const defaults = ['5000', '200', '500', '1200', '800', '350'];
  return defaults[index % defaults.length];
}

export function mapDealToProductCard(deal: IDealCard, index: number): ProductCardData {
  const fallbackImages = [HOME_ASSETS.dealBread, HOME_ASSETS.dealCake, HOME_ASSETS.dealYogurt];
  const imageUri = deal.productImage || deal.storeImage;
  const resolved = imageUri ? resolveImageUrl(imageUri) : null;
  const image: ImageSourcePropType =
    resolved && resolved.startsWith('http') ? { uri: resolved } : fallbackImages[index % fallbackImages.length];

  return {
    id: String(deal.productId ?? deal.couponId ?? index),
    title: deal.productName || deal.couponName || 'Product',
    points: resolveProductPoints(deal, index),
    badge: resolveDealBadge(deal),
    image,
    favorited: !!deal.isFavorited,
    storeId: String(deal.storeId ?? ''),
    dealPrice: deal.dealPrice ?? undefined,
    dealDescription: deal.dealDescription,
  };
}

const CATEGORY_GRADIENTS: ReadonlyArray<{
  borderColor: string;
  gradient: readonly [string, string];
  image: (typeof HOME_CATEGORIES)[number]['image'];
}> = HOME_CATEGORIES.map((c) => ({
  borderColor: c.borderColor,
  gradient: c.gradient,
  image: c.image,
}));

export function mapCategoryToHomeChip(category: ICategory, index: number) {
  const theme = CATEGORY_GRADIENTS[index % CATEGORY_GRADIENTS.length];
  const illustrationKey = category.illustrationKey as CategoryIllustrationKey | undefined;
  const image: ImageSourcePropType =
    illustrationKey && ILLUSTRATION_ASSETS[illustrationKey]
      ? ILLUSTRATION_ASSETS[illustrationKey]
      : theme.image;

  return {
    id: category._id,
    label: category.name,
    image,
    borderColor: theme.borderColor,
    gradient: theme.gradient,
    filterKey: category.filterKey,
  };
}

export function filterStationsByChip(stations: StationSuggestion[], filter: string): StationSuggestion[] {
  if (!filter || filter === 'All' || filter === 'all') return stations;
  const needle = filter.toLowerCase().replace(/_/g, ' ').trim();

  return stations.filter((station) => {
    const storeType = (station as { storeType?: string }).storeType;
    if (storeType && (storeType === filter || storeType.replace(/_/g, ' ') === needle)) {
      return true;
    }
    const cats = station.categories?.length
      ? station.categories
      : station.category
        ? [station.category]
        : [];
    return cats.some((cat) => {
      const normalized = String(cat).toLowerCase().replace(/_/g, ' ').trim();
      return normalized === needle || normalized.includes(needle) || needle.includes(normalized);
    });
  });
}
