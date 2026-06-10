import { apiWithAuth } from './utils';

export interface IFavorite {
    isFavorite: boolean;
}

export class FavoriteService {
    constructor(private readonly mountPath: string) { }

    async toggle(stationId: string): Promise<{ status: "added" | "removed", stationId: string }> {
        return await apiWithAuth.post(`${this.mountPath}/toggle`, { stationId });
    }

    async check(stationId: string): Promise<IFavorite> {
        // This endpoint might be called by guest, handle 401 gracefully if needed
        // But since our utils throw on 401, we might need a catch block in the UI
        return await apiWithAuth.get(`${this.mountPath}/check/${stationId}`);
    }

    async list(lat?: number, lng?: number): Promise<any[]> {
        const params: any = {};
        if (lat !== undefined) params.lat = lat;
        if (lng !== undefined) params.lng = lng;
        return await apiWithAuth.get(`${this.mountPath}/`, { params });
    }

    async toggleProduct(productId: string): Promise<{ status: "added" | "removed"; productId: string }> {
        return await apiWithAuth.post(`${this.mountPath}/products/toggle`, { productId });
    }

    async checkProduct(productId: string): Promise<IFavorite> {
        return await apiWithAuth.get(`${this.mountPath}/products/check/${productId}`);
    }

    async listProducts(): Promise<any[]> {
        return await apiWithAuth.get(`${this.mountPath}/products`);
    }
}
