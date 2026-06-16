import type { Request } from "express";
import { Types } from "mongoose";
import type { IPromoProduct, PromoStatus } from "@adipeli/shared-types/src/promoProduct";

type PromoModelLike = {
  findById(id: any): any;
};

type ClaimModelLike = {
  find(filter: any): any;
  aggregate(pipeline: any[]): any;
};

type UserModelLike = {
  find(filter: any, projection?: any): any;
  countDocuments(filter: any): Promise<number>;
};

type ProductModelLike = {
  findById(id: any): any;
};

function readAnalyticsModels(req: Request) {
  const models = (req as any).models;
  if (!models) throw new Error("Models not attached to request — db not ready");
  return {
    promoProduct: models.promoProduct as PromoModelLike,
    promoProductClaim: models.promoProductClaim as ClaimModelLike,
    user: models.user as UserModelLike,
    product: models.product as ProductModelLike,
  };
}

export type UserStatus = "active" | "maxed_out" | "not_started";

export type ProgressTrendPoint = {
  date: string;
  claims: number;
  coinsDistributed: number;
  spend: number;
};

export type ProgressKPIs = {
  usersWithAtLeastOneClaim: number;
  totalCoinsDistributed: number;
  totalSpendRecorded: number;
  averageClaimsPerUser: number;
  averageSpendPerUser: number;
};

export type AdminProgressResponse = {
  promoProductId: string;
  title: string;
  status: PromoStatus;
  coinReward: number;
  maxClaims: number;
  spendThreshold: number;
  startsAt?: string;
  endsAt?: string;
  kpis: ProgressKPIs;
  trend: ProgressTrendPoint[];
};

export type AdminUserRow = {
  userId: string;
  userName?: string;
  userEmail?: string;
  claimsUsed: number;
  totalSpent: number;
  coinBalanceAfterLastClaim: number;
  lastEarnedAt?: string;
  status: UserStatus;
};

export type AdminUsersResponse = {
  rows: AdminUserRow[];
  total: number;
  page: number;
  pageSize: number;
};

function bucketKey(d: Date): string {
  // YYYY-MM-DD in UTC. The plan called for local timezone; UTC matches the
  // existing utcMonthKey() pattern in customerRewardsTier.ts and keeps the
  // service deterministic for tests.
  return d.toISOString().slice(0, 10);
}

function last30DayKeys(now: Date = new Date()): string[] {
  const keys: string[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    keys.push(bucketKey(d));
  }
  return keys;
}

function toOid(v: string | Types.ObjectId | undefined): Types.ObjectId | undefined {
  if (!v) return undefined;
  if (v instanceof Types.ObjectId) return v;
  if (Types.ObjectId.isValid(String(v))) return new Types.ObjectId(String(v));
  return undefined;
}

function toIso(v: any): string | undefined {
  if (!v) return undefined;
  if (v instanceof Date) return v.toISOString();
  return new Date(v).toISOString();
}

function pickUserStatus(args: {
  claimsUsed: number;
  maxClaims: number;
  hasAnyRow: boolean;
  now?: Date;
}): UserStatus {
  if (args.claimsUsed >= args.maxClaims && args.maxClaims > 0) return "maxed_out";
  if (!args.hasAnyRow) return "not_started";
  return "active";
}

