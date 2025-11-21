import { Connection, Model, Schema, Types } from "mongoose";

// ---- Constants ----
export const AD_CAMPAIGN_STATUSES = ["draft", "running", "paused", "ended"] as const;
export type AdCampaignStatus = typeof AD_CAMPAIGN_STATUSES[number];

// ---- Interfaces ----
export interface IAdCampaign<_Id = string> {
  _id: _Id;
  manufacturerId: _Id;
  name: string;
  target?: {
    audience?: "owners" | "customers" | "both";
    regions?: string[];
    categories?: string[];
    storeTypes?: string[];
  };
  creatives?: _Id[];
  budget?: number;
  startAt?: Date;
  endAt?: Date;
  metrics?: {
    impressions?: number;
    clicks?: number;
    conversions?: number;
  };
  status?: AdCampaignStatus;
}

// MongoDB-specific type
type _AdCampaign = IAdCampaign<Types.ObjectId>;

// ---- Sub-schemas ----
const TargetSchema = new Schema(
  {
    audience: {
      type: String,
      enum: ["owners", "customers", "both"],
      default: "both",
    },
    regions: [{ type: String }],
    categories: [{ type: String }],
    storeTypes: [{ type: String }],
  },
  { _id: false }
);

const MetricsSchema = new Schema(
  {
    impressions: { type: Number, default: 0 },
    clicks: { type: Number, default: 0 },
    conversions: { type: Number, default: 0 },
  },
  { _id: false }
);

// ---- Main Schema ----
const AdCampaignSchema = new Schema<_AdCampaign>(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    manufacturerId: { type: Schema.Types.ObjectId, ref: "User", index: true, required: true },
    name: { type: String, required: true },
    target: { type: TargetSchema },
    creatives: [{ type: Schema.Types.ObjectId, ref: "Media" }],
    budget: { type: Number, default: 0 },
    startAt: { type: Date },
    endAt: { type: Date },
    metrics: { type: MetricsSchema },
    status: {
      type: String,
      enum: ["draft", "running", "paused", "ended"],
      default: "draft",
      index: true,
    },
  },
  { timestamps: true }
);

// ---- Indexes ----
AdCampaignSchema.index({ manufacturerId: 1, status: 1, startAt: 1 });

// ---- Exported Model Factory ----
export const adCampaign = (connection: Connection): Model<_AdCampaign> =>
  connection.model<_AdCampaign>("AdCampaign", AdCampaignSchema);

