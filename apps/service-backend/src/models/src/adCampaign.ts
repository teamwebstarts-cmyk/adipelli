import { Connection, Model, Schema, Types } from "mongoose";
import { IAdCampaign, AD_CAMPAIGN_STATUSES, AUDIENCE } from "@adipeli/shared-types/src/adCampaign"

// MongoDB-specific type
type _AdCampaign = IAdCampaign<Types.ObjectId>;

// ---- Sub-schemas ----
const TargetSchema = new Schema({
  audience: [{
    type: String,
    enum: [...AUDIENCE],
  }],
  regions: [{ type: String }],
  categories: [{ type: String }],
  storeTypes: [{ type: String }],
});

const MetricsSchema = new Schema({
  impressions: { type: Number, default: 0 },
  clicks: { type: Number, default: 0 },
  conversions: { type: Number, default: 0 },
});

// ---- Main Schema ----
const AdCampaignSchema = new Schema<_AdCampaign>(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    creatorId: { type: Schema.Types.ObjectId, ref: "User", index: true, required: true },
    name: { type: String, required: true },
    target: { type: TargetSchema },
    creatives: [{ type: String }],
    budget: { type: Number, default: 0 },
    startAt: { type: Date },
    endAt: { type: Date },
    trackingPixels: { type: String },
    conversionUrl: { type: String },
    metrics: { type: MetricsSchema },
    status: {
      type: String,
      enum: [...AD_CAMPAIGN_STATUSES],
      default: "draft",
      index: true,
    },
  },
  { timestamps: true }
);

// ---- Indexes ----
AdCampaignSchema.index({ creatorId: 1, status: 1, startAt: 1 });

// ---- Exported Model Factory ----
export const adCampaign = (connection: Connection): Model<_AdCampaign> =>
  connection.model<_AdCampaign>("AdCampaign", AdCampaignSchema);


// refresh
