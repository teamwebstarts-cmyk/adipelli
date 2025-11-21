import { Connection, Model, Schema, Types } from "mongoose";

// ---- Interfaces ----
export interface IGeoLocation {
  type: "Point";
  coordinates: [number, number]; // [longitude, latitude]
}

export interface IWarehouse<_Id = string> {
  _id: _Id;
  name: string;
  location?: {
    address?: string;
    geo?: IGeoLocation;
  };
  contact?: {
    phone?: string;
    email?: string;
  };
  stockSyncAt?: Date;
  metadata?: Record<string, any>;
}

// MongoDB-specific type
type _Warehouse = IWarehouse<Types.ObjectId>;

// ---- Sub-schemas ----
const GeoSchema = new Schema<IGeoLocation>(
  {
    type: { type: String, default: "Point" },
    coordinates: { type: [Number], default: [0, 0] },
  },
  { _id: false }
);

const LocationSchema = new Schema(
  {
    address: { type: String },
    geo: { type: GeoSchema },
  },
  { _id: false }
);

const ContactSchema = new Schema(
  {
    phone: { type: String },
    email: { type: String },
  },
  { _id: false }
);

// ---- Main Schema ----
const WarehouseSchema: Schema<_Warehouse> = new Schema<_Warehouse>({
  _id: { type: Schema.Types.ObjectId, auto: true },
  name: { type: String, required: true },
  location: { type: LocationSchema },
  contact: { type: ContactSchema },
  stockSyncAt: { type: Date },
  metadata: { type: Schema.Types.Mixed, default: {} },
});

// ---- Indexes ----
WarehouseSchema.index({ "location.geo": "2dsphere" });

// ---- Exported Model Factory ----
export const warehouse = (connection: Connection): Model<_Warehouse> =>
  connection.model<_Warehouse>("Warehouse", WarehouseSchema);

