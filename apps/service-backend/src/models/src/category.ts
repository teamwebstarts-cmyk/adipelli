import { Connection, Model, Schema, Types } from "mongoose";
import { ICategory } from "@adipeli/shared-types/src/category";

type _Category = ICategory<Types.ObjectId>;

const CategorySchema: Schema<_Category> = new Schema<_Category>(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    name: { type: String, required: true, index: true, unique: true },
    icon: { type: String },
    bgGradient: { type: String, default: "" },
    type: { type: String, enum: ['product', 'store'], default: 'product', index: true },
  },
  {
    timestamps: false,
  }
);

// text index on name for quick search (optional)
CategorySchema.index({ name: "text" }, { weights: { name: 5 } });

export const category = (connection: Connection): Model<_Category> =>
  connection.model<_Category>("Category", CategorySchema);
