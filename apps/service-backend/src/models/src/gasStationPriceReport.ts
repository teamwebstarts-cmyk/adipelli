import { Connection, Model, Schema, Types } from "mongoose";

export interface IGasStationPriceReport {
  _id: Types.ObjectId;
  storeId: Types.ObjectId;
  userId: Types.ObjectId;
  /** Legacy single price (used as regularCash when present). */
  price?: number;
  /** US grades: Regular cash price (dollar.cents, 9/10 fixed). */
  regularCash?: number;
  /** US grades: Regular credit price. */
  regularCredit?: number;
  /** US grades: Midgrade cash price. */
  midgradeCash?: number;
  /** US grades: Midgrade credit price. */
  midgradeCredit?: number;
  /** US grades: Diesel cash price. */
  dieselCash?: number;
  /** US grades: Diesel credit price. */
  dieselCredit?: number;
  updatedAt: Date;
}

const GasStationPriceReportSchema = new Schema<IGasStationPriceReport>(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    price: { type: Number },
    regularCash: { type: Number },
    regularCredit: { type: Number },
    midgradeCash: { type: Number },
    midgradeCredit: { type: Number },
    dieselCash: { type: Number },
    dieselCredit: { type: Number },
  },
  { timestamps: { createdAt: "createdAt", updatedAt: "updatedAt" } }
);

GasStationPriceReportSchema.index({ storeId: 1, userId: 1 }, { unique: true });

export const gasStationPriceReport = (connection: Connection): Model<IGasStationPriceReport> =>
  connection.model<IGasStationPriceReport>("GasStationPriceReport", GasStationPriceReportSchema);
