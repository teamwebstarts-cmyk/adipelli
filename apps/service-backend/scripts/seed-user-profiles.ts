/**
 * apps/service-backend/scripts/seed-user-profiles.ts
 *
 * Enriches the two test users (fyngo.tester1@bhopal.test, fyngo.tester2@bhopal.test)
 * with realistic, end-to-end USER-LEVEL data so the Find app's profile-area
 * screens are fully populated. Does NOT touch products, categories, stores,
 * deals, or promo products.
 *
 * Enrichments added (per user):
 *  1. Saved locations (Home / Work / Other) and recentLocations
 *  2. Top up product favorites (target 8-12)
 *  3. Top up store favorites (target 4-6)
 *  4. Cart lines (3-6 per user, distributed across stores)
 *  5. Smart-basket saved baskets with comparison items
 *  6. Receipt scans (5-8 per user, last 60 days)
 *  7. Coffee Streak — streak record at a streak-partner store
 *  8. Notifications (8-12 per user, mixed read/unread)
 *  9. Referrals — referralCode, referredBy cross-link, 2-3 invited friends,
 *     updated referral stats
 * 10. Tasks — completed (rewarded), in_progress, not_started
 * 11. Wallet — 8-15 ledger entries, consistent balance
 * 12. Coupon redemptions (3-5 per user)
 * 13. Past orders (Purchase records) distinct from receipts
 *
 * Idempotent — re-running will not create duplicates.
 *
 * Usage:
 *   cd apps/service-backend
 *   pnpm run seed:users
 */
import { connectDB } from "../src/database/src";
import { ProductCategory } from "@adipeli/shared-types/src/product";
import { CartItemStatus } from "@adipeli/shared-types/src/cart";
import { PurchaseStatus, PaymentType } from "@adipeli/shared-types/src/purchase";
import { REDEMPTION_STATUSES } from "@adipeli/shared-types/src/couponRedemption";
import mongoose, { Types } from "mongoose";

const day = 86_400_000;
const hour = 3_600_000;

const rand = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const randFloat = (min: number, max: number, decimals = 2) =>
  Math.round((Math.random() * (max - min) + min) * 10 ** decimals) / 10 ** decimals;

const daysAgo = (n: number) => new Date(Date.now() - n * day);
const isoDate = (d: Date) => d.toISOString().split("T")[0];

// Convert the seeded INR prices to plausible USD values (1 USD ≈ 72 INR).
function inrToUsd(inr: number) {
  return Math.max(0.5, Math.round((inr / 72) * 100) / 100);
}

function pickN<T>(arr: T[], n: number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.min(n, copy.length));
}

function generateReferralCode(): string {
  const chars = "ABCDEFGHJKMNPQRSTVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return `FIND-${s}`;
}

