import { apiWithAuth } from './utils';
import { memoizeFind, memoizeGet } from './cache';
import { IStore, StoreStatus } from "@adipeli/shared-types/src/store";

export class Store {
  private readonly mfind!: ReturnType<typeof memoizeFind<IStore[]>>;
  private readonly mget!: ReturnType<typeof memoizeGet<IStore>>;

  constructor(private readonly mountPath: string) {
    this.mfind = memoizeFind<IStore[]>(this.mountPath);
    this.mget = memoizeGet<IStore>(this.mountPath);
  }

  async find(queryParams?: { ownerId?: string; name?: string; category?: string; verified?: boolean; status?: StoreStatus } & { [key: string]: any }): Promise<IStore[]> {
    return await this.mfind(queryParams);
  }

  async add(properties: { ownerId?: string; name: string; category?: string; categories?: string[]; description?: string; openingHours?: Array<{ day: string; isClosed?: boolean; is24hr?: boolean; open?: string; close?: string }>; location?: { address?: string; zip?: string; geo?: { type?: string; coordinates?: number[] } }; photos?: string[]; gstDocument?: string; metadata?: { [key: string]: any }; gasStationPrice?: number; gasStationPriceUnit?: "LTR" | "GALLON"; gasStationPriceRegularCash?: number; gasStationPriceRegularCredit?: number; gasStationPriceMidgradeCash?: number; gasStationPriceMidgradeCredit?: number; gasStationPriceDieselCash?: number; gasStationPriceDieselCredit?: number }): Promise<IStore> {
    this.clearCache();
    return await apiWithAuth.post(this.mountPath, properties) as IStore;
  }

  async get(entityId: string): Promise<IStore | undefined> {
    return await this.mget(entityId);
  }

  async update(entityId: string, properties: { name?: string; category?: string; categories?: string[]; description?: string; openingHours?: Array<{ day: string; isClosed?: boolean; is24hr?: boolean; open?: string; close?: string }>; location?: { address?: string; zip?: string; geo?: { type?: string; coordinates?: number[] } }; photos?: string[]; gstDocument?: string; metadata?: { [key: string]: any }; gasStationPrice?: number; gasStationPriceUnit?: "LTR" | "GALLON"; gasStationPriceRegularCash?: number; gasStationPriceRegularCredit?: number; gasStationPriceMidgradeCash?: number; gasStationPriceMidgradeCredit?: number; gasStationPriceDieselCash?: number; gasStationPriceDieselCredit?: number }): Promise<IStore> {
    this.clearCache();
    return await apiWithAuth.put(`${this.mountPath}/${entityId}`, properties) as IStore;
  }

  async updateStatus(entityId: string, status: StoreStatus): Promise<IStore> {
    this.clearCache();
    return await apiWithAuth.put(`${this.mountPath}/${entityId}/status`, { status }) as IStore;
  }

  async updateVerification(entityId: string, verified: boolean): Promise<IStore> {
    this.clearCache();
    return await apiWithAuth.put(`${this.mountPath}/${entityId}/verification`, { verified }) as IStore;
  }

  async delete(entityId: string): Promise<IStore> {
    this.clearCache();
    return await apiWithAuth.delete(`${this.mountPath}/${entityId}`) as IStore;
  }

  async addStoreManager(storeId: string, managerData: { name: string; email: string; password: string }): Promise<{ storeManager: any; store: IStore }> {
    this.clearCache();
    return await apiWithAuth.post(`${this.mountPath}/${storeId}/store-managers`, managerData) as { storeManager: any; store: IStore };
  }

  async removeStoreManager(storeId: string, managerId: string): Promise<IStore> {
    this.clearCache();
    return await apiWithAuth.delete(`${this.mountPath}/${storeId}/store-managers/${managerId}`) as IStore;
  }

  /**
   * Clear store cache - use when refreshing to get latest data (e.g. after admin approval)
   */
  invalidateCache() {
    this.clearCache();
  }

  private clearCache() {
    const c1 = this.mfind.cache;
    c1 && typeof c1.clear === "function" && c1.clear();

    const c2 = this.mget.cache;
    c2 && typeof c2.clear === "function" && c2.clear();
  }
}

