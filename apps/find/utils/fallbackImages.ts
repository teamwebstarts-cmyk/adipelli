import { ImageSourcePropType } from 'react-native';

export const STORE_PLACEHOLDERS: ImageSourcePropType[] = [
  require('../assets/images/placeholders/stores/store_placeholder_1.png'),
  require('../assets/images/placeholders/stores/store_placeholder_2.png'),
  require('../assets/images/placeholders/stores/store_placeholder_3.png'),
  require('../assets/images/placeholders/stores/store_placeholder_4.png'),
  require('../assets/images/placeholders/stores/store_placeholder_5.png'),
  require('../assets/images/placeholders/stores/store_placeholder_6.png'),
  require('../assets/images/placeholders/stores/store_placeholder_7.png'),
  require('../assets/images/placeholders/stores/store_placeholder_8.png'),
  require('../assets/images/placeholders/stores/store_placeholder_9.png'),
  require('../assets/images/placeholders/stores/store_placeholder_10.png'),
  require('../assets/images/placeholders/stores/store_placeholder_11.png'),
  require('../assets/images/placeholders/stores/store_placeholder_12.png'),
  require('../assets/images/placeholders/stores/store_placeholder_13.png'),
];

export const PRODUCT_PLACEHOLDERS: ImageSourcePropType[] = [
  require('../assets/images/placeholders/products/product_placeholder_1.png'),
  require('../assets/images/placeholders/products/product_placeholder_2.png'),
  require('../assets/images/placeholders/products/product_placeholder_3.png'),
  require('../assets/images/placeholders/products/product_placeholder_4.png'),
  require('../assets/images/placeholders/products/product_placeholder_5.png'),
  require('../assets/images/placeholders/products/product_placeholder_6.png'),
  require('../assets/images/placeholders/products/product_placeholder_7.png'),
  require('../assets/images/placeholders/products/product_placeholder_8.png'),
  require('../assets/images/placeholders/products/product_placeholder_9.png'),
  require('../assets/images/placeholders/products/product_placeholder_10.png'),
  require('../assets/images/placeholders/products/product_placeholder_11.png'),
  require('../assets/images/placeholders/products/product_placeholder_12.png'),
  require('../assets/images/placeholders/products/product_placeholder_13.png'),
];

export const BANNER_PLACEHOLDERS: ImageSourcePropType[] = [
  require('../assets/images/placeholders/banners/banner_placeholder_1.png'),
  require('../assets/images/placeholders/banners/banner_placeholder_2.png'),
  require('../assets/images/placeholders/banners/banner_placeholder_3.png'),
  require('../assets/images/placeholders/banners/banner_placeholder_4.png'),
  require('../assets/images/placeholders/banners/banner_placeholder_5.png'),
  require('../assets/images/placeholders/banners/banner_placeholder_6.png'),
  require('../assets/images/placeholders/banners/banner_placeholder_7.png'),
  require('../assets/images/placeholders/banners/banner_placeholder_8.png'),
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
