import { Connection, Model, Schema, Types } from "mongoose";
import { InventoryStatus } from "@adipeli/shared-types/src/inventory";

export interface IInventoryHistory {
  _id: Types.ObjectId;
  storeId: Types.ObjectId;
  inventoryId: Types.ObjectId;
  productId: Types.ObjectId;
  quantity: number;
  thresholdLow: number;
  status: InventoryStatus;
  recordedAt: Date;
}

const InventoryHistorySchema = new Schema<IInventoryHistory>(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true, index: true },
    inventoryId: { type: Schema.Types.ObjectId, ref: "Inventory", required: true, index: true },
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true, index: true },
    quantity: { type: Number, required: true, min: 0 },
    thresholdLow: { type: Number, required: true, min: 0 },
    status: { type: String, enum: Object.values(InventoryStatus), required: true },
    recordedAt: { type: Date, default: Date.now, required: true, index: true },
  },
  { timestamps: false }
);

// Compound index for efficient history queries by product and time range
InventoryHistorySchema.index({ inventoryId: 1, productId: 1, recordedAt: -1 });

export const inventoryHistory = (connection: Connection): Model<IInventoryHistory> =>
  connection.model<IInventoryHistory>("InventoryHistory", InventoryHistorySchema);
