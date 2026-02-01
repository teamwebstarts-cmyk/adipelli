import { Connection, Model, Schema, Types } from "mongoose";
import { IDeletedStore } from "@adipeli/shared-types/src/deletedStore";

// MongoDB-specific type
type _DeletedStore = IDeletedStore<Types.ObjectId>;

const DeletedStoreSchema: Schema<_DeletedStore> = new Schema<_DeletedStore>(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    storeId: { 
      type: Schema.Types.ObjectId, 
      required: true, 
      index: true 
    },
    storeName: { 
      type: String, 
      required: true, 
      index: true 
    },
    ownerId: { 
      type: Schema.Types.ObjectId, 
      ref: "User",
      index: true 
    },
    category: { type: String },
    location: {
      address: { type: String },
      zip: { type: String },
    },
    deletedAt: { 
      type: Date, 
      default: Date.now, 
      required: true,
      index: true 
    },
    deletedBy: { 
      type: Schema.Types.ObjectId, 
      ref: "User" 
    },
    reason: { type: String },
    metadata: {
      type: Map,
      of: Schema.Types.Mixed,
      default: {}
    }
  },
  {
    timestamps: false, // Using deletedAt manually
  }
);

// Indexes for efficient querying
DeletedStoreSchema.index({ storeName: 1, deletedAt: -1 });
DeletedStoreSchema.index({ ownerId: 1, deletedAt: -1 });

export const deletedStore = (connection: Connection): Model<_DeletedStore> =>
  connection.model<_DeletedStore>("DeletedStore", DeletedStoreSchema);
