import { Connection, Model, Schema, Types } from "mongoose";

// ---- Enums ----
export enum StoreStatus {
  ACTIVE = "active",
  INACTIVE = "inactive",
  SUSPENDED = "suspended",
}

// ---- Interfaces ----
export interface IStore<T = Types.ObjectId> {
  _id: T;
  ownerId: T;
  name: string;
  category?: string;
  description?: string;
  location?: {
    address?: string;
    zip?: string;
    geo?: {
      type?: string;
      coordinates?: number[];
    };
  };
  photos?: T[];
  gstDocument?: T;
  verified: boolean;
  status: StoreStatus;
  rating?: {
    avg?: number;
    count?: number;
  };
  metadata?: Map<string, string>;
  createdAt?: Date;
  updatedAt?: Date;
}

// ---- Sub-schemas ----
const GeoSchema = new Schema(
  {
    type: { type: String, default: "Point" },
    coordinates: [Number],
  },
  { _id: false }
);

const LocationSchema = new Schema(
  {
    address: { type: String },
    zip: { type: String },
    geo: { type: GeoSchema },
  },
  { _id: false }
);

const RatingSchema = new Schema(
  {
    avg: { type: Number },
    count: { type: Number },
  },
  { _id: false }
);

// ---- Main Schema ----
const StoreSchema: Schema<IStore> = new Schema<IStore>(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, index: true },
    category: { type: String },
    description: { type: String },
    location: { type: LocationSchema },
    photos: [{ type: Schema.Types.ObjectId, ref: "Media" }],
    gstDocument: { type: Schema.Types.ObjectId, ref: "Media" },
    verified: { type: Boolean, default: false, index: true },
    status: {
      type: String,
      enum: Object.values(StoreStatus),
      default: StoreStatus.ACTIVE,
      index: true,
    },
    rating: { type: RatingSchema },
    metadata: { type: Map, of: String },
  },
  {
    timestamps: { createdAt: "createdAt", updatedAt: "updatedAt" },
  }
);

// ---- Indexes ----
StoreSchema.index({ "location.geo": "2dsphere" });
StoreSchema.index({ ownerId: 1 });

// ---- Exported Model Factory ----
export const store = (connection: Connection): Model<IStore> =>
  connection.model<IStore>("Store", StoreSchema);

