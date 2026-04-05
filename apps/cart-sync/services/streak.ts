import { IStore } from "@adipeli/shared-types/src/store";
import { apiWithAuth } from "./utils";

export interface OwnerStreakStats {
  active: number;
  today: number;
  redeemed: number;
  pending: number;
}

export interface OwnerStreakDashboard {
  stats: OwnerStreakStats;
  stores: Array<
    Pick<IStore, "_id" | "name" | "location" | "isStreakPartner" | "streakConfig">
  >;
}

export interface RedeemBarcodeResult {
  success: boolean;
  message: string;
  customerName?: string;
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

  async redeemByBarcode(rewardCode: string): Promise<RedeemBarcodeResult> {
    const res = await apiWithAuth.post(`${this.mountPath}/owner/redeem-barcode`, {
      rewardCode,
    });
    return (res?.data ?? res) as RedeemBarcodeResult;
  }
}

export const streakService = new StreakService("streak");
