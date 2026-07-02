// ---- Enums ----
export enum PaymentType {
  COD = "cod",
  PREPAID = "prepaid",
  CREDIT = "credit",
}

export enum PurchaseStatus {
  CREATED = "created",
  CONFIRMED = "confirmed",
  PROCESSING = "processing",
  FULFILLED = "fulfilled",
  PARTIAL = "partial",
  CANCELLED = "cancelled",
}

// ---- Interfaces ----
export interface IPurchaseItem<_Id = string> {
  /** When missing, the line is recorded from a receipt only (name/price snapshot), not linked to catalog. */
  productId?: _Id;
  snapshot?: {
    name?: string;
    price?: number;
    sku?: string;
    upc?: string;
    images?: string[];
  };
  qty: number;
  unitPrice: number;
  totalPrice: number;
}

export interface IPurchase<_Id = string> {
  _id: _Id;
  /** Set when a customer submits a receipt from the Find app (rewards flow). */
  customerId?: _Id;
  ownerId?: _Id;
  storeId?: _Id;
  warehouseId?: _Id;
  /** Supplier / warehouse name from a receipt (shown when set, even if warehouseId is not matched). */
  receiptWarehouseName?: string;
  /** Hash signature used to prevent duplicate receipt scans for a customer. */
  receiptFingerprint?: string;
  /** OCR-tolerant fingerprint (merchant + total + line names) for same-receipt re-scans. */
  receiptLooseFingerprint?: string;
  /** Hash of original uploaded receipt image (exact-image duplicate prevention). */
  receiptImageHash?: string;
  createdAt?: Date;
  items?: IPurchaseItem<_Id>[];
  totals?: {
    subTotal?: number;
    tax?: number;
    grandTotal?: number;
  };
  payment: PaymentType;
  status: PurchaseStatus;
  notes?: string;
}