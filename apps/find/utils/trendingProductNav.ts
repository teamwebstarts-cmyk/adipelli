import type { NavigationProp } from '@react-navigation/native';

import type { TrendingProductCardData } from '@/components/trending-product';
import { openProductDetail } from '@/utils/productDetailNav';

/** True only for active PromoProduct rows (coin reward), not plain store deals. */
export function isActivePromoTrendingProduct(
  product: Pick<TrendingProductCardData, 'promoProductId'>,
): boolean {
  return !!product.promoProductId;
}

type TrendingNavExtras = {
  parseMoney?: (value?: string) => number | undefined;
  recordSearch?: (term: string, productId: string) => void;
};

export function navigateFromTrendingProduct(
  navigation: NavigationProp<Record<string, object | undefined>>,
  product: TrendingProductCardData,
  extras?: TrendingNavExtras,
): void {
  extras?.recordSearch?.(product.title, product.id);

  if (isActivePromoTrendingProduct(product)) {
    openProductDetail(navigation, {
      productId: product.id,
      storeId: product.storeId,
      productName: product.title,
      category: product.description,
      favorited: product.favorited,
      dealPrice: extras?.parseMoney?.(product.price),
      originalPrice: extras?.parseMoney?.(product.originalPrice),
      badgeLabel: product.discountBadge,
      rewardPoints: product.points,
      promoProductId: product.promoProductId,
    });
    return;
  }

  openProductDetail(navigation, {
    productId: product.id,
    storeId: product.storeId,
    productName: product.title,
    category: product.description,
    favorited: product.favorited,
    dealPrice: extras?.parseMoney?.(product.price),
    originalPrice: extras?.parseMoney?.(product.originalPrice),
    badgeLabel: product.discountBadge,
    rewardPoints: product.points,
  });
}

if (__DEV__) {
  const dealOnly = { promoProductId: undefined } as TrendingProductCardData;
  const promo = { promoProductId: 'promo-1' } as TrendingProductCardData;
  console.assert(!isActivePromoTrendingProduct(dealOnly));
  console.assert(isActivePromoTrendingProduct(promo));
}
