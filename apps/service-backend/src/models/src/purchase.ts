import { Connection, Model, Schema, Types } from "mongoose";
import {PaymentType, PurchaseStatus, IPurchase} from "@adipeli/shared-types/src/purchase"
// MongoDB-specific types
type _Purchase = IPurchase<Types.ObjectId>;

// ---- Sub-schemas ----
const SnapshotSchema = new Schema({
  name: { type: String },
  price: { type: Number },
  sku: { type: String },
  upc: { type: String },
  images: [{ type: String }],
});

const PurchaseItemSchema = new Schema({
  productId: { type: Schema.Types.ObjectId, ref: "Product" },
  snapshot: { type: SnapshotSchema },
  qty: { type: Number },
  unitPrice: { type: Number },
  totalPrice: { type: Number },
});

const TotalsSchema = new Schema({
  subTotal: { type: Number },
  tax: { type: Number },
  grandTotal: { type: Number },
});

// ---- Main Schema ----
const PurchaseSchema: Schema<_Purchase> = new Schema<_Purchase>(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    customerId: { type: Schema.Types.ObjectId, ref: "User", index: true, sparse: true },
    ownerId: { type: Schema.Types.ObjectId, ref: "User", index: true },
    storeId: { type: Schema.Types.ObjectId, ref: "Store", index: true },
    warehouseId: { type: Schema.Types.ObjectId, ref: "Warehouse", index: true },
    receiptWarehouseName: { type: String },
    receiptFingerprint: { type: String, index: true },
    receiptLooseFingerprint: { type: String, index: true },
    receiptImageHash: { type: String, index: true },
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
PurchaseSchema.index(
  { customerId: 1, receiptFingerprint: 1 },
  { unique: true, sparse: true, partialFilterExpression: { receiptFingerprint: { $exists: true } } }
);
PurchaseSchema.index(
  { customerId: 1, receiptLooseFingerprint: 1 },
  { unique: true, sparse: true, partialFilterExpression: { receiptLooseFingerprint: { $exists: true } } }
);
PurchaseSchema.index(
  { customerId: 1, receiptImageHash: 1 },
  { unique: true, sparse: true, partialFilterExpression: { receiptImageHash: { $exists: true } } }
);

// ---- Exported Model Factory ----
export const purchase = (connection: Connection): Model<_Purchase> =>
  connection.model<_Purchase>("Purchase", PurchaseSchema);

