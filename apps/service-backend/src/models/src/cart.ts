import { Connection, Model, Schema, Types } from "mongoose";
import {ICart, ICartItem, CartItemStatus} from "@adipeli/shared-types/src/cart"

// MongoDB-specific types
type _CartItem = ICartItem<Types.ObjectId>;
type _Cart = ICart<Types.ObjectId>;

// ---- Sub-schemas ----
const CartItemSchema = new Schema({
  productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
  qty: { type: Number, default: 1 },
  status: {
    type: String,
    enum: Object.values(CartItemStatus),
    default: CartItemStatus.PENDING,
  },
  addedAt: { type: Date },
  updatedAt: { type: Date },
});

const MetadataSchema = new Schema({
  lastSyncedAt: { type: Date },
  deviceIds: [{ type: String }],
});

// ---- Main Schema ----
const CartSchema: Schema<_Cart> = new Schema<_Cart>(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    ownerId: { type: Schema.Types.ObjectId, ref: "User", index: true },
    storeId: { type: Schema.Types.ObjectId, ref: "Store", index: true },
    name: { type: String },
    items: { type: [CartItemSchema], default: [] },
    metadata: { type: MetadataSchema },
  },
  {
    timestamps: { createdAt: "createdAt", updatedAt: "updatedAt" },
  }
);

// ---- Indexes ----
CartSchema.index({ ownerId: 1, storeId: 1 }, { unique: true }); // One cart per owner+store combination
CartSchema.index({ ownerId: 1, name: 1 });
CartSchema.index({ "items.productId": 1 });

// ---- Exported Model Factory ----
export const cart = (connection: Connection): Model<_Cart> =>
  connection.model<_Cart>("Cart", CartSchema);

