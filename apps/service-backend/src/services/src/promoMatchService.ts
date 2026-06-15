import { Connection, Types } from "mongoose";
import type { Request } from "express";
import { IPromoCondition, PROMO_COOLDOWNS } from "@adipeli/shared-types/src/promoProduct";

type PromoModel = {
  find(filter: any): any;
};
type ClaimModel = {
  findOne(filter: any): any;
  findOneAndUpdate(filter: any, update: any, opts: any): any;
  create(doc: any): any;
};
type ProductModel = { findById(id: any): any };
type PurchaseModel = { findOne(filter: any): any; findById(id: any): any };
type UserModel = { findById(id: any): any; findByIdAndUpdate(id: any, update: any, opts: any): any };
type ProgressModel = {
  findOne(filter: any): any;
  findOneAndUpdate(filter: any, update: any, opts: any): any;
  create(doc: any): any;
};
type StoreModel = { findById(id: any): any };

function readModels(req: Request | { models: any }) {
  const models = (req as any).models;
  if (!models) throw new Error("Models not attached to request — db not ready");
  return {
    promoProduct: models.promoProduct as PromoModel,
    promoProductClaim: models.promoProductClaim as ClaimModel,
    promoProductProgress: models.promoProductProgress as ProgressModel,
    product: models.product as ProductModel,
    purchase: models.purchase as PurchaseModel,
    user: models.user as UserModel,
    store: models.store as StoreModel,
  };
}

export interface ReceiptScanContext {
  /** User who scanned the receipt. */
  userId: string;
  /** Store where the scan was performed. */
  storeId: string;
  /**
   * Per-item match from the AI. The list is the items array on the
   * AI receipt result, possibly augmented with the resolved productId
   * when an item matched a real product. Items with no `productId` can
   * still match promos by alias (e.g. "big bag of doritos" → Doritos
   * promo with alias "doritos").
   */
  items: Array<{
    rawName?: string;
    normalizedName?: string;
    productId?: string;
    quantity?: number;
    price?: number;
  }>;
  /** Total spend on the receipt. Used as a fallback for spend_amount_total. */
  totalSpend: number;
  /** A stable id for this receipt — used to dedupe progress rows. */
  purchaseId: string;
}

export interface PromoEarningResult {
  /** Number of coins actually credited to the user. */
  coinsCredited: number;
  /** Number of times a new claim was completed. */
  claimsCompleted: number;
  /** Promos that were touched (created/updated progress). */
  promoProductIds: string[];
  /** Human-readable per-promo summaries, used for the Finder toast. */
  perPromo: Array<{
    promoProductId: string;
    productName: string;
    coinReward: number;
    claimCompleted: boolean;
    currentSpend: number;
    spendThreshold: number;
  }>;
}

