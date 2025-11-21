import { Connection, Model, Schema, Types } from "mongoose";

// ---- Enums ----
export enum InventoryStatus {
  IN_STOCK = "in_stock",
  LOW_STOCK = "low_stock",
  OUT_OF_STOCK = "out_of_stock",
}

// ---- Interface ----
export interface IInventory<_Id = string> {
  _id?: _Id;
  storeId: _Id;
  productId: _Id;
  sku?: string;
  quantity: number;
  thresholdLow: number;
  lastUpdatedAt: Date;
  status: InventoryStatus;
}

// MongoDB-specific type
type _Inventory = IInventory<Types.ObjectId>;

// ---- Schema Definition ----
const InventorySchema: Schema<_Inventory> = new Schema<_Inventory>(
  {
    storeId: {
      type: Schema.Types.ObjectId,
      ref: "Store",
      required: true,
      index: true,
    },
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      index: true,
    },
    sku: { type: String },
    quantity: { type: Number, default: 0, index: true },
    thresholdLow: { type: Number, default: 0 },
    lastUpdatedAt: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: Object.values(InventoryStatus),
      index: true,
    },
  },
  {
    timestamps: false, // manual lastUpdatedAt field already present
  }
);

// ---- Indexes ----
InventorySchema.index({ storeId: 1, productId: 1 }, { unique: true });
InventorySchema.index({ productId: 1, status: 1 });

// ---- Exported Model Factory ----
export const inventory = (connection: Connection): Model<_Inventory> =>
  connection.model<_Inventory>("Inventory", InventorySchema);

