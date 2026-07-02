import type { ImageSourcePropType } from 'react-native';
import type { IDealCard } from '@adipeli/shared-types/src/dealsHub';
import type { IProduct } from '@adipeli/shared-types/src/product';
import type { IPromoProduct } from '@adipeli/shared-types/src/promoProduct';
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

/**
 * The detail-screen header is always `<product name> · <category>`.
 *
 * Both halves are derived from the linked product, never from the promo
 * (the promo's `title` / `description` fields were removed in v3). Falls
 * back to the route-supplied `productName` and finally a generic "Product"
 * placeholder when nothing is available.
 */
function buildProductTitle(
  product?: IProduct | null,
  deal?: Partial<IDealCard> | null,
  routeName?: string | null,
): string {
  const routeTitle = routeName?.trim();
  const baseName =
    routeTitle ||
    deal?.productName?.trim() ||
    [product?.brand, product?.name, product?.sizeOrVariant]
      .filter(Boolean)
      .join(' ') ||
    product?.name?.trim() ||
    'Product';

  const category = formatCategory(
    (product as any)?.category ?? (deal as any)?.category
  );
  return category ? `${baseName} · ${category}` : baseName;
}

function shortTitleFrom(name: string): string {
  return name.replace(/\s+\d+\s*(oz|z|ml|g|lb)\b/i, '').trim() || name;
}

function formatPoints(value?: number | string | null): string {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return '0';
  return String(Math.round(n));
}

