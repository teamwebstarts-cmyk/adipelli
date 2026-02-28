import { apiWithAuth } from "./utils";
import { memoizeFind, memoizeGet } from "./cache";
import { type IProduct } from "@adipeli/shared-types/src/product";

class ProductService {
    private readonly mountPath: string;
    private readonly mfind: ReturnType<typeof memoizeFind<IProduct[]>>;
    private readonly mget: ReturnType<typeof memoizeGet<IProduct>>;

    constructor(mountPath: string) {
        this.mountPath = mountPath;
        this.mfind = memoizeFind<IProduct[]>(this.mountPath);
        this.mget = memoizeGet<IProduct>(this.mountPath);
        this.resetCache = this.resetCache.bind(this);
    }

    public resetCache() {
        const c1 = this.mfind.cache;
        c1 && typeof c1.clear === "function" && c1.clear();

        const c2 = this.mget.cache;
        c2 && typeof c2.clear === "function" && c2.clear();
    }

    async find(query: any = {}): Promise<IProduct[]> {
        return this.mfind(query);
    }

    async count(query: any = {}): Promise<{ count: number }> {
        return apiWithAuth.get(`${this.mountPath}/count`, { params: query }) as Promise<{ count: number }>;
    }

    async get(id: string): Promise<IProduct | null> {
        return this.mget(id);
    }

    async create(data: Partial<IProduct>): Promise<IProduct> {
        this.resetCache();
        return apiWithAuth.post(this.mountPath, data);
    }

    async bulkCreate(data: any[]): Promise<{ count: number, message: string }> {
        this.resetCache();
        return apiWithAuth.post(`${this.mountPath}/bulk`, data);
    }

    async update(id: string, data: Partial<IProduct>): Promise<IProduct> {
        this.resetCache();
        return apiWithAuth.put(`${this.mountPath}/${id}`, data);
    }

    async remove(id: string): Promise<IProduct> {
        this.resetCache();
        return apiWithAuth.delete(`${this.mountPath}/${id}`);
    }

    async bulkUpdateStatus(ids: string[], status: 'active' | 'inactive'): Promise<any> {
        this.resetCache();
        return apiWithAuth.patch(`${this.mountPath}/bulk/status`, { ids, status });
    }

    async verify(id: string): Promise<IProduct> {
        this.resetCache();
        return apiWithAuth.put(`${this.mountPath}/${id}/verify`, {});
    }

    async findPending(query?: { search?: string }): Promise<IProduct[]> {
        return apiWithAuth.get(`${this.mountPath}/pending`, { params: query }) as Promise<IProduct[]>;
    }
}

export const productService = new ProductService("/products");

