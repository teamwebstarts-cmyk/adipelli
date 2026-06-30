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
import { hasDisplayableProductName, normalizeProductName } from '@adipeli/shared-types/src/productNameSanity';
import { resolveImageUrl } from '../../services/utils';
import { getProductPlaceholder } from '../../utils/fallbackImages';

const PLACEHOLDER_IMAGE: ImageSourcePropType = require('../../assets/images/mascot-fox.png');

/**
 * Clamp the displayed coin count so the pill never wraps onto a second
 * line. Mirrors `MAX_DISPLAY_POINTS` in `homeDataMappers.ts`.
 */
const MAX_DISPLAY_POINTS = 5_000;

/**
 * Promo-only fields that the backend (`promoProductService.ts` in the
 * service-backend) emits on the wire alongside `IDealCard` for promos,
 * but which aren't part of the shared `IDealCard` type. We keep the
 * reading localised to the `formatPoints` helper so the adapter
 * signature stays a clean `IDealCard`.
 */
type PromoCoinFields = {
  coinReward?: number | null;
  maxClaims?: number | null;
  userClaimsUsed?: number | null;
};

/**
 * Compute the coin value to show on a deal card.
 *
 * For promo cards (`isPromo === true`) the backend now emits
 * `coinReward`, `maxClaims`, and `userClaimsUsed` on the wire. The
 * previous placeholder just rendered "0" — which made every For You
 * promo card show an empty coin pill. We mirror the home
 * (`homeDataMappers.ts`) fallback chain here:
 *
 *   1. `coinReward * maxClaims`  (total potential; always positive
 *      when the promo has any coin reward)
 *   2. `coinReward * remaining`  (what the user can still earn; falls
 *      through when `maxClaims` is missing/undefined on the wire)
 *   3. `coinReward` alone        (final fallback if neither claim
 *      count is present)
 *   4. `rewardPoints` from the legacy `IDealCard` shape
 *
 * For non-promo cards we keep using `rewardPoints` so regular deal /
 * coupon cards aren't affected by this change.
 */
function formatPoints(item: IDealCard): string {
  const isPromo =
    item.isPromo === true || item.kind === 'promo' || item.source === 'promo';

  if (isPromo) {
    const promo = item as IDealCard & PromoCoinFields;
    const coinReward = Number(promo.coinReward);
    const maxClaims = Number(promo.maxClaims);
    const userClaimsUsed = Number(promo.userClaimsUsed);

    const totalPotential =
      Number.isFinite(coinReward) && Number.isFinite(maxClaims)
        ? coinReward * Math.max(0, maxClaims)
        : Number.NaN;
    const remaining =
      Number.isFinite(coinReward) &&
        Number.isFinite(maxClaims) &&
        Number.isFinite(userClaimsUsed)
        ? coinReward * Math.max(0, maxClaims - userClaimsUsed)
        : Number.NaN;
    const legacyPoints = Number(item.rewardPoints);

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
    return String(points);
  }

  return item.rewardPoints != null ? String(item.rewardPoints) : '0';
}

function formatBadge(item: IDealCard): string | undefined {
  if (item.badgeLabel && item.badgeLabel.trim()) return item.badgeLabel;
  if (item.couponName && item.couponName.trim()) return item.couponName;
  if (item.source === "streak") return "Coffee Streak";
  if (item.source === "campaign") return "Special Offer";
  if (typeof item.savingsPercent === "number" && item.savingsPercent > 0) return `${item.savingsPercent}% OFF`;
  return undefined;
}

/** Product image only — never use store logo/banner as the product photo. */
function resolveProductImage(item: IDealCard): ImageSourcePropType {
  if (item.productImage) {
    const uri = resolveImageUrl(item.productImage);
    if (uri && (uri.startsWith('http') || uri.startsWith('file'))) {
      return { uri };
    }
  }
  const fallbackId = String(item.productId ?? item.productName ?? '');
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
    points: formatPoints(item),
    badge: formatBadge(item),
    image: resolveProductImage(item) || imageFallback,
    favorited: isFavorited,
    storeId: String(item.storeId),
    productId: item.productId != null ? String(item.productId) : undefined,
    dealPrice: item.dealPrice,
    originalPrice: item.originalPrice,
    dealDescription: item.dealDescription ?? item.productDescription,
    promoProductId:
      item.promoProductId != null
        ? String(item.promoProductId)
        : item.isPromo === true || item.kind === 'promo' || item.source === 'promo'
          ? 'promo'
          : undefined,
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
): StoreDealProductCardData | null {
  if (!hasDisplayableProductName(item.productName)) return null;
  return {
    id: `${String(item.storeId)}:${String(item.productId)}`,
    title: normalizeProductName(item.productName),
    badge: formatBadge(item),
    image: resolveProductImage(item) || imageFallback,
    favorited: isFavorited,
    storeName: item.storeName,
    storeId: String(item.storeId),
    productId: item.productId != null ? String(item.productId) : undefined,
    originalPrice: item.originalPrice,
    dealPrice: item.dealPrice,
    points: formatPoints(item),
    promoProductId:
      item.promoProductId != null
        ? String(item.promoProductId)
        : item.isPromo === true || item.kind === 'promo' || item.source === 'promo'
          ? 'promo'
          : undefined,
  };
}

function formatMoney(value?: number | null): string {
  if (value == null || !Number.isFinite(Number(value)) || Number(value) <= 0) return '';
  return `$${Number(value).toFixed(2)}`;
}

function formatCategoryLabel(cat: string): string {
  return String(cat)
    .trim()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Grid card for filtered Store Deals category view (matches shop detail). */
export function dealCardToShopProductCardData(
  item: IDealCard,
  isFavorited: boolean,
  imageFallback: ImageSourcePropType = PLACEHOLDER_IMAGE,
): import('../../components/product/shopProductCardAssets').ShopProductCardData {
  const price = Number(item.originalPrice);
  const dealPrice = Number(item.dealPrice);
  const display = Number.isFinite(dealPrice) && dealPrice > 0 ? dealPrice : price;
  const original =
    Number.isFinite(dealPrice) && Number.isFinite(price) && dealPrice < price ? price : null;
  let discountLabel = formatBadge(item) ?? '';
  if (!discountLabel && original != null && display < original) {
    const pct = Math.round(((original - display) / original) * 100);
    if (pct > 0) discountLabel = `${pct}% OFF`;
  }

  return {
    id: `${String(item.storeId)}:${String(item.productId)}`,
    title: normalizeProductName(item.productName),
    category: formatCategoryLabel(item.category || ''),
    price: formatMoney(display),
    originalPrice: original != null ? formatMoney(original) : '',
    discountLabel,
    image: resolveProductImage(item) || imageFallback,
    favorited: isFavorited,
    productId: item.productId != null ? String(item.productId) : undefined,
  };
}
