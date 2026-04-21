import type { CouponType } from "./coupon";
import type { TaskLevel } from "./task";

export type DealSource = "deal" | "coupon" | "streak" | "campaign";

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
  couponId?: _Id;
  couponName?: string;
  couponType?: CouponType;
  couponValue?: number;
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
}
