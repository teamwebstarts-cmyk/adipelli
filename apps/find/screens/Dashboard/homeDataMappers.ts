import type { ImageSourcePropType } from 'react-native';
import type { ICategory } from '@adipeli/shared-types/src/category';
import type { IDealCard } from '@adipeli/shared-types/src/dealsHub';
import type { IPromoDealCard } from '@adipeli/shared-types/src/dealsHubPromo';

import type { ProductCardData } from '@/components/product';
import { formatSpendBadge } from '@/components/product/productCardAssets';
import type { StationSuggestion } from '../../services/search';
import { resolveImageUrl } from '../../services/utils';
import { getStorePlaceholder, getProductPlaceholder } from '../../utils/fallbackImages';
import { isActivePromo } from '../../services/promoProduct';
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

function toTitleCase(value: string): string {
  return value
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function formatCategoryLabel(value?: string | null): string {
  if (!value) return '';
  return String(value).replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
}

function toRemoteImageSource(uri?: string | null): ImageSourcePropType | undefined {
  const resolved = uri ? resolveImageUrl(uri) : null;
  if (resolved && (resolved.startsWith('http') || resolved.startsWith('file'))) {
    return { uri: resolved };
  }
  return undefined;
}

type StoreLike = StationSuggestion & {
  _id?: string;
  photos?: string[];
  imageUrl?: string;
  isStreakPartner?: boolean;
};

/** Store photo from API — never substitute product or placeholder assets. */
export function resolveStoreImageUri(store: StoreLike): string | undefined {
  if (store.image) return store.image;
  if (Array.isArray(store.photos) && store.photos.length > 0) return store.photos[0];
  if (store.imageUrl) return store.imageUrl;
  return undefined;
}

/** Product photo only — do not fall back to store images. */
export function resolveProductImageUri(source: {
  productImage?: string | null;
  images?: string[];
  image?: string | null;
}): string | undefined {
  if (source.productImage) return source.productImage;
  if (Array.isArray(source.images) && source.images.length > 0) return source.images[0];
  if (source.image) return source.image;
  return undefined;
}

function formatRating(rating: StationSuggestion['rating']): string {
  return formatStoreRatingDisplay(rating);
}

/** Star row on store cards — always a number, never a dash. */
export function formatStoreRatingDisplay(rating: unknown): string {
  let value = 0;
  if (typeof rating === 'object' && rating != null && 'avg' in rating) {
    value = Number((rating as { avg?: number }).avg) || 0;
  } else if (typeof rating === 'number') {
    value = rating;
  } else {
    value = Number(rating) || 0;
  }
  if (!Number.isFinite(value) || value < 0) value = 0;
  return value.toFixed(1);
}

export function resolveStoreReviewCount(station: StoreLike): number {
  if (typeof station.reviews === 'number' && Number.isFinite(station.reviews)) {
    return Math.max(0, Math.round(station.reviews));
  }
  const rating = station.rating;
  if (typeof rating === 'object' && rating != null && 'count' in rating) {
    return Math.max(0, Math.round(Number((rating as { count?: number }).count) || 0));
  }
  return 0;
}

export function formatStoreReviewLabel(count: number): string {
  if (count === 0) return '0 reviews';
  if (count === 1) return '1 review';
  return `${count} reviews`;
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

export function mapStationToHomeStoreCard(station: StoreLike): HomeStoreCardData {
  const isGas = isGasStationStation(station);
  const gasPrice = resolveGasPrice(station);
  const promo = station.isStreakPartner ? 'Free Coffee' : undefined;

  const fallbackId = String(station.id ?? station._id ?? station.name ?? '');
  const resolvedImage = toRemoteImageSource(resolveStoreImageUri(station));

  return {
    id: String(station.id ?? station._id ?? ''),
    name: toTitleCase(station.name),
    image: resolvedImage || getStorePlaceholder(fallbackId),
    promo,
    status: station.openNow ? 'Open' : 'Closed',
    rating: formatRating(station.rating),
    distance: station.distance || '–',
    eta: station.time && station.time !== '–' ? station.time.replace(/\s*drive/i, '').trim() : undefined,
    gasPrice,
    variant: resolveStoreVariant(station, isGas),
    category: formatCategoryLabel(station.category || station.categories?.[0]),
  };
}

function resolveDealBadge(deal: IDealCard): string | undefined {
  if (deal.savingsPercent != null && deal.savingsPercent >= 1) {
    return `${Math.min(99, Math.round(deal.savingsPercent))}% OFF`;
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

const MAX_DISPLAY_POINTS = 5_000;

function resolveProductPoints(deal: IDealCard | IPromoDealCard, _index: number): string {
  // Promotional Products: total coins still earnable = coinReward × remainingClaims.
  // Non-promo cards never show a coin value. We return an empty string
  // so downstream card components can hide the row entirely instead of
  // rendering a "0" placeholder.
  if ((deal as IPromoDealCard).isPromo) {
    const p = deal as IPromoDealCard;
    const remaining = Math.max(0, p.maxClaims - p.userClaimsUsed);
    const total = p.coinReward * remaining;
    if (!Number.isFinite(total) || total <= 0) return '';
    return String(Math.min(total, MAX_DISPLAY_POINTS));
  }
  // Non-promo products do not get a points number. The legacy
  // `rewardPoints` field is intentionally ignored: the coin UI on a
  // card is reserved for promos only.
  return '';
}

export function mapDealToProductCard(deal: IDealCard, index: number): ProductCardData | null {
  const badge = resolveDealBadge(deal);
  if (!badge) return null;

  const rawTitle = deal.productName || deal.couponName || 'Product';
  const fallbackId = String(deal.productId ?? deal.couponId ?? rawTitle);
  const resolvedImage = toRemoteImageSource(resolveProductImageUri({ productImage: deal.productImage }));

  return {
    // Append `index` so two non-promo deals that share the same `productId`
    // (or both fall back to `couponId` / `index`) still get distinct keys for
    // FlatList — same defense-in-depth as `mapPromoDealToProductCard` below.
    id: String(`${deal.productId ?? deal.couponId ?? index}-${index}`),
    title: toTitleCase(rawTitle),
    category: deal.category ? formatCategoryLabel(deal.category) : undefined,
    points: resolveProductPoints(deal, index),
    badge,
    image: resolvedImage || getProductPlaceholder(fallbackId),
    favorited: !!deal.isFavorited,
    storeId: String(deal.storeId ?? ''),
    dealPrice: deal.dealPrice ?? undefined,
    originalPrice: deal.originalPrice ?? undefined,
    dealDescription: deal.dealDescription,
    productId: String(deal.productId ?? ''),
  };
}

/**
 * Map a promo deal card (returned by `/promo-products/top-deals`) to the
 * product card data shape consumed by `ProductCard`. The orange "Spend $X"
 * badge (with abbreviated K/M suffix for big values) is the single promo
 * affordance — the previous dark "PROMO" pill was removed.
 *
 * `id` keeps the PromoProduct's own id (legacy / favorite toggle key)
 * while the new `productId` field carries the underlying Product ObjectId
 * that the detail screen passes to `promoProductService.getByProductId`.
 */
export function mapPromoDealToProductCard(promo: IPromoDealCard, index: number): ProductCardData | null {
  const productId = String(promo.productId ?? '').trim();
  const promoProductId = String(promo.promoProductId ?? '').trim();
  if (!productId || !promoProductId) return null;
  if (!isActivePromo({ status: 'active', endsAt: promo.endsAt, startsAt: (promo as { startsAt?: string }).startsAt })) {
    return null;
  }

  const fallbackId = String(promo.productId ?? promo.promoProductId ?? promo.productName ?? 'promo');
  const resolvedImage = toRemoteImageSource(
    resolveProductImageUri({
      productImage: promo.productImage ?? null,
    })
  );
  const image = resolvedImage || getProductPlaceholder(fallbackId);
  // Use the backend-supplied `badgeLabel` if present, otherwise build a
  // compact "Spend $X" label from the threshold. Big values get the
  // abbreviated K/M suffix so they fit in the 72px pill.
  const explicitLabel = promo.badgeLabel?.trim();
  const badge =
    explicitLabel && explicitLabel.length > 0
      ? explicitLabel
      : formatSpendBadge(promo.spendThreshold);
  // Coin math: prefer the **total potential** (`coinReward * maxClaims`)
  // over `coinReward * remaining` so the home top-deals carousel always
  // shows a coin value for every promo card — even when the user has
  // used all of their claims on that product. Without this fallback the
  // home carousel silently drops the coin row whenever the user's
  // `userClaimsUsed` equals `maxClaims`, which looks broken on the home
  // screen (the badge says "Spend $X" but the coin icon is missing).
  //
  // Order of preference:
  //   1. `coinReward * maxClaims`  (total potential; always positive
  //      when the promo has any coin reward)
  //   2. `coinReward * remaining`  (what the user can still earn; falls
  //      through when `maxClaims` is missing/undefined on the wire)
  //   3. `coinReward` alone        (final fallback if neither claim
  //      count is present)
  //   4. `rewardPoints` from the legacy `IDealCard` shape
  //
  // We clamp the displayed value at `MAX_DISPLAY_POINTS` to keep the
  // pill from wrapping onto a second line.
  const coinReward = Number(promo.coinReward);
  const maxClaims = Number(promo.maxClaims);
  const userClaimsUsed = Number(promo.userClaimsUsed);
  const totalPotential = Number.isFinite(coinReward) && Number.isFinite(maxClaims)
    ? coinReward * Math.max(0, maxClaims)
    : Number.NaN;
  const remaining =
    Number.isFinite(coinReward) && Number.isFinite(maxClaims) && Number.isFinite(userClaimsUsed)
      ? coinReward * Math.max(0, maxClaims - userClaimsUsed)
      : Number.NaN;
  const legacyPoints = Number((promo as any).rewardPoints);
  const pointsRaw =
    Number.isFinite(totalPotential) && totalPotential > 0
      ? totalPotential
      : Number.isFinite(remaining) && remaining > 0
      ? remaining
      : Number.isFinite(coinReward) && coinReward > 0
      ? coinReward
      : Number.isFinite(legacyPoints) && legacyPoints > 0
      ? legacyPoints
      : 0;
  const points = Math.min(MAX_DISPLAY_POINTS, Math.max(0, pointsRaw));
  return {
    // Prefer the promo's own id (PromoProduct document) so favorites & detail
    // navigation can round-trip the same id. Fall back to `productId` only if
    // `promoProductId` is absent, and append `index` so two cards that fall
    // back to the same `productId` (e.g. seed data without a `promoProductId`
    // set) still get distinct keys for FlatList.
    id: String(
      promo.promoProductId
        ? `${promo.promoProductId}-${index}`
        : `${promo.productId ?? 'promo'}-${index}`
    ),
    title: toTitleCase(promo.productName || 'Promo'),
    category: promo.category ? formatCategoryLabel(promo.category) : undefined,
    points: String(points || 0),
    badge,
    image,
    favorited: !!promo.isFavorited,
    storeId: String(promo.storeId ?? ''),
    dealPrice: promo.dealPrice ?? undefined,
    originalPrice: promo.originalPrice ?? undefined,
    dealDescription: promo.dealDescription,
    productId,
    promoProductId,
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
    label: toTitleCase(category.name),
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
