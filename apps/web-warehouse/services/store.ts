import { apiWithAuth } from "./utils";
import type { IStore } from "@adipeli/shared-types/src/store";

export class StoreService {
    constructor(private readonly mountPath: string = "/stores") { }

    async getStores(filters: { name?: string; search?: string; category?: string } = {}): Promise<IStore[]> {
        const params: any = {};
        if (filters.name) params.name = filters.name;
        if (filters.search) params.search = filters.search;
        if (filters.category) params.category = filters.category;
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
