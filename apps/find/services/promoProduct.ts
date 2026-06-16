import type { IPromoDealCard } from '@adipeli/shared-types/src/dealsHubPromo';
import type { IPromoProduct, IPromoProductProgress } from '@adipeli/shared-types/src/promoProduct';
import { apiWithAuth } from './utils';

export class PromoProductService {
  constructor(private readonly mountPath: string = '/promo-products') {}

  async getTopDeals(params: {
    lat?: number;
    lng?: number;
    radius?: number;
    limit?: number;
  } = {}): Promise<IPromoDealCard[]> {
    const q: string[] = [];
    if (typeof params.lat === 'number') q.push(`lat=${params.lat}`);
    if (typeof params.lng === 'number') q.push(`lng=${params.lng}`);
    if (typeof params.radius === 'number') q.push(`radius=${params.radius}`);
    if (typeof params.limit === 'number') q.push(`limit=${params.limit}`);
    const qs = q.length ? `?${q.join('&')}` : '';
    return (await apiWithAuth.get(`${this.mountPath}/top-deals${qs}`)) as IPromoDealCard[];
  }

  async getById(id: string): Promise<{
    promo: IPromoProduct;
    product: any;
    claim: any;
    userClaimsUsed: number;
    userSpendCurrentClaim: number;
  }> {
    return apiWithAuth.get(`${this.mountPath}/${encodeURIComponent(id)}`);
  }

  async getByProductId(productId: string): Promise<IPromoProduct | null> {
    try {
      return (await apiWithAuth.get(
        `${this.mountPath}/by-product/${encodeURIComponent(productId)}`,
      )) as IPromoProduct;
    } catch (e: any) {
      // 404 is the "no active promo for this product" case — return null.
      if (e?.response?.status === 404) return null;
      throw e;
    }
  }

  async getMyProgress(promoId: string): Promise<{
    promoProductId: string;
    claimsUsed: number;
    maxClaims: number;
    currentSpend: number;
    spendThreshold: number;
    coinReward: number;
    totalEarned: number;
    cyclesRemaining: number;
    isComplete: boolean;
    totalProgressPercent: number;
    conditions: Array<{
      conditionIndex: number;
      kind: string;
      window: string;
      target: number;
      value: number;
      percent: number;
      description: string;
    }>;
  }> {
    return apiWithAuth.get(`${this.mountPath}/${encodeURIComponent(promoId)}/progress`);
  }
}

export const promoProductService = new PromoProductService();
