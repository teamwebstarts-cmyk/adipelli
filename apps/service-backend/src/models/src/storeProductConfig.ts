import { Connection, Model, Schema, Types } from "mongoose";
import { IStoreProductConfig } from "@adipeli/shared-types/src/storeProductConfig";

type _Doc = IStoreProductConfig<Types.ObjectId>;

const StoreProductConfigSchema = new Schema<_Doc>(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true, index: true },
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true, index: true },
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    productPrice: { type: Number, default: null },
    costPrice: { type: Number, default: null },
    dealPrice: { type: Number, default: null },
    dealDescription: { type: String, default: "" },
    productDescription: { type: String, default: "" },
  },
  {
    collection: "storeproductconfigs",
    timestamps: true,
  }
);

StoreProductConfigSchema.index({ storeId: 1, productId: 1 }, { unique: true });

export const storeProductConfig = (connection: Connection): Model<_Doc> =>
  connection.model<_Doc>("StoreProductConfig", StoreProductConfigSchema);
