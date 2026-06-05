/**
 * FYNGO Product Detail System (Figma 507:2827)
 *
 * Use for any deal/product detail screen. Pass dynamic `ProductDetailData`
 * from route params or API — layout, icons, and images stay centralized.
 */

export {
  ProductDetailBadges,
  ProductDetailChallengeCard,
  ProductDetailFullWidthDivider,
  ProductDetailHeroHeader,
  ProductDetailPointsProgress,
  ProductDetailRedemptionInfo,
  ProductDetailSection,
} from './productDetailUi';

export {
  DEFAULT_PRODUCT_DETAIL,
  getProductDetail,
  getTopDealDetail,
  PRODUCT_DETAIL_ICONS,
  PRODUCT_DETAIL_IMAGES,
  PRODUCT_DETAIL_LAYOUT,
  type ProductDetailData,
} from './productDetailAssets';

/** @deprecated Use ProductDetail* names */
export {
  ProductDetailBadges as TopDealDetailBadges,
  ProductDetailChallengeCard as TopDealDetailChallengeCard,
  ProductDetailHeroHeader as TopDealDetailHeroHeader,
  ProductDetailPointsProgress as TopDealDetailPointsProgress,
  ProductDetailRedemptionInfo as TopDealDetailRedemptionInfo,
  ProductDetailSection as TopDealDetailSection,
} from './productDetailUi';
