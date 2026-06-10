import type { ImageSourcePropType } from 'react-native';
import type { IDealCard } from '@adipeli/shared-types/src/dealsHub';
import type { IProduct } from '@adipeli/shared-types/src/product';

import { HOME_ASSETS } from '@/screens/Dashboard/figma/homeScreenAssets';
import { resolveImageUrl } from '../../services/utils';

import { DEFAULT_PRODUCT_DETAIL, PRODUCT_DETAIL_IMAGES, type ProductDetailData } from './productDetailAssets';

function toImage(uri?: string | null, fallback: ImageSourcePropType = HOME_ASSETS.dealYogurt): ImageSourcePropType {
  const resolved = uri ? resolveImageUrl(uri) : null;
  if (resolved && (resolved.startsWith('http') || resolved.startsWith('file'))) {
    return { uri: resolved };
  }
  return fallback;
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

function discountBadgeFromDeal(deal?: Partial<IDealCard>): string {
  if (deal?.savingsPercent != null && deal.savingsPercent > 0) {
    return `${Math.round(deal.savingsPercent)}% OFF`;
  }
  if (deal?.savingsAmount != null && deal.savingsAmount > 0) {
    return `$${deal.savingsAmount.toFixed(0)} OFF`;
  }
  return DEFAULT_PRODUCT_DETAIL.discountBadge;
}

export function mapDealRouteToProductDetail(input: {
  product?: IProduct | null;
  deal?: Partial<IDealCard> | null;
  route?: {
    productId?: string;
    storeId?: string;
    dealPrice?: number;
    dealDescription?: string;
    badgeLabel?: string;
    rewardPoints?: string | number;
    favorited?: boolean;
  };
}): ProductDetailData {
  const product = input.product;
  const deal = input.deal;
  const route = input.route ?? {};

  const productId = String(route.productId ?? product?._id ?? product?.productId ?? DEFAULT_PRODUCT_DETAIL.id);
  const title =
    deal?.productName ||
    product?.name ||
    DEFAULT_PRODUCT_DETAIL.title;

  const heroUri = deal?.productImage || product?.images?.[0];
  const heroImage = toImage(heroUri, PRODUCT_DETAIL_IMAGES.hero);

  const points = formatPoints(
    route.rewardPoints ?? deal?.rewardPoints ?? deal?.savingsAmount ?? DEFAULT_PRODUCT_DETAIL.points,
  );
  const pointsNum = Number(points) || 0;

  const includes: string[] = [];
  if (product?.brand) includes.push(product.brand);
  if (product?.description) includes.push(product.description);
  if (deal?.dealDescription) includes.push(deal.dealDescription);
  if (product?.ingredients) includes.push(product.ingredients);
  if (includes.length === 0) includes.push(...DEFAULT_PRODUCT_DETAIL.includes);

  const conditions: string[] = [];
  if (deal?.minSpend != null && deal.minSpend > 0) {
    conditions.push(`Minimum spend $${deal.minSpend.toFixed(2)}.`);
  }
  if (deal?.dealDescription) conditions.push(deal.dealDescription);
  if (product?.description && !conditions.includes(product.description)) {
    conditions.push(product.description);
  }
  if (conditions.length === 0) conditions.push(...DEFAULT_PRODUCT_DETAIL.conditions);

  return {
    ...DEFAULT_PRODUCT_DETAIL,
    id: productId,
    title,
    shortTitle: shortTitleFrom(title),
    category: String(deal?.category || product?.category || DEFAULT_PRODUCT_DETAIL.category),
    points,
    discountBadge: discountBadgeFromDeal(deal ?? undefined),
    spendBadge: route.badgeLabel || deal?.badgeLabel || DEFAULT_PRODUCT_DETAIL.spendBadge,
    image: heroImage,
    heroImage,
    favorited: route.favorited ?? deal?.isFavorited ?? false,
    progressCurrent: Math.min(pointsNum, Math.max(pointsNum - 200, 0)),
    progressTarget: Math.max(pointsNum, 500),
    validUntil: 'While supplies last',
    limit: deal?.couponName ? `Offer: ${deal.couponName}` : DEFAULT_PRODUCT_DETAIL.limit,
    includes: includes.slice(0, 6),
    excludes: DEFAULT_PRODUCT_DETAIL.excludes,
    conditions: conditions.slice(0, 8),
  };
}
