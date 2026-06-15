import { apiWithAuth } from "./utils";
import type {
  IPromoProduct,
  PromoStatus,
} from "@adipeli/shared-types/src/promoProduct";

export type UserRowStatus = "active" | "maxed_out" | "cooldown" | "not_started";

export type ProgressTrendPoint = {
    date: string;
    claims: number;
    coinsDistributed: number;
    spend: number;
};

export type ProgressKPIs = {
    usersWithAtLeastOneClaim: number;
    totalCoinsDistributed: number;
    totalSpendRecorded: number;
    averageClaimsPerUser: number;
    averageSpendPerUser: number;
    cooldownActiveUsers: number;
};

export type AdminProgress = {
    promoProductId: string;
    title: string;
    status: PromoStatus;
    coinReward: number;
    maxClaims: number;
    spendThreshold: number;
    currency: string;
    startsAt?: string;
    endsAt?: string;
    kpis: ProgressKPIs;
    trend: ProgressTrendPoint[];
};

export type AdminUserRow = {
    userId: string;
    userName?: string;
    userEmail?: string;
    claimsUsed: number;
    totalSpent: number;
    coinBalanceAfterLastClaim: number;
    lastEarnedAt?: string;
    status: UserRowStatus;
};

export type AdminUsersResponse = {
    rows: AdminUserRow[];
    total: number;
    page: number;
    pageSize: number;
};

class PromoProductService {
    private readonly mountPath = "/promo-products";

    async list(query: Record<string, string> = {}): Promise<IPromoProduct[]> {
        const q = new URLSearchParams(query).toString();
        const url = q ? `${this.mountPath}/admin?${q}` : `${this.mountPath}/admin`;
        return apiWithAuth.get(url);
    }

    async getById(id: string): Promise<IPromoProduct> {
        return apiWithAuth.get(`${this.mountPath}/admin/${id}`);
    }

    async create(data: Partial<IPromoProduct>): Promise<IPromoProduct> {
        return apiWithAuth.post(`${this.mountPath}/admin`, data);
    }

    async update(id: string, data: Partial<IPromoProduct>): Promise<IPromoProduct> {
        return apiWithAuth.put(`${this.mountPath}/admin/${id}`, data);
    }

    async end(id: string): Promise<IPromoProduct> {
        return apiWithAuth.delete(`${this.mountPath}/admin/${id}`);
    }

    async getAdminProgress(id: string): Promise<AdminProgress> {
        return apiWithAuth.get(`${this.mountPath}/admin/${id}/progress`);
    }

    async getAdminUserProgress(
        id: string,
        params: {
            page?: number;
            pageSize?: number;
            status?: UserRowStatus | "all";
            sort?: "claimsUsed" | "totalSpent" | "lastEarnedAt";
            dir?: "asc" | "desc";
        } = {}
    ): Promise<AdminUsersResponse> {
        const search: Record<string, string> = {};
        if (params.page) search.page = String(params.page);
        if (params.pageSize) search.pageSize = String(params.pageSize);
        if (params.status) search.status = params.status;
        if (params.sort) search.sort = params.sort;
        if (params.dir) search.dir = params.dir;
        const q = new URLSearchParams(search).toString();
        const url = q
            ? `${this.mountPath}/admin/${id}/progress/users?${q}`
            : `${this.mountPath}/admin/${id}/progress/users`;
        return apiWithAuth.get(url);
    }
}

export const promoProductService = new PromoProductService();

export type { IPromoProduct, PromoStatus };
