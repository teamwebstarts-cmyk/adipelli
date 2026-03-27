import { apiWithAuth } from './utils';

export interface StreakCompletion {
    _id: string;
    userId: { _id: string; name: string; email: string; phone?: string };
    storeId: { _id: string; name: string };
    currentStreak: number;
    totalCompletedCycles: number;
    status: string;
    rewardIssuedAt: string;
    streakStartDate: string;
    lastScanDate: string;
}

export interface OwnerActivity {
    stores: { _id: string; name: string }[];
    stats: {
        scansToday: number;
        completedRewards: number;
        activeStreaks: number;
    };
}

class StreakService {
    private readonly mountPath = '/streak';

    async getOwnerCompletions(): Promise<StreakCompletion[]> {
        return apiWithAuth.get(`${this.mountPath}/owner/completions`);
    }

    async confirmReward(streakRecordId: string): Promise<{ success: boolean; message: string }> {
        return apiWithAuth.post(`${this.mountPath}/owner/confirm-reward`, { streakRecordId });
    }

    async getOwnerActivity(): Promise<OwnerActivity> {
        return apiWithAuth.get(`${this.mountPath}/owner/activity`);
    }
}

export const streakService = new StreakService();
