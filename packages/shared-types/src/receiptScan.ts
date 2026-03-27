// ---- Constants ----
export const RECEIPT_REJECTION_REASONS = [
  "DUPLICATE_RECEIPT",
  "ALREADY_SCANNED_TODAY",
  "STORE_NOT_PARTNER",
  "DATE_MISMATCH",
  "COFFEE_NOT_FOUND",
  "LOW_IMAGE_QUALITY",
  "AI_FAILED",
] as const;
export type ReceiptRejectionReason = typeof RECEIPT_REJECTION_REASONS[number];

export const RECEIPT_VALIDATION_STATUSES = ["valid", "rejected", "pending_review"] as const;
export type ReceiptValidationStatus = typeof RECEIPT_VALIDATION_STATUSES[number];

export const TXN_CONFIDENCE_LEVELS = ["HIGH", "MEDIUM", "LOW", "NONE"] as const;
export type TxnConfidenceLevel = typeof TXN_CONFIDENCE_LEVELS[number];

export const SCAN_METHODS = ["ai_image", "manual_review_override"] as const;
export type ScanMethod = typeof SCAN_METHODS[number];

// ---- Interfaces ----
export interface IReceiptScan<_Id = string> {
  _id: _Id;
  userId: _Id;
  streakRecordId: _Id;
  storeId: _Id;
  normalizedTxnId: string | null;
  rawTxnId: string | null;
  txnIdConfidence: TxnConfidenceLevel;
  softKey: string | null;
  receiptData: {
    merchantName: string;
    receiptDate: string; // "YYYY-MM-DD"
    receiptTime: string | null;
    items: Array<{ name: string; price: number | null; quantity: number | null }>;
    totalAmount: number | null;
    coffeeDetected: string | null;
    aiConfidenceScore: number;
  };
  imageUrl: string;
  validationStatus: ReceiptValidationStatus;
  rejectionReason: ReceiptRejectionReason | null;
  streakDayAwarded: number | null;
  flaggedForReview: boolean;
  scanMethod: ScanMethod;
  deviceInfo: {
    platform: string;
    appVersion: string;
  };
  createdAt?: Date;
  updatedAt?: Date;
}
