// Aggregated re-exports for the promo product screens. Prefer importing the
// dedicated CreatePromoProduct.tsx / EditPromoProduct.tsx wrappers from
// routes/allRoutes.tsx so lazy import paths are stable.
//
// IMPORTANT: the `default as ...` aliases below MUST point at the matching
// mode. Re-exporting the default of the form module forwards whichever
// component `PromoProductForm.tsx` chose as its default, not the named
// export of the same name. Both wrappers now export their own defaults.
export { default as CreatePromoProductScreen, CreatePromoProduct } from './CreatePromoProduct';
export { default as EditPromoProductScreen, EditPromoProduct } from './EditPromoProduct';
export { default as PromoProductListScreen } from './PromoProductList';
