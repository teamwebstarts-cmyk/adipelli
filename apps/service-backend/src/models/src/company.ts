import { Connection, Schema, Model, Types } from "mongoose";

export interface ICompany {
  _id?: Types.ObjectId;
  name: string;
  // Array of Category IDs, each pointing to a Category with type "store"
  storeCategories: Types.ObjectId[];
}

const CompanySchema: Schema<ICompany> = new Schema(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    name: { type: String, required: true },
    storeCategories: [
      {
        type: Schema.Types.ObjectId,
        ref: "Category",
        required: true,
      },
    ],
  },
  { timestamps: true }
);

// Ensure all referenced categories are of type "store"
CompanySchema.pre("save", async function (next) {
  const doc = this as any;
  const Category = doc.model("Category");

  if (!doc.storeCategories || doc.storeCategories.length === 0) {
    return next();
  }

  const count = await Category.countDocuments({
    _id: { $in: doc.storeCategories },
    type: "store",
  });

  if (count !== doc.storeCategories.length) {
    return next(
      new Error("All storeCategories must be Category documents with type 'store'.")
    );
  }

  next();
});

export const company = (connection: Connection): Model<ICompany> =>
  connection.model<ICompany>("Company", CompanySchema);

