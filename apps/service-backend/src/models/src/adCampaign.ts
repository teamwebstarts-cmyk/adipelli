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
  productCategories: [{ type: String }],
  storeCategories: [{ type: String }],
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
    storeId: { type: Schema.Types.ObjectId, ref: "Store", index: true },
    name: { type: String, required: true },
    target: { type: TargetSchema },
    creatives: [{ type: String }],
    budget: { type: Number },
    startAt: { type: Date },
    endAt: { type: Date },
    trackingPixels: { type: String },
    conversionUrl: { type: String },
    metrics: { type: MetricsSchema },
    bannerConfig: {
      type: new Schema({
        title: { type: String },
        description: { type: String },
        longDescription: { type: String },
        titleColor: { type: String },
        descriptionColor: { type: String },
        backgroundColor: { type: String },
        backgroundImage: { type: String },
        buttonText: { type: String },
        buttonColor: { type: String },
        buttonTextColor: { type: String },
        buttonLink: { type: String },
        bannerLink: { type: String },
        alignment: { type: String, enum: ['left', 'center', 'right'], default: 'left' },
        templateId: { type: String }
      })
    },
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
AdCampaignSchema.index({ creatorId: 1, storeId: 1, status: 1, startAt: 1 });

// ---- Exported Model Factory ----
export const adCampaign = (connection: Connection): Model<_AdCampaign> =>
  connection.model<_AdCampaign>("AdCampaign", AdCampaignSchema);


// refresh
