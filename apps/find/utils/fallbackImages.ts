import { ImageSourcePropType } from 'react-native';

export const STORE_PLACEHOLDERS: ImageSourcePropType[] = [
  require('../assets/images/placeholders/stores/store-placeholder-1.png'),
  require('../assets/images/placeholders/stores/store-placeholder-2.png'),
  require('../assets/images/placeholders/stores/store-placeholder-3.png'),
  require('../assets/images/placeholders/stores/store-placeholder-4.png'),
  require('../assets/images/placeholders/stores/store-placeholder-5.png'),
  require('../assets/images/placeholders/stores/store-placeholder-6.png'),
  require('../assets/images/placeholders/stores/store-placeholder-7.png'),
  require('../assets/images/placeholders/stores/store-placeholder-8.png'),
  require('../assets/images/placeholders/stores/store-placeholder-9.png'),
  require('../assets/images/placeholders/stores/store-placeholder-10.png'),
  require('../assets/images/placeholders/stores/store-placeholder-11.png'),
  require('../assets/images/placeholders/stores/store-placeholder-12.png'),
  require('../assets/images/placeholders/stores/store-placeholder-13.png'),
];

export const PRODUCT_PLACEHOLDERS: ImageSourcePropType[] = [
  require('../assets/images/placeholders/products/product-placeholder-1.png'),
  require('../assets/images/placeholders/products/product-placeholder-2.png'),
  require('../assets/images/placeholders/products/product-placeholder-3.png'),
  require('../assets/images/placeholders/products/product-placeholder-4.png'),
  require('../assets/images/placeholders/products/product-placeholder-5.png'),
  require('../assets/images/placeholders/products/product-placeholder-6.png'),
  require('../assets/images/placeholders/products/product-placeholder-7.png'),
  require('../assets/images/placeholders/products/product-placeholder-8.png'),
  require('../assets/images/placeholders/products/product-placeholder-9.png'),
  require('../assets/images/placeholders/products/product-placeholder-10.png'),
  require('../assets/images/placeholders/products/product-placeholder-11.png'),
  require('../assets/images/placeholders/products/product-placeholder-12.png'),
  require('../assets/images/placeholders/products/product-placeholder-13.png'),
];

export const BANNER_PLACEHOLDERS: ImageSourcePropType[] = [
  require('../assets/images/placeholders/banners/banner-placeholder-1.png'),
  require('../assets/images/placeholders/banners/banner-placeholder-2.png'),
  require('../assets/images/placeholders/banners/banner-placeholder-3.png'),
  require('../assets/images/placeholders/banners/banner-placeholder-4.png'),
  require('../assets/images/placeholders/banners/banner-placeholder-5.png'),
  require('../assets/images/placeholders/banners/banner-placeholder-6.png'),
  require('../assets/images/placeholders/banners/banner-placeholder-7.png'),
  require('../assets/images/placeholders/banners/banner-placeholder-8.png'),
];

/**
 * Returns a stable pseudo-random store placeholder image for a given ID or name.
 */
export function getStorePlaceholder(idOrName?: string | null): ImageSourcePropType {
  if (!idOrName) {
    return STORE_PLACEHOLDERS[0];
  }
  let hash = 0;
  for (let i = 0; i < idOrName.length; i++) {
    hash = idOrName.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % STORE_PLACEHOLDERS.length;
  return STORE_PLACEHOLDERS[index];
}

/**
 * Returns a stable pseudo-random product placeholder image for a given ID or name.
 */
export function getProductPlaceholder(idOrName?: string | null): ImageSourcePropType {
  if (!idOrName) {
    return PRODUCT_PLACEHOLDERS[0];
  }
  let hash = 0;
  for (let i = 0; i < idOrName.length; i++) {
    hash = idOrName.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % PRODUCT_PLACEHOLDERS.length;
  return PRODUCT_PLACEHOLDERS[index];
}

/**
 * Returns a marketing banner placeholder by index.
 */
export function getBannerPlaceholder(index: number): ImageSourcePropType {
  return BANNER_PLACEHOLDERS[index % BANNER_PLACEHOLDERS.length];
}
