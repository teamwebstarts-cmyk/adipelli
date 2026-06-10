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
  const promo =
    (station as { promoLabel?: string }).promoLabel ||
    ((station as { isStreakPartner?: boolean }).isStreakPartner ? 'Free Coffee' : 'Deals');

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

export function mapDealToProductCard(deal: IDealCard, index: number): ProductCardData {
  const fallbackImages = [HOME_ASSETS.dealBread, HOME_ASSETS.dealCake, HOME_ASSETS.dealYogurt];
  const imageUri = deal.productImage || deal.storeImage;
  const resolved = imageUri ? resolveImageUrl(imageUri) : null;
  const image: ImageSourcePropType =
    resolved && resolved.startsWith('http') ? { uri: resolved } : fallbackImages[index % fallbackImages.length];

  const points =
    deal.rewardPoints != null && deal.rewardPoints > 0
      ? String(Math.round(deal.rewardPoints))
      : deal.savingsAmount != null && deal.savingsAmount > 0
        ? String(Math.round(deal.savingsAmount * 100))
        : deal.savingsPercent != null
          ? String(Math.round(deal.savingsPercent * 50))
          : '0';

  return {
    id: String(deal.productId ?? deal.couponId ?? index),
    title: deal.productName || deal.couponName || 'Deal',
    points,
    badge: deal.badgeLabel || (deal.dealDescription ? deal.dealDescription.slice(0, 12) : 'Top deal'),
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
  const heroUrl =
    category.heroImageUrl && typeof category.heroImageUrl === 'string'
      ? resolveImageUrl(category.heroImageUrl)
      : null;
  const iconUrl = category.icon && typeof category.icon === 'string' ? resolveImageUrl(category.icon) : null;
  const illustration =
    category.illustrationKey && ILLUSTRATION_ASSETS[category.illustrationKey as CategoryIllustrationKey]
      ? ILLUSTRATION_ASSETS[category.illustrationKey as CategoryIllustrationKey]
      : theme.image;
  const image: ImageSourcePropType =
    heroUrl && heroUrl.startsWith('http')
      ? { uri: heroUrl }
      : iconUrl && iconUrl.startsWith('http')
        ? { uri: iconUrl }
        : illustration;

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
