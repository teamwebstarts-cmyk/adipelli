// packages/shared-types/src/dealsHubPromo.ts
//
// `IPromoDealCard` is the wire shape returned by the promo top-deals endpoint
// (`GET /api/v1/promo-products/top-deals`). It extends `IDealCard` so the
// existing `ProductCard` carousel can keep consuming a deal-shaped object
// while a few extra fields (coin math, progress, conditions) ride along.

import type { IDealCard } from "./dealsHub";
import type { IPromoCondition } from "./promoProduct";

export type IPromoDealCard<_Id = string> = IDealCard<_Id> & {
  kind: "promo";
  isPromo: true;
  promoProductId: string;
  coinReward: number;
  maxClaims: number;
  spendThreshold: number;
  remainingClaims: number;
  userClaimsUsed: number;
  /** Spend toward the user's *current* (in-progress) claim. Resets on claim. */
  userSpendCurrentClaim: number;
  /** 0..100 toward the user's next claim. */
  totalProgressPercent: number;
  conditions: IPromoCondition[];
  endsAt?: string;
  aliasMap: string[];
};
