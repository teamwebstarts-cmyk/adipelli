/**
 * Reset Coffee Streak test data for a user (streak record + receipt scans).
 *
 * Usage:
 *   pnpm --filter service-backend exec ts-node scripts/reset-coffee-streak.ts --email you@example.com
 *   pnpm --filter service-backend exec ts-node scripts/reset-coffee-streak.ts --email you@example.com --storeId 6a2a9e47afd42d81036fb5c3 --execute
 *   pnpm --filter service-backend exec ts-node scripts/reset-coffee-streak.ts --email you@example.com --execute --all-stores
 */
import { connectDB } from "../src/database/src";
import mongoose, { Types } from "mongoose";

function arg(flag: string): string | undefined {
  const i = process.argv.indexOf(flag);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

const email = arg("--email");
const storeId = arg("--storeId");
const execute = process.argv.includes("--execute");
const allStores = process.argv.includes("--all-stores");

async function main() {
  if (!email) {
    console.error("Usage: --email <user@email.com> [--storeId <id>] [--all-stores] [--execute]");
    process.exit(1);
  }

  const models = await connectDB();
  const user = await models.user.findOne({ email }).select("_id email name").lean();
  if (!user) {
    console.error(`User not found: ${email}`);
    process.exit(1);
  }

  const userId = user._id as Types.ObjectId;
  const scanFilter: Record<string, unknown> = { userId };
  const streakFilter: Record<string, unknown> = { userId };

  if (storeId && !allStores) {
    scanFilter.storeId = new Types.ObjectId(storeId);
    streakFilter.storeId = new Types.ObjectId(storeId);
  }

  const streaks = await models.streakRecord.find(streakFilter).lean();
  const scans = await models.receiptScan
    .find(scanFilter)
    .select("storeId validationStatus dayNumber receiptDate createdAt merchantName")
    .sort({ createdAt: -1 })
    .lean();

  console.log(`User: ${email} (${userId})`);
  console.log(`Mode: ${execute ? "EXECUTE" : "DRY-RUN"}`);
  console.log(
    `Scope: ${allStores || !storeId ? "all partner stores" : `storeId=${storeId}`}\n`,
  );

  console.log(`Streak records (${streaks.length}):`);
  for (const s of streaks) {
    console.log(
      `  store=${String(s.storeId)}  status=${s.status}  streak=${s.currentStreak}  ` +
        `lastScan=${s.lastScanDate ?? "—"}  rewardCode=${s.rewardCode ?? "—"}`,
    );
  }

  console.log(`\nReceipt scans (${scans.length}):`);
  for (const r of scans) {
    console.log(
      `  store=${String(r.storeId)}  ${r.validationStatus}  day=${r.dayNumber ?? "—"}  ` +
        `date=${r.receiptDate ?? "—"}  ${r.merchantName ?? ""}`,
    );
  }

  if (!execute) {
    console.log("\nDry-run only. Re-run with --execute to delete the rows above.");
    await mongoose.disconnect();
    return;
  }

  const scanResult = await models.receiptScan.deleteMany(scanFilter);
  const streakResult = await models.streakRecord.deleteMany(streakFilter);
  console.log(`\nDeleted receipt scans: ${scanResult.deletedCount}`);
  console.log(`Deleted streak records: ${streakResult.deletedCount}`);
  console.log("Done — you can start a fresh Coffee Streak test.");
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
