import { Connection, Model, Schema, Types } from "mongoose";
import {
  IReceiptScan,
  RECEIPT_REJECTION_REASONS,
  RECEIPT_VALIDATION_STATUSES,
  TXN_CONFIDENCE_LEVELS,
  SCAN_METHODS,
} from "@adipeli/shared-types/src/receiptScan";

// MongoDB-specific type
type _ReceiptScan = IReceiptScan<Types.ObjectId>;

// ---- Main Schema ----
const ReceiptScanSchema = new Schema<_ReceiptScan>(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    streakRecordId: { type: Schema.Types.ObjectId, ref: "StreakRecord", required: true },
    storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true },

    normalizedTxnId: { type: String, default: null },
    rawTxnId: { type: String, default: null },
    txnIdConfidence: {
      type: String,
      enum: [...TXN_CONFIDENCE_LEVELS],
      default: "NONE",
    },
    softKey: { type: String, default: null },

    receiptData: {
      merchantName: { type: String },
      receiptDate: { type: String },
      receiptTime: { type: String, default: null },
      items: [{ name: String, price: Number, quantity: Number }],
      totalAmount: { type: Number, default: null },
      coffeeDetected: { type: String, default: null },
      aiConfidenceScore: { type: Number, default: 0 },
    },

    imageUrl: { type: String, required: true },
    validationStatus: {
      type: String,
      enum: [...RECEIPT_VALIDATION_STATUSES],
      default: "pending_review",
    },
    rejectionReason: { type: String, default: null },
    streakDayAwarded: { type: Number, default: null },
    flaggedForReview: { type: Boolean, default: false },
    scanMethod: {
      type: String,
      enum: [...SCAN_METHODS],
      default: "ai_image",
    },
    deviceInfo: {
      platform: { type: String },
      appVersion: { type: String },
    },
  },
  {
    timestamps: { createdAt: "createdAt", updatedAt: "updatedAt" },
  }
);

// ---- Indexes ----
// PRIMARY deduplication: same receipt (txnId + store + date) cannot be used twice
ReceiptScanSchema.index(
  { normalizedTxnId: 1, storeId: 1, "receiptData.receiptDate": 1 },
  { unique: true, sparse: true } // sparse: true — nulls do not conflict
);
ReceiptScanSchema.index({ softKey: 1 }, { sparse: true });
ReceiptScanSchema.index({ flaggedForReview: 1, createdAt: -1 });
ReceiptScanSchema.index({ userId: 1, createdAt: -1 });

// ---- Exported Model Factory ----
export const receiptScan = (connection: Connection): Model<_ReceiptScan> =>
  connection.model<_ReceiptScan>("ReceiptScan", ReceiptScanSchema);
