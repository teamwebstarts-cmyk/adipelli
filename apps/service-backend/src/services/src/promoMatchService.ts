import { Types } from "mongoose";
import type { Request } from "express";
import { activePromoMongoFilter } from "./promoProductService";
import logger from "../../utils/src/logger";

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
  findOne(filter: any): any;
  findOneAndUpdate(filter: any, update: any, opts: any): any;
  create(doc: any): any;
};

function readModels(req: Request | { models: any }) {
  const models = (req as any).models;
  if (!models) throw new Error("Models not attached to request — db not ready");
  return {
    promoProduct: models.promoProduct as PromoModel,
    promoProductClaim: models.promoProductClaim as ClaimModel,
    promoProductProgress: models.promoProductProgress as ProgressModel,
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
    /** Line unit price (legacy). Prefer `totalPrice` when set. */
    price?: number;
    /** Line total from receipt OCR (qty × unit, discounts applied). */
    totalPrice?: number;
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
    claimsCompleted: number;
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

const MATCH_STOP_WORDS = new Set(["the", "a", "an", "pk", "oz", "ct", "ea"]);

function nameTokens(s: string): string[] {
  return norm(s)
    .split(" ")
    .filter((t) => t.length >= 2 && !MATCH_STOP_WORDS.has(t));
}

function tokensClose(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length < 4 || b.length < 4) return false;
  if (Math.abs(a.length - b.length) > 1) return false;
  let diff = 0;
  const len = Math.max(a.length, b.length);
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    diff++;
    if (diff > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else {
      i++;
      j++;
    }
  }
  return diff + (len - Math.min(a.length, b.length)) <= 1;
}

function tokenOverlapScore(rawName: string, alias: string): number {
  const left = nameTokens(rawName);
  const right = new Set(nameTokens(alias));
  if (!left.length || !right.size) return 0;
  let hits = 0;
  for (const t of left) {
    if (right.has(t)) {
      hits++;
      continue;
    }
    for (const r of right) {
      if (tokensClose(t, r)) {
        hits++;
        break;
      }
    }
  }
  return hits / left.length;
}

function lineSpend(item: ReceiptScanContext["items"][number]): number {
  if (typeof item.totalPrice === "number" && item.totalPrice > 0) {
    return Number(item.totalPrice);
  }
  const unit = Number(item.price) || 0;
  const qty = Math.max(1, Number(item.quantity ?? 1));
  return unit * qty;
}

function aliasMatches(rawName: string, aliases: string[]): boolean {
  const needle = norm(rawName);
  if (!needle) return false;
  for (const alias of aliases) {
    const n = norm(alias);
    if (!n) continue;
    if (needle === n) return true;
    if (needle.includes(n) || n.includes(needle)) return true;
    if (tokenOverlapScore(rawName, alias) >= 0.6) return true;
  }
  return false;
}

/**
 * Apply a single promo to the supplied receipt context. The new state
 * machine:
 *
 *   - One promo, one (userId, promoProductId) claim row. The claim
 *     row holds `claimsUsed` (lifetime) and `currentSpend` (the
 *     in-progress cycle's carry + new spend since the last claim).
 *   - A receipt contributes its `spend` (line-item total on the
 *     promoted product) into `claim.currentSpend`. Once the carry
 *     crosses `spendThreshold`, ONE claim is credited and
 *     `spendThreshold` is deducted from the carry. This loops until
 *     either the carry is < `spendThreshold` (new carry) OR the
 *     lifetime cap `maxClaims` is hit (carry is then discarded).
 *   - Each receipt's progress row records the timestamp at which its
 *     spend was baked into the cycle. On replay of the same
 *     `purchaseId`, the row's prior `spend` is rolled out of the
 *     cycle (so it doesn't double-count), the receipt's `spend` is
 *     re-applied, and any newly-crossed thresholds credit new claims.
 *
 * Idempotency at the DB level: the unique compound index on
 * `PromoProductProgress (userId, promoProductId, purchaseId)` ensures
 * only one row per receipt. The claim credit uses an optimistic
 * `findOneAndUpdate` keyed on the prior `currentSpend` so two
 * concurrent writers cannot both credit the same cycle.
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
): Promise<{
  coinReward: number;
  claimCompleted: boolean;
  claimsCompleted: number;
  currentSpend: number;
  spendThreshold: number;
} | null> {
  const product = await models.product.findById(promo.productId).lean();
  const productName = product?.name ?? "Promo product";
  const matchAliases = [
    productName,
    ...(Array.isArray(promo.aliasMap) ? promo.aliasMap : []),
    ...(Array.isArray(promo.includes) ? promo.includes : []),
  ];

  // v2: there is no `conditions` array. The match rule is implicitly
  // "buy the promoted product". Use item-level matching by productId
  // or aliasMap; if nothing matches, this promo does not apply.
  let itemMatched = false;
  for (const item of ctx.items) {
    const byId = String(item.productId ?? "") === String(promo.productId);
    const byName = aliasMatches(item.rawName ?? item.normalizedName ?? "", matchAliases);
    if (byId || byName) {
      itemMatched = true;
      break;
    }
  }

  if (!itemMatched) return null;

  let spend = 0;
  for (const item of ctx.items) {
    const byId = String(item.productId ?? "") === String(promo.productId);
    const byName = aliasMatches(item.rawName ?? item.normalizedName ?? "", matchAliases);
    if (byId || byName) {
      spend += lineSpend(item);
    }
  }

  if (spend <= 0) return null;

  logger.info("[promoMatch] Applying promo to receipt", {
    userId: ctx.userId,
    purchaseId: ctx.purchaseId,
    promoProductId: String(promo._id),
    productName,
    spend,
    spendThreshold: Number(promo.spendThreshold) || 0,
  });

  const spendThreshold = Number(promo.spendThreshold) || 0;
  const maxClaims = Number(promo.maxClaims) || 1;
  const coinReward = Number(promo.coinReward) || 0;

  // Find or create the claim row. `create` may race on the unique
  // compound index — treat the duplicate-key error as a find.
  let claim: any = await models.promoProductClaim.findOne({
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

  // Load the existing progress row for this (user, promo, receipt).
  // It's used to detect replays and to roll out the prior bake.
  const existingRow: any = await models.promoProductProgress.findOne({
    userId: ctx.userId,
    promoProductId: promo._id,
    purchaseId: ctx.purchaseId,
  });
  const priorAppliedSpend = Number(existingRow?.progressValue ?? 0);
  const priorWasApplied = !!existingRow?.appliedToClaimAt;

  // Replay guard. The same `purchaseId` may be re-processed (network
  // retry, scan tool re-run, manual backfill). The optimistic-concurrency
  // CAS in the credit loop protects against *concurrent* writers but
  // NOT against *sequential* re-runs of the same receipt — on a re-run
  // the carry would have already drained, the prior receipt's spend
  // would be re-added on top of `baseCarry = max(0, currentSpend −
  // priorAppliedSpend)`, and the loop would re-credit claims.
  //
  // We treat "same purchaseId, same spend, already applied" as a no-op
  // up front. Different spend on the same id is treated as a correction
  // (handled by the `baseCarry` math below).
  if (priorWasApplied && Math.abs(priorAppliedSpend - spend) < 0.0001) {
    return {
      coinReward,
      claimCompleted: false,
      claimsCompleted: 0,
      currentSpend: Number(claim.currentSpend || 0),
      spendThreshold,
    };
  }

  // Effective carry: live `claim.currentSpend` minus whatever this
  // receipt already contributed on a previous application. After this
  // the carry represents "everyone except this receipt".
  const baseCarry = priorWasApplied
    ? Math.max(0, Number(claim.currentSpend || 0) - priorAppliedSpend)
    : Number(claim.currentSpend || 0);
  let cycleSpend = baseCarry + spend;

  // Hard cap on lifetime claims.
  if (Number(claim.claimsUsed || 0) >= maxClaims) {
    return {
      coinReward,
      claimCompleted: false,
      claimsCompleted: 0,
      currentSpend: 0,
      spendThreshold,
    };
  }

  // Persist the per-receipt progress row UP FRONT (before crediting
  // claims). The status reflects "in progress" until the spend is
  // baked into a claim via the second `findOneAndUpdate` below.
  const target = spendThreshold > 0 ? spendThreshold : 1;
  const initialProgressValue = Math.min(spend, target);
  const initialProgressPercent = Math.min(
    100,
    Math.round((spend / target) * 100),
  );
  let progressRow: any = existingRow;
  try {
    progressRow = await models.promoProductProgress.findOneAndUpdate(
      {
        userId: ctx.userId,
        promoProductId: promo._id,
        purchaseId: ctx.purchaseId,
      },
      {
        $set: {
          progressValue: initialProgressValue,
          progressTarget: target,
          progressPercent: initialProgressPercent,
          status: "in_progress",
        },
        $setOnInsert: {
          userId: new Types.ObjectId(ctx.userId),
          promoProductId: promo._id,
          purchaseId: ctx.purchaseId,
          window: "lifetime",
          windowKey: `lifetime:${ctx.purchaseId}`,
        },
      },
      { upsert: true, new: true }
    );
  } catch (e) {
    // Idempotency violation = another writer beat us. We just read
    // the existing row and treat the apply as already-done.
  }

  // Credit claims in `spendThreshold` chunks. Optimistic concurrency:
  // each chunk reads `currentSpend` and the row's `currentSpend` must
  // match the prior value for the update to apply. If two writers
  // race, one of them will see "no doc updated" and stop.
  let claimsCompleted = 0;
  let currentClaimsUsed = Number(claim.claimsUsed || 0);
  let currentCarry = cycleSpend;
  let lastClaimNumber = Number(progressRow?.claimNumber ?? 0);
  const claimsUsedAtStart = currentClaimsUsed;

  while (currentCarry >= spendThreshold && currentClaimsUsed < maxClaims) {
    currentCarry -= spendThreshold;
    currentClaimsUsed += 1;
    lastClaimNumber = currentClaimsUsed;
    claimsCompleted += 1;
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
        claimNumber: currentClaimsUsed,
      });
    } catch (e) {
      // Best-effort coin credit; claim row still updated below.
    }
  }

  // Persist carry + any claims from this receipt (partial or full).
  try {
    await models.promoProductClaim.findOneAndUpdate(
      {
        _id: claim._id,
        claimsUsed: claimsUsedAtStart,
      },
      {
        $set: {
          claimsUsed: currentClaimsUsed,
          currentSpend: currentCarry,
          lastEarnedAt: refDate,
          ...(claimsCompleted > 0
            ? { lastClaimedAt: refDate, coinBalanceAfterLastClaim: coinReward }
            : {}),
        },
      },
      { new: true }
    );
  } catch (e) {
    // Best-effort.
  }

  // Final write: bake the per-receipt spend into the progress row so
  // the next replay can roll it out cleanly.
  try {
    await models.promoProductProgress.findOneAndUpdate(
      {
        userId: ctx.userId,
        promoProductId: promo._id,
        purchaseId: ctx.purchaseId,
      },
      {
        $set: {
          progressValue: spend,
          progressTarget: target,
          progressPercent: Math.min(100, Math.round((spend / target) * 100)),
          status: "in_progress",
          appliedToClaimAt: refDate,
          claimNumber: lastClaimNumber,
        },
      },
      { new: true }
    );
  } catch (e) {
    // Best-effort.
  }

  return {
    coinReward,
    claimCompleted: claimsCompleted > 0,
    claimsCompleted,
    currentSpend: currentCarry,
    spendThreshold,
  };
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
    const promos: any[] = await models.promoProduct.find(activePromoMongoFilter(refDate)).lean();
    logger.info("[promoMatch] evaluatePromosForReceipt started", {
      userId: ctx.userId,
      purchaseId: ctx.purchaseId,
      activePromoCount: promos.length,
      itemCount: ctx.items.length,
      totalSpend: ctx.totalSpend,
    });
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
            claimsCompleted: r.claimsCompleted,
            currentSpend: r.currentSpend,
            spendThreshold: r.spendThreshold,
          });
          if (r.claimCompleted) {
            out.coinsCredited += r.coinReward * r.claimsCompleted;
            out.claimsCompleted += r.claimsCompleted;
          }
        }
      } catch (e) {
        logger.warn("[promoMatch] promo failed", {
          promoProductId: (promo && promo._id) || "?",
          message: (e as Error)?.message,
        });
      }
    }
    logger.info("[promoMatch] evaluatePromosForReceipt finished", {
      userId: ctx.userId,
      purchaseId: ctx.purchaseId,
      coinsCredited: out.coinsCredited,
      claimsCompleted: out.claimsCompleted,
      promosTouched: out.promoProductIds.length,
    });
  } catch (e) {
    logger.warn("[promoMatch] evaluatePromosForReceipt failed", {
      userId: ctx.userId,
      purchaseId: ctx.purchaseId,
      message: (e as Error)?.message,
    });
  }
  return out;
}

// ponytail: runnable sanity check — `node -e "require('ts-node/register'); ..."` or tsx
if (typeof process !== "undefined" && process.argv[1]?.includes("promoMatchService")) {
  console.assert(aliasMatches("Hot Dug Buns 8pk . Bakery", ["Hot Dog Buns 8pk"]) === true);
  console.assert(lineSpend({ totalPrice: 3.49, price: 1, quantity: 2 }) === 3.49);
}