export async function getAdminProgress(
  req: Request,
  promoId: string
): Promise<AdminProgressResponse> {
  const { promoProduct, promoProductClaim, user, product } = readAnalyticsModels(req);
  if (!Types.ObjectId.isValid(promoId)) {
    throw new Error("Invalid promo id");
  }
  const promo: any = await promoProduct.findById(promoId).lean();
  if (!promo) {
    const e: any = new Error("Promotional product not found");
    e.status = 404;
    throw e;
  }

  // v3: the promo no longer carries a `title` field. Derive a display
  // title from the linked product (`<name> · <category>`), or fall back
  // to the product name, or the productId string as a last resort.
  const linkedProduct = product && promo.productId
    ? await product.findById(promo.productId).select("name category").lean()
    : null;
  const productName = (linkedProduct as any)?.name ?? "";
  const productCategory = (linkedProduct as any)?.category ?? "";
  const derivedTitle = productCategory
    ? `${productName} · ${String(productCategory).replace(/_/g, " ")}`
    : productName || String(promo.productId ?? "");

  const filter: any = { promoProductId: toOid(promoId) };
  const claims: any[] = await promoProductClaim.find(filter).lean();
  const totalClaims = claims.length;
  const usersWithAtLeastOneClaim = claims.filter(
    (c) => Number(c.claimsUsed ?? 0) > 0
  ).length;
  const totalSpendRecorded = claims.reduce(
    (s, c) => s + Math.max(0, Number(c.currentSpend ?? 0)),
    0
  );
  // Each claim row's currentSpend is "spend toward the *next* claim",
  // which means it was reset to 0 after a successful claim. To approximate
  // the total spend that *produced* the claimsUsed totals, we add up
  // claimsUsed * spendThreshold for users who hit at least one claim, and
  // add the residual currentSpend for in-flight users. This is the
  // "spend recorded" figure shown in the UI.
  const approxTotalSpendProducingClaims = claims.reduce((s, c) => {
    const used = Math.max(0, Number(c.claimsUsed ?? 0));
    const residual = Math.max(0, Number(c.currentSpend ?? 0));
    return s + used * Number(promo.spendThreshold ?? 0) + residual;
  }, 0);
  // The total number of *coins distributed* equals sum(claimsUsed) * coinReward.
  const totalCoinsDistributed = claims.reduce(
    (s, c) => s + Math.max(0, Number(c.claimsUsed ?? 0)) * Number(promo.coinReward ?? 0),
    0
  );
  const now = new Date();
  const averageClaimsPerUser =
    totalClaims > 0
      ? claims.reduce((s, c) => s + Math.max(0, Number(c.claimsUsed ?? 0)), 0) / totalClaims
      : 0;
  const averageSpendPerUser = totalClaims > 0 ? approxTotalSpendProducingClaims / totalClaims : 0;

  // Trend: bucket lastEarnedAt by day for the last 30 days.
  const trendKeys = last30DayKeys(now);
  const trendMap = new Map<string, { claims: number; coins: number; spend: number }>();
  for (const k of trendKeys) trendMap.set(k, { claims: 0, coins: 0, spend: 0 });
  for (const c of claims) {
    if (!c.lastEarnedAt) continue;
    const k = bucketKey(new Date(c.lastEarnedAt));
    if (!trendMap.has(k)) continue;
    const cur = trendMap.get(k)!;
    cur.claims += Math.max(0, Number(c.claimsUsed ?? 0));
    cur.coins += Math.max(0, Number(c.claimsUsed ?? 0)) * Number(promo.coinReward ?? 0);
    // spend "credited" that day — same approximation as above, attributed
    // to lastEarnedAt.
    const used = Math.max(0, Number(c.claimsUsed ?? 0));
    cur.spend += used * Number(promo.spendThreshold ?? 0);
  }
  const trend: ProgressTrendPoint[] = trendKeys.map((k) => {
    const v = trendMap.get(k)!;
    return { date: k, claims: v.claims, coinsDistributed: v.coins, spend: v.spend };
  });

  return {
    promoProductId: String(promo._id),
    title: derivedTitle,
    status: promo.status as PromoStatus,
    coinReward: Number(promo.coinReward ?? 0),
    maxClaims: Number(promo.maxClaims ?? 0),
    spendThreshold: Number(promo.spendThreshold ?? 0),
    startsAt: toIso(promo.startsAt),
    endsAt: toIso(promo.endsAt),
    kpis: {
      usersWithAtLeastOneClaim,
      totalCoinsDistributed,
      totalSpendRecorded: Math.round(approxTotalSpendProducingClaims * 100) / 100,
      averageClaimsPerUser: Math.round(averageClaimsPerUser * 100) / 100,
      averageSpendPerUser: Math.round(averageSpendPerUser * 100) / 100,
    },
    trend,
  };
}

