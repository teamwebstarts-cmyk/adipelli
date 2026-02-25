import { Connection, Model, Schema, Types } from "mongoose";

export interface IGasStationPriceReport {
  _id: Types.ObjectId;
  storeId: Types.ObjectId;
  userId: Types.ObjectId;
  price: number;
  updatedAt: Date;
}

const GasStationPriceReportSchema = new Schema<IGasStationPriceReport>(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    price: { type: Number, required: true },
  },
  { timestamps: { createdAt: "createdAt", updatedAt: "updatedAt" } }
);

GasStationPriceReportSchema.index({ storeId: 1, userId: 1 }, { unique: true });

export const gasStationPriceReport = (connection: Connection): Model<IGasStationPriceReport> =>
  connection.model<IGasStationPriceReport>("GasStationPriceReport", GasStationPriceReportSchema);
