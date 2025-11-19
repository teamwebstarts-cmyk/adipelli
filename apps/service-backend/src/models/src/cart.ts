import { Connection, Model, Schema, Types } from "mongoose";

// ---- Enums ----
export enum CartItemStatus {
  PENDING = "pending",
  TAKEN = "taken",
  NOT_AVAILABLE = "not_available",
  FORGOTTEN = "forgotten",
}

// ---- Interfaces ----
export interface ICartItem<T = Types.ObjectId> {
  productId: T;
  productSnapshot?: {
    name?: string;
    price?: number;
    sku?: string;
    brand?: string;
    images?: T[];
  };
  qty: number;
  status: CartItemStatus;
  addedAt?: Date;
  updatedAt?: Date;
}

export interface ICart<T = Types.ObjectId> {
  _id: T;
  ownerId?: T;
  storeId?: T;
  name?: string;
  items?: ICartItem<T>[];
  metadata?: {
    lastSyncedAt?: Date;
    deviceIds?: string[];
  };
  createdAt?: Date;
  updatedAt?: Date;
}

// ---- Sub-schemas ----
const ProductSnapshotSchema = new Schema(
  {
    name: { type: String },
    price: { type: Number },
    sku: { type: String },
    brand: { type: String },
    images: [{ type: Schema.Types.ObjectId, ref: "Media" }],
  },
  { _id: false }
);

const CartItemSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    productSnapshot: { type: ProductSnapshotSchema },
    qty: { type: Number, default: 1 },
    status: {
      type: String,
      enum: Object.values(CartItemStatus),
      default: CartItemStatus.PENDING,
    },
    addedAt: { type: Date },
    updatedAt: { type: Date },
  },
  { _id: false }
);

const MetadataSchema = new Schema(
  {
    lastSyncedAt: { type: Date },
    deviceIds: [{ type: String }],
  },
  { _id: false }
);

// ---- Main Schema ----
const CartSchema: Schema<ICart> = new Schema<ICart>(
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
CartSchema.index({ ownerId: 1, name: 1 });
CartSchema.index({ "items.productId": 1 });

// ---- Exported Model Factory ----
export const cart = (connection: Connection): Model<ICart> =>
  connection.model<ICart>("Cart", CartSchema);

