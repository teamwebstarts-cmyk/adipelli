/**
 * Cleanup duplicate / test receipt scans for re-testing.
 *
 * Usage:
 *   pnpm --filter service-backend exec ts-node scripts/cleanup-duplicate-receipts.ts
 *   pnpm --filter service-backend exec ts-node scripts/cleanup-duplicate-receipts.ts --execute
 *   pnpm --filter service-backend exec ts-node scripts/cleanup-duplicate-receipts.ts --execute --all
 *   pnpm --filter service-backend exec ts-node scripts/cleanup-duplicate-receipts.ts --execute --reset-promo
 */
import { connectDB } from "../src/database/src";
import mongoose, { Types } from "mongoose";

const REWARDS_RECEIPT_NOTES = /^Rewards receipt scan/;

function arg(flag: string): string | undefined {
  const i = process.argv.indexOf(flag);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

const email = arg("--email") ?? "fyngo.tester1@bhopal.test";
const execute = process.argv.includes("--execute");
const deleteAll = process.argv.includes("--all");
const resetPromo = process.argv.includes("--reset-promo");

function groupKey(p: {
  receiptLooseFingerprint?: string;
  receiptFingerprint?: string;
  receiptImageHash?: string;
  _id: Types.ObjectId;
}): string {
  return (
    p.receiptLooseFingerprint ||
    p.receiptFingerprint ||
    p.receiptImageHash ||
    `orphan:${String(p._id)}`
  );
}

async function main() {
  const models = await connectDB();
  const User = models.user;
  const Purchase = models.purchase;
  const PromoProductClaim = models.promoProductClaim;
  const PromoProductProgress = models.promoProductProgress;

  const user = await User.findOne({ email }).select("_id email promoCoins").lean();
  if (!user) {
    console.error(`User not found: ${email}`);
    process.exit(1);
  }
  const userId = user._id as Types.ObjectId;
  console.log(`User: ${email} (${userId}) promoCoins=${(user as any).promoCoins ?? 0}`);
  console.log(`Mode: ${execute ? "EXECUTE" : "DRY-RUN"}${deleteAll ? " + delete ALL receipt scans" : ""}${resetPromo ? " + reset promo" : ""}\n`);

  const receipts = await Purchase.find({
    customerId: userId,
    notes: { $regex: REWARDS_RECEIPT_NOTES },
  })
    .select("_id createdAt receiptWarehouseName totals receiptFingerprint receiptLooseFingerprint receiptImageHash notes")
    .sort({ createdAt: 1 })
    .lean();

  console.log(`Rewards receipt purchases: ${receipts.length}`);
  for (const r of receipts) {
    const total = (r as any).totals?.grandTotal;
    console.log(
      `  ${String(r._id)}  ${(r.createdAt as Date)?.toISOString?.() ?? r.createdAt}  ` +
      `store=${(r as any).receiptWarehouseName ?? "?"}  total=$${total ?? "?"}  ` +
      `loose=${((r as any).receiptLooseFingerprint ?? "").slice(0, 10) || "—"}`
    );
  }

  let toDelete: Types.ObjectId[] = [];

  if (deleteAll) {
    toDelete = receipts.map((r) => r._id as Types.ObjectId);
    console.log(`\nWill delete ALL ${toDelete.length} receipt scan(s).`);
  } else {
    const groups = new Map<string, typeof receipts>();
    for (const r of receipts) {
      const k = groupKey(r as any);
      const list = groups.get(k) ?? [];
      list.push(r);
      groups.set(k, list);
    }

    const dupGroups = [...groups.entries()].filter(([, list]) => list.length > 1);
    console.log(`\nDuplicate groups: ${dupGroups.length}`);
    for (const [k, list] of dupGroups) {
      const keep = list[0];
      const extras = list.slice(1);
      console.log(`  key=${k.slice(0, 16)}…  keep=${String(keep._id)}  delete=${extras.length}`);
      for (const e of extras) toDelete.push(e._id as Types.ObjectId);
    }

    if (!toDelete.length) {
      console.log("\nNo duplicate rows to delete. Use --all to wipe all receipt scans for re-test.");
    } else {
      console.log(`\nWill delete ${toDelete.length} duplicate receipt(s), keeping oldest per group.`);
    }
  }

  const purchaseIdStrs = toDelete.map(String);
  const progressCount = purchaseIdStrs.length
    ? await PromoProductProgress.countDocuments({
      userId,
      purchaseId: { $in: purchaseIdStrs },
    })
    : 0;
  if (progressCount) {
    console.log(`Linked promo progress rows to delete: ${progressCount}`);
  }

  if (resetPromo) {
    const claims = await PromoProductClaim.find({ userId }).lean();
    console.log(`\nPromo claims to reset: ${claims.length}`);
    for (const c of claims) {
      console.log(
        `  promo=${String(c.promoProductId)}  claimsUsed=${c.claimsUsed}  currentSpend=${c.currentSpend}`
      );
    }
    const allProgress = await PromoProductProgress.countDocuments({ userId });
    console.log(`Promo progress rows to delete: ${allProgress}`);
  }

  if (!execute) {
    console.log("\nDry-run only. Re-run with --execute to apply.");
    await mongoose.disconnect();
    return;
  }

  if (toDelete.length) {
    if (progressCount) {
      const pr = await PromoProductProgress.deleteMany({
        userId,
        purchaseId: { $in: purchaseIdStrs },
      });
      console.log(`Deleted promo progress: ${pr.deletedCount}`);
    }
    const dr = await Purchase.deleteMany({ _id: { $in: toDelete }, customerId: userId });
    console.log(`Deleted purchases: ${dr.deletedCount}`);
  }

  if (resetPromo) {
    const cr = await PromoProductClaim.deleteMany({ userId });
    const pr = await PromoProductProgress.deleteMany({ userId });
    const ur = await User.updateOne({ _id: userId }, { $set: { promoCoins: 0 } });
    console.log(`Reset promo claims: ${cr.deletedCount}, progress: ${pr.deletedCount}, promoCoins cleared: ${ur.modifiedCount}`);
  }

  console.log("\nDone.");
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
