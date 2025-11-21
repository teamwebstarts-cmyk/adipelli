import { Connection, Model, Schema, Types } from "mongoose";

// ---- Enums ----
export enum PaymentType {
  COD = "cod",
  PREPAID = "prepaid",
  CREDIT = "credit",
}

export enum PurchaseStatus {
  CREATED = "created",
  FULFILLED = "fulfilled",
  PARTIAL = "partial",
  CANCELLED = "cancelled",
}

// ---- Interfaces ----
export interface IPurchaseItem<_Id = string> {
  productId: _Id;
  snapshot?: {
    name?: string;
    price?: number;
    sku?: string;
  };
  qty: number;
  unitPrice: number;
  totalPrice: number;
}

export interface IPurchase<_Id = string> {
  _id: _Id;
  ownerId?: _Id;
  storeId?: _Id;
  warehouseId?: _Id;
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

// MongoDB-specific types
type _PurchaseItem = IPurchaseItem<Types.ObjectId>;
type _Purchase = IPurchase<Types.ObjectId>;

// ---- Sub-schemas ----
const SnapshotSchema = new Schema(
  {
    name: { type: String },
    price: { type: Number },
    sku: { type: String },
  },
  { _id: false }
);

const PurchaseItemSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product" },
    snapshot: { type: SnapshotSchema },
    qty: { type: Number },
    unitPrice: { type: Number },
    totalPrice: { type: Number },
  },
  { _id: false }
);

const TotalsSchema = new Schema(
  {
    subTotal: { type: Number },
    tax: { type: Number },
    grandTotal: { type: Number },
  },
  { _id: false }
);

// ---- Main Schema ----
const PurchaseSchema: Schema<_Purchase> = new Schema<_Purchase>(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    ownerId: { type: Schema.Types.ObjectId, ref: "User", index: true },
    storeId: { type: Schema.Types.ObjectId, ref: "Store", index: true },
    warehouseId: { type: Schema.Types.ObjectId, ref: "Warehouse", index: true },
    createdAt: { type: Date, default: Date.now },
    items: { type: [PurchaseItemSchema], default: [] },
    totals: { type: TotalsSchema },
    payment: {
      type: String,
      enum: Object.values(PaymentType),
      default: PaymentType.COD,
    },
    status: {
      type: String,
      enum: Object.values(PurchaseStatus),
      index: true,
      default: PurchaseStatus.CREATED,
    },
    notes: { type: String },
  },
  {
    timestamps: false, // Using createdAt manually
  }
);

// ---- Indexes ----
PurchaseSchema.index({ storeId: 1, createdAt: -1 });
PurchaseSchema.index({ "items.productId": 1 });

// ---- Exported Model Factory ----
export const purchase = (connection: Connection): Model<_Purchase> =>
  connection.model<_Purchase>("Purchase", PurchaseSchema);

