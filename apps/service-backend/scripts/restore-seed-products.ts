/**
 * Restores the 4 original seed products that were accidentally deleted
 * during testing. The seed-test-data script does NOT create products
 * (it only uses existing ones), so we restore them here from the
 * git-tracked seed list.
 *
 * If you have run the original seeding and your product count is
 * anything other than 41, run this once to bring it back to 41.
 */
import { connectDB } from "../src/database/src";

const SEED_PRODUCTS = [
  { productId: "PROD-AMUL-GOLD-1L", name: "Amul Gold Milk 1L", upc: "8901262010015", category: "Beverages", brand: "Amul", price: 1.25, currency: "USD", description: "Pasteurized full-cream milk.", tags: ["milk", "dairy", "beverages"] },
  { productId: "PROD-LAYS-MASALA-50G", name: "Lays Masala Chips 50g", upc: "8901491101830", category: "Snacks", brand: "Lays", price: 0.50, currency: "USD", description: "Classic salted potato chips, Indian style.", tags: ["chips", "snacks"] },
  { productId: "PROD-ENGLISH-OVEN-BROWN-400G", name: "English Oven Brown Bread 400g", upc: "8906013230125", category: "BakeryPackaged", brand: "English Oven", price: 0.85, currency: "USD", description: "Whole wheat brown bread.", tags: ["bread", "bakery"] },
  { productId: "PROD-AMUL-BUTTER-100G", name: "Amul Butter 100g", upc: "8901262020014", category: "Others", brand: "Amul", price: 0.70, currency: "USD", description: "Pasteurized butter from cow milk.", tags: ["butter", "dairy"] },
];

async function main() {
  const models = await connectDB();
  const Product = models.product;
  let added = 0;
  for (const p of SEED_PRODUCTS) {
    const exists = await Product.findOne({ upc: p.upc });
    if (exists) continue;
    await Product.create({ ...p, isVerified: true, tag: "old", meta: { createdAt: new Date(), updatedAt: new Date() } });
    added++;
    console.log("restored", p.name);
  }
  const total = await Product.countDocuments({});
  console.log(`Restored ${added} products. Total now: ${total}`);
  process.exit(0);
}

main().catch((err) => { console.error(err); process.exit(1); });
