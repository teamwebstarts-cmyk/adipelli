import type { ICategory } from "./category";
import type { IDealCard } from "./dealsHub";
import type { IStore } from "./store";
import type { TaskLevel } from "./task";

export interface IRewardsSummary {
  /** Display points for FYNGO coin badge (integer). Additive of cashback + promo coins. */
  points: number;
  /** Display coins for FYNGO coin badge. Same as `points`; kept for backwards compat. */
  coins: number;
  /** Always derived from `rewardsCashbackByTier` only. Promo coins never change tier. */
  tier: TaskLevel;
  totalCashback: number;
  unreadNotifications: number;
  /** Cumulative coins earned from Promotional Products. Optional / additive. */
  promoCoins?: number;
  /** Cumulative coins earned from the referral program. Optional / additive. */
  referralCoins?: number;
  /** Cumulative cashback (sum of bronze + silver + gold). */
  cashbackTotal?: number;
  monthKey?: string;
  monthSpend?: number;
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
  /**
   * Top promo cards (Promotional Products feature). When non-empty, the Finder
   * Home Top Deals carousel should render these instead of `topDeals`. The
   * server only populates this when at least one active promo exists.
   */
  promoTopDeals?: IDealCard<_Id>[];
  stores: IStore<_Id>[];
  storeFilters: IHomeStoreFilter[];
}
