// ---- Enums ----
export const REDEMPTION_STATUSES = ["scratched", "redeemed", "expired"] as const;
export type RedemptionStatus = typeof REDEMPTION_STATUSES[number];

// ---- Interfaces ----
export interface ICouponRedemption<_Id = string> {
  _id: _Id;
  couponId: _Id; // Reference to the coupon
  userId: _Id; // Customer who scratched/redeemed the coupon
  ownerId?: _Id; // Store owner who redeemed the coupon (optional, set when redeemed)
  storeId?: _Id; // Store where coupon was redeemed (optional)
  uniqueCode: string; // Unique 8-character code for this customer's coupon
  qrCode?: string; // URL to the QR code image in GCS
  status: RedemptionStatus; // scratched (revealed) or redeemed (used)
  scratchedAt?: Date; // When the customer scratched the coupon
  redeemedAt?: Date; // When the coupon was redeemed at the store
  orderAmount?: number; // Order amount when redeemed
  discountApplied?: number; // Actual discount applied
  createdAt?: Date;
  updatedAt?: Date;
}
