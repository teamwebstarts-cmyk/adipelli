import { Connection, Model, Schema, Document, Types } from "mongoose";

export interface IProductFavorite extends Document {
  user: Types.ObjectId;
  productId: string;
  createdAt: Date;
}

const ProductFavoriteSchema = new Schema<IProductFavorite>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    productId: {
      type: String,
      required: true,
      index: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

ProductFavoriteSchema.index({ user: 1, productId: 1 }, { unique: true });

export const productFavorite = (connection: Connection): Model<IProductFavorite> =>
  connection.model<IProductFavorite>("ProductFavorite", ProductFavoriteSchema);