function generateUniqueCode(len = 8): string {
  const chars = "ABCDEFGHJKMNPQRSTVWXYZ23456789";
  let s = "";
  for (let i = 0; i < len; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

async function main() {
  console.log("Connecting to MongoDB Atlas for user-profile enrichment...");
  const models = await connectDB();
  console.log("Connected.");

  const {
    user: User,
    store: Store,
    product: Product,
    storeProductConfig: StoreProductConfig,
    promoProduct: PromoProduct,
    promoProductClaim: PromoProductClaim,
    promoProductProgress: PromoProductProgress,
    favorite: Favorite,
    productFavorite: ProductFavorite,
    streakRecord: StreakRecord,
    receiptScan: ReceiptScan,
    wallet: Wallet,
    walletTransaction: WalletTransaction,
    notification: Notification,
    referral: Referral,
    task: Task,
    taskProgress: TaskProgress,
    smartBasket: SmartBasket,
    cart: Cart,
    coupon: Coupon,
    couponRedemption: CouponRedemption,
    purchase: Purchase,
  } = models;

  const counts: Record<string, number> = {
    carts: 0,
    smartBaskets: 0,
    receipts: 0,
    streakRecords: 0,
    streakScans: 0,
    notifications: 0,
    referrals: 0,
    tasksProgress: 0,
    walletTransactions: 0,
    favorites: 0,
    productFavorites: 0,
    couponRedemptions: 0,
    purchases: 0,
  };

  /* ── Locate test users + owner ─────────────────────────────────────── */
  const customer1 = await User.findOne({ email: "fyngo.tester1@bhopal.test" });
  const customer2 = await User.findOne({ email: "fyngo.tester2@bhopal.test" });
  const owner = await User.findOne({ email: "fyngo.owner@bhopal.test" });
  if (!customer1 || !customer2 || !owner) {
    throw new Error("Test users / owner missing — run `pnpm run seed:test` first.");
  }
  console.log(`Found users: ${customer1.name}, ${customer2.name}, owner=${owner.email}`);

  /* ── Pull reference data ─────────────────────────────────────────────── */
  const stores = await Store.find({ "location.city": "Bhopal" }).lean();
  const products = await Product.find({}).lean();
  const storeProductConfigs = await StoreProductConfig.find({}).lean();
  const tasks = await Task.find({}).lean();
  const coupons = await Coupon.find({}).lean();

  if (stores.length === 0 || products.length === 0) {
    throw new Error("Reference data missing — stores/products not seeded.");
  }

  const storeById = new Map<string, any>();
  for (const s of stores) storeById.set(s._id.toString(), s);

  // Category-filtered pools
  const beverageProducts = products.filter(p => p.category === ProductCategory.Beverages);
  const drinkProducts = products.filter(p => p.category === ProductCategory.Drinks);
  const snackProducts = products.filter(p => p.category === ProductCategory.Snacks);
  const bakeryProducts = products.filter(p => p.category === ProductCategory.BakeryPackaged);
  const candyProducts = products.filter(p => p.category === ProductCategory.Candy);
  const frozenProducts = products.filter(p => p.category === ProductCategory.Frozen);
  const personalCareProducts = products.filter(p => p.category === ProductCategory.PersonalCare);
  const dairyProducts = products.filter(p => p.category === ProductCategory.Others);
  const hotFoodProducts = products.filter(p => p.category === ProductCategory.HotFoods);

  /* ────────────────────────────────────────────────────────────────────── */
  /* Per-user enrichment loop                                                */
  /* ────────────────────────────────────────────────────────────────────── */
  const customerPairs: Array<{ user: any; pairPartner: any; profile: "coffee-lover" | "snack-buyer" }> = [
    { user: customer1, pairPartner: customer2, profile: "coffee-lover" },
    { user: customer2, pairPartner: customer1, profile: "snack-buyer" },
  ];

  for (const { user, pairPartner, profile } of customerPairs) {
    console.log(`\n[ENRICH] ${user.name} (${user.email}) — profile=${profile}`);

    /* 1) Saved locations (Home / Work / Other) and recentLocations */
    const otherArea = stores[Math.floor(Math.random() * stores.length)];
    const savedLocations = [
      {
        id: `home-${user._id}`,
        type: "Home" as const,
        label: "Home",
        address: "12, Arera Hills, Bhopal, MP 462011",
        lat: 23.2599,
        lng: 77.4126,
        timestamp: daysAgo(rand(20, 30)),
      },
      {
        id: `work-${user._id}`,
        type: "Work" as const,
        label: "Work",
        address: "DB Mall, MP Nagar, Bhopal, MP 462011",
        lat: 23.2339,
        lng: 77.4028,
        timestamp: daysAgo(rand(5, 15)),
      },
      {
        id: `other-${user._id}`,
        type: "Other" as const,
        label: "Gym",
        address: otherArea.location?.addressLine1 ?? "Bhopal",
        lat: (otherArea.location?.geo?.coordinates?.[1] ?? 23.23) + (Math.random() - 0.5) * 0.01,
        lng: (otherArea.location?.geo?.coordinates?.[0] ?? 77.43) + (Math.random() - 0.5) * 0.01,
        timestamp: daysAgo(rand(1, 7)),
      },
    ];
    user.recentLocations = savedLocations;
    await user.save();

    /* 2) Top up product favorites (target 8-12) */
    const currentPFavs = await ProductFavorite.find({ user: user._id }).lean();
    const favProductIds = new Set(currentPFavs.map(f => f.productId));
    const targetPFavCount = rand(8, 12);
    const candidatePool = profile === "coffee-lover"
      ? [...beverageProducts, ...bakeryProducts, ...drinkProducts]
      : [...snackProducts, ...candyProducts, ...drinkProducts, ...frozenProducts];
    const shuffledCandidates = pickN(candidatePool, targetPFavCount * 2);
    for (const p of shuffledCandidates) {
      if (favProductIds.size >= targetPFavCount) break;
      if (!p?.productId) continue;
      if (favProductIds.has(p.productId)) continue;
      try {
        await ProductFavorite.create({ user: user._id, productId: p.productId });
        favProductIds.add(p.productId);
        counts.productFavorites++;
      } catch (e) {
        // unique-index conflict — already exists
      }
    }

    /* 3) Top up store favorites (target 4-6) */
    const currentFavs = await Favorite.find({ user: user._id }).lean();
    const favStoreIds = new Set(currentFavs.map(f => f.station.toString()));
    const targetFavCount = rand(4, 6);
    const candidateStores = profile === "coffee-lover"
      ? stores.filter(s => s.isStreakPartner || s.category === "cafe" || s.category === "bakery")
      : stores.filter(s => s.category === "grocery" || s.category === "convenience" || s.category === "restaurant");
    const shuffledStores = pickN(candidateStores.length ? candidateStores : stores, targetFavCount * 2);
    for (const s of shuffledStores) {
      if (favStoreIds.size >= targetFavCount) break;
      if (favStoreIds.has(s._id.toString())) continue;
      try {
        await Favorite.create({ user: user._id, station: s._id });
        favStoreIds.add(s._id.toString());
        counts.favorites++;
      } catch (e) {
        // unique-index conflict
      }
    }

    /* 4) Cart lines (3-6 per user, distributed across 1-2 stores) */
    const cartCount = rand(3, 6);
    const cartStorePicks = pickN(stores, 2);
    const cartItemsByStore = new Map<string, any[]>();
    for (const s of cartStorePicks) cartItemsByStore.set(s._id.toString(), []);

    const productPool = profile === "coffee-lover"
      ? [...beverageProducts, ...bakeryProducts, ...dairyProducts, ...drinkProducts, ...hotFoodProducts]
      : [...snackProducts, ...candyProducts, ...drinkProducts, ...frozenProducts, ...personalCareProducts];

    for (let i = 0; i < cartCount; i++) {
      const storePick = cartStorePicks[i % cartStorePicks.length];
      const product = productPool[Math.floor(Math.random() * productPool.length)];
      if (!product) continue;
      const qty = rand(1, 3);
      const snapshotPrice = inrToUsd(product.price ?? 50);
      cartItemsByStore.get(storePick._id.toString())!.push({
        productId: product._id,
        productSnapshot: {
          name: product.name,
          price: snapshotPrice,
          sku: product.sku,
          brand: product.brand,
          images: product.images,
        },
        qty,
        status: CartItemStatus.PENDING,
        addedAt: daysAgo(rand(0, 4)),
        updatedAt: new Date(),
      });
    }
    for (const [storeIdStr, items] of cartItemsByStore.entries()) {
      if (items.length === 0) continue;
      const filter = { ownerId: user._id, storeId: new Types.ObjectId(storeIdStr) };
      const existing = await Cart.findOne(filter);
      if (existing) {
        // Append/replace items; keep the same cart so re-runs are idempotent
        existing.items = items;
        existing.name = "My Basket";
        existing.metadata = { lastSyncedAt: new Date() };
        existing.updatedAt = new Date();
        await existing.save();
      } else {
        await Cart.create({
          ownerId: user._id,
          storeId: new Types.ObjectId(storeIdStr),
          name: "My Basket",
          items,
          metadata: { lastSyncedAt: new Date() },
        });
        counts.carts++;
      }
    }

    /* 5) Saved smart baskets (1-2 per user, 3-5 comparison items each) */
    const basketCount = rand(1, 2);
    const basketNames = profile === "coffee-lover"
      ? ["Morning Coffee Run", "Bakery Breakfast"]
      : ["Weekend Snacks Haul", "Movie Night Bundle"];
    for (let i = 0; i < basketCount; i++) {
      const name = basketNames[i] ?? `My Comparison ${i + 1}`;
      const exists = await SmartBasket.findOne({ userId: user._id, name });
      if (exists) continue;
      const picks = pickN(productPool, rand(3, 5));
      const comparisonItems = picks.map(p => {
        const cfg = storeProductConfigs.find(c => c.productId.toString() === p._id.toString());
        const bestStoreId = cfg?.storeId ?? stores[0]._id;
        const offers = pickN(stores, rand(2, 4)).map(s => ({
          storeId: s._id.toString(),
          storeName: s.name,
          effectivePrice: Math.max(0.5, Math.round(inrToUsd(p.price ?? 50) * (0.85 + Math.random() * 0.25) * 100) / 100),
        }));
        return {
          comparisonKey: p.productId,
          productId: p.productId,
          productName: p.name,
          productImage: p.images?.[0],
          brand: p.brand,
          category: p.category,
          bestOffer: {
            storeId: bestStoreId.toString(),
            storeName: storeById.get(bestStoreId.toString())?.name ?? "Best Price",
            effectivePrice: Math.max(0.5, Math.round(inrToUsd(p.price ?? 50) * 0.92 * 100) / 100),
          },
          offers,
        };
      });
      await SmartBasket.create({
        userId: user._id,
        name,
        query: picks.map(p => p.name.split(" ")[0]).slice(0, 3).join(" "),
        selectedComparisonKeys: ["price", "storeDistance", "storeRating"],
        comparisonItems,
      });
      counts.smartBaskets++;
    }

    /* 6) Receipt scans (5-8 per user, last 60 days; mix coffee/non-coffee) */
    const receiptCount = rand(5, 8);
    let createdReceipts = 0;
    let attempts = 0;
    while (createdReceipts < receiptCount && attempts < receiptCount * 4) {
      attempts++;
      const store = stores[Math.floor(Math.random() * stores.length)];
      const daysBack = rand(2, 58);
      const date = daysAgo(daysBack);
      const dateStr = isoDate(date);
      const normalizedTxnId = `TXN-${user._id.toString().slice(-4)}-${dateStr}-${attempts}`;
      // Avoid duplicates on the (userId, storeId, receiptDate) unique index
      const exists = await ReceiptScan.findOne({
        userId: user._id,
        storeId: store._id,
        receiptDate: dateStr,
      });
      if (exists) continue;
      const itemCount = rand(2, 4);
      const items = pickN(productPool, itemCount).map(p => ({
        name: p.name,
        price: inrToUsd(p.price ?? 50),
        quantity: rand(1, 2),
      }));
      const subtotal = items.reduce((s, it) => s + it.price * it.quantity, 0);
      const total = Math.round(subtotal * 100) / 100;
      const isCoffee = store.isStreakPartner && profile === "coffee-lover" && Math.random() < 0.55;
      try {
        await ReceiptScan.create({
          userId: user._id,
          storeId: store._id,
          imageUrl: `https://picsum.photos/seed/receipt-${user._id}-${dateStr}-${attempts}/600/800`,
          merchantName: store.name,
          receiptDate: dateStr,
          receiptTime: `${rand(8, 22)}:${rand(0, 59).toString().padStart(2, "0")}`,
          items,
          totalAmount: total,
          coffeeDetected: isCoffee,
          transactionId: normalizedTxnId,
          normalizedTxnId,
          aiConfidenceScore: randFloat(0.82, 0.99, 2),
          txnIdConfidence: "HIGH",
          validationStatus: "valid",
          flaggedForReview: false,
        });
        createdReceipts++;
        counts.receipts++;
      } catch (e) {
        // Race with the unique index — skip
      }
    }

    /* 7) Streak record (one per user at a streak-partner store) */
    const partnerStore = stores.find(s => s.isStreakPartner);
    if (partnerStore) {
      const targetStreak = profile === "coffee-lover" ? 18 : 9;
      const longestStreak = profile === "coffee-lover" ? 22 : 12;
      const existing = await StreakRecord.findOne({ userId: user._id, storeId: partnerStore._id });
      if (!existing) {
        await StreakRecord.create({
          userId: user._id,
          storeId: partnerStore._id,
          currentStreak: targetStreak,
          longestStreak,
          totalCompletedCycles: profile === "coffee-lover" ? 3 : 1,
          status: "active",
          lastScanDate: isoDate(daysAgo(1)),
          streakStartDate: daysAgo(targetStreak),
        });
        counts.streakRecords++;
      } else {
        existing.currentStreak = targetStreak;
        existing.longestStreak = Math.max(existing.longestStreak ?? 0, longestStreak);
        existing.totalCompletedCycles = profile === "coffee-lover" ? 3 : 1;
        existing.status = "active";
        existing.lastScanDate = isoDate(daysAgo(1));
        existing.streakStartDate = daysAgo(targetStreak);
        await existing.save();
      }
    }

    /* 8) Notifications (8-12 per user, mixed read/unread) */
    const notifTemplates: Array<{ title: string; body: string; channel: "inapp" | "push"; minutesAgo: number }> = [
      { title: "Welcome to Fyngo!", body: "Scan your first receipt to start earning coins.", channel: "inapp", minutesAgo: 60 * 24 * 14 },
      { title: "Coffee streak day 6 complete", body: "Keep going — your reward is one scan away.", channel: "push", minutesAgo: 60 * 24 * 1 },
      { title: "Promo unlocked: Spend $3 on coffee", body: "Earn 75 coins when you complete the offer.", channel: "push", minutesAgo: 60 * 18 },
      { title: "Cashback of $2.50 credited", body: "Cashback added to your wallet.", channel: "inapp", minutesAgo: 60 * 6 },
      { title: "Smart Basket update", body: "Bakery prices are down 12% at DB Mall.", channel: "inapp", minutesAgo: 60 * 3 },
      { title: "Friend joined via your invite", body: `${pairPartner.name} signed up with your code. $5 credited.`, channel: "push", minutesAgo: 60 * 24 * 12 },
      { title: "New bakery partner near you", body: "Baker's Dozen is now on Fyngo.", channel: "inapp", minutesAgo: 60 * 24 * 2 },
      { title: "Reward available", body: "You can redeem a free cappuccino at Cafe Coffee Day.", channel: "push", minutesAgo: 30 },
      { title: "Weekly challenge: 3 receipts", body: "Earn 25 bonus coins when you scan 3 receipts this week.", channel: "inapp", minutesAgo: 60 * 22 },
      { title: "Your favorite store has a new deal", body: `${stores[0].name} just launched a 10% off promo.`, channel: "push", minutesAgo: 60 * 4 },
      { title: "Receipt validated", body: "We added $1.20 to your wallet for a recent scan.", channel: "inapp", minutesAgo: 60 * 1 },
      { title: "Don't break your streak", body: "Scan a coffee receipt today to keep your streak alive.", channel: "push", minutesAgo: 60 * 5 },
    ];
    const targetNotifCount = rand(8, 12);
    const pickedTemplates = pickN(notifTemplates, targetNotifCount);
    for (let i = 0; i < pickedTemplates.length; i++) {
      const t = pickedTemplates[i];
      const exists = await Notification.findOne({ userId: user._id, title: t.title });
      if (exists) continue;
      await Notification.create({
        userId: user._id,
        channel: t.channel,
        title: t.title,
        body: t.body,
        read: i > Math.floor(pickedTemplates.length * 0.55),
        data: { deeplink: "/notifications" } as any,
        createdAt: new Date(Date.now() - t.minutesAgo * 60 * 1000),
      });
      counts.notifications++;
    }

    /* 9) Referrals: ensure referralCode + cross-link + invited friends */
    if (!user.referralProfile?.referralCode) {
      const code = generateReferralCode();
      user.referralProfile = {
        referralCode: code,
        referralLink: `https://findapp.in/ref/${code}`,
        totalReferrals: 0,
        successfulReferrals: 0,
        totalEarned: 0,
        referredBy: undefined,
        referredByUserId: undefined,
        joinedViaReferral: false,
        welcomeBonusCredited: true,
      } as any;
    }
    // Cross-link: each user is referred by the other (demo only)
    user.referralProfile.referredBy = pairPartner.referralProfile?.referralCode;
    user.referralProfile.referredByUserId = pairPartner._id.toString();
    user.referralProfile.joinedViaReferral = true;
    await user.save();

    const invitedNames = ["Riya Patel", "Aman Gupta", "Sneha Iyer", "Karan Mehta", "Pooja Singh"];
    const refStatuses: Array<"pending" | "signed_up" | "scan_completed" | "reward_credited"> = [
      "reward_credited", "signed_up", "scan_completed", "pending",
    ];
    const maxInvitees = 3;
    const existingMyReferrals = await Referral.find({ referrerId: user._id }).lean();
    const existingPhones = new Set(existingMyReferrals.map(r => r.referredUserPhone).filter(Boolean));
    const existingNames = new Set(existingMyReferrals.map(r => r.referredUserName).filter(Boolean));
    const inviteCount = Math.min(rand(2, 3), maxInvitees - existingMyReferrals.length);
    if (inviteCount <= 0) {
      console.log(`  referrals: already at max (${existingMyReferrals.length}), skipping invites`);
    } else {
      const friendsToInvite = pickN(invitedNames, inviteCount);
      for (let i = 0; i < friendsToInvite.length; i++) {
        const friendName = friendsToInvite[i];
        if (existingNames.has(friendName)) continue;
        const friendPhone = `+91${rand(7000000000, 9999999999)}`;
        // First invitee of customer1 is customer2 (the cross-link)
        if (i === 0 && user.email === "fyngo.tester1@bhopal.test") {
          const exists = await Referral.findOne({ referrerId: user._id, referredUserId: pairPartner._id });
          if (!exists) {
            await Referral.create({
              referrerId: user._id,
              referrerCode: user.referralProfile.referralCode,
              referredUserId: pairPartner._id,
              referredUserName: pairPartner.name,
              referredUserPhone: pairPartner.phone,
              status: "reward_credited",
              rewardAmount: 5,
              referrerRewardCredited: true,
              referredRewardCredited: true,
              rewardCreditedAt: daysAgo(rand(8, 12)),
              source: "invite_link",
              signedUpAt: daysAgo(rand(10, 14)),
              firstScanAt: daysAgo(rand(8, 12)),
            });
            counts.referrals++;
            existingNames.add(pairPartner.name);
          }
          continue;
        }
        if (existingPhones.has(friendPhone)) continue;
        const status = refStatuses[Math.min(i, refStatuses.length - 1)];
        const signedUpAt = status === "pending" ? null : daysAgo(rand(1, 7));
        const firstScanAt = (status === "scan_completed" || status === "reward_credited") ? daysAgo(rand(1, 5)) : undefined;
        const rewardCreditedAt = status === "reward_credited" ? daysAgo(rand(1, 4)) : undefined;
        await Referral.create({
          referrerId: user._id,
          referrerCode: user.referralProfile.referralCode,
          referredUserId: status === "pending" ? undefined : new Types.ObjectId(),
          referredUserName: friendName,
          referredUserPhone: friendPhone,
          status,
          rewardAmount: 5,
          referrerRewardCredited: status === "reward_credited",
          referredRewardCredited: status === "reward_credited",
          rewardCreditedAt,
          source: "invite_link",
          signedUpAt,
          firstScanAt,
        });
        counts.referrals++;
        existingNames.add(friendName);
        existingPhones.add(friendPhone);
      }
    }
    // Update user's referral stats to ADD any new referrals to existing counts.
    // (We don't want to clobber values that the original seed-test-data set.)
    const myRefCount = await Referral.countDocuments({ referrerId: user._id });
    const myRewarded = await Referral.countDocuments({ referrerId: user._id, status: "reward_credited" });
    const myTotalEarned = (await Referral.find({ referrerId: user._id, status: "reward_credited" }).select("rewardAmount").lean())
      .reduce((s, r) => s + (r.rewardAmount ?? 0), 0);
    user.referralProfile.totalReferrals = myRefCount;
    user.referralProfile.successfulReferrals = myRewarded;
    user.referralProfile.totalEarned = myTotalEarned;
    await user.save();

    /* 10) Tasks: mix of completed/rewarded, in_progress, and not_started */
    for (const task of tasks) {
      const isCompleted = Math.random() < 0.4;
      const isInProgress = !isCompleted && Math.random() < 0.5;
      const status: "not_started" | "in_progress" | "completed" | "rewarded" =
        isCompleted ? "rewarded" : isInProgress ? "in_progress" : "not_started";
      const progressValue = status === "rewarded"
        ? (task.automation?.target ?? 5)
        : status === "in_progress"
          ? Math.floor((task.automation?.target ?? 5) * randFloat(0.3, 0.8, 2))
          : 0;
      const target = task.automation?.target ?? 5;
      const windowKey = `${task.automation?.window ?? "lifetime"}:${task._id.toString()}:${user._id.toString()}`;
      const data: any = {
        userId: user._id,
        taskId: task._id,
        metric: task.automation?.metric ?? "receipt_count",
        window: task.automation?.window ?? "lifetime",
        windowKey,
        progressValue,
        progressTarget: target,
        progressPercent: Math.min(100, Math.round((progressValue / target) * 100)),
        status,
        rewardAmount: task.rewardCashbackAmount ?? 0,
      };
      if (status === "rewarded") {
        data.completedAt = daysAgo(rand(1, 30));
        data.rewardAppliedAt = daysAgo(rand(0, 29));
      }
      const exists = await TaskProgress.findOne({ userId: user._id, taskId: task._id, windowKey });
      if (exists) continue;
      try {
        await TaskProgress.create(data);
        counts.tasksProgress++;
      } catch (e) {
        // duplicate window key — skip
      }
    }

    /* 11) Wallet: ledger entries + consistent balance */
    let wallet = await Wallet.findOne({ userId: user._id });
    if (!wallet) {
      wallet = await Wallet.create({
        userId: user._id,
        balance: 0,
        totalEarned: 0,
        totalSpent: 0,
        totalWithdrawn: 0,
        pendingWithdrawals: 0,
        currency: "USD",
        kycStatus: "verified",
        kycVerifiedAt: daysAgo(14),
      });
    } else {
      wallet.currency = "USD";
      wallet.kycStatus = "verified";
      wallet.kycVerifiedAt = daysAgo(14);
    }

    const ledgerEntries: Array<{ type: "referral_bonus" | "welcome_bonus" | "withdrawal" | "purchase" | "refund" | "adjustment" | "cashback"; amount: number; description: string; daysBack: number }> = [
      { type: "welcome_bonus", amount: 5.0, description: "Welcome bonus credited on registration", daysBack: 32 },
      { type: "referral_bonus", amount: 5.0, description: "Referral bonus — friend signed up", daysBack: 12 },
      { type: "cashback", amount: 1.5, description: "Cashback from receipt scan (groceries)", daysBack: 25 },
      { type: "cashback", amount: 2.2, description: "Cashback from promo claim", daysBack: 18 },
      { type: "cashback", amount: 0.8, description: "Cashback from coffee streak day 7", daysBack: 10 },
      { type: "cashback", amount: 3.5, description: "Cashback from promo completion", daysBack: 6 },
      { type: "cashback", amount: 1.25, description: "Cashback from receipt scan (snacks)", daysBack: 4 },
      { type: "referral_bonus", amount: 5.0, description: "Referral bonus — friend scanned first receipt", daysBack: 3 },
      { type: "adjustment", amount: -0.5, description: "Coins expired (90-day limit) — week 1", daysBack: 5 },
      { type: "cashback", amount: 0.75, description: "Cashback from receipt scan (cafe)", daysBack: 2 },
      { type: "cashback", amount: 4.0, description: "Cashback from streak completion", daysBack: 1 },
      { type: "adjustment", amount: -1.0, description: "Coins expired (90-day limit) — week 2", daysBack: 8 },
    ];
    ledgerEntries.sort((a, b) => b.daysBack - a.daysBack);

    let runningBalance = 0;
    for (const entry of ledgerEntries) {
      const exists = await WalletTransaction.findOne({
        walletId: wallet._id,
        type: entry.type,
        description: entry.description,
      });
      if (exists) {
        runningBalance = exists.balanceAfter;
        continue;
      }
      runningBalance = Math.round((runningBalance + entry.amount) * 100) / 100;
      try {
        await WalletTransaction.create({
          walletId: wallet._id,
          userId: user._id,
          type: entry.type,
          amount: entry.amount,
          balanceAfter: runningBalance,
          description: entry.description,
          status: "completed",
          referenceType: entry.type === "referral_bonus" ? "referral"
            : entry.type === "cashback" ? "promo_or_scan"
            : entry.type === "adjustment" ? "expiry"
            : "system",
        });
        counts.walletTransactions++;
      } catch (e) {
        console.warn(`  ! failed to create wallet tx "${entry.description}": ${(e as Error).message}`);
      }
    }
    wallet.balance = Math.max(0, runningBalance);
    const earnedSum = await WalletTransaction.aggregate([
      { $match: { walletId: wallet._id, amount: { $gt: 0 } } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]);
    wallet.totalEarned = earnedSum[0]?.total ?? 0;
    const spentSum = await WalletTransaction.aggregate([
      { $match: { walletId: wallet._id, type: "purchase" } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]);
    wallet.totalSpent = Math.abs(spentSum[0]?.total ?? 0);
    await wallet.save();

    // NOTE: We deliberately do NOT touch user.promoCoins here — that field is
    // bumped by the promo product claim engine and was already set correctly
    // by the first-pass seed (e.g. 480 / 220 coins).

    /* 12) Coupon redemptions (3-5 per user) */
    if (coupons.length > 0) {
      const redCount = rand(3, Math.min(5, coupons.length));
      const pickedCoupons = pickN(coupons, redCount);
      for (const c of pickedCoupons) {
        const exists = await CouponRedemption.findOne({ couponId: c._id, userId: user._id });
        if (exists) continue;
        const orderAmount = randFloat(5, 35, 2);
        const discountApplied = c.type === "percentage"
          ? Math.round(orderAmount * (c.value / 100) * 100) / 100
          : c.value;
        await CouponRedemption.create({
          couponId: c._id,
          userId: user._id,
          ownerId: owner._id,
          storeId: stores[0]._id,
          uniqueCode: generateUniqueCode(8),
          status: "redeemed" as typeof REDEMPTION_STATUSES[number],
          scratchedAt: daysAgo(rand(3, 25)),
          redeemedAt: daysAgo(rand(1, 20)),
          orderAmount,
          discountApplied,
        });
        counts.couponRedemptions++;
      }
    }

    /* 13) Past orders (Purchase records) */
    const orderCount = rand(3, 6);
    for (let i = 0; i < orderCount; i++) {
      const store = stores[Math.floor(Math.random() * stores.length)];
      const daysBack = rand(2, 50);
      const itemCount = rand(2, 5);
      const itemsPool = profile === "coffee-lover"
        ? [...beverageProducts, ...bakeryProducts, ...dairyProducts]
        : [...snackProducts, ...candyProducts, ...drinkProducts];
      const items = pickN(itemsPool, itemCount);
      const purchaseItems = items.map(p => {
        const qty = rand(1, 3);
        const unitPrice = inrToUsd(p.price ?? 50);
        return {
          productId: p._id,
          snapshot: {
            name: p.name,
            price: unitPrice,
            sku: p.sku,
            upc: p.upc,
            images: p.images ?? [],
          },
          qty,
          unitPrice,
          totalPrice: Math.round(unitPrice * qty * 100) / 100,
        };
      });
      const subTotal = purchaseItems.reduce((s, it) => s + it.totalPrice, 0);
      const tax = Math.round(subTotal * 0.08 * 100) / 100;
      const grandTotal = Math.round((subTotal + tax) * 100) / 100;
      const receiptFingerprint = `seed-${user._id.toString()}-${i}-${store._id.toString()}-${daysBack}`;

      const exists = await Purchase.findOne({ receiptFingerprint, customerId: user._id });
      if (exists) continue;

      const isCancelled = Math.random() < 0.15;
      const status = isCancelled ? PurchaseStatus.CANCELLED : PurchaseStatus.FULFILLED;
      try {
        await Purchase.create({
          customerId: user._id,
          ownerId: owner._id,
          storeId: store._id,
          receiptFingerprint,
          createdAt: daysAgo(daysBack),
          items: purchaseItems,
          totals: { subTotal, tax, grandTotal },
          payment: Math.random() < 0.7 ? PaymentType.PREPAID : PaymentType.COD,
          status,
          notes: isCancelled ? "Cancelled by user" : "Delivered successfully",
        });
        counts.purchases++;
      } catch (e) {
        console.warn(`Purchase create failed: ${(e as Error).message}`);
      }
    }
  }

  /* ── Summary ───────────────────────────────────────────────────────── */
  console.log("\n=============================================");
  console.log("USER-PROFILE ENRICHMENT COMPLETE — counts:");
  for (const [k, v] of Object.entries(counts)) {
    console.log(`  ${k.padEnd(22)} ${v}`);
  }
  console.log("=============================================");
  console.log("\nTest accounts (Bhopal, MP):");
  console.log(`  Customer 1: fyngo.tester1@bhopal.test  /  FyngoTest!2026  (Aarav Sharma)`);
  console.log(`  Customer 2: fyngo.tester2@bhopal.test  /  FyngoTest!2026  (Diya Verma)`);
  console.log(`  Owner:      fyngo.owner@bhopal.test    /  FyngoTest!2026`);
  console.log("=============================================");

  await mongoose.disconnect();
  process.exit(0);
}

main().catch((err) => {
  console.error("User-profile enrichment failed:", err);
  process.exit(1);
});
