import { Connection, Model, Schema, Types } from "mongoose";
import { IProduct, ProductCategory } from "@adipeli/shared-types/src/product"

// MongoDB-specific type
type _Product = IProduct<Types.ObjectId>;

// ---- Sub-schemas ----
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

// ---- Main Schema ----
const ProductSchema: Schema<_Product> = new Schema<_Product>(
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
    isVerified: { type: Boolean, default: false, index: true }, // Admin verification flag
    isPromotional: { type: Boolean, default: false, index: true }, // Promotional Product flag (set by PromoProduct post-save hook)
    tag: { type: String, enum: ["new", "old"], default: "old", index: true }, // Product tag - "new" for admin-added products, "old" for others
    meta: { type: MetaSchema },
  },
  {
    timestamps: false, // meta handles timestamps
  }
);

// ---- Indexes ----
ProductSchema.index(
  { name: "text", brand: "text", description: "text", tags: "text", "seo.keywords": "text", sku: "text", upc: "text" },
  { weights: { name: 5, brand: 5, tags: 3, sku: 2, upc: 2 } }
);

// ---- Exported Model Factory ----
export const product = (connection: Connection): Model<_Product> =>
  connection.model<_Product>("Product", ProductSchema);

