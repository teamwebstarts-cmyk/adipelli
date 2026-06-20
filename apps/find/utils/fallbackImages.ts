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
];

export const PRODUCT_PLACEHOLDERS: ImageSourcePropType[] = [
  require('../assets/images/placeholders/products/product-placeholder-1.png'),
  require('../assets/images/placeholders/products/product-placeholder-2.png'),
  require('../assets/images/placeholders/products/product-placeholder-3.png'),
  require('../assets/images/placeholders/products/product-placeholder-4.png'),
  require('../assets/images/placeholders/products/product-placeholder-5.png'),
  require('../assets/images/placeholders/products/product-placeholder-6.png'),
  require('../assets/images/placeholders/products/product-placeholder-7.png'),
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
