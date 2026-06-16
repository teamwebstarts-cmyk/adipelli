// packages/shared-types/src/promoProduct.ts
//
// Top-level types for the Promotional Products feature (Top Deals v2).
// A promo is a 1:1 decoration of an existing Product that awards coins to
// customers each time they hit the spend threshold on a qualifying receipt.
//
// v2 simplification:
//   - cooldownWindow has been REMOVED from the promo payload. The match
//     engine grants up to `maxClaims` per user per promo, no windows.
//   - IPromoCondition has been REMOVED. The `notes` field is the single
//     free-text source of truth shown to the user. The `includes` and
//     `excludes` arrays are still kept because they are surface-level
//     (admin-curated bullet chips), not part of the matching engine.
//
// v3 simplification:
//   - `title` has been REMOVED entirely (no longer optional either).
//     The customer-facing title on the product detail screen is derived
//     from `<product name> · <category>`.
//   - `description` has been REMOVED entirely. The detail screen no
//     longer shows a description block for promos.

export const PROMO_STATUSES = ["draft", "active", "paused", "ended"] as const;
export type PromoStatus = (typeof PROMO_STATUSES)[number];

export const PROMO_PROGRESS_STATUSES = ["not_started", "in_progress", "completed"] as const;
export type PromoProgressStatus = (typeof PROMO_PROGRESS_STATUSES)[number];

export type IPromoProduct<TId = string> = {
  _id: TId;
  productId: TId;
  heroImage?: string;
  images: string[];
  coinReward: number;
  maxClaims: number;
  spendThreshold: number;
  /**
   * Free-text conditions shown on the product detail. The Finder app
   * renders one numbered bullet per array entry. Optional.
   */
  notes?: string[];
  includes: string[];
  excludes: string[];
  /** Admin-curated name synonyms for fuzzy receipt matching. */
  aliasMap: string[];
  status: PromoStatus;
  startsAt?: Date | string;
  endsAt?: Date | string;
  createdBy: TId;
  createdAt?: Date | string;
  updatedAt?: Date | string;
};

export type IPromoProductProgress<TId = string> = {
  _id: TId;
  userId: TId;
  promoProductId: TId;
  /** v2: always 0. Kept for back-compat with v1 documents. */
  conditionIndex: number;
  /** v2: always "lifetime". Kept for back-compat with v1 documents. */
  window?: string;
  /** v2: per-receipt id, e.g. "lifetime:<purchaseId>". */
  windowKey: string;
  progressValue: number;
  progressTarget: number;
  progressPercent: number;
  status: PromoProgressStatus;
  completedAt?: Date | string;
  /**
   * Source purchase that produced this progress row. Used to dedupe so the
   * receipt-scan hook can be re-run without double-crediting.
   */
  purchaseId?: string;
  /**
   * Amount of `claim.currentSpend` this receipt contributed on the
   * last application. Used by the replay path to re-derive the in-
   * progress cycle's spend without double-crediting a claim.
   * Optional; missing on legacy rows.
   */
  appliedToClaimAt?: Date | string;
  claimNumber?: number;
  createdAt?: Date | string;
  updatedAt?: Date | string;
};

export type IPromoProductClaim<TId = string> = {
  _id: TId;
  userId: TId;
  promoProductId: TId;
  claimsUsed: number;
  /** Spend accumulated toward the *next* claim. Resets to 0 after each claim. */
  currentSpend: number;
  lastEarnedAt?: Date | string;
  lastClaimedAt?: Date | string;
  coinBalanceAfterLastClaim: number;
  createdAt?: Date | string;
  updatedAt?: Date | string;
};
