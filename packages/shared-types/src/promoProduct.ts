// packages/shared-types/src/promoProduct.ts
//
// Top-level types for the Promotional Products feature (Top Deals v2).
// A promo is a 1:1 decoration of an existing Product that awards coins to
// customers each time they hit the spend threshold on a qualifying receipt.

export const PROMO_STATUSES = ["draft", "active", "paused", "ended"] as const;
export type PromoStatus = (typeof PROMO_STATUSES)[number];

export const PROMO_COOLDOWNS = [
  "none",
  "daily_utc",
  "weekly_utc",
  "monthly_utc",
  "lifetime",
] as const;
export type PromoCooldown = (typeof PROMO_COOLDOWNS)[number];

export const PROMO_CONDITION_KINDS = [
  "spend_amount_total",
  "spend_amount_at_store",
  "receipt_count_total",
  "receipt_count_at_store",
  "buy_specific_product",
  "buy_from_category",
  "make_visits",
  "streak_days",
] as const;
export type PromoConditionKind = (typeof PROMO_CONDITION_KINDS)[number];

export const PROMO_PROGRESS_STATUSES = ["not_started", "in_progress", "completed"] as const;
export type PromoProgressStatus = (typeof PROMO_PROGRESS_STATUSES)[number];

export type IPromoCondition = {
  /** Stable subdocument id assigned by Mongoose (string when sent over the wire). */
  _id?: string;
  kind: PromoConditionKind;
  target: number;
  /** Window controls the lifetime of this condition's progress rollup. "none" is not a valid window. */
  window: Exclude<PromoCooldown, "none">;
  /** Set when kind is *_at_store or make_visits. */
  storeId?: string;
  /** Set when kind is buy_from_category. */
  categoryName?: string;
  /** Set when kind is buy_specific_product. */
  productId?: string;
  description: string;
};

export type IPromoProduct<TId = string> = {
  _id: TId;
  productId: TId;
  title: string;
  description?: string;
  heroImage?: string;
  images: string[];
  coinReward: number;
  maxClaims: number;
  spendThreshold: number;
  currency: string;
  cooldownWindow: PromoCooldown;
  conditions: IPromoCondition[];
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
  conditionIndex: number;
  window: Exclude<PromoCooldown, "none">;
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
  /** When the cooldown unlocks. Undefined for lifetime cooldowns. */
  cooldownUnlocksAt?: Date | string;
  coinBalanceAfterLastClaim: number;
  createdAt?: Date | string;
  updatedAt?: Date | string;
};

/**
 * Pre-built condition templates that the admin ConditionsBuilder
 * (apps/web-admin/components/promo/ConditionsBuilder.tsx) offers as
 * one-click inserts. Each template fully pre-fills a condition row
 * (kind/target/window/description). Admins can still override every
 * field after insertion.
 *
 * Keep this list in sync with the kind/window enums above — bad
 * templates will be rejected at the service validator.
 */
export interface IPromoConditionTemplate {
  /** Stable id used as the React key and for any future analytics. */
  id: string;
  /** Human-readable label shown in the "Templates" dropdown. */
  label: string;
  /** Optional one-line tooltip text. */
  description?: string;
  /** The fully-formed condition body. The admin UI appends this verbatim. */
  condition: Omit<IPromoCondition, "_id">;
}

export const PROMO_CONDITION_TEMPLATES: readonly IPromoConditionTemplate[] = [
  {
    id: "spend_50_30d",
    label: "Spend $50 total in 30 days",
    description: "User must accumulate $50 of qualifying spend on the product within 30 days.",
    condition: {
      kind: "spend_amount_total",
      target: 50,
      window: "monthly_utc",
      description: "Spend $50 in the last 30 days",
    },
  },
  {
    id: "buy_3_in_7d",
    label: "Buy 3 in 7 days",
    description: "User must purchase the product 3 times within 7 days.",
    condition: {
      kind: "receipt_count_total",
      target: 3,
      window: "weekly_utc",
      description: "Buy 3 in 7 days",
    },
  },
  {
    id: "visit_5",
    label: "Visit 5 times",
    description: "User must check in at the store 5 times.",
    condition: {
      kind: "make_visits",
      target: 5,
      window: "lifetime",
      description: "Visit 5 times",
    },
  },
  {
    id: "receipt_from_store",
    label: "Receipt from any store",
    description: "User must scan a receipt from any store carrying this product.",
    condition: {
      kind: "receipt_count_at_store",
      target: 1,
      window: "lifetime",
      description: "Receipt from store",
    },
  },
  {
    id: "spend_25_7d",
    label: "Spend $25 in 7 days",
    description: "User must spend $25 on the product in 7 days.",
    condition: {
      kind: "spend_amount_total",
      target: 25,
      window: "weekly_utc",
      description: "Spend $25 in 7 days",
    },
  },
  {
    id: "streak_5_days",
    label: "5-day streak",
    description: "User must scan a qualifying receipt 5 days in a row.",
    condition: {
      kind: "streak_days",
      target: 5,
      window: "lifetime",
      description: "5-day streak",
    },
  },
  {
    id: "buy_specific",
    label: "Buy this specific product",
    description: "User must purchase this exact product.",
    condition: {
      kind: "buy_specific_product",
      target: 1,
      window: "lifetime",
      description: "Buy this product",
    },
  },
  {
    id: "buy_from_category",
    label: "Buy any product in category",
    description: "User must purchase any product in the linked product's category.",
    condition: {
      kind: "buy_from_category",
      target: 1,
      window: "lifetime",
      description: "Buy from category",
    },
  },
] as const;