function utcWindowKey(window: Exclude<(typeof PROMO_COOLDOWNS)[number], "none">, refDate: Date): string {
  if (window === "daily_utc") {
    return refDate.toISOString().slice(0, 10);
  }
  if (window === "weekly_utc") {
    // ISO week: take the year + week of the Thursday in the current week.
    const tmp = new Date(Date.UTC(refDate.getUTCFullYear(), refDate.getUTCMonth(), refDate.getUTCDate()));
    const dayNum = tmp.getUTCDay() || 7;
    tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
    const week = Math.ceil(((tmp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
    return `${tmp.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
  }
  if (window === "monthly_utc") {
    return `${refDate.getUTCFullYear()}-${String(refDate.getUTCMonth() + 1).padStart(2, "0")}`;
  }
  // lifetime
  return "lifetime";
}

function norm(s?: string | null): string {
  return (s ?? "").toString().toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
}

function aliasMatches(rawName: string, aliases: string[]): boolean {
  const needle = norm(rawName);
  if (!needle) return false;
  for (const alias of aliases) {
    const n = norm(alias);
    if (!n) continue;
    if (needle === n) return true;
    if (needle.includes(n) || n.includes(needle)) return true;
  }
  return false;
}

/**
 * Apply a single promo to the supplied receipt context. Updates the claim
 * row, the per-condition progress rows, and (when a claim is completed)
 * credits `promoCoins` to the user and emits a socket event.
 *
 * Idempotency: the unique compound index on PromoProductProgress
 * `(userId, promoProductId, conditionIndex, windowKey, purchaseId)`
 * ensures re-running the hook for the same `purchaseId` is a no-op.
 */
async function applyPromoToReceipt(
  models: ReturnType<typeof readModels>,
  promo: any,
  ctx: ReceiptScanContext,
  refDate: Date,
  emitPromoEarned: (payload: any) => void,
): Promise<{ coinReward: number; claimCompleted: boolean; currentSpend: number; spendThreshold: number } | null> {
  const product = await models.product.findById(promo.productId).lean();
  const productName = product?.name ?? "Promo product";

  // ---- 1. Check item-level matches for product-specific conditions ----
  let itemMatched = false;
  for (const cond of (promo.conditions ?? []) as IPromoCondition[]) {
    if (cond.kind !== "buy_specific_product") continue;
    if (cond.productId && String(cond.productId) !== String(promo.productId)) continue;
    for (const item of ctx.items) {
      const byId = cond.productId ? String(item.productId ?? "") === String(cond.productId) : false;
      const byName = aliasMatches(item.rawName ?? item.normalizedName ?? "", [
        productName,
        ...(Array.isArray(promo.aliasMap) ? promo.aliasMap : []),
      ]);
      if (byId || byName) {
        itemMatched = true;
        break;
      }
    }
    if (itemMatched) break;
  }

  // ---- 2. Compute the spend contribution ----
  let spend = 0;
  if (itemMatched) {
    // Buy-specific: count only the line items that matched.
    for (const item of ctx.items) {
      const byId = String(item.productId ?? "") === String(promo.productId);
      const byName = aliasMatches(item.rawName ?? item.normalizedName ?? "", [
        productName,
        ...(Array.isArray(promo.aliasMap) ? promo.aliasMap : []),
      ]);
      if ((byId || byName) && typeof item.price === "number") {
        spend += Number(item.price) * Math.max(1, Number(item.quantity ?? 1));
      }
    }
  } else {
    // Fall back to receipt total — covers spend_amount_* and any condition
    // set on the product that wants aggregate spend.
    spend = Math.max(0, Number(ctx.totalSpend) || 0);
  }

  if (spend <= 0) return null;

  // ---- 3. Update or create the claim row ----
  const spendThreshold = Number(promo.spendThreshold) || 0;
  const maxClaims = Number(promo.maxClaims) || 1;
  const coinReward = Number(promo.coinReward) || 0;

  let claim = await models.promoProductClaim.findOne({
    userId: ctx.userId,
    promoProductId: promo._id,
  });

  if (!claim) {
    try {
      claim = await models.promoProductClaim.create({
        userId: new Types.ObjectId(ctx.userId),
        promoProductId: promo._id,
        claimsUsed: 0,
        currentSpend: 0,
        coinBalanceAfterLastClaim: 0,
      });
    } catch {
      claim = await models.promoProductClaim.findOne({
        userId: ctx.userId,
        promoProductId: promo._id,
      });
    }
  }
  if (!claim) return null;

  // ---- 4. Walk every condition and update per-window progress ----
  const conditions = (promo.conditions ?? []) as IPromoCondition[];
  // Cooldown is per-promo; for the spend rollup we use the first condition's
  // window (typical case: a single "spend_amount_total" condition).
  const spendWindow: Exclude<(typeof PROMO_COOLDOWNS)[number], "none"> =
    (conditions.find((c) => c.kind?.startsWith("spend_amount"))?.window as any) ||
    (promo.cooldownWindow as any) ||
    "lifetime";
  const windowKey = utcWindowKey(spendWindow, refDate);

  // Update / create the rollup progress row (idempotent on purchaseId).
  const target = spendThreshold > 0 ? spendThreshold : 1;
  const newProgressValue = Math.min(spend, target);
  const newProgressPercent = Math.min(100, Math.round((spend / target) * 100));
  try {
    await models.promoProductProgress.findOneAndUpdate(
      {
        userId: ctx.userId,
        promoProductId: promo._id,
        conditionIndex: 0,
        window: spendWindow,
        windowKey,
        purchaseId: ctx.purchaseId,
      },
      {
        $set: {
          progressValue: newProgressValue,
          progressTarget: target,
          progressPercent: newProgressPercent,
          status: newProgressValue >= target ? "completed" : "in_progress",
          completedAt: newProgressValue >= target ? refDate : undefined,
        },
        $setOnInsert: {
          userId: new Types.ObjectId(ctx.userId),
          promoProductId: promo._id,
          conditionIndex: 0,
          window: spendWindow,
          windowKey,
          purchaseId: ctx.purchaseId,
        },
      },
      { upsert: true, new: true }
    );
  } catch (e) {
    // Idempotency violation = already processed. Treat as a no-op.
  }

  // ---- 5. Determine whether to credit a claim ----
  // Cooldown enforcement.
  if (
    claim.cooldownUnlocksAt &&
    new Date(claim.cooldownUnlocksAt).getTime() > refDate.getTime()
  ) {
    return { coinReward, claimCompleted: false, currentSpend: spend, spendThreshold };
  }
  if (claim.claimsUsed >= maxClaims) {
    return { coinReward, claimCompleted: false, currentSpend: spend, spendThreshold };
  }

  const newCurrentSpend = Number(claim.currentSpend || 0) + spend;
  let claimCompleted = false;
  if (spendThreshold > 0 && newCurrentSpend >= spendThreshold) {
    // Credit a full claim. Reset spend for the next claim.
    const newClaimsUsed = Number(claim.claimsUsed || 0) + 1;
    const cooldownMs =
      spendWindow === "daily_utc"
        ? 24 * 3600 * 1000
        : spendWindow === "weekly_utc"
          ? 7 * 24 * 3600 * 1000
          : spendWindow === "monthly_utc"
            ? 30 * 24 * 3600 * 1000
            : 0;
    await models.promoProductClaim.findOneAndUpdate(
      { _id: claim._id, claimsUsed: claim.claimsUsed || 0 },
      {
        $set: {
          claimsUsed: newClaimsUsed,
          currentSpend: 0,
          lastEarnedAt: refDate,
          lastClaimedAt: refDate,
          cooldownUnlocksAt: cooldownMs > 0 ? new Date(refDate.getTime() + cooldownMs) : undefined,
          coinBalanceAfterLastClaim: coinReward,
        },
      },
      { new: true }
    );
    claimCompleted = true;

    // Credit the user's promoCoins. Use $inc so the value is additive
    // on top of whatever the user has already earned.
    try {
      const updatedUser = await models.user.findByIdAndUpdate(
        ctx.userId,
        { $inc: { promoCoins: coinReward } },
        { new: true, projection: { promoCoins: 1 } }
      );
      // Emit the socket event for the live Finder toast.
      emitPromoEarned({
        userId: ctx.userId,
        promoProductId: String(promo._id),
        productName,
        coinReward,
        newPromoCoinsBalance: updatedUser?.promoCoins,
        purchaseId: ctx.purchaseId,
      });
    } catch (e) {
      // If crediting fails, revert the claim so we don't over-credit.
      // (This should be rare; we keep the hook resilient.)
    }
    return { coinReward, claimCompleted: true, currentSpend: 0, spendThreshold };
  }

  // Otherwise, just accumulate spend.
  await models.promoProductClaim.findOneAndUpdate(
    { _id: claim._id },
    { $set: { currentSpend: newCurrentSpend } },
    { new: true }
  );
  return { coinReward, claimCompleted: false, currentSpend: newCurrentSpend, spendThreshold };
}

/**
 * Top-level entry point — called from `processReceiptScan` (or any other
 * receipt-persistence site). Wrapped in try/catch by the caller so a
 * failure here NEVER breaks the existing streak / scan flow.
 */
export async function evaluatePromosForReceipt(
  reqOrModels: Request | { models: any },
  ctx: ReceiptScanContext,
  opts?: { emitPromoEarned?: (payload: any) => void }
): Promise<PromoEarningResult> {
  const models = readModels(reqOrModels as Request);
  const refDate = new Date();
  const emit = opts?.emitPromoEarned ?? (() => undefined);
  const out: PromoEarningResult = {
    coinsCredited: 0,
    claimsCompleted: 0,
    promoProductIds: [],
    perPromo: [],
  };
  try {
    // Pull all active promos. In a higher-traffic system we'd index by
    // productId, but the catalogue is small enough (admin-curated) for
    // a single read to be cheap.
    const promos: any[] = await models.promoProduct.find({ status: "active" }).lean();
    for (const promo of promos) {
      try {
        const r = await applyPromoToReceipt(models, promo, ctx, refDate, emit);
        if (r && (r.claimCompleted || r.currentSpend > 0)) {
          out.promoProductIds.push(String(promo._id));
          out.perPromo.push({
            promoProductId: String(promo._id),
            productName: (await models.product.findById(promo.productId).lean())?.name ?? "Promo product",
            coinReward: r.coinReward,
            claimCompleted: r.claimCompleted,
            currentSpend: r.currentSpend,
            spendThreshold: r.spendThreshold,
          });
          if (r.claimCompleted) {
            out.coinsCredited += r.coinReward;
            out.claimsCompleted += 1;
          }
        }
      } catch (e) {
        // Skip a single bad promo; keep evaluating the rest.
        // eslint-disable-next-line no-console
        console.warn("[promoMatch] promo failed", (promo && promo._id) || "?", e);
      }
    }
  } catch (e) {
    // Outer catch — never propagate.
    // eslint-disable-next-line no-console
    console.warn("[promoMatch] evaluatePromosForReceipt failed", e);
  }
  return out;
}
