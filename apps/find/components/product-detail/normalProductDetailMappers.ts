import type { ImageSourcePropType } from 'react-native';
import type { IProduct } from '@adipeli/shared-types/src/product';
import type { IStoreProductConfig } from '@adipeli/shared-types/src/storeProductConfig';

import { resolveProductImageUri } from '@/screens/Dashboard/homeDataMappers';
import { getProductPlaceholder } from '../../utils/fallbackImages';
import { resolveImageUrl } from '../../services/utils';

import {
  NORMAL_PRODUCT_DETAIL_COPY,
  type NormalProductDetailData,
} from './normalProductDetailAssets';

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
    .trim()
    .toUpperCase();
}

function shortTitleFrom(name: string): string {
  const base = name.split('·')[0]?.trim() || name;
  return base.replace(/\s+\d+\s*(oz|z|ml|g|lb)\b/i, '').trim() || base;
}

function buildTitle(
  product?: IProduct | null,
  routeName?: string | null,
): string {
  const routeTitle = routeName?.trim();
  if (routeTitle) return routeTitle;
  const parts = [product?.brand, product?.name, product?.sizeOrVariant].filter(Boolean);
  return parts.join(' ') || product?.name?.trim() || 'Product';
}

function computeSavingsPercent(original?: number | null, deal?: number | null): number | null {
  if (original == null || deal == null) return null;
  if (!Number.isFinite(original) || !Number.isFinite(deal)) return null;
  if (original <= 0 || deal >= original) return null;
  return ((original - deal) / original) * 100;
}

function resolveDealBadge(
  badgeLabel?: string | null,
  originalPrice?: number | null,
  dealPrice?: number | null,
): string {
  const label = badgeLabel?.trim();
  if (label) return label;
  const savings = computeSavingsPercent(originalPrice, dealPrice);
  if (savings != null && savings >= 1) return `${Math.round(savings)}% OFF`;
  return NORMAL_PRODUCT_DETAIL_COPY.defaultBadge;
}

function resolveHeroImages(
  product?: IProduct | null,
  fallbackId?: string,
): ImageSourcePropType[] {
  const urls = Array.isArray(product?.images)
    ? (product.images as string[]).filter((s) => typeof s === 'string' && s.trim())
    : [];
  if (urls.length > 0) {
    const resolved = urls
      .map((u) => toRemoteImage(resolveProductImageUri({ image: u })))
      .filter((img): img is ImageSourcePropType => img !== undefined);
    if (resolved.length > 0) return resolved;
  }
  const single = toRemoteImage(resolveProductImageUri({ image: product?.image as string | undefined }));
  if (single) return [single];
  return [getProductPlaceholder(fallbackId)];
}

export function mapNormalProductRouteToDetail(input: {
  product?: IProduct | null;
  storeConfig?: IStoreProductConfig | null;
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
    favorited?: boolean;
  };
}): NormalProductDetailData {
  const product = input.product;
  const storeConfig = input.storeConfig;
  const route = input.route ?? {};

  const productId = String(route.productId ?? product?._id ?? product?.productId ?? '');
  const title = buildTitle(product, route.productName);
  const shortTitle = shortTitleFrom(title);

  const originalPrice =
    route.originalPrice ??
    storeConfig?.productPrice ??
    product?.price ??
    null;

  const dealPrice =
    route.dealPrice ??
    storeConfig?.dealPrice ??
    null;

  const hasDeal =
    dealPrice != null &&
    dealPrice > 0 &&
    (originalPrice == null || dealPrice < originalPrice);

  const dealCaption =
    route.dealDescription?.trim() ||
    storeConfig?.dealDescription?.trim() ||
    NORMAL_PRODUCT_DETAIL_COPY.dealCaption;

  const productDescription =
    route.productDescription?.trim() ||
    storeConfig?.productDescription?.trim() ||
    product?.description?.trim() ||
    '';

  const pointsRaw = route.rewardPoints;
  const points =
    pointsRaw != null && Number(pointsRaw) > 0 ? String(Math.round(Number(pointsRaw))) : '0';

  return {
    id: productId,
    title,
    shortTitle,
    category: formatCategory(route.category || product?.category),
    points,
    heroImages: resolveHeroImages(product, productId),
    favorited: route.favorited ?? false,
    dealPrice: hasDeal ? dealPrice : null,
    originalPrice: hasDeal ? originalPrice : originalPrice,
    dealBadge: resolveDealBadge(route.badgeLabel, originalPrice, dealPrice),
    dealCaption,
    productDescription,
    hasDeal,
  };
}

if (__DEV__) {
  const mapped = mapNormalProductRouteToDetail({
    route: {
      productName: 'Greek yogurt honey flavor',
      category: 'dispenser',
      dealPrice: 5,
      originalPrice: 9,
      dealDescription: 'Grab this offer while it is still active at this store.',
      productDescription: 'Fresh yogurt with honey.',
    },
  });
  console.assert(mapped.hasDeal && mapped.category === 'DISPENSER', '[normalProductDetail] mapper');
}
