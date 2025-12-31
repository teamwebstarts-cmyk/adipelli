// ---- Constants ----
export const AD_CAMPAIGN_STATUSES = ["pending_approval", "approved", "rejected", "running", "ended"] as const;
export type AdCampaignStatus = typeof AD_CAMPAIGN_STATUSES[number];

export const AUDIENCE = ["owners", "customers", "warehouses"] as const;
export type Audience = typeof AUDIENCE[number];
// ---- Interfaces ----
export interface IAdCampaign<_Id = string> {
  _id: _Id;
  creatorId: _Id; // specific owner (manufacturer or warehouse owner)
  ownerType?: "manufacturer" | "warehouse"; // Optional helper if needed, or infer from user role
  name: string;
  target?: {
    audience?: Audience[];
    regions?: string[];
    categories?: string[];
    storeTypes?: string[];
  };
  creatives?: string[];
  budget?: number;
  startAt?: Date;
  endAt?: Date;
  metrics?: {
    impressions?: number;
    clicks?: number;
    conversions?: number;
  };
  trackingPixels?: string;
  conversionUrl?: string;
  status?: AdCampaignStatus;
}