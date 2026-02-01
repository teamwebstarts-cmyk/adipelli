import { apiWithAuth } from "./utils";
import { type ICoupon } from "@adipeli/shared-types/src/coupon";
import { type ICouponRedemption } from "@adipeli/shared-types/src/couponRedemption";

class CouponService {
    private readonly mountPath: string;

    constructor(mountPath: string) {
        this.mountPath = mountPath;
    }

    // Customer endpoints
    async getAvailable(): Promise<ICoupon[]> {
        return apiWithAuth.get(`${this.mountPath}/available`);
    }

    async getMyCoupons(): Promise<ICouponRedemption[]> {
        return apiWithAuth.get(`${this.mountPath}/my-coupons`);
    }

    async scratch(couponId: string): Promise<ICouponRedemption> {
        return apiWithAuth.post(`${this.mountPath}/${couponId}/scratch`, {});
    }

    // Owner endpoints
    async getByUniqueCode(uniqueCode: string): Promise<any> {
        return apiWithAuth.get(`${this.mountPath}/scan?code=${uniqueCode}`);
    }

    async redeem(uniqueCode: string, data: { orderAmount: number }): Promise<ICouponRedemption> {
        return apiWithAuth.post(`${this.mountPath}/redeem`, { uniqueCode, ...data });
    }

    async getMyRedemptions(): Promise<any[]> {
        return apiWithAuth.get(`${this.mountPath}/my-redemptions`);
    }
}

export const couponService = new CouponService("/coupons");
