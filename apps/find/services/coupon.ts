import { apiWithAuth } from "./utils";
import { type ICoupon } from "@adipeli/shared-types/src/coupon";
import { type ICouponRedemption } from "@adipeli/shared-types/src/couponRedemption";

class CouponService {
    private readonly mountPath: string;

    constructor(mountPath: string) {
        this.mountPath = mountPath;
    }

    // Customer endpoints (Find app)
    async getAvailable(): Promise<ICoupon[]> {
        // ponytail: errors propagate to apiConfig global handler (SVC-L4)
        return apiWithAuth.get(`${this.mountPath}/available`);
    }

    async getMyCoupons(): Promise<ICouponRedemption[]> {
        return apiWithAuth.get(`${this.mountPath}/my-coupons`);
    }

    async scratch(couponId: string): Promise<ICouponRedemption> {
        return apiWithAuth.post(`${this.mountPath}/${couponId}/scratch`, {});
    }
}

export const couponService = new CouponService("/coupons");
