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
  /**
   * Optional: the specific store this ad belongs to (primarily for store owners/managers).
   * When present, it allows store-scoped ad fetching in cart-sync.
   */
  storeId?: _Id;
  name: string;
  target?: {
    audience?: Audience[];
    regions?: string[];
    categories?: string[];
    productCategories?: string[]; // distinct from store categories
    storeCategories?: string[]; // distinct from product categories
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
  bannerConfig?: IBannerConfig;
}

export interface IBannerConfig {
  title: string;
  description: string;
  longDescription?: string;
  titleColor?: string;
  descriptionColor?: string;
  backgroundColor?: string;
  backgroundImage?: string; // URL
  buttonText?: string;
  buttonColor?: string;
  buttonTextColor?: string;
  buttonLink?: string;
  /** When set, the entire banner image is clickable and navigates to this URL */
  bannerLink?: string;
  alignment: 'left' | 'center' | 'right';
  templateId?: string; // If based on a saved template
}