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

    async getAnalytics(pincode?: string): Promise<IDemandAnalytics> {
        return await apiWithAuth.get(`${this.mountPath}/analytics`, { params: { pincode } });
    }

    async getAllItems(pincode?: string): Promise<{ items: IProductDemand[] }> {
        return await apiWithAuth.get(`${this.mountPath}/items`, { params: { pincode } });
    }
}

export const demandService = new DemandService();
