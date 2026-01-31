import { apiWithAuth } from "./utils";
import { type ICouponRedemption } from "@adipeli/shared-types/src/couponRedemption";

class CouponRedemptionService {
    private readonly mountPath: string;

    constructor(mountPath: string) {
        this.mountPath = mountPath;
    }

    async getRedemptionHistory(couponId: string): Promise<ICouponRedemption[]> {
        return apiWithAuth.get(`${this.mountPath}/${couponId}/redemptions`);
    }
}

export const couponRedemptionService = new CouponRedemptionService("/coupons");
