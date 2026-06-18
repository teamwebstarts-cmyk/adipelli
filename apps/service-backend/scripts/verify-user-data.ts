import { connectDB } from "../src/database/src";
import mongoose from "mongoose";

async function main() {
  const models = await connectDB();
  const User = models.user;
  const Cart = models.cart;
  const SmartBasket = models.smartBasket;
  const ReceiptScan = models.receiptScan;
  const StreakRecord = models.streakRecord;
  const Notification = models.notification;
  const Referral = models.referral;
  const TaskProgress = models.taskProgress;
  const Wallet = models.wallet;
  const Favorite = models.favorite;
  const ProductFavorite = models.productFavorite;
  const CouponRedemption = models.couponRedemption;
  const Purchase = models.purchase;
  const WalletTransaction = models.walletTransaction;

  const emails = ["fyngo.tester1@bhopal.test", "fyngo.tester2@bhopal.test"];
  const allUserIds = (await User.find({ email: { $in: emails } }).select("_id")).map(u => u._id);

  console.log("========== Per-collection counts (both test users) ==========");
  console.log(`  Carts:                  ${await Cart.countDocuments({ ownerId: { $in: allUserIds } })}`);
  console.log(`  SmartBaskets:           ${await SmartBasket.countDocuments({ userId: { $in: allUserIds } })}`);
  console.log(`  ReceiptScans:           ${await ReceiptScan.countDocuments({ userId: { $in: allUserIds } })}`);
  console.log(`  StreakRecords:          ${await StreakRecord.countDocuments({ userId: { $in: allUserIds } })}`);
  console.log(`  Notifications:          ${await Notification.countDocuments({ userId: { $in: allUserIds } })}`);
  console.log(`  Referrals (sent):       ${await Referral.countDocuments({ referrerId: { $in: allUserIds } })}`);
  console.log(`  TaskProgress:           ${await TaskProgress.countDocuments({ userId: { $in: allUserIds } })}`);
  console.log(`  Wallets:                ${await Wallet.countDocuments({ userId: { $in: allUserIds } })}`);
  console.log(`  WalletTransactions:     ${await WalletTransaction.countDocuments({ userId: { $in: allUserIds } })}`);
  console.log(`  Favorites (stores):     ${await Favorite.countDocuments({ user: { $in: allUserIds } })}`);
  console.log(`  ProductFavorites:       ${await ProductFavorite.countDocuments({ user: { $in: allUserIds } })}`);
  console.log(`  CouponRedemptions:      ${await CouponRedemption.countDocuments({ userId: { $in: allUserIds } })}`);
  console.log(`  Purchases:              ${await Purchase.countDocuments({ customerId: { $in: allUserIds } })}`);

  console.log("\n========== Per-user breakdown ==========");
  for (const e of emails) {
    const u = await User.findOne({ email: e });
    if (!u) continue;
    console.log(`\n--- ${e} ---`);
    console.log(`  recentLocations:        ${(u.recentLocations ?? []).length}`);
    console.log(`  referralCode:           ${(u as any).referralProfile?.referralCode}`);
    console.log(`  referredBy:             ${(u as any).referralProfile?.referredBy}`);
    console.log(`  totalReferrals:         ${(u as any).referralProfile?.totalReferrals}`);
    console.log(`  successfulReferrals:    ${(u as any).referralProfile?.successfulReferrals}`);
    console.log(`  totalEarnedFromRef:     $${(u as any).referralProfile?.totalEarned}`);
    console.log(`  promoCoins:             ${(u as any).promoCoins}`);
    const w = await Wallet.findOne({ userId: u._id });
    if (w) {
      console.log(`  wallet.balance:         $${w.balance}`);
      console.log(`  wallet.totalEarned:     $${w.totalEarned}`);
    }
  }

  await mongoose.disconnect();
}
main().catch(err => { console.error(err); process.exit(1); });
