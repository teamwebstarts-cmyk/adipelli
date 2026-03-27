import { apiWithAuth } from "./utils";
import { type IStreakRecord } from "@adipeli/shared-types/src/streakRecord";
import { type IReceiptScan } from "@adipeli/shared-types/src/receiptScan";

interface StreakStatusResponse {
  records: IStreakRecord[];
  partnerStores: Array<{ _id: string; name: string; location?: any; photos?: string[] }>;
}

interface ScanResult {
  success: boolean;
  rejectionReason?: string;
  message: string;
  streakDay?: number;
  totalDays?: number;
  streakCompleted?: boolean;
  flaggedForReview?: boolean;
  receiptScanId?: string;
}

interface RewardStatusResponse {
  pendingRewards: IStreakRecord[];
}

class StreakService {
  private readonly mountPath: string;

  constructor(mountPath: string) {
    this.mountPath = mountPath;
  }

  async getStatus(): Promise<StreakStatusResponse> {
    return apiWithAuth.get(`${this.mountPath}/status`);
  }

  async scanReceipt(formData: FormData): Promise<ScanResult> {
    return apiWithAuth.post(`${this.mountPath}/scan`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  }

  async getHistory(): Promise<IReceiptScan[]> {
    return apiWithAuth.get(`${this.mountPath}/history`);
  }

  async getRewardStatus(): Promise<RewardStatusResponse> {
    return apiWithAuth.get(`${this.mountPath}/reward/status`);
  }
}

export const streakService = new StreakService("/streak");
