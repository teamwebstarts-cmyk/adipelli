// ---- Constants ----
export const VALIDATION_STATUSES = [
  "valid",
  "rejected",
  "pending_review",
  /** Was valid for a completed cycle; no longer counts toward one-scan-per-day after reward redemption. */
  "superseded",
  /** Store redeemed the customer's free-coffee reward (Cart Sync barcode scan). */
  "reward_claimed",
] as const;
export type ValidationStatus = typeof VALIDATION_STATUSES[number];

export const CONFIDENCE_LEVELS = ["HIGH", "MEDIUM", "LOW", "NONE"] as const;
export type ConfidenceLevel = typeof CONFIDENCE_LEVELS[number];

export const REJECTION_REASONS = [
  "DUPLICATE_RECEIPT",
  "ALREADY_SCANNED_TODAY",
  "STORE_NOT_PARTNER",
  "STORE_MISMATCH",
  "DATE_MISMATCH",
  "DATE_NOT_FOUND",
  "COFFEE_NOT_FOUND",
  "LOW_IMAGE_QUALITY",
  "AI_FAILED",
  "RATE_LIMIT_EXCEEDED",
] as const;
export type RejectionReason = typeof REJECTION_REASONS[number];

// ---- Interfaces ----
export interface IReceiptScan<_Id = string> {
  _id: _Id;
  userId: _Id;
  storeId?: _Id;
  streakRecordId?: _Id;
  imageUrl?: string;
  merchantName?: string;
  receiptDate?: string;
  receiptTime?: string;
  items?: Array<{ name: string; price?: number; quantity?: number }>;
  totalAmount?: number;
  coffeeDetected?: boolean;
  transactionId?: string;
  normalizedTxnId?: string;
  aiConfidenceScore?: number;
  txnIdConfidence?: ConfidenceLevel;
  validationStatus: ValidationStatus;
  rejectionReason?: RejectionReason;
  flaggedForReview?: boolean;
  dayNumber?: number;
  createdAt?: Date;
  updatedAt?: Date;
}