function resolveRewardPoints(input: {
  routePoints?: number | string | null;
  dealPoints?: number | null;
  dealPrice?: number | null;
  promoCoinReward?: number | null;
  promoRemainingClaims?: number | null;
}): number {
  const perClaimCoins = Number(input.promoCoinReward) || 0;
  if (perClaimCoins > 0) return Math.min(perClaimCoins, 5_000);
  const routeN = Number(input.routePoints);
  if (Number.isFinite(routeN) && routeN > 0) return routeN;
  const dealN = Number(input.dealPoints);
  if (Number.isFinite(dealN) && dealN > 0) return dealN;
  return 0;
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
  /**
   * Active promo for this product, when the Q2 gate found one. We never
   * require it — the mapper falls back to the legacy `deal` / `route`
   * values when no promo is present, so the rest of the existing pipeline
   * keeps working for non-promo products.
   */
  promo?: IPromoProduct | null;
  /**
   * Cached user progress for the active promo. Drives the progress bar
   * and the "Reduction challenge" coin chips.
   */
  promoProgress?: {
    currentSpend: number;
    spendThreshold: number;
    totalProgressPercent: number;
    claimsUsed?: number;
    maxClaims?: number;
    coinReward?: number;
    totalEarned?: number;
    isComplete?: boolean;
  } | null;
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
  const promo = input.promo ?? null;
  const promoProgress = input.promoProgress ?? null;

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

  const heroUri = resolveProductImageUri({
    productImage: deal?.productImage,
    images: product?.images,
  });
  const heroImage = toRemoteImage(heroUri);

  // v3: `dealDescription` / `productDescription` were used to render a
  // "description" block on the detail screen. The product detail screen
  // no longer shows that block — the header is the product name + category
  // and the body lists the promo's conditions, includes, and excludes.
  // We keep the `route.dealDescription` / `route.productDescription` typings
  // for back-compat with callers that still pass them, but ignore them here.

  const includes = uniqueStrings([
    product?.brand ? `Brand: ${product.brand}` : null,
    product?.sizeOrVariant ? `Size: ${product.sizeOrVariant}` : null,
    product?.ingredients ? `Ingredients: ${product.ingredients}` : null,
    originalPrice != null && dealPrice != null && dealPrice < originalPrice
      ? `Regular price $${Number(originalPrice).toFixed(2)}, deal price $${Number(dealPrice).toFixed(2)}`
      : dealPrice != null
        ? `Deal price $${Number(dealPrice).toFixed(2)}`
        : originalPrice != null
          ? `Price $${Number(originalPrice).toFixed(2)}`
          : null,
  ]);

  const conditions = uniqueStrings([
    minSpend != null && minSpend > 0 ? `Minimum spend $${minSpend.toFixed(2)} required.` : null,
    dealPrice != null && dealPrice > 0 ? 'Limited-time store offer. While supplies last.' : null,
    'Scan your receipt in FYNGO after purchase to earn rewards.',
  ]);

  // -------------------- Promotional Products enrichment --------------------
  // When a promo is attached we override the customer-facing fields so the
  // screen reads "PROMO — spend $X, earn Y coins" instead of the legacy
  // "deal price" framing. The legacy fields are still used as a safety net
  // when a particular promo field is missing.
  //
  // v3: `title` is NOT overridden by the promo. The header is always
  // `<product name> · <category>`, sourced from the linked product. The
  // promo no longer carries its own title or description.
  let promoBadge: string | null = null;
  let promoPoints: string | null = null;
  let promoProgressCurrent = 0;
  let promoProgressTarget = 0;
  let promoValidUntil: string | null = null;
  let promoLimit: string | null = null;
  let promoConditions: string[] | null = null;
  let promoIncludes: string[] | null = null;
  let promoExcludes: string[] | null = null;
  let promoHeroImage: ImageSourcePropType | undefined;
  /**
   * Ordered list of hero images for the carousel. Built from the promo's
   * `images` array (new in v2 — admins can upload multiple per product).
   * We fall back to a one-element list with the legacy `heroImage` when
   * `images` is empty, and an empty list when no image data exists at all
   * so the detail screen can render its colored placeholder.
   */
  let promoHeroImages: ImageSourcePropType[] = [];
  if (promo) {
    const threshold = Number(promo.spendThreshold) || 0;
    const coinReward = Number(promo.coinReward) || 0;
    promoBadge = threshold > 0 ? `Spend $${threshold.toFixed(0)}` : '';
    const maxClaims = Math.max(0, Number(promo.maxClaims) || 0);
    const claimsUsed = Math.max(0, Number(promoProgress?.claimsUsed) || 0);
    const remainingClaims = Math.max(0, maxClaims - claimsUsed);
    // Always show the fixed per-claim reward (e.g. 50), not a shrinking
    // total based on remaining claims or spend progress.
    promoPoints = String(Math.min(Math.max(0, coinReward), 5_000));
    promoProgressCurrent = Number(promoProgress?.currentSpend ?? 0);
    promoProgressTarget = threshold > 0 ? threshold : Math.max(promoProgress?.spendThreshold ?? 0, 100);
    if (promo.endsAt) {
      const d = new Date(promo.endsAt);
      if (!Number.isNaN(d.getTime())) {
        promoValidUntil = d.toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" });
      }
    }
    if (!promoValidUntil) promoValidUntil = "While promo is active";
    promoLimit = `Up to ${Math.max(1, maxClaims || 1)} claim${maxClaims === 1 ? "" : "s"}${remainingClaims > 0 ? ` (${remainingClaims} remaining for you)` : ""}`;
    // v2 (post refactor): `notes` is an array of free-text conditions.
    // We still auto-append the threshold / coin-rate lines so the
    // customer always sees the reward math, then pass the array
    // through verbatim — no newline splitting.
    const notesBullets: string[] = Array.isArray(promo.notes)
      ? (promo.notes as string[]).filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
      : [];
    promoConditions = [
      ...notesBullets,
      ...(threshold > 0 ? [`Minimum spend $${threshold.toFixed(2)} per claim.`] : []),
      ...(coinReward > 0 ? [`Earn ${coinReward} coins per qualifying claim.`] : []),
    ];
    promoIncludes = (promo.includes ?? []).filter((s): s is string => !!s);
    promoExcludes = (promo.excludes ?? []).filter((s): s is string => !!s);
    if (promo.heroImage) promoHeroImage = toRemoteImage(promo.heroImage);
    // Build the carousel list from `promo.images` (v2), falling back to
    // the legacy `heroImage` field. Empty/falsy URLs are filtered so
    // blank rows don't break pagination.
    const imageList: string[] = Array.isArray(promo.images)
      ? (promo.images as string[]).filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
      : [];
    if (imageList.length > 0) {
      promoHeroImages = imageList
        .map((u) => toRemoteImage(u))
        .filter((img): img is ImageSourcePropType => img !== undefined);
    } else if (promoHeroImage) {
      promoHeroImages = [promoHeroImage];
    }
  }

  const progressTarget =
    promoProgressTarget > 0
      ? promoProgressTarget
      : (minSpend != null && minSpend > 0 ? minSpend : 100);
  const progressCurrent = promoProgressCurrent;

  const limit =
    deal?.couponName?.trim()
      ? `Offer: ${deal.couponName.trim()}`
      : dealPrice != null && dealPrice > 0
        ? 'One per customer while offer lasts'
        : 'Standard store availability applies';

  // The challenge card is only shown for active promos. When `promo`
  // is null we set `challengeMaxClaims` and `challengeCoinReward` to
  // zeros so any consumer that still inspects them (e.g. legacy call
  // sites) sees a clean "not applicable" value rather than a fake 5 /
  // 100 fallback. The component (`ProductDetailChallengeCard`) is
  // also guarded by the route gate, so it will not render in the
  // non-promo case anyway.
  const challengeClaimsUsed = Number(promoProgress?.claimsUsed ?? 0);
  const challengeMaxClaims = promo ? Math.max(1, Number(promo.maxClaims) || 1) : 0;
  const challengeCoinReward = promo ? Math.max(0, Number(promo.coinReward) || 0) : 0;
  const challengeIsComplete = promo ? challengeClaimsUsed >= challengeMaxClaims : false;
  const challengeTotalEarned = promo ? challengeClaimsUsed * challengeCoinReward : 0;

  const pointsNum = resolveRewardPoints({
    routePoints: route.rewardPoints,
    dealPoints: deal?.rewardPoints,
    dealPrice,
    promoCoinReward: promo?.coinReward,
    promoRemainingClaims: promo
      ? Math.max(0, challengeMaxClaims - challengeClaimsUsed)
      : null,
  });

  return {
    id: productId,
    // v3: title is always `<product name> · <category>`. No longer
    // overridden by the promo.
    title,
    shortTitle: shortTitleFrom(title),
    category: formatCategory(route.category || deal?.category || product?.category),
    points: promoPoints ?? formatPoints(pointsNum),
    discountBadge: discountBadge,
    spendBadge: promoBadge ?? spendBadge,
    image: heroImage,
    heroImage: promoHeroImage ?? heroImage,
    heroImages: promoHeroImages.length > 0
      ? promoHeroImages
      : (promoHeroImage ? [promoHeroImage] : (heroImage ? [heroImage] : [])),
    favorited: route.favorited ?? deal?.isFavorited ?? false,
    progressCurrent,
    progressTarget,
    validUntil: promoValidUntil ?? 'While supplies last at this store',
    limit: promoLimit ?? limit,
    // v2 challenge fields — driven by the per-promo claim row.
    challengeRedemptions: challengeMaxClaims,
    challengeCompleted: challengeClaimsUsed,
    challengeClaimsUsed,
    challengeMaxClaims,
    challengeIsComplete,
    challengeTotalEarned,
    challengeCoinReward,
    includes: (promoIncludes && promoIncludes.length > 0 ? promoIncludes : includes),
    excludes: (promoExcludes && promoExcludes.length > 0 ? promoExcludes : []),
    conditions: (promoConditions && promoConditions.length > 0 ? promoConditions : conditions),
  };
}

if (__DEV__) {
  const mapped = mapDealRouteToProductDetail({
    promo: {
      _id: 'p1',
      productId: 'prod1',
      coinReward: 50,
      maxClaims: 3,
      spendThreshold: 33,
      images: [],
      includes: [],
      excludes: [],
      aliasMap: [],
      status: 'active',
      createdBy: 'admin',
    } as any,
    promoProgress: {
      currentSpend: 20,
      spendThreshold: 33,
      totalProgressPercent: 60,
      claimsUsed: 1,
      maxClaims: 3,
      coinReward: 50,
      totalEarned: 50,
      isComplete: false,
    },
    route: { productId: 'prod1' },
  });
  console.assert(mapped.points === '50', '[productDetailMappers] promo points stay per-claim');
}
