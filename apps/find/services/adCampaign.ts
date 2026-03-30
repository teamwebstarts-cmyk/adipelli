import { apiWithAuth } from './utils';
import { memoizeFind, memoizeGet } from './cache';
import { IAdCampaign } from "@adipeli/shared-types/src/adCampaign"

export class AdCampaign {
  private readonly mfind!: ReturnType<typeof memoizeFind<IAdCampaign[]>>;
  private readonly mget!: ReturnType<typeof memoizeGet<IAdCampaign>>;


  constructor(private readonly mountPath: string) {
    this.mfind = memoizeFind<IAdCampaign[]>(this.mountPath);
    this.mget = memoizeGet<IAdCampaign>(this.mountPath);
  }

  async find(queryParams?: { categoryId?: string } & { [key: string]: any }): Promise<IAdCampaign[]> {
    return await this.mfind(queryParams);
  }

  async getActive(queryParams?: { audience?: string; region?: string; category?: string; storeType?: string; storeId?: string; adminOnly?: boolean }): Promise<IAdCampaign[]> {
    try {
      const resp = await apiWithAuth.get(`${this.mountPath}/active`, { params: queryParams });
      return (resp?.data ?? resp) as IAdCampaign[];
    } catch (err) {
      console.error("AdCampaignService.getActive error:", err);
      return [];
    }
  }

  async add(properties: { [key: string]: any }): Promise<IAdCampaign> {
    this.clearCache();
    return await apiWithAuth.post(this.mountPath, properties) as IAdCampaign;
  }

  async get(entityId: string): Promise<IAdCampaign | undefined> {
    return await this.mget(entityId);
  }

  async delete(entityId: string): Promise<IAdCampaign> {
    this.clearCache();
    return await apiWithAuth.delete(`${this.mountPath}/${entityId}`);
  }

  async modify(entityId: string, properties: { [key: string]: any }): Promise<IAdCampaign> {
    this.clearCache();
    return await apiWithAuth.patch(`${this.mountPath}/${entityId}`, properties) as IAdCampaign;
  }

  private clearCache() {
    const c1 = this.mfind.cache;
    c1 && typeof c1.clear === "function" && c1.clear();

    const c2 = this.mget.cache;
    c2 && typeof c2.clear === "function" && c2.clear();
  }

}

