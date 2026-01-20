import { apiWithAuth } from "./utils";
import { memoizeFind, memoizeGet } from "./cache";
import { type ICoupon } from "@adipeli/shared-types/src/coupon";

class CouponService {
    private readonly mountPath: string;
    private readonly mfind: ReturnType<typeof memoizeFind<ICoupon[]>>;
    private readonly mget: ReturnType<typeof memoizeGet<ICoupon>>;

    constructor(mountPath: string) {
        this.mountPath = mountPath;
        this.mfind = memoizeFind<ICoupon[]>(this.mountPath);
        this.mget = memoizeGet<ICoupon>(this.mountPath);
        this.clearCache = this.clearCache.bind(this);
    }

    private clearCache() {
        const c1 = this.mfind.cache;
        c1 && typeof c1.clear === "function" && c1.clear();

        const c2 = this.mget.cache;
        c2 && typeof c2.clear === "function" && c2.clear();
    }

    async getAll(query: any = {}): Promise<ICoupon[]> {
        return this.mfind(query);
    }

    async getById(id: string): Promise<ICoupon | null> {
        return this.mget(id);
    }

    async getByCode(code: string): Promise<ICoupon> {
        this.clearCache();
        return apiWithAuth.get(`${this.mountPath}/code/${code}`);
    }

    async create(data: Partial<ICoupon>): Promise<ICoupon> {
        this.clearCache();
        return apiWithAuth.post(`${this.mountPath}`, data);
    }

    async update(id: string, data: Partial<ICoupon>): Promise<ICoupon> {
        this.clearCache();
        return apiWithAuth.put(`${this.mountPath}/${id}`, data);
    }

    async updateStatus(id: string, status: string): Promise<ICoupon> {
        this.clearCache();
        return apiWithAuth.put(`${this.mountPath}/${id}/status`, { status });
    }

    async delete(id: string): Promise<void> {
        this.clearCache();
        return apiWithAuth.delete(`${this.mountPath}/${id}`);
    }
}

export const couponService = new CouponService("/coupons");
