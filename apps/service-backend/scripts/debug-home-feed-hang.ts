import "dotenv/config";
import { connectDB } from "../src/database/src";
import mongoose, { Types } from "mongoose";

// ponytail: no Atlas fallback — load packages/config/.env before running
const MONGO_URI = process.env.MONGO_DEV_URI;
if (!MONGO_URI) throw new Error("Set MONGO_DEV_URI (packages/config/.env GCP)");

async function main() {
  console.log("Connecting to Database...");
  const models = await connectDB();
  console.log("Connected.");

  const lat = 23.2599;
  const lng = 77.4126;
  const radius = 15000;
  const limit = 20;

  console.log("\n--- Inline listTopDeals Debugging ---");
  const tStart = Date.now();

  const { promoProduct, product, store, inventory, storeProductConfig, promoProductClaim } = models as any;
  const userId = "6a33a93e91eaf47a55f2b7b8";

  const tPromos = Date.now();
  const promos = await promoProduct.find({ status: "active" }).lean();
  console.log(`- Loaded active promos: ${promos.length} (took ${Date.now() - tPromos}ms)`);
  if (!promos.length) return;

  const productIds = promos.map((p: any) => p.productId);
  const tProducts = Date.now();
  const products = await product.find({ _id: { $in: productIds } }).lean();
  console.log(`- Loaded products: ${products.length} (took ${Date.now() - tProducts}ms)`);
  const productById = new Map<string, any>(products.map((p: any) => [String(p._id), p]));

  const tClaims = Date.now();
  const claims = await promoProductClaim
    .find({ userId: new Types.ObjectId(userId), promoProductId: { $in: productIds } })
    .lean();
  console.log(`- Loaded claims: ${claims.length} (took ${Date.now() - tClaims}ms)`);
  const userClaimsMap = new Map<string, any>();
  for (const c of claims) userClaimsMap.set(String(c.promoProductId), c);

  // Geo query
  const tGeo = Date.now();
  const r = 100_000;
  const stores = await store
    .find({
      "location.geo": {
        $near: {
          $geometry: { type: "Point", coordinates: [lng, lat] },
          $maxDistance: r,
        },
      },
    })
    .limit(200)
    .lean();
  console.log(`- Loaded nearby stores: ${stores.length} (took ${Date.now() - tGeo}ms)`);
  const storeById = new Map<string, any>(stores.map((s: any) => [String(s._id), s]));
  const nearestStoreIds = new Set<string>(stores.map((s: any) => String(s._id)));

  // Store product configs
  const tConfigs = Date.now();
  let storeProductConfigMap: Map<string, Set<string>> = new Map();
  if (nearestStoreIds && nearestStoreIds.size > 0) {
    const storeIdsArr = Array.from(nearestStoreIds).map(id => new Types.ObjectId(id));
    const configs: any[] = await storeProductConfig
      .find({ storeId: { $in: storeIdsArr }, productId: { $in: productIds } })
      .lean();
    console.log(`- Loaded store configs: ${configs.length} (took ${Date.now() - tConfigs}ms)`);
    for (const cfg of configs) {
      const pid = String(cfg.productId);
      const sid = String(cfg.storeId);
      if (!storeProductConfigMap.has(pid)) storeProductConfigMap.set(pid, new Set());
      storeProductConfigMap.get(pid)!.add(sid);
    }
  }

  // Loop over promos
  console.log("\n- Starting loop over promos...");
  const tLoopStart = Date.now();
  for (const promo of promos) {
    const prod = productById.get(String(promo.productId));
    if (!prod) {
      console.log(`  Promo ${promo._id}: product not found`);
      continue;
    }

    let chosenStore: any = null;
    const tStoreSearch = Date.now();
    if (nearestStoreIds) {
      const inventoryStoreIds = Array.from(nearestStoreIds).map(id => new Types.ObjectId(id));
      if (inventoryStoreIds.length > 0) {
        const tInvFind = Date.now();
        const inv = await inventory
          .find({ "products.productId": promo.productId, storeId: { $in: inventoryStoreIds } })
          .limit(1)
          .lean();
        console.log(`    Promo ${promo._id}: inventory find 1 took ${Date.now() - tInvFind}ms`);
        if (inv[0]) {
          chosenStore = storeById.get(String((inv[0] as any).storeId)) ?? null;
        }
      }
    }

    if (!chosenStore) {
      const tInvFindFallback = Date.now();
      const inv = await inventory.find({ "products.productId": promo.productId }).limit(1).lean();
      console.log(`    Promo ${promo._id}: inventory find fallback took ${Date.now() - tInvFindFallback}ms`);
      if (inv[0]) {
        const tStoreFind = Date.now();
        const st = await store.findById((inv[0] as any).storeId).lean();
        console.log(`      store.findById took ${Date.now() - tStoreFind}ms`);
        chosenStore = st ?? null;
      }
    }
    console.log(`  Promo ${promo._id}: store search completed in ${Date.now() - tStoreSearch}ms`);

    // build cards
    const tBuildCards = Date.now();
    if (nearestStoreIds) {
      const eligibleStoreIds: string[] = storeProductConfigMap.get(String(promo.productId))
        ? Array.from(storeProductConfigMap.get(String(promo.productId))!).filter((sid) => nearestStoreIds!.has(sid))
        : [];
      console.log(`    Promo ${promo._id}: eligible stores: ${eligibleStoreIds.length}`);
      for (const sid of eligibleStoreIds) {
        const s = storeById.get(sid);
        if (!s) continue;
        const tFindOne = Date.now();
        const spc = await storeProductConfig
          .findOne({ productId: promo.productId, storeId: s._id })
          .lean();
        console.log(`      storeProductConfig.findOne took ${Date.now() - tFindOne}ms`);
      }
    }
  }

  console.log(`\nPromo loop total time: ${Date.now() - tLoopStart}ms`);
  console.log(`\nTotal listTopDeals time: ${Date.now() - tStart}ms`);

  await mongoose.disconnect();
}

main().catch(err => {
  console.error("Main error:", err);
  process.exit(1);
});
