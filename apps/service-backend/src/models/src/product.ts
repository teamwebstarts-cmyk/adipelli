import { Connection, Model, Schema, Types } from "mongoose";

// ---- Interfaces ----
export interface IProduct<_Id = string> {
  _id: _Id;
  productId: string;
  name: string;
  description?: string;
  category?: string;
  brand?: string;
  price: number;
  currency: string;
  sku?: string;
  barcode?: string;
  dimensions?: {
    w?: number;
    h?: number;
    d?: number;
  };
  weight?: number;
  variants?: {
    key: string;
    value: string;
  }[];
  tags?: string[];
  images?: _Id[];
  seo?: {
    keywords?: string[];
  };
  isCoreCatalog: boolean;
  meta?: {
    createdAt?: Date;
    updatedAt?: Date;
    createdBy?: _Id;
  };
}

// MongoDB-specific type
type _Product = IProduct<Types.ObjectId>;

// ---- Sub-schemas ----
const DimensionsSchema = new Schema(
  {
    w: { type: Number },
    h: { type: Number },
    d: { type: Number },
  },
  { _id: false }
);

const VariantSchema = new Schema(
  {
    key: { type: String },
    value: { type: String },
  },
  { _id: false }
);

const SeoSchema = new Schema(
  {
    keywords: [{ type: String }],
  },
  { _id: false }
);

const MetaSchema = new Schema(
  {
    createdAt: { type: Date },
    updatedAt: { type: Date },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { _id: false }
);

// ---- Main Schema ----
const ProductSchema: Schema<_Product> = new Schema<_Product>(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    productId: { type: String, index: true, unique: true },
    name: { type: String, required: true },
    description: { type: String },
    category: { type: String, index: true },
    brand: { type: String },
    price: { type: Number, required: true },
    currency: { type: String, default: "INR" },
    sku: { type: String },
    barcode: { type: String },
    dimensions: { type: DimensionsSchema },
    weight: { type: Number },
    variants: [{ type: VariantSchema }],
    tags: [{ type: String }],
    images: [{ type: Schema.Types.ObjectId, ref: "Media" }],
    seo: { type: SeoSchema },
    isCoreCatalog: { type: Boolean, default: false },
    meta: { type: MetaSchema },
  },
  {
    timestamps: false, // meta handles timestamps
  }
);

// ---- Indexes ----
ProductSchema.index(
  { name: "text", description: "text", tags: "text", "seo.keywords": "text" },
  { weights: { name: 5, tags: 3 } }
);

// ---- Exported Model Factory ----
export const product = (connection: Connection): Model<_Product> =>
  connection.model<_Product>("Product", ProductSchema);

