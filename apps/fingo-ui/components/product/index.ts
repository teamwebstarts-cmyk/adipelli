/**
 * FYNGO Product Card System (Figma 507:2374)
 *
 * Every screen that shows product/deal cards MUST import from `@/components/product`.
 * Do not rebuild card UI, borders, or shadows in screen files.
 *
 * Usage:
 * - Single card: `<ProductCard sx={sx} {...item} />`
 * - Horizontal row: `<ProductCardCarousel sx={sx} u={u} items={deals} />`
 * - 2-column grid: `createProductCardGridRenderer(sx, { onItemPress, onToggleFavorite })`
 */

export { ProductCard } from './ProductCard';
export type { ProductCardProps } from './ProductCard';
export { ProductCardCarousel } from './ProductCardCarousel';
export type { ProductCardCarouselProps } from './ProductCardCarousel';
export {
  createProductCardGridRenderer,
  productCardGridColumnStyle,
  productCardGridKeyExtractor,
} from './productCardGrid';
export type { ProductCardGridHandlers } from './productCardGrid';
export {
  PRODUCT_CARD_LAYOUT,
  PRODUCT_CARD_SHADOW,
  type ProductCardData,
} from './productCardAssets';
export { ShopProductCard } from './ShopProductCard';
export type { ShopProductCardProps } from './ShopProductCard';
export {
  createShopProductCardGridRenderer,
  shopProductCardGridColumnStyle,
  shopProductCardGridKeyExtractor,
} from './shopProductCardGrid';
export type { ShopProductCardGridHandlers } from './shopProductCardGrid';
export {
  SHOP_PRODUCT_CARD_LAYOUT,
  SHOP_PRODUCT_CARD_SHADOW,
  type ShopProductCardData,
} from './shopProductCardAssets';
