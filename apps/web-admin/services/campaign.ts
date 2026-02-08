import { apiWithAuth } from "./utils";
import { memoizeFind, memoizeGet } from "./cache";
import type { IAdCampaign } from "@adipeli/shared-types/src/adCampaign";

class CampaignService {
    private readonly mountPath: string;
    private readonly mfind: ReturnType<typeof memoizeFind<IAdCampaign[]>>;
    private readonly mget: ReturnType<typeof memoizeGet<IAdCampaign>>;

    constructor(mountPath: string) {
        this.mountPath = mountPath;
        this.mfind = memoizeFind<IAdCampaign[]>(this.mountPath);
        this.mget = memoizeGet<IAdCampaign>(this.mountPath);
        this.clearCache = this.clearCache.bind(this);
    }

    private clearCache() {
        const c1 = this.mfind.cache;
        c1 && typeof c1.clear === "function" && c1.clear();

        const c2 = this.mget.cache;
        c2 && typeof c2.clear === "function" && c2.clear();
    }

    async getAll(query: any = {}): Promise<IAdCampaign[]> {
        return this.mfind(query);
    }

    async getById(id: string): Promise<IAdCampaign | null> {
        return this.mget(id);
    }

    async approve(id: string): Promise<IAdCampaign> {
        this.clearCache();
        return apiWithAuth.post(`${this.mountPath}/${id}/approve`);
    }

    async reject(id: string): Promise<IAdCampaign> {
        this.clearCache();
        return apiWithAuth.post(`${this.mountPath}/${id}/reject`);
    }

    async create(data: Partial<IAdCampaign>): Promise<IAdCampaign> {
        this.clearCache();
        return apiWithAuth.post(`${this.mountPath}`, data);
    }

    async update(id: string, data: Partial<IAdCampaign>): Promise<IAdCampaign> {
        this.clearCache();
        return apiWithAuth.put(`${this.mountPath}/${id}`, data);
    }

    async delete(id: string): Promise<void> {
        this.clearCache();
        return apiWithAuth.delete(`${this.mountPath}/${id}`);
    }
    async estimateAudience(target: any): Promise<{ owners: number; customers: number; total: number }> {
        return apiWithAuth.post(`${this.mountPath}/estimate-audience`, { target });
    }
}

export const campaignService = new CampaignService("/ad-campaigns");
