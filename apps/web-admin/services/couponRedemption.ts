import { apiWithAuth } from "./utils";
import { type ICouponRedemption } from "@adipeli/shared-types/src/couponRedemption";

class CouponRedemptionService {
    private readonly mountPath: string;

    constructor(mountPath: string) {
        this.mountPath = mountPath;
    }

    async getRedemptionHistory(couponId: string): Promise<ICouponRedemption[]> {
        return apiWithAuth.get(`/coupons/${couponId}/redemptions`);
    }
}

export const couponRedemptionService = new CouponRedemptionService("/coupons");
