// Re-export wrapper so allRoutes.tsx can lazy-import a single named screen.
//
// IMPORTANT: the `default` here MUST be the edit-mode component. The
// previous re-export `{ EditPromoProduct, default }` forwarded the default
// of `PromoProductForm.tsx`, which is `CreatePromoProduct`. That meant
// `lazy(() => import('../screens/promoProduct/EditPromoProduct.tsx'))`
// resolved to the create form, so `/promo-product/edit/:id` rendered an
// empty "Create" screen instead of loading the row.
//
// We import the named binding locally first (so we can attach it to
// `default`), then re-export the named export for the barrel.
import { EditPromoProduct } from './PromoProductForm';
export { EditPromoProduct };
export default EditPromoProduct;
