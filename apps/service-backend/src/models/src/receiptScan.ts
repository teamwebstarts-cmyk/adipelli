import { Connection, Model, Schema, Types } from "mongoose";
import { IReceiptScan, VALIDATION_STATUSES, CONFIDENCE_LEVELS, REJECTION_REASONS } from "@adipeli/shared-types/src/receiptScan";

type _ReceiptScan = IReceiptScan<Types.ObjectId>;

const ReceiptItemSchema = new Schema({
  name: { type: String },
  price: { type: Number },
  quantity: { type: Number },
}, { _id: false });

const ReceiptScanSchema = new Schema<_ReceiptScan>(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    storeId: { type: Schema.Types.ObjectId, ref: "Store" },
    streakRecordId: { type: Schema.Types.ObjectId, ref: "StreakRecord" },
    imageUrl: { type: String, required: true },
    merchantName: { type: String },
    receiptDate: { type: String },
    receiptTime: { type: String },
    items: [ReceiptItemSchema],
    totalAmount: { type: Number },
    coffeeDetected: { type: Boolean },
    transactionId: { type: String },
    normalizedTxnId: { type: String },
    aiConfidenceScore: { type: Number },
    txnIdConfidence: {
      type: String,
      enum: [...CONFIDENCE_LEVELS],
    },
    validationStatus: {
      type: String,
      enum: [...VALIDATION_STATUSES],
      default: "pending_review",
      index: true,
    },
    rejectionReason: {
      type: String,
      enum: [...REJECTION_REASONS],
    },
    flaggedForReview: { type: Boolean, default: false },
    dayNumber: { type: Number },
  },
  {
    timestamps: { createdAt: "createdAt", updatedAt: "updatedAt" },
  }
);

ReceiptScanSchema.index({ userId: 1, createdAt: -1 });
ReceiptScanSchema.index(
  { normalizedTxnId: 1, storeId: 1, receiptDate: 1 },
  {
    unique: true,
    partialFilterExpression: {
      validationStatus: "valid",
      normalizedTxnId: { $exists: true },
    },
  }
);
ReceiptScanSchema.index(
  { userId: 1, storeId: 1, receiptDate: 1 },
  {
    unique: true,
    partialFilterExpression: { validationStatus: "valid" },
  }
);
ReceiptScanSchema.index({ flaggedForReview: 1 });

export const receiptScan = (connection: Connection): Model<_ReceiptScan> =>
  connection.model<_ReceiptScan>("ReceiptScan", ReceiptScanSchema);
