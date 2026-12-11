/**
 * scripts/seed-demo-mock.ts
 *
 * Seeds the minimum dataset the Finder (React Native consumer app) home feed
 * needs to render something meaningful for a client review:
 *
 *   - store categories  (Category.type === "store")
 *   - verified, active stores around Bhopal, MP (so the geo feed works)
 *   - one Inventory per store  (so the store detail screen has products)
 *   - StoreProductConfig rows  (so prices / deals resolve per store)
 *
 * The existing scripts/seed-test-data.ts script assumes stores already exist
 * and never creates them, so on a fresh database it produces zero stores and
 * an empty home feed. This script fills that gap.
 *
 * Idempotent: stores are keyed by name + city, inventories by storeId, and
 * store-product-configs by the (storeId, productId) unique index.
 *
 * Usage:
 *   pnpm --filter service-backend exec ts-node scripts/seed-demo-mock.ts
 */

import { connectDB } from "../src/database/src";
import { StoreStatus } from "@adipeli/shared-types/src/store";
import { InventoryStatus } from "@adipeli/shared-types/src/inventory";

// Bhopal city centre. Every demo store is placed within ~6 km of this point so
// the home feed's default 15 km radius always finds them.
const BHOPAL_CENTER = { lat: 23.2599, lng: 77.4126 };

type DemoStore = {
  name: string;
  category: string;
  storeType: string;
  offsetLat: number;
  offsetLng: number;
  address: string;
  phone: string;
  isStreakPartner?: boolean;
  promoLabel?: string;
  rating: { avg: number; count: number };
  photos: string[];
};

const DEMO_STORES: DemoStore[] = [
  {
    name: "Bhopal Central Cafe",
    category: "Coffee",
    storeType: "restaurant",
    offsetLat: 0.0021,
    offsetLng: 0.0034,
    address: "12, New Market, TT Nagar, Bhopal",
    phone: "+91 755 400 1001",
    isStreakPartner: true,
    rating: { avg: 4.6, count: 214 },
    photos: ["https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=1200&h=800&fit=crop"],
  },
  {
    name: "Sharma Fresh Mart",
    category: "Grocery",
    storeType: "grocery",
    offsetLat: -0.0032,
    offsetLng: 0.0018,
    address: "44, MP Nagar Zone 1, Bhopal",
    phone: "+91 755 400 1002",
    rating: { avg: 4.2, count: 128 },
    photos: ["https://images.unsplash.com/photo-1542838132-92c53300491e?w=1200&h=800&fit=crop"],
  },
  {
    name: "Arera Quick Stop",
    category: "Convenience Store",
    storeType: "convenience_store",
    offsetLat: 0.0048,
    offsetLng: -0.0026,
    address: "7, Arera Colony, Bhopal",
    phone: "+91 755 400 1003",
    rating: { avg: 4.0, count: 96 },
    photos: ["https://images.unsplash.com/photo-1604719312566-8912e9227c6a?w=1200&h=800&fit=crop"],
  },
  {
    name: "Kolar Road Fuel Point",
    category: "Gas Station",
    storeType: "gas_station",
    offsetLat: -0.0061,
    offsetLng: -0.0042,
    address: "Kolar Road, Bhopal",
    phone: "+91 755 400 1004",
    rating: { avg: 3.9, count: 61 },
    photos: ["https://images.unsplash.com/photo-1545262810-77515befe149?w=1200&h=800&fit=crop"],
  },
  {
    name: "Habibganj Bakery",
    category: "Bakery",
    storeType: "retail",
    offsetLat: 0.0055,
    offsetLng: 0.0051,
    address: "Habibganj, Bhopal",
    phone: "+91 755 400 1005",
    rating: { avg: 4.7, count: 305 },
    photos: ["https://images.unsplash.com/photo-1509440159596-0249088772ff?w=1200&h=800&fit=crop"],
  },
  {
    name: "Ayush Pharmacy",
    category: "Pharmacy",
    storeType: "pharmacy",
    offsetLat: -0.0015,
    offsetLng: 0.0062,
    address: "Bairagarh, Bhopal",
    phone: "+91 755 400 1006",
    rating: { avg: 4.3, count: 84 },
    photos: ["https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=1200&h=800&fit=crop"],
  },
  {
    name: "Chowk Bazaar Snacks",
    category: "Snacks",
    storeType: "convenience_store",
    offsetLat: 0.0038,
    offsetLng: -0.0055,
    address: "Chowk Bazaar, Bhopal",
    phone: "+91 755 400 1007",
    rating: { avg: 4.4, count: 152 },
    photos: ["https://images.unsplash.com/photo-1599490659213-e2b9527bd087?w=1200&h=800&fit=crop"],
  },
  {
    name: "Shahpura Dairy Hub",
    category: "Dairy",
    storeType: "grocery",
    offsetLat: -0.0049,
    offsetLng: 0.0041,
    address: "Shahpura, Bhopal",
    phone: "+91 755 400 1008",
    rating: { avg: 4.1, count: 73 },
    photos: ["https://images.unsplash.com/photo-1559561853-08451507cbe7?w=1200&h=800&fit=crop"],
  },
];

