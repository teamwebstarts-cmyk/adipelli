import { IStore } from "@adipeli/shared-types/src/store";
import { apiWithAuth } from "./utils";

export interface OwnerStreakStats {
  active: number;
  today: number;
  redeemed: number;
  pending: number;
}

export interface OwnerPendingReward {
  _id: string;
  currentStreak: number;
  totalCompletedCycles: number;
  rewardIssuedAt?: string;
  lastScanDate?: string;
  user?: {
    _id: string;
    name?: string;
    email?: string;
    phone?: string;
  };
  store?: {
    _id: string;
    name?: string;
  };
}

export interface OwnerStreakDashboard {
  stats: OwnerStreakStats;
  stores: Array<
    Pick<IStore, "_id" | "name" | "location" | "isStreakPartner" | "streakConfig">
  >;
  pendingRewards: OwnerPendingReward[];
}

export class StreakService {
  constructor(private readonly mountPath: string) {}

  async getOwnerDashboard(): Promise<OwnerStreakDashboard> {
    const res = await apiWithAuth.get(`${this.mountPath}/owner/dashboard`);
    return (res?.data ?? res) as OwnerStreakDashboard;
  }

  async toggleStore(
    storeId: string,
    enabled: boolean,
    streakConfig?: { aliases?: string[]; maxRedemptionValue?: number }
  ) {
    const res = await apiWithAuth.patch(`${this.mountPath}/owner/toggle`, {
      storeId,
      enabled,
      ...(streakConfig || {}),
    });
    return res?.data ?? res;
  }

  async confirmReward(streakRecordId: string) {
    const res = await apiWithAuth.post(`${this.mountPath}/owner/confirm-reward`, {
      streakRecordId,
    });
    return res?.data ?? res;
  }
}

export const streakService = new StreakService("streak");
