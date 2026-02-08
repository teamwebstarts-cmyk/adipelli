import { apiWithAuth } from "./utils";
import { memoizeFind, memoizeGet } from "./cache";
import { type IStore, StoreStatus } from "@adipeli/shared-types/src/store";
import { type IDeletedStorePopulated } from "@adipeli/shared-types/src/deletedStore";

class StoreService {
    private readonly mountPath: string;
    private readonly mfind: ReturnType<typeof memoizeFind<IStore[]>>;
    private readonly mget: ReturnType<typeof memoizeGet<IStore>>;

    constructor(mountPath: string) {
        this.mountPath = mountPath;
        this.mfind = memoizeFind<IStore[]>(this.mountPath);
        this.mget = memoizeGet<IStore>(this.mountPath);
        this.clearCache = this.clearCache.bind(this);
    }

    /**
     * Clear the cache manually if needed
     */
    private clearCache() {
        const c1 = this.mfind.cache;
        c1 && typeof c1.clear === "function" && c1.clear();

        const c2 = this.mget.cache;
        c2 && typeof c2.clear === "function" && c2.clear();
    }

    /**
     * Find stores with query
     */
    async find(query: any = {}): Promise<IStore[]> {
        return this.mfind(query);
    }

    /**
     * Get store by ID
     */
    async get(id: string): Promise<IStore | null> {
        return this.mget(id);
    }

    /**
     * Create a new store
     */
    async create(data: Partial<IStore>): Promise<IStore> {
        this.clearCache();
        return apiWithAuth.post(this.mountPath, data);
    }

    /**
     * Update a store
     */
    async update(id: string, data: Partial<IStore>): Promise<IStore> {
        this.clearCache();
        return apiWithAuth.put(`${this.mountPath}/${id}`, data);
    }

    /**
     * Delete a store
     */
    async remove(id: string): Promise<IStore> {
        this.clearCache();
        return apiWithAuth.delete(`${this.mountPath}/${id}`);
    }

    /**
     * Update store status
     */
    async updateStatus(id: string, status: StoreStatus, verified?: boolean): Promise<IStore> {
        this.clearCache();
        return apiWithAuth.put(`${this.mountPath}/${id}/status`, { status, verified });
    }

    /**
     * Update verification status
     */
    async updateVerification(id: string, verified: boolean): Promise<IStore> {
        this.clearCache();
        return apiWithAuth.put(`${this.mountPath}/${id}/verification`, { verified });
    }

    /**
     * Get deleted stores history
     */
    async getDeletedStores(query: {
        storeName?: string;
        ownerId?: string;
        startDate?: string;
        endDate?: string;
        limit?: number;
        skip?: number;
    } = {}): Promise<{
        deletedStores: IDeletedStorePopulated[];
        total: number;
        limit: number;
        skip: number;
    }> {
        const params = new URLSearchParams();
        if (query.storeName) params.append('storeName', query.storeName);
        if (query.ownerId) params.append('ownerId', query.ownerId);
        if (query.startDate) params.append('startDate', query.startDate);
        if (query.endDate) params.append('endDate', query.endDate);
        if (query.limit) params.append('limit', query.limit.toString());
        if (query.skip) params.append('skip', query.skip.toString());

        return apiWithAuth.get(`${this.mountPath}/deleted?${params.toString()}`);
    }

    /**
     * Get store categories
     */
    async getStoreCategories(): Promise<{ categories: string[] }> {
        return apiWithAuth.get(`${this.mountPath}/categories`);
    }
}

export const storeService = new StoreService("/stores");
