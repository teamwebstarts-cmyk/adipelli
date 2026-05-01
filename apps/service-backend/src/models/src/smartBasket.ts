import { Connection, Model, Schema, Document, Types } from "mongoose";

export interface ISmartBasketDocument extends Document {
  userId: Types.ObjectId;
  name: string;
  query?: string;
  selectedComparisonKeys: string[];
  comparisonItems: any;
  createdAt: Date;
  updatedAt: Date;
}

const SmartBasketSchema = new Schema<ISmartBasketDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      default: "My Comparison",
    },
    query: {
      type: String,
      trim: true,
    },
    selectedComparisonKeys: {
      type: [String],
      default: [],
    },
    comparisonItems: {
      type: Schema.Types.Mixed,
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

SmartBasketSchema.index({ userId: 1, updatedAt: -1 });

export const smartBasket = (connection: Connection): Model<ISmartBasketDocument> =>
  connection.model<ISmartBasketDocument>("SmartBasket", SmartBasketSchema);

