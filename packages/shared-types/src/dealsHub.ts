import type { CouponType } from "./coupon";
import type { TaskLevel } from "./task";

export type DealSource = "deal" | "coupon" | "streak" | "campaign" | "promo";

export interface IDealCard<_Id = string> {
  productId: _Id | string;
  productName: string;
  productImage?: string;
  brand?: string;
  category?: string;
  storeId: _Id;
  storeName: string;
  /** Storefront / banner photo (signed URL when from API). Prefer over product art for store-centric UI. */
  storeImage?: string;
  storeAddress?: string;
  storeDistanceText?: string;
  storeDistanceMeters?: number;
  originalPrice?: number | null;
  dealPrice?: number | null;
  savingsPercent?: number | null;
  savingsAmount?: number | null;
  dealDescription?: string;
  productDescription?: string;
  isStreakPartner?: boolean;
  cashbackRate?: number;
  cashbackTier?: TaskLevel;
  personalizedReason?: string;
  source?: DealSource;
  /** Discriminator for the new promos. "deal" is the default for legacy cards. */
  kind?: "deal" | "coupon" | "streak" | "campaign" | "promo";
  /** True for promo product cards. False / undefined for everything else. */
  isPromo?: boolean;
  /** PromoProduct ObjectId (string) when isPromo === true. */
  promoProductId?: string;
  couponId?: _Id;
  couponName?: string;
  couponType?: CouponType;
  couponValue?: number;
  /** Short badge on product cards (e.g. "Spend $5"). */
  badgeLabel?: string;
  /** Reward points shown on FYNGO product cards. */
  rewardPoints?: number;
  /** Whether the current user favorited this product. */
  isFavorited?: boolean;
  /** Minimum spend for coupon-style deals. */
  minSpend?: number | null;
}

export interface INearbyDealsResponse<_Id = string> {
  deals: IDealCard<_Id>[];
  /** Standalone coupon rows when `deals` already includes product/campaign/streak pricing (not duplicated in `fallbackCoupons`). */
  coupons?: IDealCard<_Id>[];
  fallbackCoupons?: IDealCard<_Id>[];
  categories?: string[];
}

export interface IPersonalizedDealsResponse<_Id = string> {
  deals: IDealCard<_Id>[];
  sections?: {
    basedOnPurchases: IDealCard<_Id>[];
    favoriteStores: IDealCard<_Id>[];
  };
}

export interface ISmartBasketStoreGroup<_Id = string> {
  storeId: _Id;
  storeName: string;
  storeDistanceText?: string;
  storeDistanceMeters?: number;
  items: IDealCard<_Id>[];
}

export interface IPriceComparisonOffer<_Id = string> extends IDealCard<_Id> {
  effectivePrice: number;
}

export interface IPriceComparisonItem<_Id = string> {
  comparisonKey: string;
  productId: _Id | string;
  productName: string;
  brand?: string;
  category?: string;
  productImage?: string;
  bestOffer: IPriceComparisonOffer<_Id>;
  offers: IPriceComparisonOffer<_Id>[];
}

export interface ISmartBasketResult<_Id = string> {
  basketItems: IDealCard<_Id>[];
  estimatedSavings: number;
  storeGroups: ISmartBasketStoreGroup<_Id>[];
  comparisonItems?: IPriceComparisonItem<_Id>[];
  /** Screen 1 default showcase ordering (up to 10 keys). */
  showcaseItemKeys?: string[];
}

export interface ISmartBasketSearchRequest {
  lat: number;
  lng: number;
  query?: string;
  categories?: string[];
  brands?: string[];
  productIds?: string[];
  storeIds?: string[];
  excludeProductIds?: string[];
  radius?: number;
  limit?: number;
  maxComparisons?: number;
  sortMode?: "best_price" | "max_savings";
}

export interface ISmartBasketSearchResponse<_Id = string> extends ISmartBasketResult<_Id> {
  appliedFilters?: {
    query?: string;
    categories?: string[];
    brands?: string[];
  };
  totalComparableCount?: number;
}

export interface ISavedSmartBasket<_Id = string> {
  _id: _Id;
  name: string;
  query?: string;
  selectedComparisonKeys: string[];
  comparisonItems: IPriceComparisonItem<_Id>[];
  createdAt: string;
  updatedAt: string;
}
