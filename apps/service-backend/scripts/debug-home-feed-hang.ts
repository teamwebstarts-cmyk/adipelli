import "dotenv/config";
import mongoose from "mongoose";
import { storeModel } from "../src/models/src/store";
import { findNearestVerifiedStoreDocs } from "../src/controller/src/storeGeoQueries";
import { googleMapsService } from "../src/controller/src/googleMaps";
import { promoProductService } from "../src/services/src/promoProductService";

const MONGO_URI = process.env.MONGO_DEV_URI || "mongodb+srv://adipelliUser:AdipelliUser@adipelli-cluster.lgutrfk.mongodb.net/adipally_db";

async function main() {
  console.log("Connecting to Mongo...");
  await mongoose.connect(MONGO_URI);
  console.log("Connected.");

  const lat = 23.2599;
  const lng = 77.4126;
  const radius = 15000;
  const limit = 20;

  // Mock Request Object
  const mockReq = {
    models: {
      store: mongoose.model("Store"),
      category: mongoose.model("Category"),
      product: mongoose.model("Product"),
      inventory: mongoose.model("Inventory"),
      storeProductConfig: mongoose.model("StoreProductConfig"),
      coupon: mongoose.model("Coupon"),
      promoProduct: mongoose.model("PromoProduct"),
      promoProductClaim: mongoose.model("PromoProductClaim"),
      productFavorite: mongoose.model("ProductFavorite"),
      notification: mongoose.model("Notification"),
      purchase: mongoose.model("Purchase"),
      user: mongoose.model("User"),
    },
    user: { _id: new mongoose.Types.ObjectId("6a33a93e91eaf47a55f2b7b8") }
  } as any;

  // 1) Test findNearestVerifiedStoreDocs
  console.log("\n--- Testing findNearestVerifiedStoreDocs ---");
  const t0 = Date.now();
  try {
    const stores = await findNearestVerifiedStoreDocs(mockReq.models.store, lat, lng, radius, limit);
    console.log(`findNearestVerifiedStoreDocs took ${Date.now() - t0}ms, count: ${stores.length}`);
  } catch (err: any) {
    console.error("findNearestVerifiedStoreDocs failed:", err.message);
  }

  // 2) Test getDistanceMatrix
  console.log("\n--- Testing getDistanceMatrix ---");
  const t1 = Date.now();
  try {
    const destinations = [
      { lat: 23.26, lng: 77.41 },
      { lat: 23.27, lng: 77.42 }
    ];
    const distances = await googleMapsService.getDistanceMatrix({ lat, lng }, destinations);
    console.log(`getDistanceMatrix took ${Date.now() - t1}ms, result:`, distances);
  } catch (err: any) {
    console.error("getDistanceMatrix failed:", err.message);
  }

  // 3) Test promoProductService.listTopDeals
  console.log("\n--- Testing listTopDeals ---");
  const t2 = Date.now();
  try {
    const promos = await promoProductService.listTopDeals(mockReq, { lat, lng, radius, limit: 6 });
    console.log(`listTopDeals took ${Date.now() - t2}ms, count: ${promos.length}`);
  } catch (err: any) {
    console.error("listTopDeals failed:", err.message);
  }

  await mongoose.disconnect();
  console.log("\nDone.");
}

main().catch(err => {
  console.error("Main error:", err);
  process.exit(1);
});
