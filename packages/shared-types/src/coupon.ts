// ---- Constants ----
export const COUPON_STATUSES = ["active", "inactive", "expired", "used"] as const;
export type CouponStatus = typeof COUPON_STATUSES[number];

export const COUPON_TYPES = ["percentage", "fixed", "free_shipping", "streak_reward"] as const;
export type CouponType = typeof COUPON_TYPES[number];

// ---- Interfaces ----
export interface ICoupon<_Id = string> {
  _id: _Id;
  code: string; // Unique coupon code that owners/customers can scan
  name: string; // Display name for the coupon
  description?: string; // Description of the coupon offer
  type: CouponType; // Type of discount: percentage, fixed, or free_shipping
  value: number; // Discount value (percentage or fixed amount)
  minPurchaseAmount?: number; // Minimum purchase amount required
  maxDiscountAmount?: number; // Maximum discount amount (for percentage coupons)
  image?: string; // Coupon image URL (uploaded by admin)
  qrCode?: string; // QR code image URL (auto-generated)
  products?: _Id[]; // Array of product IDs that this coupon applies to (empty = all products)
  categories?: string[]; // Array of category names that this coupon applies to (optional, for filtering products)
  startDate?: Date; // When the coupon becomes active
  endDate?: Date; // When the coupon expires
  usageLimit?: number; // Maximum number of times coupon can be used (null = unlimited)
  usedCount?: number; // Number of times coupon has been used
  status: CouponStatus; // Current status of the coupon
  createdBy: _Id; // Admin user who created the coupon
  streakRewardConfig?: {
    maxRedemptionValue: number | null;
    partnerStoreOnly: boolean;
  };
  createdAt?: Date;
  updatedAt?: Date;
}
