import { Connection, Model, Schema, Types } from "mongoose";

// ---- Enums ----
export enum InventoryStatus {
  IN_STOCK = "in_stock",
  LOW_STOCK = "low_stock",
  OUT_OF_STOCK = "out_of_stock",
}

// ---- Interface ----
export interface IInventory<T = Types.ObjectId> {
  _id?: T;
  storeId: T;
  productId: T;
  sku?: string;
  quantity: number;
  thresholdLow: number;
  lastUpdatedAt: Date;
  status: InventoryStatus;
}

// ---- Schema Definition ----
const InventorySchema: Schema<IInventory> = new Schema<IInventory>(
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
export const inventory = (connection: Connection): Model<IInventory> =>
  connection.model<IInventory>("Inventory", InventorySchema);

