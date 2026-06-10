import type { ICategory } from "./category";
import type { IDealCard } from "./dealsHub";
import type { IStore } from "./store";
import type { TaskLevel } from "./task";

export interface IRewardsSummary {
  /** Display points for FYNGO coin badge (integer). */
  points: number;
  coins: number;
  tier: TaskLevel;
  totalCashback: number;
  unreadNotifications: number;
}

export interface IHomeStoreFilter {
  key: string;
  label: string;
}

export interface IHomeFeedBanner {
  id: string;
  imageUrl?: string;
  link?: string;
  title?: string;
}

export interface IHomeFeedRequest {
  lat?: number;
  lng?: number;
  radius?: number;
  storeLimit?: number;
  dealLimit?: number;
  /** Active store filter from home chips. */
  storeFilter?: string;
  /** Selected category id from Shop by Categories. */
  categoryId?: string;
  categoryIds?: string[];
  storeTypes?: string[];
}

export interface IHomeFeedResponse<_Id = string> {
  rewardsSummary: IRewardsSummary;
  categories: ICategory<_Id>[];
  banners: IHomeFeedBanner[];
  topDeals: IDealCard<_Id>[];
  stores: IStore<_Id>[];
  storeFilters: IHomeStoreFilter[];
}
