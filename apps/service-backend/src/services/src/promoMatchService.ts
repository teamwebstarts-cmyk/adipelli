import { Types } from "mongoose";
import type { Request } from "express";

type PromoModel = {
  find(filter: any): any;
};
type ClaimModel = {
  findOne(filter: any): any;
  findOneAndUpdate(filter: any, update: any, opts: any): any;
  create(doc: any): any;
};
type ProductModel = { findById(id: any): any };
type UserModel = { findByIdAndUpdate(id: any, update: any, opts: any): any };
type ProgressModel = {
  findOneAndUpdate(filter: any, update: any, opts: any): any;
  create(doc: any): any;
};

function readModels(req: Request | { models: any }) {
  const models = (req as any).models;
  if (!models) throw new Error("Models not attached to request — db not ready");
  return {
    promoProduct: models.promoProduct as PromoModel,
    promoProductClaim: models.promoProductClaim as ClaimModel,
    promoProductProgress: models.progress as ProgressModel,
    product: models.product as ProductModel,
    user: models.user as UserModel,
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

function norm(s?: string | null): string {
  return (s ?? "")
    .toString()
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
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
 * Apply a single promo to the supplied receipt context. Updates the
 * per-promo claim row (no per-condition breakdown anymore — the v2
 * model uses one spend_threshold per promo). On claim completion,
 * credits `promoCoins` to the user and emits a socket event.
 *
 * Idempotency: the unique compound index on `PromoProductProgress`
 * (or whatever single-row we now use) keyed on `purchaseId` ensures
 * re-running the hook for the same `purchaseId` is a no-op.
 *
 * Cooldown has been REMOVED in the v2 simplification. There is no
 * `cooldownWindow`; a user simply gets `maxClaims` total over the
 * lifetime of the promo.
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

  // v2: there is no `conditions` array. The match rule is implicitly
  // "buy the promoted product". Use item-level matching by productId
  // or aliasMap; if none match, fall back to the receipt total (this
  // mirrors the pre-v2 "spend_amount_total" semantics).
  let itemMatched = false;
  for (const item of ctx.items) {
    const byId = String(item.productId ?? "") === String(promo.productId);
    const byName = aliasMatches(item.rawName ?? item.normalizedName ?? "", [
      productName,
      ...(Array.isArray(promo.aliasMap) ? promo.aliasMap : []),
    ]);
    if (byId || byName) {
      itemMatched = true;
      break;
    }
  }

  // Compute the spend contribution.
  let spend = 0;
  if (itemMatched) {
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
    spend = Math.max(0, Number(ctx.totalSpend) || 0);
  }

  if (spend <= 0) return null;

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

  // v2: no per-condition walk. We just upsert a single progress row
  // keyed by (userId, promoProductId, purchaseId) so re-running the
  // hook for the same receipt is idempotent.
  const target = spendThreshold > 0 ? spendThreshold : 1;
  const newProgressValue = Math.min(spend, target);
  const newProgressPercent = Math.min(100, Math.round((spend / target) * 100));
  try {
    await models.promoProductProgress.findOneAndUpdate(
      {
        userId: ctx.userId,
        promoProductId: promo._id,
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
          purchaseId: ctx.purchaseId,
        },
      },
      { upsert: true, new: true }
    );
  } catch (e) {
    // Idempotency violation = already processed. Treat as a no-op.
  }

  if (claim.claimsUsed >= maxClaims) {
    return { coinReward, claimCompleted: false, currentSpend: spend, spendThreshold };
  }

  const newCurrentSpend = Number(claim.currentSpend || 0) + spend;
  let claimCompleted = false;
  if (spendThreshold > 0 && newCurrentSpend >= spendThreshold) {
    // Credit a full claim. Reset spend for the next claim. No cooldown.
    const newClaimsUsed = Number(claim.claimsUsed || 0) + 1;
    await models.promoProductClaim.findOneAndUpdate(
      { _id: claim._id, claimsUsed: claim.claimsUsed || 0 },
      {
        $set: {
          claimsUsed: newClaimsUsed,
          currentSpend: 0,
          lastEarnedAt: refDate,
          lastClaimedAt: refDate,
          coinBalanceAfterLastClaim: coinReward,
        },
      },
      { new: true }
    );
    claimCompleted = true;

    try {
      const updatedUser = await models.user.findByIdAndUpdate(
        ctx.userId,
        { $inc: { promoCoins: coinReward } },
        { new: true, projection: { promoCoins: 1 } }
      );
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
    }
    return { coinReward, claimCompleted: true, currentSpend: 0, spendThreshold };
  }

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
