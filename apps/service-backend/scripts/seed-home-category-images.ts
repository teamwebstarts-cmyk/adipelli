/**
 * Seeds store categories with FYNGO illustration keys.
 * Run: pnpm --filter service-backend exec ts-node scripts/seed-home-category-images.ts
 */
import mongoose from "mongoose";

const MONGO_URI = process.env.MONGO_DEV_URI || process.env.MONGO_URI || "mongodb://127.0.0.1:27017/adipelli";

const CATEGORY_SEEDS = [
  { name: "Grocery", illustrationKey: "grocery", filterKey: "grocery", sortOrder: 1, bgGradient: "#fff3ea" },
  { name: "Snacks", illustrationKey: "snacks", filterKey: "snacks", sortOrder: 2, bgGradient: "#dff6ff" },
  { name: "Bakery", illustrationKey: "bakery", filterKey: "bakery", sortOrder: 3, bgGradient: "#ffe8e3" },
  { name: "Dairy", illustrationKey: "dairy", filterKey: "dairy", sortOrder: 4, bgGradient: "#ecffea" },
  { name: "Drinks", illustrationKey: "drinks", filterKey: "drinks", sortOrder: 5, bgGradient: "#f5e8ff" },
  { name: "Coffee", illustrationKey: "coffee", filterKey: "coffee", sortOrder: 6, bgGradient: "#ebdcd0" },
];

async function main() {
  await mongoose.connect(MONGO_URI);
  const Category = mongoose.connection.collection("categories");
  for (const seed of CATEGORY_SEEDS) {
    const existing = await Category.findOne({ name: seed.name, type: { $in: ["store", "stores"] } });
    if (existing) {
      await Category.updateOne({ _id: existing._id }, { $set: seed });
      console.log(`Updated: ${seed.name}`);
    } else {
      await Category.insertOne({ ...seed, type: "store", icon: "" });
      console.log(`Created: ${seed.name}`);
    }
  }
  await mongoose.disconnect();
}

main().catch((e) => { console.error(e); process.exit(1); });
