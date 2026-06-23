import { apiWithAuth } from "./utils";
import type { ITask } from "@adipeli/shared-types/src/task";

/** Matches GET /tasks/wallet (monthly unlock flags from rewards receipt spend). */
export type RewardsWallet = {
  bronze: number;
  silver: number;
  gold: number;
  totalCashback?: number;
  monthKey?: string;
  monthSpend?: number;
  unlockSilver?: boolean;
  unlockGold?: boolean;
};

export type TaskProgress = {
  status: "not_started" | "in_progress" | "completed" | "rewarded" | "expired";
  progressValue: number;
  progressTarget: number;
  progressPercent: number;
  metric?: "receipt_count" | "spend_amount" | "streak_days" | null;
  window?: "daily_utc" | "monthly_utc" | "lifetime";
  windowKey?: string;
  rewardedCashback?: number;
};

export type TaskWithProgress = ITask & { progress?: TaskProgress | null };

class TaskCustomerService {
  private readonly mountPath = "tasks";

  async getWallet(): Promise<RewardsWallet> {
    return (await apiWithAuth.get(`${this.mountPath}/wallet`)) as RewardsWallet;
  }

  /** All admin-defined tasks for this customer (includes past-expiry
   *  ones — the UI renders an "Expired" pill for those). The endpoint
   *  is `GET /tasks/customer-available` and requires customer auth. */
  async listAllAvailable(): Promise<TaskWithProgress[]> {
    const data = await apiWithAuth.get(`${this.mountPath}/customer-available`);
    if (!Array.isArray(data)) {
      throw new Error("Unexpected tasks response: expected an array");
    }
    return data as TaskWithProgress[];
  }
}

export const taskCustomerService = new TaskCustomerService();
