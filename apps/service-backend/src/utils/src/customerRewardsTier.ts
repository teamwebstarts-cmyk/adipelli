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
  const Purchase = (req as any).models.purchase;
  const User = (req as any).models.user;
  const monthKey = utcMonthKey(new Date());
  const spend = await sumCustomerRewardsMonthSpend(Purchase, userId, monthKey);
  const u = await User.findById(userId).select("rewardsCashbackByTier").lean();
  const b = Number((u as any)?.rewardsCashbackByTier?.bronze) || 0;
  const s = Number((u as any)?.rewardsCashbackByTier?.silver) || 0;

  if (spend >= UNLOCK_GOLD_MONTH_USD && (b > 0 || s > 0)) {
    const mv = b + s;
    await User.updateOne(
      { _id: userId },
      {
        $set: { "rewardsCashbackByTier.bronze": 0, "rewardsCashbackByTier.silver": 0 },
        $inc: { "rewardsCashbackByTier.gold": mv },
      }
    );
    return;
  }
  if (spend >= UNLOCK_SILVER_MONTH_USD && spend < UNLOCK_GOLD_MONTH_USD && b > 0) {
    await User.updateOne(
      { _id: userId },
      {
        $set: { "rewardsCashbackByTier.bronze": 0 },
        $inc: { "rewardsCashbackByTier.silver": b },
      }
    );
  }
}
