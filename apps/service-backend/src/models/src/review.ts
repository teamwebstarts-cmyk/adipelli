import { Connection, Model, Schema, Document, Types } from "mongoose";
import { IReview } from "@adipeli/shared-types/src/review";

// MongoDB-specific type
type _Review = IReview<Types.ObjectId>;

// ---- Main Schema ----
const ReviewSchema = new Schema<_Review>(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    storeId: {
      type: Schema.Types.ObjectId,
      ref: "Store",
      required: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      index: true,
    },
    comment: {
      type: String,
      maxlength: 2000, // Limit review text length
    },
  },
  {
    timestamps: { createdAt: "createdAt", updatedAt: "updatedAt" },
  }
);

// ---- Indexes ----
// Prevent duplicate reviews from same user for same store
ReviewSchema.index({ userId: 1, storeId: 1 }, { unique: true });
// Index for querying reviews by store
ReviewSchema.index({ storeId: 1, createdAt: -1 });
// Index for querying reviews by user
ReviewSchema.index({ userId: 1, createdAt: -1 });

// ---- Exported Model Factory ----
export const review = (connection: Connection): Model<_Review> =>
  connection.model<_Review>("Review", ReviewSchema);

