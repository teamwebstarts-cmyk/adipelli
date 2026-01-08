import { apiWithAuth } from "./utils";

export interface IProductDemand {
    name: string;
    category: string;
    cartQty: number;
    orderQty: number;
    totalDemand: number;
    storeCount: number;
}

export interface IDemandAnalytics {
    topRequestedItems: IProductDemand[];
    categoryBreakdown: { name: string; value: number }[];
    storeBreakdown: { storeName: string; totalDemand: number }[];
    totalStores: number;
    totalCartDemand: number;
    totalOrderDemand: number;
}

export class DemandService {
    constructor(private readonly mountPath: string = "/demand") { }

    async getAnalytics(pincode?: string, storeId?: string): Promise<IDemandAnalytics> {
        const queryParts: string[] = [];
        if (pincode) queryParts.push(`pincode=${encodeURIComponent(pincode)}`);
        if (storeId) queryParts.push(`storeId=${encodeURIComponent(storeId)}`);
        const queryString = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';

        return await apiWithAuth.get(`${this.mountPath}/analytics${queryString}`);
    }

    async getAllItems(pincode?: string, storeId?: string): Promise<{ items: IProductDemand[] }> {
        const queryParts: string[] = [];
        if (pincode) queryParts.push(`pincode=${encodeURIComponent(pincode)}`);
        if (storeId) queryParts.push(`storeId=${encodeURIComponent(storeId)}`);
        const queryString = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';

        return await apiWithAuth.get(`${this.mountPath}/items${queryString}`);
    }
}

export const demandService = new DemandService();
