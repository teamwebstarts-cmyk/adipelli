import { apiWithAuth } from "./utils";
import type {
  IPromoProduct,
  PromoStatus,
} from "@adipeli/shared-types/src/promoProduct";

export type UserRowStatus = "active" | "maxed_out" | "not_started";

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
};

export type AdminProgress = {
    promoProductId: string;
    title: string;
    status: PromoStatus;
    coinReward: number;
    maxClaims: number;
    spendThreshold: number;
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
    /**
     * The backend mounts the admin sub-router at `/promo-products` (no
     * `/admin` prefix). The web-admin service used to call `/promo-products/admin/...`
     * which 404'd. Path mapping below is the single source of truth.
     */
    private readonly mountPath = "/promo-products";

    async list(query: Record<string, string> = {}): Promise<IPromoProduct[]> {
        const q = new URLSearchParams(query).toString();
        const url = q ? `${this.mountPath}?${q}` : this.mountPath;
        return apiWithAuth.get(url);
    }

    async getById(id: string): Promise<IPromoProduct> {
        return apiWithAuth.get(`${this.mountPath}/${id}/admin`);
    }

    async create(data: Partial<IPromoProduct>): Promise<IPromoProduct> {
        return apiWithAuth.post(this.mountPath, data);
    }

    async update(id: string, data: Partial<IPromoProduct>): Promise<IPromoProduct> {
        return apiWithAuth.put(`${this.mountPath}/${id}`, data);
    }

    /**
     * The backend uses POST /:id/end to soft-end a promo (it transitions
     * status to "ended" rather than hard-deleting). The previous DELETE
     * /admin/:id call 404'd; map to the correct verb.
     */
    async end(id: string): Promise<IPromoProduct> {
        return apiWithAuth.post(`${this.mountPath}/${id}/end`);
    }

    async getAdminProgress(id: string): Promise<AdminProgress> {
        return apiWithAuth.get(`${this.mountPath}/${id}/admin/progress`);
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
            ? `${this.mountPath}/${id}/admin/progress/users?${q}`
            : `${this.mountPath}/${id}/admin/progress/users`;
        return apiWithAuth.get(url);
    }
}

export const promoProductService = new PromoProductService();

export type { IPromoProduct, PromoStatus };
