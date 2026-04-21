import { Request } from "express";
import { Types } from "mongoose";

export const UNLOCK_SILVER_MONTH_USD = 400;
export const UNLOCK_GOLD_MONTH_USD = 800;

export function utcMonthKey(d: Date): string {
  return d.toISOString().slice(0, 7);
}

function monthBoundsUTC(monthKey: string): { start: Date; end: Date } {
  const [y, m] = monthKey.split("-").map(Number);
  return {
    start: new Date(Date.UTC(y, m - 1, 1, 0, 0, 0, 0)),
    end: new Date(Date.UTC(y, m, 1, 0, 0, 0, 0)),
  };
}

export async function sumCustomerRewardsMonthSpend(Purchase: any, userId: string, monthKey: string): Promise<number> {
  const { start, end } = monthBoundsUTC(monthKey);
  const agg = await Purchase.aggregate([
    {
      $match: {
        customerId: new Types.ObjectId(String(userId)),
        notes: { $regex: /^Rewards receipt scan/ },
        createdAt: { $gte: start, $lt: end },
      },
    },
    { $group: { _id: null, total: { $sum: "$totals.grandTotal" } } },
  ]);
  return Math.round(((agg[0]?.total as number) || 0) * 100) / 100;
}

export async function applyMonthlyTierBalanceTransfers(req: Request, userId: string) {
  void req;
  void userId;
  // Keep tier balances immutable once earned.
  // Unlocks still depend on monthly spend, but historical tier buckets should not be zeroed/moved.
  return;
}
