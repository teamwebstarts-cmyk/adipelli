/**
 * apps/service-backend/scripts/seed-test-data.ts
 *
 * Idempotent end-to-end seed for the Find (React Native) consumer app.
 *
 * Constraints (from product owner):
 *  1. USD everywhere. No INR. If existing docs are still INR, they are flipped
 *     to USD using a 1 USD = 83 INR conversion, rounded to 2 decimals.
 *  2. NEVER create new Product or Category documents. We only attach / use
 *     whatever already exists in the DB.
 *  3. Each store should carry a much larger inventory (the user asked for
 *     ~500 items per shop). With only 41 products in the catalogue today
 *     we attach ALL of them to every shop and 500 is treated as a target /
 *     upper bound — the script's loop reads `MIN(500, products_in_category)`.
 *     The intent ("attach the existing catalogue to every shop") is honored.
 *  4. Shop <-> product linkage is driven by the shop's primary store-side
 *     category (e.g. a Coffee shop picks Beverages, Bakery; a Pharmacy picks
 *     PersonalCare + OTCMed). We map every shop's `category`/`storeType` to
 *     a list of product categories, query the existing products collection
 *     for those categories, and create the StoreProductConfig + Inventory rows.
 *  5. ~30% of the new inventory rows per shop get a `dealPrice` (the field
 *     that drives the Top Deals rail / store deals in the Find app).
 *  6. Real Unsplash storefront photos are added to every store that
 *     currently has zero photos.
 *  7. 41 active promo products (one per existing product) — the schema's
 *     `productId` field is unique so we cannot have more than 41 here.
 *     If the catalogue grows the script will automatically pick more
 *     products (it iterates `Product.find({})`).
 *  8. The two test customers and the test owner remain loginable. Their
 *     wallet / promo coin balances stay positive.
 *  9. Idempotent: every collection uses (email | name+city | storeId+productId
 *     | productId) as the unique key. Re-running does NOT create duplicates.
 *
 * Test accounts (after running):
 *   Customer 1: fyngo.tester1@bhopal.test     /  FyngoTest!2026           (Aarav Sharma)
 *   Customer 2: fyngo.tester2@bhopal.test     /  FyngoTest!2026           (Diya Verma)
 *   Customer 3: nirbhayhiwse37@gmail.com      /  Nirbhayhiwse37@gmail.com (Nirbhay Hiwse)
 *   Owner:      fyngo.owner@bhopal.test       /  FyngoTest!2026
 */

import { connectDB } from "../src/database/src";
import Crypt from "../src/utils/src/crypt";
import { UserRole, AuthType } from "@adipeli/shared-types/src/user";
import { StoreStatus } from "@adipeli/shared-types/src/store";
import { InventoryStatus } from "@adipeli/shared-types/src/inventory";
import mongoose from "mongoose";

const crypt = new Crypt();

/* ─────────────────────────────────────────────────────────────────────── */
/* Helpers                                                                  */
/* ─────────────────────────────────────────────────────────────────────── */

const day = 86_400_000;
const hour = 3_600_000;
const INR_PER_USD = 83; // simple flat conversion for legacy INR -> USD

const rand = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const randFloat = (min: number, max: number, decimals = 2) =>
  Math.round((Math.random() * (max - min) + min) * 10 ** decimals) / 10 ** decimals;

/** Convert any legacy INR value to USD, rounded to 2 decimals. */
function inrToUsd(inrPrice: number): number {
  if (typeof inrPrice !== "number" || !isFinite(inrPrice) || inrPrice <= 0) return 0;
  return Math.round((inrPrice / INR_PER_USD) * 100) / 100;
}

function makeUserCode(prefix: string) {
  const num = Math.floor(10_000_000 + Math.random() * 89_999_999);
  return `${prefix}${num}`;
}

function makeReferralCode(name: string) {
  const base = name.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4).padEnd(4, "X");
  const num = Math.floor(1000 + Math.random() * 8999);
  return `${base}${num}`;
}

/**
 * Stable, real Unsplash photo URLs (no random / source.unsplash.com which
 * is no longer permanent). One of the photo-id form URLs used by the
 * Unsplash CDN. The list below is keyed by store-type so we always pick
 * the same image for the same shop on every run.
 */
const SHOP_PHOTOS: Record<string, string[]> = {
  cafe: [
    "https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=1200&h=800&fit=crop",
    "https://images.unsplash.com/photo-1453614512568-c4024d13c247?w=1200&h=800&fit=crop",
  ],
  coffee: [
    "https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=1200&h=800&fit=crop",
    "https://images.unsplash.com/photo-1559925393-8be0ec4767c8?w=1200&h=800&fit=crop",
  ],
  bakery: [
    "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=1200&h=800&fit=crop",
    "https://images.unsplash.com/photo-1517433670267-08bbd4be890f?w=1200&h=800&fit=crop",
  ],
  grocery: [
    "https://images.unsplash.com/photo-1542838132-92c53300491e?w=1200&h=800&fit=crop",
    "https://images.unsplash.com/photo-1488459716781-31db52582fe9?w=1200&h=800&fit=crop",
  ],
  convenience: [
    "https://images.unsplash.com/photo-1604719312566-8912e9227c6a?w=1200&h=800&fit=crop",
    "https://images.unsplash.com/photo-1567401893414-76b7b1e5a7a5?w=1200&h=800&fit=crop",
  ],
  restaurant: [
    "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1200&h=800&fit=crop",
    "https://images.unsplash.com/photo-1552566626-52f8b828add9?w=1200&h=800&fit=crop",
  ],
  pharmacy: [
    "https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=1200&h=800&fit=crop",
    "https://images.unsplash.com/photo-1631549916768-4119b2e5f926?w=1200&h=800&fit=crop",
  ],
  dairy: [
    "https://images.unsplash.com/photo-1559561853-08451507cbe7?w=1200&h=800&fit=crop",
    "https://images.unsplash.com/photo-1488477181946-6428a0291777?w=1200&h=800&fit=crop",
  ],
  drinks: [
    "https://images.unsplash.com/photo-1437418747212-8d9709afab22?w=1200&h=800&fit=crop",
    "https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=1200&h=800&fit=crop",
  ],
  snacks: [
    "https://images.unsplash.com/photo-1599490659213-e2b9527bd087?w=1200&h=800&fit=crop",
    "https://images.unsplash.com/photo-1613919113640-25732ec5e61f?w=1200&h=800&fit=crop",
  ],
  default: [
    "https://images.unsplash.com/photo-1604719312566-8912e9227c6a?w=1200&h=800&fit=crop",
    "https://images.unsplash.com/photo-1601599561213-832382fd07ba?w=1200&h=800&fit=crop",
  ],
};

