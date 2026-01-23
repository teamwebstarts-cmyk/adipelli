import { apiWithAuth } from "./utils";
import type { IStore } from "@adipeli/shared-types/src/store";

export class StoreService {
    constructor(private readonly mountPath: string = "/stores") { }

    async getStores(filters: { name?: string; pincode?: string } = {}): Promise<IStore[]> {
        const params: any = {};
        if (filters.name) params.name = filters.name;
        // Pincode filter isn't directly supported by find endpoint in store controller, 
        // but let's assume valid filters for now or extended later.

        return await apiWithAuth.get(`${this.mountPath}`, { params });
    }

    async getStore(id: string): Promise<IStore> {
        return await apiWithAuth.get(`${this.mountPath}/${id}`);
    }

    async getStoreLocations(): Promise<{ locations: { pincode: string; city: string }[] }> {
        return await apiWithAuth.get(`${this.mountPath}/locations`);
    }

    async getStoreCategories(): Promise<{ categories: string[] }> {
        return await apiWithAuth.get(`${this.mountPath}/categories`);
    }
}

export const storeService = new StoreService();
