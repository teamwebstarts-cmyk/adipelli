import { apiWithAuth, apiWithoutAuth } from './utils';
import { memoizeFind, memoizeGet } from './cache';
import { IStore } from "@adipeli/shared-types/src/store";

export class Store {
    private readonly mfind!: ReturnType<typeof memoizeFind<IStore[]>>;
    private readonly mget!: ReturnType<typeof memoizeGet<IStore>>;

    constructor(private readonly mountPath: string = "/stores") {
        this.mfind = memoizeFind<IStore[]>(this.mountPath, { useAuth: true });
        this.mget = memoizeGet<IStore>(this.mountPath, { useAuth: true });
    }

    async find(queryParams?: { [key: string]: any }): Promise<IStore[]> {
        return await this.mfind(queryParams);
    }

    async add(properties: { [key: string]: any }): Promise<IStore> {
        this.clearCache();
        return await apiWithAuth.post(this.mountPath, properties) as IStore;
    }

    async get(entityId: string, lat?: number, lng?: number): Promise<IStore | undefined> {
        if (lat !== undefined && lng !== undefined) {
            try {
                const res = await apiWithAuth.get(`${this.mountPath}/${entityId}?lat=${lat}&lng=${lng}`);
                return res?.data ?? res;
            } catch (err) {
                console.warn("StoreService.get with location failed", err);
                throw err;
            }
        }
        return await this.mget(entityId);
    }

    async delete(entityId: string): Promise<IStore> {
        this.clearCache();
        return await apiWithAuth.delete(`${this.mountPath}/${entityId}`) as IStore;
    }

    async modify(entityId: string, properties: { [key: string]: any }): Promise<IStore> {
        this.clearCache();
        return await apiWithAuth.patch(`${this.mountPath}/${entityId}`, properties) as IStore;
    }

    /** Report gas station prices (US: Regular + Midgrade + Diesel, Cash + Credit). When 3+ users report same price it becomes the store price. */
    async reportGasStationPrice(storeId: string, prices: {
        price?: number;
        regularCash?: number;
        regularCredit?: number;
        midgradeCash?: number;
        midgradeCredit?: number;
        dieselCash?: number;
        dieselCredit?: number;
    }): Promise<{ effectiveGasStationPrice?: number; gasStationPrice?: number; effectiveGasStationPrices?: { regularCash?: number; regularCredit?: number; midgradeCash?: number; midgradeCredit?: number; dieselCash?: number; dieselCredit?: number } }> {
        this.clearCache();
        const res = await apiWithAuth.put(`${this.mountPath}/${storeId}/gas-price`, prices);
        return res?.data ?? res;
    }


    // services/storeService.ts
    async getNearestStores(opts: {
        lat: number;
        lng: number;
        radius?: number;
        limit?: number;
        mode?: "driving" | "walking" | "bicycling" | "transit";
    }): Promise<(IStore & { _distanceMeters?: number; _distanceText?: string; _durationSeconds?: number; _durationText?: string })[]> {
        try {
            const resp = await apiWithAuth.post(`${this.mountPath}/nearby-stores`, {
                lat: opts.lat,
                lng: opts.lng,
                radius: opts.radius ?? 5000,
                limit: opts.limit ?? 50,
                mode: opts.mode ?? "driving",
            });
            const candidate = resp?.data ?? resp;

            if (Array.isArray(candidate)) {
                return candidate;
            }

            console.warn("StoreService.getNearestStores: unexpected response:", resp);
            return [];
        } catch (err) {
            console.error("StoreService.getNearestStores error:", err);
            throw err;
        }
    }

    async getPopularStores(opts: {
        lat: number;
        lng: number;
        radius?: number;
        limit?: number;
    }): Promise<(IStore & { _distanceMeters?: number; _distanceText?: string; _durationSeconds?: number; _durationText?: string })[]> {
        try {
            const resp = await apiWithAuth.post(`${this.mountPath}/nearby-popular`, {
                lat: opts.lat,
                lng: opts.lng,
                radius: opts.radius ?? 15000,
                limit: opts.limit ?? 10,
            });
            const candidate = resp?.data ?? resp;

            if (Array.isArray(candidate)) {
                return candidate;
            }
            return [];
        } catch (err) {
            console.error("StoreService.getPopularStores error:", err);
            return [];
        }
    }

    private clearCache() {
        const c1 = this.mfind.cache;
        c1 && typeof c1.clear === "function" && c1.clear();

        const c2 = this.mget.cache;
        c2 && typeof c2.clear === "function" && c2.clear();
    }
}