const STORE_CATEGORY_NAMES = [
  "Coffee",
  "Grocery",
  "Convenience Store",
  "Gas Station",
  "Bakery",
  "Pharmacy",
  "Snacks",
  "Dairy",
];

function openingHoursForEveryDay() {
  return ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((day) => ({
    day,
    isClosed: false,
    is24hr: false,
    open: "08:00",
    close: "22:00",
  }));
}

async function main() {
  const models = await connectDB();
  const { store: Store, product: Product, inventory: Inventory, storeProductConfig: StoreProductConfig, user: User } =
    models;
  const owner = await User.findOne({ email: "fyngo.owner@bhopal.test" });
  if (!owner) {
    throw new Error("Owner user fyngo.owner@bhopal.test not found. Run scripts/seed-test-data.ts first.");
  }

  // ---- 1. Store categories (home feed renders these as chips) ----
  const Category = models.category;
  let categoriesCreated = 0;
  for (let index = 0; index < STORE_CATEGORY_NAMES.length; index++) {
    const name = STORE_CATEGORY_NAMES[index];
    const existing = await Category.findOne({ name, type: "store" });
    if (existing) continue;
    await Category.create({
      name,
      type: "store",
      sortOrder: index,
      bgGradient: "",
    });
    categoriesCreated++;
  }
  console.log(`[categories] store categories created: ${categoriesCreated}`);

  // ---- 2. Stores ----
  const allProducts = await Product.find({}).select("_id upc price name category").lean();
  if (allProducts.length === 0) {
    throw new Error("No products in DB. Run scripts/import-products.ts first.");
  }

  let storesCreated = 0;
  let inventoriesCreated = 0;
  let configsCreated = 0;

  for (const demo of DEMO_STORES) {
    let storeDoc: any = await Store.findOne({ name: demo.name, "location.city": "Bhopal" });
    if (!storeDoc) {
      storeDoc = await Store.create({
        ownerId: owner._id,
        name: demo.name,
        category: demo.category,
        categories: [demo.category],
        storeType: demo.storeType,
        description: `${demo.category} in Bhopal.`,
        photos: demo.photos,
        verified: true,
        status: StoreStatus.ACTIVE,
        isStreakPartner: demo.isStreakPartner ?? false,
        promoLabel: demo.promoLabel,
        rating: demo.rating,
        openingHours: openingHoursForEveryDay(),
        location: {
          address: demo.address,
          addressLine1: demo.address,
          city: "Bhopal",
          state: "MP",
          zip: "462001",
          geo: {
            type: "Point",
            coordinates: [BHOPAL_CENTER.lng + demo.offsetLng, BHOPAL_CENTER.lat + demo.offsetLat],
          },
        },
        metadata: { phone: demo.phone },
      });
      storesCreated++;
    }

    // ---- 3. Inventory (attach every product, varied stock) ----
    let inventoryDoc: any = await Inventory.findOne({ storeId: storeDoc._id });
    if (!inventoryDoc) {
      const products = allProducts.map((product: any, index: number) => ({
        productId: product._id,
        quantity: 20 + ((index * 7) % 80),
        thresholdLow: 5,
        status: InventoryStatus.IN_STOCK,
      }));
      inventoryDoc = await Inventory.create({
        storeId: storeDoc._id,
        products,
        lastUpdatedAt: new Date(),
      });
      inventoriesCreated++;
    }

    if (!storeDoc.inventory?.inventoryId) {
      storeDoc.inventory = { inventoryId: inventoryDoc._id };
      await storeDoc.save();
    }

    // ---- 4. Store product configs (prices + ~30% deals) ----
    for (let index = 0; index < allProducts.length; index++) {
      const product: any = allProducts[index];
      const existingConfig = await StoreProductConfig.findOne({
        storeId: storeDoc._id,
        productId: product._id,
      });
      if (existingConfig) continue;

      const basePrice = Number(product.price) > 0 ? Number(product.price) : 1.99;
      const hasDeal = index % 3 === 0;
      const dealPrice = hasDeal ? Math.round(basePrice * 0.8 * 100) / 100 : null;
      await StoreProductConfig.create({
        storeId: storeDoc._id,
        productId: product._id,
        ownerId: owner._id,
        productPrice: basePrice,
        costPrice: Math.round(basePrice * 0.6 * 100) / 100,
        dealPrice,
        dealDescription: hasDeal ? "20% off today" : "",
      });
      configsCreated++;
    }
  }

  console.log(`[stores] created: ${storesCreated}`);
  console.log(`[inventories] created: ${inventoriesCreated}`);
  console.log(`[store-product-configs] created: ${configsCreated}`);

  const totals = {
    categories: await Category.countDocuments({ type: "store" }),
    stores: await Store.countDocuments({}),
    inventories: await Inventory.countDocuments({}),
    storeProductConfigs: await StoreProductConfig.countDocuments({}),
  };
  console.log("[totals]", JSON.stringify(totals));
  console.log("Mock demo seed complete.");
  process.exit(0);
}

main().catch((error) => {
  console.error("Mock demo seed failed:", error);
  process.exit(1);
});
