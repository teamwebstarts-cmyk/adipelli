import { apiWithAuth } from "./utils";
import type { ITask } from "@adipeli/shared-types/src/task";

/** Matches GET /tasks/wallet (monthly unlock flags from rewards receipt spend). */
export type RewardsWallet = {
  bronze: number;
  silver: number;
  gold: number;
  monthKey?: string;
  monthSpend?: number;
  unlockSilver?: boolean;
  unlockGold?: boolean;
};

class TaskCustomerService {
  private readonly mountPath = "tasks";

  async getWallet(): Promise<RewardsWallet> {
    return (await apiWithAuth.get(`${this.mountPath}/wallet`)) as RewardsWallet;
  }

  /** All non-expired tasks (not filtered by rewards tier). */
  async listAllAvailable(): Promise<ITask[]> {
    const data = await apiWithAuth.get(`${this.mountPath}/customer-available`);
    return Array.isArray(data) ? data : [];
  }
}

export const taskCustomerService = new TaskCustomerService();
