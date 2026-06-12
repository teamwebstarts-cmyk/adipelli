import type { ImageSourcePropType } from 'react-native';
import type { IDealCard } from '@adipeli/shared-types/src/dealsHub';
import type { IProduct } from '@adipeli/shared-types/src/product';
import type { IStoreProductConfig } from '@adipeli/shared-types/src/storeProductConfig';

import { resolveProductImageUri } from '@/screens/Dashboard/homeDataMappers';
import { resolveImageUrl } from '../../services/utils';

import { type ProductDetailData } from './productDetailAssets';

function toRemoteImage(uri?: string | null): ImageSourcePropType | undefined {
  const resolved = uri ? resolveImageUrl(uri) : null;
  if (resolved && (resolved.startsWith('http') || resolved.startsWith('file'))) {
    return { uri: resolved };
  }
  return undefined;
}

function formatCategory(value?: string | null): string {
  if (!value) return '';
  return String(value)
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildProductTitle(
  product?: IProduct | null,
  deal?: Partial<IDealCard> | null,
  routeName?: string | null,
): string {
  const routeTitle = routeName?.trim();
  if (routeTitle) return routeTitle;
  if (deal?.productName?.trim()) return deal.productName.trim();
  const parts = [product?.brand, product?.name, product?.sizeOrVariant].filter(Boolean);
  if (parts.length > 0) return parts.join(' ');
  return product?.name?.trim() || 'Product';
}

function shortTitleFrom(name: string): string {
  return name.replace(/\s+\d+\s*(oz|z|ml|g|lb)\b/i, '').trim() || name;
}

function formatPoints(value?: number | string | null): string {
  if (value == null) return '0';
  const n = typeof value === 'string' ? Number(value) : value;
  if (!Number.isFinite(n) || n <= 0) return '0';
  return String(Math.round(n));
}

function computeSavingsPercent(original?: number | null, deal?: number | null): number | null {
  if (original == null || deal == null) return null;
  if (!Number.isFinite(original) || !Number.isFinite(deal)) return null;
  if (original <= 0 || deal >= original) return null;
  return ((original - deal) / original) * 100;
}

function resolveDiscountBadge(
  savingsPercent: number | null,
  badgeLabel?: string | null,
  couponType?: string,
  couponValue?: number | null,
): string {
  if (savingsPercent != null && savingsPercent >= 1) {
    return `${Math.min(99, Math.round(savingsPercent))}% OFF`;
  }
  const label = badgeLabel?.trim();
  if (label && /%\s*off/i.test(label)) return label;
  if (couponType === 'percentage' && couponValue != null && couponValue > 0) {
    return `${Math.round(couponValue)}% OFF`;
  }
  if (label && /off/i.test(label)) return label;
  return '';
}

function resolveSpendBadge(
  badgeLabel?: string | null,
  minSpend?: number | null,
): string {
  const label = badgeLabel?.trim();
  if (label && /spend\s*\$/i.test(label)) return label;
  if (minSpend != null && minSpend > 0) return `Spend $${minSpend.toFixed(0)}`;
  if (label && !/%\s*off/i.test(label)) return label;
  return '';
}

function resolveRewardPoints(input: {
  routePoints?: number | string | null;
  dealPoints?: number | null;
  dealPrice?: number | null;
}): number {
  const clamp = (n: number) => Math.min(Math.max(Math.round(n), 0), 5000);

  if (input.routePoints != null) {
    const n = Number(input.routePoints);
    if (Number.isFinite(n) && n > 0) return clamp(n);
  }
  if (input.dealPoints != null && input.dealPoints > 0) return clamp(input.dealPoints);
  if (input.dealPrice != null && input.dealPrice > 0) return clamp(input.dealPrice * 10);
  return 0;
}

function uniqueStrings(values: Array<string | null | undefined>, max = 8): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of values) {
    const v = raw?.trim();
    if (!v) continue;
    const key = v.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(v);
    if (out.length >= max) break;
  }
  return out;
}