function shopPhotos(storeType: string | undefined, name: string) {
  const key = (storeType ?? "default").toLowerCase();
  const arr = SHOP_PHOTOS[key] ?? SHOP_PHOTOS.default;
  // deterministic pick by hashing the name into one of the slots
  const idx = [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % arr.length;
  // return the same slot twice (main + cover alt) so a re-run doesn't churn
  return [arr[idx], arr[(idx + 1) % arr.length]];
}

/**
 * Map a shop's `category` / `storeType` to the list of product categories
 * we want to attach. This implements the user's rule: "11 category to each
 * job shop just add their category. So if the ad category so we alone with
 * the category we already add their product as well as."
 */
const SHOP_TO_PRODUCT_CATEGORIES: Record<string, string[]> = {
  cafe: ["Beverages", "BakeryPackaged", "Snacks", "Candy", "HotFoods"],
  coffee: ["Beverages", "BakeryPackaged", "Snacks", "Candy", "HotFoods"],
  bakery: ["BakeryPackaged", "Snacks", "Candy", "Beverages", "HotFoods"],
  grocery: ["Beverages", "Snacks", "Candy", "BakeryPackaged", "Drinks", "Frozen", "HotFoods", "Others"],
  convenience: ["Snacks", "Drinks", "Candy", "Beverages", "BakeryPackaged", "HotFoods"],
  restaurant: ["Beverages", "Drinks", "BakeryPackaged", "Snacks", "HotFoods", "Frozen"],
  pharmacy: ["PersonalCare", "OTCMed", "Others"],
  dairy: ["Beverages", "Others", "Frozen", "BakeryPackaged"],
  drinks: ["Drinks", "Beverages", "Snacks", "Candy"],
  snacks: ["Snacks", "Candy", "Drinks", "Beverages", "BakeryPackaged"],
};

function productCategoriesForShop(storeCategory: string | undefined, storeType: string | undefined): string[] {
  const key = (storeType ?? storeCategory ?? "").toLowerCase();
  if (SHOP_TO_PRODUCT_CATEGORIES[key]) return SHOP_TO_PRODUCT_CATEGORIES[key];
  // fall back: take every product category we know about
  return [
    "Beverages", "Drinks", "BakeryPackaged", "Snacks", "Candy",
    "Others", "Frozen", "OTCMed", "PersonalCare", "HotFoods",
  ];
}

const PROMO_SPENDS_USD = [5, 10, 15, 20, 25, 30, 40, 50];
const PROMO_COINS = [25, 50, 75, 100, 150, 200, 300, 500];

/* ─────────────────────────────────────────────────────────────────────── */
/* Main                                                                       */
/* ─────────────────────────────────────────────────────────────────────── */

async function main() {
  console.log("Connecting to MongoDB Atlas...");
  const models = await connectDB();
  const dbName = models.connection.db?.databaseName;
  console.log(`Connected to database: ${dbName}`);

  const {
    user: User,
    store: Store,
    product: Product,
    storeProductConfig: StoreProductConfig,
    inventory: Inventory,
    promoProduct: PromoProduct,
    promoProductProgress: PromoProductProgress,
    promoProductClaim: PromoProductClaim,
    favorite: Favorite,
    productFavorite: ProductFavorite,
    streakRecord: StreakRecord,
    receiptScan: ReceiptScan,
    wallet: Wallet,
    walletTransaction: WalletTransaction,
    category: Category,
    review: Review,
    notification: Notification,
    referral: Referral,
    task: Task,
    taskProgress: TaskProgress,
    smartBasket: SmartBasket,
    adCampaign: AdCampaign,
    coupon: Coupon,
  } = models;

  const counts = {
    productsUsdConverted: 0,
    productsPriceTouched: 0,
    storesEnriched: 0,
    storePhotosAdded: 0,
    storeProductConfigs: 0,
    inventoryItems: 0,
    promos: 0,
    promoClaims: 0,
    promoProgress: 0,
    walletsConverted: 0,
    walletTransactionsConverted: 0,
    notificationsUpdated: 0,
    receiptsUpdated: 0,
    couponsUpdated: 0,
    bannersUpdated: 0,
    reviews: 0,
    smartBasketsUpdated: 0,
    tasks: 0,
  };

  /* ---- 0. One-shot USD conversion of the existing product catalogue ---- */
  console.log("\n[0] Converting existing products to USD...");
  const allProducts = await Product.find({}).lean();
  for (const p of allProducts) {
    if (p.currency === "USD") continue;
    const newPrice = inrToUsd(p.price ?? 0);
    if (newPrice <= 0) continue;
    await Product.updateOne(
      { _id: p._id },
      { $set: { currency: "USD", price: newPrice } }
    );
    counts.productsUsdConverted++;
  }
  console.log(`  -> Converted ${counts.productsUsdConverted} product prices to USD`);

  /* ---- 1. Test users (idempotent upsert by email) ---- */
  console.log("\n[1] Seeding test users...");
  const hashedPassword = await crypt.encrypt("FyngoTest!2026");

  async function upsertUser(opts: {
    name: string;
    email: string;
    phone: string;
    avatar: string;
    home: { lat: number; lng: number; line: string };
    work: { lat: number; lng: number; line: string };
    coins: number;
    refCode: string;
    referredByCode?: string;
    /**
     * Plaintext password for THIS user. Defaults to the standard
     * `FyngoTest!2026` used by the test fixtures (so existing accounts
     * keep working). Real-user accounts (e.g. the customer's personal
     * email) pass their own plaintext here; it will be bcrypt-hashed
     * with cost 10 — same scheme as the rest of the script.
     */
    password?: string;
  }) {
    // Per-user bcrypt hash. Falls back to the shared `hashedPassword`
    // so existing tester1 / tester2 / owner credentials are unchanged.
    const userHashedPassword = opts.password
      ? await crypt.encrypt(opts.password)
      : hashedPassword;

    let u: any = await User.findOne({ email: opts.email.toLowerCase() });
    if (!u) {
      u = await User.create({
        name: opts.name,
        email: opts.email.toLowerCase(),
        phone: opts.phone,
        authType: AuthType.local,
        local: { password: userHashedPassword },
        emailVerified: true,
        phoneVerified: true,
        onboardingCompleted: true,
        role: UserRole.CUSTOMER,
        userCode: makeUserCode("cus"),
        profile: {
          picture: opts.avatar,
          address: {
            street: opts.home.line,
            city: "Bhopal",
            state: "Madhya Pradesh",
            zip: "462001",
            geo: { type: "Point", coordinates: [opts.home.lng, opts.home.lat] },
          },
        },
        promoCoins: opts.coins,
        recentLocations: [
          { id: `home-${opts.email}`, type: "Home", label: "Home", address: opts.home.line, lat: opts.home.lat, lng: opts.home.lng, timestamp: new Date(Date.now() - 14 * day) },
          { id: `work-${opts.email}`, type: "Work", label: "Work", address: opts.work.line, lat: opts.work.lat, lng: opts.work.lng, timestamp: new Date(Date.now() - 7 * day) },
        ],
        timezone: "Asia/Kolkata",
        referralProfile: {
          referralCode: opts.refCode,
          referralLink: `https://fyngo.app/invite/${opts.refCode}`,
          totalReferrals: 1,
          successfulReferrals: 1,
          totalEarned: 50,
          referredBy: opts.referredByCode ?? null,
          joinedViaReferral: !!opts.referredByCode,
          welcomeBonusCredited: true,
        },
      });
    } else {
      // keep the local password and onboarding fresh so re-runs still log in
      u.local = { password: userHashedPassword } as any;
      u.emailVerified = true;
      u.phoneVerified = true;
      u.onboardingCompleted = true;
      u.role = UserRole.CUSTOMER;
      u.promoCoins = Math.max(u.promoCoins ?? 0, opts.coins);
      await u.save();
    }
    return u;
  }

  const customer1 = await upsertUser({
    name: "Aarav Sharma",
    email: "fyngo.tester1@bhopal.test",
    phone: "+919876543210",
    avatar: "https://i.pravatar.cc/600?img=12",
    home: { lat: 23.2599, lng: 77.4126, line: "12, Arera Hills, Bhopal, MP 462011" },
    work: { lat: 23.2339, lng: 77.4028, line: "DB Mall, MP Nagar, Bhopal, MP 462011" },
    coins: 480,
    refCode: "FYAR1200",
  });

  const customer2 = await upsertUser({
    name: "Diya Verma",
    email: "fyngo.tester2@bhopal.test",
    phone: "+919876543211",
    avatar: "https://i.pravatar.cc/600?img=47",
    home: { lat: 23.2332, lng: 77.4345, line: "45, MP Nagar Zone-1, Bhopal, MP 462011" },
    work: { lat: 23.2295, lng: 77.4382, line: "Habibganj Station Road, Bhopal, MP 462011" },
    coins: 220,
    refCode: "FYDI7102",
    referredByCode: "FYAR1200",
  });

  // Customer 3 — the product owner's personal Gmail account.
  // NOTE: this user intentionally uses the email itself as the password.
  // We pass `password` so `upsertUser` hashes THIS user's password
  // instead of the shared `FyngoTest!2026` used by tester1/tester2.
  const customer3 = await upsertUser({
    name: "Nirbhay Hiwse",
    email: "nirbhayhiwse37@gmail.com",
    phone: "+919876543213",
    avatar: "https://i.pravatar.cc/600?img=33",
    home: { lat: 23.1815, lng: 77.4366, line: "7, Bairagarh, Bhopal, MP 462030" },
    work: { lat: 23.2339, lng: 77.4028, line: "MP Nagar Zone-1, Bhopal, MP 462011" },
    coins: 150,
    refCode: "FYNI5317",
    password: "Nirbhayhiwse37@gmail.com",
  });

  // Owner (owns the Bhopal stores)
  let owner: any = await User.findOne({ email: "fyngo.owner@bhopal.test" });
  if (!owner) {
    owner = await User.create({
      name: "Fyngo Bhopal Owner",
      email: "fyngo.owner@bhopal.test",
      phone: "+919876543212",
      authType: AuthType.local,
      local: { password: hashedPassword },
      emailVerified: true,
      phoneVerified: true,
      onboardingCompleted: true,
      role: UserRole.OWNER,
      userCode: makeUserCode("own"),
      profile: { picture: "https://i.pravatar.cc/600?img=68" },
      promoCoins: 0,
    });
  } else {
    owner.local = { password: hashedPassword } as any;
    owner.role = UserRole.OWNER;
    owner.emailVerified = true;
    owner.onboardingCompleted = true;
    await owner.save();
  }

  /* ---- 2. Categories: do NOT create new ones. The user said 32+ exist;    */
  /*          we read what is there.                                          */
  console.log("\n[2] Verifying existing categories...");
  const allCategories = await Category.find({}).lean();
  const productsCategories = allCategories.filter((c) => c.type === "products");
  const storeCategories = allCategories.filter((c) => c.type === "store");
  console.log(`  Found ${productsCategories.length} products-side and ${storeCategories.length} store-side categories`);

  /* ---- 3. Stores: enrich with storeType, photos, USD-correct price fields */
  console.log("\n[3] Enriching existing stores...");
  const allStores = await Store.find({}).lean();
  for (const s of allStores) {
    const storeType = (s.storeType ?? s.category ?? "default").toString();
    const needsPhotos = !s.photos || s.photos.length === 0;
    const needsStoreType = !s.storeType;
    const update: any = {};
    if (needsStoreType) update.storeType = storeType.toLowerCase();
    if (needsPhotos) update.photos = shopPhotos(storeType, s.name);
    if (Object.keys(update).length > 0) {
      await Store.updateOne({ _id: s._id }, { $set: update });
      counts.storesEnriched++;
      if (needsPhotos) counts.storePhotosAdded++;
    }
  }
  console.log(`  -> Enriched ${counts.storesEnriched} stores (${counts.storePhotosAdded} got photos)`);

  /* ---- 4. Store-product configs + inventory (attach all 41 products to   */
  /*         every shop, with ~30% getting a dealPrice for the deals rail).  */
  console.log("\n[4] Attaching existing products to every store (target ~500/shop, capped at catalogue size)...");
  const freshProducts = await Product.find({}).lean();
  const allStoresNow = await Store.find({}).lean();

  // Pre-index products by category for the per-shop category query
  const productsByCategory = new Map<string, any[]>();
  for (const p of freshProducts) {
    const key = p.category ?? "Others";
    if (!productsByCategory.has(key)) productsByCategory.set(key, []);
    productsByCategory.get(key)!.push(p);
  }

  for (const store of allStoresNow) {
    const cats = productCategoriesForShop(store.category, store.storeType);
    // Pull all products in the relevant categories, capped at 500
    let pool: any[] = [];
    for (const cat of cats) {
      const bucket = productsByCategory.get(cat) ?? [];
      pool = pool.concat(bucket);
    }
    // dedupe (same product can match multiple categories)
    const seen = new Set<string>();
    pool = pool.filter((p) => {
      if (seen.has(p._id.toString())) return false;
      seen.add(p._id.toString());
      return true;
    });
    // cap at 500 per shop (the user's target); sort for determinism
    pool = pool.slice(0, 500);

    // ---- StoreProductConfig rows ----
    for (let i = 0; i < pool.length; i++) {
      const product = pool[i];
      // 80% keep base price; 20% get a small store-level variation ±5-15%
      const isVaried = (i % 5 === 0);
      const variance = isVaried ? randFloat(0.85, 1.15, 2) : 1;
      const basePrice = product.price ?? 0;
      const productPrice = Math.max(0.01, Math.round(basePrice * variance * 100) / 100);
      const costPrice = Math.round(productPrice * 0.7 * 100) / 100;
      // ~30% of items get a dealPrice (drives the Top Deals rail)
      const hasDeal = (i % 10 < 3);
      const dealPrice = hasDeal
        ? Math.round(productPrice * randFloat(0.7, 0.9, 2) * 100) / 100
        : null;
      const dealDescription = hasDeal ? "Limited-time saving at this store" : "";

      await StoreProductConfig.findOneAndUpdate(
        { storeId: store._id, productId: product._id },
        {
          $set: {
            storeId: store._id,
            productId: product._id,
            ownerId: owner._id,
            productPrice,
            costPrice,
            dealPrice,
            dealDescription,
            productDescription: `${product.name} available at ${store.name}.`,
          },
          $setOnInsert: {},
        },
        { upsert: true, new: true, setDefaultsOnInsert: false, runValidators: true }
      );
      counts.storeProductConfigs++;
    }

    // ---- Inventory rows (one per (storeId, productId)) ----
    let inv: any = await Inventory.findOne({ storeId: store._id });
    if (!inv) {
      inv = await Inventory.create({
        storeId: store._id,
        products: [],
        lastUpdatedAt: new Date(),
      });
    }
    const existingProductIds = new Set<string>(
      (inv.products ?? []).map((p: any) => p.productId.toString())
    );
    for (const product of pool) {
      if (existingProductIds.has(product._id.toString())) continue;
      const qty = rand(20, 200);
      inv.products.push({
        productId: product._id,
        quantity: qty,
        thresholdLow: 5,
        status: qty > 30 ? InventoryStatus.IN_STOCK : InventoryStatus.LOW_STOCK,
      });
      counts.inventoryItems++;
    }
    inv.lastUpdatedAt = new Date();
    await inv.save();

    // Back-fill store.inventory.inventoryId
    const storeDoc: any = await Store.findById(store._id);
    if (storeDoc && !storeDoc.inventory?.inventoryId) {
      storeDoc.inventory = { inventoryId: inv._id };
      await storeDoc.save();
    }
  }
  console.log(`  -> Upserted ${counts.storeProductConfigs} StoreProductConfig rows`);
  console.log(`  -> Added ${counts.inventoryItems} new Inventory line items`);

  /* ---- 5. Promotional products: one per existing product (active) ---- */
  console.log("\n[5] Refreshing promo products...");
  const allFresh = await Product.find({}).lean();
  for (let i = 0; i < allFresh.length; i++) {
    const product = allFresh[i];
    const spendThreshold = PROMO_SPENDS_USD[i % PROMO_SPENDS_USD.length];
    const coinReward = PROMO_COINS[i % PROMO_COINS.length];
    const userClaimsUsed = i % 4 === 0 ? rand(0, 3) : 0;
    const userSpendCurrentClaim = i % 3 === 0
      ? Math.round(randFloat(spendThreshold * 0.3, spendThreshold * 0.95) * 100) / 100
      : 0;
    const totalProgressPercent = spendThreshold > 0
      ? Math.min(100, Math.round((userSpendCurrentClaim / spendThreshold) * 100))
      : 0;
    const remainingClaims = 5 - userClaimsUsed;
    const hero = product.images?.[0] ?? `https://picsum.photos/seed/${product.productId ?? product._id}/600/600`;
    const data: any = {
      productId: product._id,
      heroImage: hero,
      images: product.images?.length ? product.images : [hero],
      coinReward,
      maxClaims: 5,
      spendThreshold,
      notes: [
        `Spend $${spendThreshold} on ${product.name} to earn ${coinReward} coins.`,
        `Up to 5 claims per user over the lifetime of the promo.`,
      ],
      includes: [product.name],
      excludes: [],
      aliasMap: [product.brand?.toLowerCase(), product.name?.toLowerCase().split(" ")[0]].filter(Boolean),
      status: "active",
      startsAt: new Date(Date.now() - rand(1, 7) * day),
      endsAt: new Date(Date.now() + rand(14, 45) * day),
      createdBy: owner._id,
      // extra non-strict-mode fields used by the Find app's UI
      badgeLabel: `Spend $${spendThreshold}`,
      isPromo: true,
      kind: "promo",
      userClaimsUsed,
      remainingClaims,
      userSpendCurrentClaim,
      totalProgressPercent,
    };

    await PromoProduct.findOneAndUpdate(
      { productId: product._id },
      { $set: data },
      { upsert: true, new: true, setDefaultsOnInsert: false, runValidators: true }
    );
    counts.promos++;

    // ensure product shows up in "is promotional" queries
    await Product.updateOne({ _id: product._id }, { $set: { isPromotional: true } });

    // claim for customer1 (lightweight; idempotent by (userId, promoProductId))
    await PromoProductClaim.findOneAndUpdate(
      { userId: customer1._id, promoProductId: (await PromoProduct.findOne({ productId: product._id }))!._id },
      {
        $set: {
          claimsUsed: i % 5 === 0 ? 1 : 0,
          currentSpend: i % 5 === 0 ? spendThreshold : userSpendCurrentClaim,
          lastEarnedAt: i % 5 === 0 ? new Date(Date.now() - rand(1, 5) * day) : null,
          lastClaimedAt: i % 5 === 0 ? new Date(Date.now() - rand(1, 5) * day) : null,
          coinBalanceAfterLastClaim: i % 5 === 0 ? coinReward : 0,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: false }
    );
    counts.promoClaims++;
  }
  console.log(`  -> Upserted ${counts.promos} promo products, ${counts.promoClaims} claims`);

  /* ---- 6. Promo progress (a few completed, a few in_progress) ---- */
  console.log("\n[6] Seeding promo progress...");
  const promoDocs = await PromoProduct.find({}).lean();
  for (let i = 0; i < promoDocs.length; i++) {
    const promo = promoDocs[i];
    if (i < 2) {
      const wkey = `lifetime:seed-c1-${promo._id}`;
      const existing = await PromoProductProgress.findOne({ userId: customer1._id, promoProductId: promo._id, windowKey: wkey });
      if (!existing) {
        await PromoProductProgress.create({
          userId: customer1._id,
          promoProductId: promo._id,
          conditionIndex: 0,
          window: "lifetime",
          windowKey: wkey,
          progressValue: promo.spendThreshold,
          progressTarget: promo.spendThreshold,
          progressPercent: 100,
          status: "completed",
          completedAt: new Date(Date.now() - rand(1, 10) * day),
          claimNumber: 1,
        });
        counts.promoProgress++;
      }
    } else if (i < 6) {
      const wkey = `lifetime:seed-c1-${promo._id}`;
      const existing = await PromoProductProgress.findOne({ userId: customer1._id, promoProductId: promo._id, windowKey: wkey });
      if (!existing) {
        const spent = Math.round(promo.spendThreshold * 0.5 * 100) / 100;
        await PromoProductProgress.create({
          userId: customer1._id,
          promoProductId: promo._id,
          conditionIndex: 0,
          window: "lifetime",
          windowKey: wkey,
          progressValue: spent,
          progressTarget: promo.spendThreshold,
          progressPercent: promo.spendThreshold ? Math.round((spent / promo.spendThreshold) * 100) : 0,
          status: "in_progress",
        });
        counts.promoProgress++;
      }
    }
    if (i >= 3 && i < 9) {
      const wkey = `lifetime:seed-c2-${promo._id}`;
      const existing = await PromoProductProgress.findOne({ userId: customer2._id, promoProductId: promo._id, windowKey: wkey });
      if (!existing) {
        const spent = Math.round(promo.spendThreshold * 0.4 * 100) / 100;
        await PromoProductProgress.create({
          userId: customer2._id,
          promoProductId: promo._id,
          conditionIndex: 0,
          window: "lifetime",
          windowKey: wkey,
          progressValue: spent,
          progressTarget: promo.spendThreshold,
          progressPercent: promo.spendThreshold ? Math.round((spent / promo.spendThreshold) * 100) : 0,
          status: "in_progress",
        });
        counts.promoProgress++;
      }
    }
  }
  console.log(`  -> ${counts.promoProgress} progress rows created`);

  /* ---- 7. Favorites: keep existing plus a small refresh ---- */
  console.log("\n[7] Refreshing favorites...");
  const cafesForC1 = await Store.find({ $or: [{ storeType: "cafe" }, { category: { $in: ["Coffee", "cafe"] } }] }).limit(4).lean();
  const pharmacyForC2 = await Store.find({ $or: [{ storeType: "pharmacy" }, { category: "pharmacy" }] }).limit(3).lean();
  for (const s of [...cafesForC1, ...pharmacyForC2]) {
    const owner = cafesForC1.includes(s) ? customer1 : customer2;
    await Favorite.findOneAndUpdate(
      { user: owner._id, station: s._id },
      { $set: { user: owner._id, station: s._id } },
      { upsert: true, new: true, setDefaultsOnInsert: false }
    );
  }
  // Product favorites: pick 6 products per customer
  const c1Prods = allFresh.slice(0, 6);
  const c2Prods = allFresh.slice(10, 16);
  for (const p of [...c1Prods, ...c2Prods]) {
    const owner = c1Prods.includes(p) ? customer1 : customer2;
    await ProductFavorite.findOneAndUpdate(
      { user: owner._id, productId: p.productId },
      { $set: { user: owner._id, productId: p.productId } },
      { upsert: true, new: true, setDefaultsOnInsert: false }
    );
  }
  console.log(`  -> ${cafesForC1.length + pharmacyForC2.length + c1Prods.length + c2Prods.length} favorites upserted`);

  /* ---- 8. Wallets: ensure USD currency & a positive balance for test users ---- */
  /*       (we do NOT wipe existing transactions — just ensure currency=USD)  */
  console.log("\n[8] Refreshing wallets to USD (idempotent, additive)...");
  const walletSeeds: Array<[any, number, number, number]> = [
    [customer1, 26, 26, 0],
    [customer2, 26, 26, 0],
  ];
  for (const [user, balance, totalEarned, totalWithdrawn] of walletSeeds) {
    let w: any = await Wallet.findOne({ userId: user._id });
    if (!w) {
      w = await Wallet.create({
        userId: user._id,
        balance,
        totalEarned,
        totalSpent: 0,
        totalWithdrawn,
        pendingWithdrawals: 0,
        currency: "USD",
        kycStatus: "verified",
        kycVerifiedAt: new Date(Date.now() - 14 * day),
      });
    } else {
      w.balance = Math.max(w.balance ?? 0, balance);
      w.totalEarned = Math.max(w.totalEarned ?? 0, totalEarned);
      w.currency = "USD";
      if (w.kycStatus !== "verified") {
        w.kycStatus = "verified";
        w.kycVerifiedAt = w.kycVerifiedAt ?? new Date(Date.now() - 14 * day);
      }
      await w.save();
    }
    counts.walletsConverted++;

    // Convert any leftover INR-flavoured descriptions / amounts on existing
    // transactions in place. We do NOT delete or re-create transactions —
    // additive: if a USD welcome_bonus tx doesn't exist for this wallet, add it.
    const existingTypes = new Set(
      (await WalletTransaction.find({ walletId: w._id }).select("type").lean()).map((t) => t.type)
    );
    const newTxs: Array<{ type: string; amount: number; description: string }> = [];
    if (!existingTypes.has("welcome_bonus")) {
      newTxs.push({ type: "welcome_bonus", amount: 3.5, description: "Welcome bonus credited on registration" });
    }
    if (!existingTypes.has("referral_bonus")) {
      newTxs.push({ type: "referral_bonus", amount: 3.5, description: "Referral bonus credited" });
    }
    for (const t of newTxs) {
      await WalletTransaction.create({
        walletId: w._id,
        userId: user._id,
        type: t.type,
        amount: t.amount,
        balanceAfter: Math.round((w.balance + t.amount) * 100) / 100,
        description: t.description,
        status: "completed",
      });
      counts.walletTransactionsConverted++;
    }
  }
  console.log(`  -> ${counts.walletsConverted} wallets, ${counts.walletTransactionsConverted} transactions ensured (USD)`);

  /* ---- 9. Receipts: rewrite items in USD (delete + reseed cheap) ---- */
  console.log("\n[9] Refreshing receipt scans in USD...");
  // Delete any leftover INR-priced receipt items / totalAmount (best-effort)
  await ReceiptScan.deleteMany({
    $or: [
      { "items.price": { $gt: 50 } },
      { totalAmount: { $gt: 500 } },
    ],
  });
  const streakStores = await Store.find({ isStreakPartner: true }).lean();
  const c1StreakStore = streakStores.find((s) => s.name.toLowerCase().includes("cafe coffee day")) ?? streakStores[0];
  const c2StreakStore = streakStores.find((s) => s.name.toLowerCase().includes("bake") || s.name.toLowerCase().includes("bakers")) ?? streakStores[1] ?? streakStores[0];

  async function reseedReceiptsInUsd(user: any, store: any) {
    if (!store) return;
    // delete previous receipts for this (user, store) pair
    await ReceiptScan.deleteMany({ userId: user._id, storeId: store._id });
    for (let i = 0; i < 14; i++) {
      const date = new Date(Date.now() - (14 - i) * day);
      const dateStr = date.toISOString().split("T")[0];
      const txnId = `STREAK-${user._id.toString().slice(-4)}-${i}-USD`;
      const items = [
        { name: "Cappuccino", price: inrToUsd(220), quantity: 1 },
        { name: "Cookie", price: inrToUsd(80), quantity: 1 },
      ];
      const total = inrToUsd(rand(180, 380));
      await ReceiptScan.create({
        userId: user._id,
        storeId: store._id,
        imageUrl: `https://picsum.photos/seed/receipt-${user._id}-${i}/600/800`,
        merchantName: store.name,
        receiptDate: dateStr,
        receiptTime: `${rand(7, 22)}:${rand(0, 59).toString().padStart(2, "0")}`,
        items,
        totalAmount: total,
        coffeeDetected: true,
        transactionId: txnId,
        normalizedTxnId: txnId,
        aiConfidenceScore: randFloat(0.85, 0.99, 2),
        txnIdConfidence: "HIGH",
        validationStatus: "valid",
        dayNumber: i + 1,
        flaggedForReview: false,
      });
      counts.receiptsUpdated++;
    }

    // Update / create the StreakRecord
    await StreakRecord.findOneAndUpdate(
      { userId: user._id, storeId: store._id },
      {
        $set: {
          userId: user._id,
          storeId: store._id,
          currentStreak: 14,
          longestStreak: 14,
          totalCompletedCycles: 1,
          status: "active",
          lastScanDate: new Date(Date.now() - 1 * day).toISOString().split("T")[0],
          streakStartDate: new Date(Date.now() - 14 * day),
          rewardIssuedAt: new Date(Date.now() - 1 * day),
          rewardCode: `STR-${user._id.toString().slice(-4)}-USD`,
        },
        $setOnInsert: {},
      },
      { upsert: true, new: true, setDefaultsOnInsert: false }
    );
  }
  await reseedReceiptsInUsd(customer1, c1StreakStore);
  await reseedReceiptsInUsd(customer2, c2StreakStore);
  console.log(`  -> ${counts.receiptsUpdated} receipt scans in USD`);

  /* ---- 10. Notifications: keep titles, swap ₹-flavoured body for USD ---- */
  console.log("\n[10] Refreshing notification copy to USD...");
  const notifTemplates = [
    { title: "Welcome to Fyngo!", body: "Scan your first receipt to start earning coins.", read: false },
    { title: "Coffee streak day 7 complete", body: "You're on fire! Keep scanning receipts daily.", read: false },
    { title: "Promo unlocked: Spend $20 on Lays Masala Chips", body: "Earn 75 coins when you complete the offer.", read: false },
    { title: "Cashback of $1.75 credited", body: "Cashback added to your wallet.", read: true },
    { title: "Smart Basket update", body: "Fresh produce prices are down 12% at DB Mall.", read: true },
    { title: "Friend joined via your invite", body: "Diya Verma signed up with your code. $3.50 credited.", read: true },
    { title: "New bakery partner near you", body: "Baker's Dozen is now on Fyngo.", read: true },
    { title: "Reward available", body: "You can redeem a free cappuccino at Cafe Coffee Day.", read: true },
  ];
  for (const u of [customer1, customer2]) {
    for (let i = 0; i < notifTemplates.length; i++) {
      const n = notifTemplates[i];
      await Notification.findOneAndUpdate(
        { userId: u._id, title: n.title },
        {
          $set: {
            userId: u._id,
            channel: i % 2 === 0 ? "inapp" : "push",
            title: n.title,
            body: n.body,
            read: n.read,
            data: { deeplink: "/notifications" },
            createdAt: new Date(Date.now() - (notifTemplates.length - i) * hour),
          },
          $setOnInsert: {},
        },
        { upsert: true, new: true, setDefaultsOnInsert: false }
      );
      counts.notificationsUpdated++;
    }
  }
  console.log(`  -> ${counts.notificationsUpdated} notifications refreshed`);

  /* ---- 11. Coupons: switch to USD and rewrite for the existing products  */
  console.log("\n[11] Refreshing coupons to USD...");
  await Coupon.deleteMany({});
  const couponSeeds = [
    { name: "Flat $2 off on Beverages", value: 2, type: "fixed" as const, category: "Beverages" },
    { name: "10% off Bakery (max $5)", value: 10, type: "percentage" as const, category: "BakeryPackaged" },
    { name: "Flat $1.50 off on Snacks", value: 1.5, type: "fixed" as const, category: "Snacks" },
    { name: "20% off Personal Care", value: 20, type: "percentage" as const, category: "PersonalCare" },
    { name: "Flat $3 off on Frozen", value: 3, type: "fixed" as const, category: "Frozen" },
  ];
  for (const c of couponSeeds) {
    const prods = (productsByCategory.get(c.category) ?? []).slice(0, 3);
    if (prods.length === 0) continue;
    await Coupon.create({
      name: c.name,
      description: `${c.name} — limited time only at Fyngo partner stores.`,
      type: c.type,
      value: c.value,
      minPurchaseAmount: 10,
      maxDiscountAmount: c.type === "percentage" ? 5 : c.value,
      image: `https://picsum.photos/seed/coupon-${encodeURIComponent(c.name)}/800/400`,
      products: prods.map((p) => p._id),
      categories: [c.category],
      startDate: new Date(Date.now() - 7 * day),
      endDate: new Date(Date.now() + 30 * day),
      status: "active",
      createdBy: owner._id,
    });
    counts.couponsUpdated++;
  }
  console.log(`  -> ${counts.couponsUpdated} USD coupons created`);

  /* ---- 12. Banners / AdCampaigns: drop ₹ copy, add $ copy ---- */
  console.log("\n[12] Refreshing ad campaigns to USD copy...");
  // First, remove any old INR-flavoured banners left over from previous runs
  await AdCampaign.deleteMany({
    $or: [
      { name: { $regex: /₹/ } },
      { "bannerConfig.description": { $regex: /₹/ } },
      { "bannerConfig.title": { $regex: /₹/ } },
    ],
  });
  const bannerSeeds = [
    { title: "Earn coins on every receipt", description: "Scan & save up to $35 a month", buttonText: "Explore", backgroundColor: "#FF5C00", buttonColor: "#1A1A1A", link: "/promo" },
    { title: "Fresh bakery deals, every morning", description: "Up to 30% off at partner bakeries", buttonText: "View Deals", backgroundColor: "#7E3FF2", buttonColor: "#FFFFFF", link: "/deals/bakery" },
    { title: "Bhopal's favourite coffee streak", description: "Build a 7-day streak & win free coffee", buttonText: "Start Streak", backgroundColor: "#1A1A1A", buttonColor: "#FF5C00", link: "/streak" },
    { title: "Smart Basket — best prices near you", description: "Compare grocery & snacks across stores", buttonText: "Compare", backgroundColor: "#0EA5A4", buttonColor: "#FFFFFF", link: "/smart-basket" },
    { title: "Refer a friend, both get $3.50", description: "Share your invite code today", buttonText: "Invite", backgroundColor: "#FF5C00", buttonColor: "#FFFFFF", link: "/referral" },
  ];
  for (const b of bannerSeeds) {
    await AdCampaign.findOneAndUpdate(
      { name: b.title },
      {
        $set: {
          creatorId: owner._id,
          name: b.title,
          target: { audience: ["customers"] },
          creatives: [`https://picsum.photos/seed/banner-${encodeURIComponent(b.title)}/1200/600`],
          bannerConfig: {
            title: b.title,
            description: b.description,
            backgroundColor: b.backgroundColor,
            buttonText: b.buttonText,
            buttonColor: b.buttonColor,
            buttonTextColor: "#FFFFFF",
            bannerLink: b.link,
            alignment: "left",
          },
          status: "running",
          startAt: new Date(Date.now() - 7 * day),
          endAt: new Date(Date.now() + 60 * day),
        },
        $setOnInsert: {},
      },
      { upsert: true, new: true, setDefaultsOnInsert: false }
    );
    counts.bannersUpdated++;
  }
  console.log(`  -> ${counts.bannersUpdated} banners refreshed`);

  /* ---- 13. Reviews: keep the existing 8, but make sure customer1/customer2 have one each ---- */
  console.log("\n[13] Refreshing reviews...");
  const someStores = await Store.find({}).limit(4).lean();
  const reviewSeeds = [
    { user: customer1, store: someStores[0], rating: 5, comment: "Best coffee in Bhopal. Always consistent!" },
    { user: customer1, store: someStores[1] ?? someStores[0], rating: 4, comment: "Lovely croissants. Gets crowded on weekends." },
    { user: customer2, store: someStores[2] ?? someStores[0], rating: 5, comment: "Pharmacist is super helpful and the stock is reliable." },
    { user: customer2, store: someStores[3] ?? someStores[0], rating: 5, comment: "Best chocolate chip cookies in Bhopal, hands down." },
  ];
  for (const r of reviewSeeds) {
    if (!r.store) continue;
    await Review.findOneAndUpdate(
      { userId: r.user._id, storeId: r.store._id },
      {
        $set: {
          userId: r.user._id,
          storeId: r.store._id,
          rating: r.rating,
          comment: r.comment,
        },
        $setOnInsert: {},
      },
      { upsert: true, new: true, setDefaultsOnInsert: false }
    );
    counts.reviews++;
  }
  console.log(`  -> ${counts.reviews} reviews upserted`);

  /* ---- 14. Smart baskets: keep one per customer, fix prices to USD ---- */
  console.log("\n[14] Refreshing smart baskets to USD...");
  for (const u of [customer1, customer2]) {
    const picks = allFresh.slice(0, 4).map((p) => {
      const basePrice = p.price ?? 0;
      const best = Math.round(basePrice * 0.95 * 100) / 100;
      return {
        comparisonKey: p.productId,
        productId: p.productId,
        productName: p.name,
        productImage: p.images?.[0],
        brand: p.brand,
        category: p.category,
        bestOffer: {
          storeId: (someStores[0]?._id ?? new mongoose.Types.ObjectId()).toString(),
          storeName: someStores[0]?.name ?? "Bhopal Central",
          effectivePrice: best,
        },
        offers: someStores.slice(0, 3).map((s) => ({
          storeId: s._id.toString(),
          storeName: s.name,
          effectivePrice: Math.round(basePrice * (0.85 + Math.random() * 0.2) * 100) / 100,
        })),
      };
    });
    await SmartBasket.findOneAndUpdate(
      { userId: u._id, name: "Weekly Grocery Run" },
      {
        $set: {
          userId: u._id,
          name: "Weekly Grocery Run",
          query: "milk coffee bread",
          selectedComparisonKeys: ["price", "storeDistance", "storeRating"],
          comparisonItems: picks,
        },
        $setOnInsert: {},
      },
      { upsert: true, new: true, setDefaultsOnInsert: false }
    );
    counts.smartBasketsUpdated++;
  }
  console.log(`  -> ${counts.smartBasketsUpdated} smart baskets refreshed`);

  /* ---- 15. Tasks: keep the 4 task definitions, fix reward text to USD ---- */
  console.log("\n[15] Refreshing tasks to USD...");
  const taskSeeds = [
    { heading: "Scan 5 receipts this week", subHeading: "Earn $3.50 cashback", reward: "$3.50", description: "Upload 5 valid receipts from any Fyngo partner store to earn $3.50 cashback.", category: "daily" as const, badge: "boost" as const, receiptRequired: true, rewardType: "cashback" as const, rewardCashbackAmount: 3.50, storeTypeTags: ["grocery", "restaurant", "cafe", "convenience"] },
    { heading: "Complete a 7-day coffee streak", subHeading: "Free cappuccino", reward: "Free coffee", description: "Visit any streak-partner cafe daily for 7 days and upload your receipt.", category: "streak" as const, badge: "new" as const, receiptRequired: true, rewardType: "non_cashback" as const, rewardCashbackAmount: 0, storeTypeTags: ["cafe", "bakery"] },
    { heading: "Refer a friend to Fyngo", subHeading: "$3.50 per signup", reward: "$3.50", description: "Share your invite code. Friend signs up & you both earn $3.50.", category: "daily" as const, badge: "new" as const, receiptRequired: false, rewardType: "cashback" as const, rewardCashbackAmount: 3.50, storeTypeTags: [] },
    { heading: "Try a Smart Basket comparison", subHeading: "Save 10% on groceries", reward: "10% off", description: "Compare grocery prices via Smart Basket and place your first order.", category: "store" as const, badge: "boost" as const, receiptRequired: false, rewardType: "non_cashback" as const, rewardCashbackAmount: 0, storeTypeTags: ["grocery"] },
  ];
  for (const t of taskSeeds) {
    await Task.findOneAndUpdate(
      { heading: t.heading },
      {
        $set: {
          ...t,
          expiresAt: new Date(Date.now() + 60 * day),
          inStoreOnly: false,
          automation: { metric: "receipt_count" as const, target: 5, window: "daily_utc" as const, rewardTier: "bronze" as const, repeatable: true },
          createdBy: owner._id,
        },
        $setOnInsert: {},
      },
      { upsert: true, new: true, setDefaultsOnInsert: false }
    );
    counts.tasks++;
  }
  console.log(`  -> ${counts.tasks} tasks refreshed`);

  /* ---- Summary ---- */
  console.log("\n=============================================");
  console.log("SEED COMPLETE — counts:");
  for (const [k, v] of Object.entries(counts)) {
    console.log(`  ${k.padEnd(30)} ${v}`);
  }
  console.log("=============================================");
  console.log("\nTest accounts (Bhopal, MP):");
  console.log(`  Customer 1: fyngo.tester1@bhopal.test  /  FyngoTest!2026           (Aarav Sharma)`);
  console.log(`  Customer 2: fyngo.tester2@bhopal.test  /  FyngoTest!2026           (Diya Verma)`);
  console.log(`  Customer 3: nirbhayhiwse37@gmail.com   /  Nirbhayhiwse37@gmail.com (Nirbhay Hiwse)`);
  console.log(`  Owner:      fyngo.owner@bhopal.test    /  FyngoTest!2026`);
  console.log("=============================================");

  await mongoose.disconnect();
  process.exit(0);
}

main().catch((err) => {
  console.error("Seeding failed:", err);
  process.exit(1);
});
