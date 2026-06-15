// Aggregated re-exports for the promo product screens. Prefer importing the
// dedicated CreatePromoProduct.tsx / EditPromoProduct.tsx wrappers from
// routes/allRoutes.tsx so lazy import paths are stable.
export { default as CreatePromoProductScreen, CreatePromoProduct } from './CreatePromoProduct';
export { default as EditPromoProductScreen, EditPromoProduct } from './EditPromoProduct';
export { default as PromoProductListScreen } from './PromoProductList';
