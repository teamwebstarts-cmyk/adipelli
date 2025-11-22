// ---- Constants ----
export const AD_CAMPAIGN_STATUSES = ["draft", "running", "paused", "ended"] as const;
export type AdCampaignStatus = typeof AD_CAMPAIGN_STATUSES[number];

export const AUDIENCE = ["owners", "customers" , "both"]
export type Audience = typeof AUDIENCE[number];
// ---- Interfaces ----
export interface IAdCampaign<_Id = string> {
  _id: _Id;
  manufacturerId: _Id;
  name: string;
  target?: {
    audience?: Audience;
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