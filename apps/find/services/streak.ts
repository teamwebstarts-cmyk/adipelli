import type { IStore } from "@adipeli/shared-types/src/store";
import { apiWithAuth } from "./utils";
import { logCoffeeStreakFlow } from "@/utils/coffeeStreakFlowLog";

/**
 * Toggle to short-circuit streak API calls with bundled mock data.
 * Strict equality — default OFF; only flips ON when the env var is exactly "1".
 * `streakServiceMock.ts` is loaded via dynamic `import()` so the module
 * (with mock store names + reward codes) is not statically bundled into the
 * production binary. (Fixes FIND-C17.)
 */
const USE_MOCK_STREAK =
  typeof process !== "undefined" &&
  process.env.EXPO_PUBLIC_USE_MOCK_STREAK === "1";

export interface StreakStatusResponse {
  store: Pick<IStore, "_id" | "name" | "photos" | "location" | "isStreakPartner">;
  streak: {
    currentStreak: number;
    longestStreak: number;
    totalCompletedCycles: number;
    status: "active" | "completed" | "broken" | "redeemed" | "expired";
    lastScanDate?: string | null;
    rewardIssuedAt?: string | null;
    rewardCode?: string | null;
    lastRedeemedAt?: string | null;
    canScanToday: boolean;
    daysRemaining: number;
    maxDays: number;
    /** Valid receipt scans needed to unlock the reward (last cycle day is claim-only). */
    requiredScans: number;
    completedDays: number[];
    today: string;
  };
}

export interface StreakHistoryItem {
  _id?: string;
  merchantName?: string;
  receiptDate?: string;
  receiptTime?: string;
  totalAmount?: number;
  validationStatus: "valid" | "rejected" | "pending_review" | "superseded" | "reward_claimed";
  rejectionReason?: string;
  dayNumber?: number;
  createdAt?: string;
  imageUrl?: string;
  flaggedForReview?: boolean;
}

export interface ScanReceiptFile {
  uri: string;
  name?: string;
  type?: string;
}

export interface ScanReceiptResponse {
  success: boolean;
  dayNumber?: number;
  streakCompleted?: boolean;
  message: string;
  rejectionReason?: string;
  status?: StreakStatusResponse;
  /**
   * Server-extracted receipt data (only present on success). Used by the
   * client to confirm to the user which receipt was actually read.
   */
  extractedData?: {
    storeName?: string | null;
    receiptDate?: string | null;
    itemsCount?: number;
    totalAmount?: number | null;
  };
}

export class StreakService {
  constructor(private readonly mountPath: string) { }

  async getStatus(storeId: string, timezone?: string): Promise<StreakStatusResponse> {
    if (USE_MOCK_STREAK) {
      const { isMockStreakStore, getMockStatus } = await import("./streakServiceMock");
      if (isMockStreakStore(storeId)) return getMockStatus(storeId);
    }
    const params = new URLSearchParams();
    if (timezone) params.append("timezone", timezone);
    const url =
      `${this.mountPath}/status/${encodeURIComponent(storeId)}` +
      (params.toString() ? `?${params.toString()}` : "");
    const res = await apiWithAuth.get(url);
    const data = (res?.data ?? res) as StreakStatusResponse;
    logCoffeeStreakFlow("api:status", {
      storeId,
      currentStreak: data.streak.currentStreak,
      canScanToday: data.streak.canScanToday,
      status: data.streak.status,
      requiredScans: data.streak.requiredScans,
      maxDays: data.streak.maxDays,
    });
    return data;
  }

  async getHistory(storeId: string): Promise<{ history: StreakHistoryItem[] }> {
    if (USE_MOCK_STREAK) {
      const { isMockStreakStore, getMockHistory } = await import("./streakServiceMock");
      if (isMockStreakStore(storeId)) return getMockHistory(storeId);
    }
    const res = await apiWithAuth.get(
      `${this.mountPath}/history/${encodeURIComponent(storeId)}`
    );
    return (res?.data ?? res) as { history: StreakHistoryItem[] };
  }

  async getPartnerStores(): Promise<{
    stores: Array<
      Pick<
        IStore,
        "_id" | "name" | "photos" | "location" | "category" | "categories" | "isStreakPartner"
      >
    >;
  }> {
    const res = await apiWithAuth.get(`${this.mountPath}/partner-stores`);
    return (res?.data ?? res) as {
      stores: Array<
        Pick<
          IStore,
          "_id" | "name" | "photos" | "location" | "category" | "categories" | "isStreakPartner"
        >
      >;
    };
  }

  async scanReceipt(
    storeId: string,
    file: ScanReceiptFile,
    timezone?: string
  ): Promise<ScanReceiptResponse> {
    if (USE_MOCK_STREAK) {
      const { isMockStreakStore, getMockScanResponse } = await import("./streakServiceMock");
      if (isMockStreakStore(storeId)) return getMockScanResponse(storeId, file);
    }
    const formData = new FormData();
    formData.append("storeId", storeId);
    if (timezone) {
      formData.append("timezone", timezone);
    }
    formData.append(
      "receipt",
      {
        uri: file.uri,
        name: file.name || `receipt-${Date.now()}.jpg`,
        type: file.type || "image/jpeg",
      } as any
    );

    logCoffeeStreakFlow("api:scan:start", { storeId, timezone });
    const startedAt = Date.now();
    const res = await apiWithAuth.post(`${this.mountPath}/scan`, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
      timeout: 120000,
      // 400 = validation rejection (wrong store, no coffee, etc.) — not a transport error.
      validateStatus: (status) => status < 500,
    });
    const data = (res?.data ?? res) as ScanReceiptResponse;
    logCoffeeStreakFlow("api:scan:done", {
      storeId,
      success: data.success,
      dayNumber: data.dayNumber,
      streakCompleted: data.streakCompleted,
      rejectionReason: data.rejectionReason,
      ms: Date.now() - startedAt,
    });
    return data;
  }
}
