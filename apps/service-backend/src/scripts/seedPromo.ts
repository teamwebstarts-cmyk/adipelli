/**
 * Seed N demo Promotional Products so the admin Progress tab and the
 * Finder app have data to render end-to-end.
 *
 * Usage:
 *   pnpm --filter service-backend exec ts-node src/scripts/seedPromo.ts
 *
 * Idempotent: if a promo for the same productId already exists, the
 * existing row is left alone (matches the productId unique index on the
 * PromoProduct collection).
 */
import { connectDB } from "../database/src";

interface SeedSpec {
  /** 1-based offset; affects amounts/coins/ids for variety. */
  i: number;
  productName: string;
  upc: string;
  coinReward: number;
  spendThreshold: number;
  maxClaims: number;
  includes: string[];
  startsInDays: number;
  endsInDays: number;
}

const SAMPLES: SeedSpec[] = [
  {
    i: 0,
    productName: "Artisan Coffee Beans 12oz",
    upc: "0123456789012",
    coinReward: 10,
    spendThreshold: 5,
    maxClaims: 5,
    includes: ["Single-origin", "Roasted in NYC"],
    startsInDays: -7,
    endsInDays: 60,
  },
  {
    i: 1,
    productName: "Cold-Pressed Orange Juice 16oz",
    upc: "0123456789013",
    coinReward: 15,
    spendThreshold: 6,
    maxClaims: 4,
    includes: ["No added sugar"],
    startsInDays: -3,
    endsInDays: 30,
  },
  {
    i: 2,
    productName: "Sourdough Loaf 800g",
    upc: "0123456789014",
    coinReward: 20,
    spendThreshold: 7,
    maxClaims: 6,
    includes: ["Naturally leavened"],
    startsInDays: 0,
    endsInDays: 90,
  },
  {
    i: 3,
    productName: "Dark Chocolate 85% 100g",
    upc: "0123456789015",
    coinReward: 25,
    spendThreshold: 8,
    maxClaims: 3,
    includes: ["Single-origin Ecuador"],
    startsInDays: 0,
    endsInDays: 45,
  },
  {
    i: 4,
    productName: "Greek Yogurt 500g",
    upc: "0123456789016",
    coinReward: 12,
    spendThreshold: 5,
    maxClaims: 5,
    includes: ["Whole milk", "Probiotic"],
    startsInDays: 0,
    endsInDays: 30,
  },
];

const seed = async (): Promise<void> => {
  try {
    console.log("Connecting to database...");
    const models = await connectDB();
    const Product = models.product;
    const PromoProduct = models.promoProduct;
    const User = models.user;
    const adminUser = await User.findOne({ role: "admin" });

    if (!adminUser) {
      console.error(
        "No admin user found. Create one first (e.g. via the admin signup page)."
      );
      process.exit(1);
    }

    let created = 0;
    let skipped = 0;
    for (const s of SAMPLES) {
      let product = await Product.findOne({ upc: s.upc });
      if (!product) {
        product = await Product.create({
          name: s.productName,
          upc: s.upc,
          price: s.spendThreshold * 2,
          isPromotional: false,
        });
        console.log(`  + created Product ${product._id} (${s.productName})`);
      }

      const existing = await PromoProduct.findOne({ productId: product._id });
      if (existing) {
        console.log(`  = skip — promo already exists for ${s.productName}`);
        skipped += 1;
        continue;
      }

      const startsAt = new Date(Date.now() + s.startsInDays * 86_400_000);
      const endsAt = new Date(Date.now() + s.endsInDays * 86_400_000);
      await PromoProduct.create({
        productId: product._id,
        title: `${s.productName} — Promotional`,
        description: `Earn ${s.coinReward} coins per $${s.spendThreshold} you spend on ${s.productName}.`,
        heroImage: undefined,
        images: [],
        coinReward: s.coinReward,
        maxClaims: s.maxClaims,
        spendThreshold: s.spendThreshold,
        currency: "USD",
        cooldownWindow: "lifetime",
        conditions: [
          {
            kind: "spend_amount_total",
            target: s.spendThreshold,
            window: "lifetime",
            description: `Spend $${s.spendThreshold} on ${s.productName}.`,
          },
        ],
        includes: s.includes,
        excludes: [],
        aliasMap: [],
        status: "active",
        startsAt,
        endsAt,
        createdBy: adminUser._id,
      });
      created += 1;
      console.log(`  + created promo for ${s.productName}`);
    }

    console.log(`\nSeed done. created=${created} skipped=${skipped}`);
    process.exit(0);
  } catch (err) {
    console.error("Seed failed:", err);
    process.exit(1);
  }
};

seed();
