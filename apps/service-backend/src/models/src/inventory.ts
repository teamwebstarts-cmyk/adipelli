import { Connection, Model, Schema, Types } from "mongoose";
import {IInventory, IInventoryProduct, InventoryStatus} from "@adipeli/shared-types/src/inventory"
// MongoDB-specific types
type _InventoryProduct = IInventoryProduct<Types.ObjectId>;
type _Inventory = IInventory<Types.ObjectId>;

// ---- Product in Inventory Sub-schema ----
const InventoryProductSchema = new Schema<_InventoryProduct>({
  productId: {
    type: Schema.Types.ObjectId,
    ref: "Product",
    required: true,
  },
  quantity: {   
    type: Number, 
    default: 0, 
    required: true,
    min: 0,
  },
  thresholdLow: { 
    type: Number, 
    default: 0,
    required: true,
    min: 0,
  },
  status: {
    type: String,
    enum: Object.values(InventoryStatus),
    required: true,
  },
}, { _id: false }); // No separate _id for sub-documents

// ---- Schema Definition ----
const InventorySchema: Schema<_Inventory> = new Schema<_Inventory>(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    storeId: {
      type: Schema.Types.ObjectId,
      ref: "Store",
      required: true,
      index: true,
      unique: true, // Only one inventory per store
    },
    products: {
      type: [InventoryProductSchema],
      default: [],
      required: true,
    },
    lastUpdatedAt: { 
      type: Date, 
      default: Date.now,
      required: true,
    },
  },
  {
    timestamps: false, // manual lastUpdatedAt field already present
  }
);

// ---- Indexes ----
InventorySchema.index({ storeId: 1 }, { unique: true }); // Ensure one inventory per store
InventorySchema.index({ "products.productId": 1 }); // Index for product lookups
InventorySchema.index({ "products.status": 1 }); // Index for status filtering

// ---- Exported Model Factory ----
export const inventory = (connection: Connection): Model<_Inventory> =>
  connection.model<_Inventory>("Inventory", InventorySchema);

