import { Connection, Model, Schema, Types } from "mongoose";
import { IStore, StoreStatus } from '@adipeli/shared-types/src/store'

// MongoDB-specific type
type _Store = IStore<Types.ObjectId>;

// ---- Sub-schemas ----
const GeoSchema = new Schema({
  type: { type: String, default: "Point" },
  coordinates: { type: [Number], required: true },
});

const LocationSchema = new Schema({
  address: { type: String },
  addressLine1: { type: String },
  addressLine2: { type: String },
  city: { type: String },
  state: { type: String },
  zip: { type: String },
  geo: { type: GeoSchema },
});

const RatingSchema = new Schema({
  avg: { type: Number },
  count: { type: Number },
});

const OpeningHoursEntrySchema = new Schema({
  day: { type: String, required: true },
  isClosed: { type: Boolean },
  is24hr: { type: Boolean },
  open: { type: String },
  close: { type: String },
}, { _id: false });

// ---- Main Schema ----
const StoreSchema = new Schema<_Store>(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true, index: true },
    category: { type: String },
    categories: [{ type: String }],
    gasStationPrice: { type: Number },
    gasStationPriceUnit: { type: String, enum: ["LTR", "GALLON"] },
    gasStationPriceRegularCash: { type: Number },
    gasStationPriceRegularCredit: { type: Number },
    gasStationPriceMidgradeCash: { type: Number },
    gasStationPriceMidgradeCredit: { type: Number },
    gasStationPriceDieselCash: { type: Number },
    gasStationPriceDieselCredit: { type: Number },
    description: { type: String },
    location: { type: LocationSchema },
    photos: [{ type: String }], // Array of photo URLs
    gstDocument: { type: String }, // GST document URL
    licenseDocument: { type: String }, // Business license document URL
    verified: { type: Boolean, default: false, index: true },
    status: {
      type: String,
      enum: Object.values(StoreStatus),
      default: StoreStatus.ACTIVE,
      index: true,
    },
    rating: { type: RatingSchema },
    openingHours: [OpeningHoursEntrySchema],
    metadata: { type: Map, of: String },
    inventory: {
      inventoryId: { type: Schema.Types.ObjectId, ref: "Inventory", index: true }
    },
    storeManagers: [{ type: Schema.Types.ObjectId, ref: "User" }], // Array of store manager user IDs
    companyId: { type: Schema.Types.ObjectId, ref: "Company" },
    isStreakPartner: { type: Boolean, default: false, index: true },
    streakConfig: {
      aliases: [{ type: String }],
      minPurchaseAmount: { type: Number, default: 0 },
      enrolledAt: { type: Date, default: null },
      isActive: { type: Boolean, default: true },
    },
  },
  {
    timestamps: { createdAt: "createdAt", updatedAt: "updatedAt" },
  }
);

// ---- Indexes ----
StoreSchema.index({ "location.geo": "2dsphere" });
StoreSchema.index({ ownerId: 1 });

// ---- Exported Model Factory ----
export const store = (connection: Connection): Model<_Store> =>
  connection.model<_Store>("Store", StoreSchema);

