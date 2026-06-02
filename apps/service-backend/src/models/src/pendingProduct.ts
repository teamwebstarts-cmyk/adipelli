import { Connection, Model, Schema, Types } from "mongoose";
import { IProduct } from "@adipeli/shared-types/src/product";

export type IPendingProductDoc = IProduct<Types.ObjectId> & {
  pendingInventory?: {
    storeId: Types.ObjectId;
    quantity: number;
    thresholdLow: number;
  };
};

const DimensionsSchema = new Schema({
  w: { type: Number },
  h: { type: Number },
  d: { type: Number },
});

const SeoSchema = new Schema({
  keywords: [{ type: String }],
});

const MetaSchema = new Schema({
  createdAt: { type: Date },
  updatedAt: { type: Date },
  createdBy: { type: Schema.Types.ObjectId, ref: "User" },
});

const PendingInventorySchema = new Schema(
  {
    storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true },
    quantity: { type: Number, required: true, min: 0 },
    thresholdLow: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const PendingProductSchema = new Schema<IPendingProductDoc>(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    productId: { type: String, index: true, unique: true },
    name: { type: String, required: true },
    description: { type: String },
    ingredients: { type: String },
    category: { type: String, required: true },
    brand: { type: String },
    price: { type: Number },
    currency: { type: String, default: "INR" },
    sku: { type: String, index: true },
    upc: { type: String, index: true, required: true },
    barcode: { type: String },
    dimensions: { type: DimensionsSchema },
    weight: { type: Number },
    sizeOrVariant: [{ type: String }],
    tags: [{ type: String }],
    images: [{ type: String }],
    seo: { type: SeoSchema },
    isCoreCatalog: { type: Boolean, default: false },
    tag: { type: String, enum: ["new", "old"], default: "old", index: true },
    meta: { type: MetaSchema },
    pendingInventory: { type: PendingInventorySchema },
  },
  {
    collection: "pendingproducts",
    timestamps: false,
  }
);

export const pendingProduct = (connection: Connection): Model<IPendingProductDoc> =>
  connection.model<IPendingProductDoc>("PendingProduct", PendingProductSchema);
