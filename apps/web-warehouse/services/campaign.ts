import { apiWithAuth } from "./utils";
import type { IAdCampaign } from "@adipeli/shared-types/src/adCampaign";

export class CampaignService {
    constructor(private readonly mountPath: string = "/ad-campaigns") { }

    async create(data: Partial<IAdCampaign>): Promise<IAdCampaign> {
        return await apiWithAuth.post(this.mountPath, data);
    }

    async getAll(filters?: any): Promise<IAdCampaign[]> {
        return await apiWithAuth.get(this.mountPath, { params: filters });
    }

    async getById(id: string): Promise<IAdCampaign> {
        return await apiWithAuth.get(`${this.mountPath}/${id}`);
    }

    async update(id: string, data: Partial<IAdCampaign>): Promise<IAdCampaign> {
        return await apiWithAuth.put(`${this.mountPath}/${id}`, data);
    }


    async delete(id: string): Promise<void> {
        return await apiWithAuth.delete(`${this.mountPath}/${id}`);
    }

    async getEstimatedAudience(target: { audience: string[], regions: string[] }): Promise<{ owners: number, customers: number, total: number }> {
        return await apiWithAuth.post(`${this.mountPath}/estimate-audience`, { target });
    }
}

export const campaignService = new CampaignService();