export type GetAdminUserProgressOpts = {
  page?: number;
  pageSize?: number;
  status?: UserStatus | "all";
  sort?: "claimsUsed" | "totalSpent" | "lastEarnedAt";
  sortDir?: "asc" | "desc";
};

export async function getAdminUserProgress(
  req: Request,
  promoId: string,
  opts: GetAdminUserProgressOpts = {}
): Promise<AdminUsersResponse> {
  const { promoProduct, promoProductClaim, user } = readAnalyticsModels(req);
  if (!Types.ObjectId.isValid(promoId)) {
    throw new Error("Invalid promo id");
  }
  const promo: any = await promoProduct.findById(promoId).lean();
  if (!promo) {
    const e: any = new Error("Promotional product not found");
    e.status = 404;
    throw e;
  }

  const page = Math.max(1, Number(opts.page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(opts.pageSize) || 25));
  const status = (opts.status ?? "all") as UserStatus | "all";
  const sortField = opts.sort ?? "claimsUsed";
  const sortDir = opts.sortDir === "asc" ? 1 : -1;
  const sortKey =
    sortField === "claimsUsed"
      ? "claimsUsed"
      : sortField === "totalSpent"
        ? "totalSpent"
        : "lastEarnedAt";

  const filter: any = { promoProductId: toOid(promoId) };
  const allClaims: any[] = await promoProductClaim.find(filter).lean();
  const now = new Date();

  const enriched = allClaims.map((c) => {
    const used = Math.max(0, Number(c.claimsUsed ?? 0));
    const residual = Math.max(0, Number(c.currentSpend ?? 0));
    const totalSpent =
      used * Number(promo.spendThreshold ?? 0) + residual;
    const rowStatus = pickUserStatus({
      claimsUsed: used,
      maxClaims: Number(promo.maxClaims ?? 0),
      hasAnyRow: true,
      now,
    });
    return {
      _id: String(c._id),
      userId: String(c.userId),
      claimsUsed: used,
      totalSpent,
      coinBalanceAfterLastClaim: Number(c.coinBalanceAfterLastClaim ?? 0),
      lastEarnedAt: c.lastEarnedAt ? new Date(c.lastEarnedAt).getTime() : 0,
      status: rowStatus,
      _lastEarnedIso: toIso(c.lastEarnedAt),
    };
  });

  const filteredByStatus = enriched.filter((r) =>
    status === "all" ? true : r.status === status
  );
  filteredByStatus.sort((a, b) => {
    if (sortKey === "claimsUsed") return (a.claimsUsed - b.claimsUsed) * sortDir;
    if (sortKey === "totalSpent") return (a.totalSpent - b.totalSpent) * sortDir;
    return (a.lastEarnedAt - b.lastEarnedAt) * sortDir;
  });

  const total = filteredByStatus.length;
  const slice = filteredByStatus.slice((page - 1) * pageSize, page * pageSize);
  const userIds = slice.map((r) => toOid(r.userId)).filter(Boolean) as Types.ObjectId[];
  const users: any[] = userIds.length
    ? await user.find({ _id: { $in: userIds } }, { name: 1, firstName: 1, lastName: 1, email: 1 }).lean()
    : [];
  const userById = new Map<string, any>(users.map((u: any) => [String(u._id), u]));
  const rows: AdminUserRow[] = slice.map((r) => {
    const u = userById.get(r.userId);
    const name =
      u?.name ||
      [u?.firstName, u?.lastName].filter(Boolean).join(" ").trim() ||
      undefined;
    return {
      userId: r.userId,
      userName: name,
      userEmail: u?.email,
      claimsUsed: r.claimsUsed,
      totalSpent: Math.round(r.totalSpent * 100) / 100,
      coinBalanceAfterLastClaim: r.coinBalanceAfterLastClaim,
      lastEarnedAt: r._lastEarnedIso,
      status: r.status,
    };
  });

  return { rows, total, page, pageSize };
}

export const promoProductAnalyticsService = {
  getAdminProgress,
  getAdminUserProgress,
  _internals: { bucketKey, last30DayKeys, pickUserStatus, toIso },
};
