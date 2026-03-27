import { apiWithAuth } from "./utils";

export interface StreakAnalytics {
    activeStreaks: number;
    completionsToday: number;
    totalRedeemed: number;
    flaggedReceipts: number;
}

export interface FlaggedReceipt {
    _id: string;
    userId: { _id: string; name: string; email: string };
    storeId: { _id: string; name: string };
    receiptData: {
        storeName: string;
        receiptDate: string;
        totalAmount: number;
        items: any[];
    };
    imageUrl: string;
    validationStatus: string;
    rejectionReason?: string;
    normalizedTxnId?: string;
    txnIdConfidence: string;
    streakDayAwarded?: number;
    flaggedForReview: boolean;
    createdAt: string;
}

class StreakService {
    private readonly mountPath = "/streak";

    async getAnalytics(): Promise<StreakAnalytics> {
        return apiWithAuth.get(`${this.mountPath}/admin/analytics`);
    }

    async getFlaggedReceipts(status?: string): Promise<FlaggedReceipt[]> {
        const query = status && status !== 'all' ? `?status=${status}` : '';
        return apiWithAuth.get(`${this.mountPath}/admin/flagged${query}`);
    }

    async reviewReceipt(id: string, approved: boolean, reason?: string): Promise<{ message: string }> {
        return apiWithAuth.put(`${this.mountPath}/admin/receipts/${id}/review`, { approved, reason });
    }
}

export const streakService = new StreakService();
