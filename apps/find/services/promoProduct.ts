import type { IPromoDealCard } from '@adipeli/shared-types/src/dealsHubPromo';
import type { IPromoProduct, IPromoProductProgress } from '@adipeli/shared-types/src/promoProduct';
import { apiWithAuth } from './utils';

/**
 * True when the promo record represents something the user can
 * currently earn coins from. Centralised so every consumer in the
 * app (cards, detail screen, hooks) can share one rule. The check
 * requires:
 *   - `status === "active"` (no draft / paused / ended)
 *   - current time is between `startsAt` and `endsAt` when those
 *     fields are set
 */
export function isActivePromo(promo: IPromoProduct | null | undefined): boolean {
  if (!promo) return false;
  if (promo.status !== 'active') return false;
  const now = Date.now();
  if (promo.startsAt) {
    const t = new Date(promo.startsAt).getTime();
    if (!Number.isFinite(t) || now < t) return false;
  }
  if (promo.endsAt) {
    const t = new Date(promo.endsAt).getTime();
    if (!Number.isFinite(t) || now > t) return false;
  }
  return true;
}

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
      const promo = (await apiWithAuth.get(
        `${this.mountPath}/by-product/${encodeURIComponent(productId)}`,
      )) as IPromoProduct;
      // Defensive: even if the server ever returns a non-active promo
      // (draft / paused / ended) we treat it as "no promo" so the
      // client never shows coin UI for a promo the user can't earn
      // from. The server filter is the primary guard, this is a
      // belt-and-braces check.
      if (!isActivePromo(promo)) return null;
      return promo;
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
