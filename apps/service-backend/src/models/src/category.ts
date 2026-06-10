import { Connection, Model, Schema, Types } from "mongoose";
import { ICategory } from "@adipeli/shared-types/src/category";

type _Category = ICategory<Types.ObjectId>;

const CategorySchema: Schema<_Category> = new Schema<_Category>(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    name: { type: String, required: true, index: true },
    type: { type: String, required: true, enum: ["store", "products"], default: "products", index: true },
    icon: { type: String },
    bgGradient: { type: String, default: "" },
    heroImageUrl: { type: String },
    illustrationKey: { type: String },
    filterKey: { type: String },
    sortOrder: { type: Number, default: 0 },
  },
  {
    timestamps: false,
  }
);

// compound unique: same name can exist for store and products separately
CategorySchema.index({ name: 1, type: 1 }, { unique: true });
// text index on name for quick search (optional)
CategorySchema.index({ name: "text" }, { weights: { name: 5 } });

export const category = (connection: Connection): Model<_Category> =>
  connection.model<_Category>("Category", CategorySchema);
