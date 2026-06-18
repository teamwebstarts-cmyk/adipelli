// Diagnostic: log in as fyngo.tester1 and call home/feed with realistic Bhopal coords
import "dotenv/config";
import axios from "axios";
import mongoose from "mongoose";

const BASE = "http://10.93.218.60:8000/api/v1";

async function main() {
  // 1) Login
  try {
    const login = await axios.post(`${BASE}/auth/`, {
      authType: "local",
      username: "fyngo.tester1@bhopal.test",
      password: "FyngoTest!2026",
    });
    var token: string = login.data?.authToken;
    var user = login.data?.user;
    console.log("Login OK, userId:", user?._id, "role:", user?.role);
    console.log("recentLocations count:", Array.isArray(user?.recentLocations) ? user.recentLocations.length : 0);
  } catch (e: any) {
    console.log("LOGIN FAILED:", e?.response?.status, JSON.stringify(e?.response?.data));
    return;
  }

  // 2) Try home/feed with Bhopal coords
  const bhopalLat = 23.2599;
  const bhopalLng = 77.4126;

  try {
    const feed = await axios.post(
      `${BASE}/home/feed`,
      { lat: bhopalLat, lng: bhopalLng, radius: 100000, storeLimit: 20, dealLimit: 6 },
      { headers: { Authorization: `Bearer ${token}` }, timeout: 15000 },
    );
    console.log("Home feed OK:");
    console.log("  rewardsSummary:", feed.data?.rewardsSummary);
    console.log("  categories:", feed.data?.categories?.length);
    console.log("  banners:", feed.data?.banners?.length);
    console.log("  topDeals:", feed.data?.topDeals?.length);
    console.log("  promoTopDeals:", feed.data?.promoTopDeals?.length);
    console.log("  stores:", feed.data?.stores?.length);
  } catch (e: any) {
    console.log("Home feed FAILED:", e?.response?.status, e?.response?.data || e.message);
  }

  // 3) Try home/feed WITHOUT coords
  try {
    const feed = await axios.post(
      `${BASE}/home/feed`,
      { radius: 100000, storeLimit: 20, dealLimit: 6 },
      { headers: { Authorization: `Bearer ${token}` }, timeout: 15000 },
    );
    console.log("Home feed (no coords) OK:");
    console.log("  topDeals:", feed.data?.topDeals?.length);
    console.log("  stores:", feed.data?.stores?.length);
  } catch (e: any) {
    console.log("Home feed (no coords) FAILED:", e?.response?.status, e?.response?.data || e.message);
  }
}

main().then(() => process.exit(0)).catch((e) => {
  console.error("Diag error:", e);
  process.exit(1);
});