export function mapDealRouteToProductDetail(input: {
  product?: IProduct | null;
  storeConfig?: IStoreProductConfig | null;
  deal?: Partial<IDealCard> | null;
  route?: {
    productId?: string;
    storeId?: string;
    productName?: string;
    category?: string;
    dealPrice?: number | null;
    originalPrice?: number | null;
    dealDescription?: string;
    productDescription?: string;
    badgeLabel?: string;
    rewardPoints?: string | number | null;
    minSpend?: number | null;
    favorited?: boolean;
  };
}): ProductDetailData {
  const product = input.product;
  const storeConfig = input.storeConfig;
  const deal = input.deal;
  const route = input.route ?? {};

  const productId = String(
    route.productId ?? product?._id ?? product?.productId ?? '',
  );

  const title = buildProductTitle(
    product,
    deal,
    route.productName,
  );
  const shortTitle = shortTitleFrom(title);

  const originalPrice =
    route.originalPrice ??
    storeConfig?.productPrice ??
    deal?.originalPrice ??
    product?.price ??
    null;

  const dealPrice =
    route.dealPrice ??
    storeConfig?.dealPrice ??
    deal?.dealPrice ??
    null;

  const savingsPercent =
    computeSavingsPercent(originalPrice, dealPrice) ??
    (deal?.savingsPercent != null ? deal.savingsPercent : null);

  const minSpend = route.minSpend ?? deal?.minSpend ?? null;

  const discountBadge = resolveDiscountBadge(
    savingsPercent,
    route.badgeLabel ?? deal?.badgeLabel,
    deal?.couponType,
    deal?.couponValue,
  );

  const spendBadge = resolveSpendBadge(
    route.badgeLabel ?? deal?.badgeLabel,
    minSpend,
  );

  const pointsNum = resolveRewardPoints({
    routePoints: route.rewardPoints,
    dealPoints: deal?.rewardPoints,
    dealPrice,
  });

  const heroUri = resolveProductImageUri({
    productImage: deal?.productImage,
    images: product?.images,
  });
  const heroImage = toRemoteImage(heroUri);

  const dealDescription =
    route.dealDescription ??
    storeConfig?.dealDescription ??
    deal?.dealDescription ??
    deal?.productDescription ??
    '';

  const productDescription =
    route.productDescription ??
    storeConfig?.productDescription ??
    product?.description ??
    '';

  const includes = uniqueStrings([
    product?.brand ? `Brand: ${product.brand}` : null,
    product?.sizeOrVariant ? `Size: ${product.sizeOrVariant}` : null,
    product?.ingredients ? `Ingredients: ${product.ingredients}` : null,
    productDescription ? productDescription : null,
    dealDescription && dealDescription !== productDescription ? dealDescription : null,
    originalPrice != null && dealPrice != null && dealPrice < originalPrice
      ? `Regular price $${Number(originalPrice).toFixed(2)}, deal price $${Number(dealPrice).toFixed(2)}`
      : dealPrice != null
        ? `Deal price $${Number(dealPrice).toFixed(2)}`
        : originalPrice != null
          ? `Price $${Number(originalPrice).toFixed(2)}`
          : null,
  ]);

  const conditions = uniqueStrings([
    dealDescription || null,
    productDescription && productDescription !== dealDescription ? productDescription : null,
    minSpend != null && minSpend > 0 ? `Minimum spend $${minSpend.toFixed(2)} required.` : null,
    dealPrice != null && dealPrice > 0 ? 'Limited-time store offer. While supplies last.' : null,
    'Scan your receipt in FYNGO after purchase to earn rewards.',
  ]);

  const progressTarget = minSpend != null && minSpend > 0 ? minSpend : 100;
  const progressCurrent = 0;

  const limit =
    deal?.couponName?.trim()
      ? `Offer: ${deal.couponName.trim()}`
      : dealPrice != null && dealPrice > 0
        ? 'One per customer while offer lasts'
        : 'Standard store availability applies';

  return {
    id: productId,
    title,
    shortTitle,
    category: formatCategory(route.category || deal?.category || product?.category),
    points: formatPoints(pointsNum),
    discountBadge,
    spendBadge,
    image: heroImage,
    heroImage,
    favorited: route.favorited ?? deal?.isFavorited ?? false,
    progressCurrent,
    progressTarget,
    validUntil: 'While supplies last at this store',
    limit,
    challengeRedemptions: 5,
    challengeCompleted: 2,
    includes,
    excludes: [],
    conditions,
  };
}
