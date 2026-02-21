/**
 * k6 load test: cart-sync flow — signup → session → store → inventory
 *
 * Install k6: https://k6.io/docs/get-started/installation/
 * Run:
 *   k6 run scripts/load-test/load-test.k6.js
 *   BASE_URL=http://localhost:8000 k6 run --vus 50 --duration 2m scripts/load-test/load-test.k6.js
 *   k6 run --env PRODUCT_IDS=id1,id2,id3 scripts/load-test/load-test.k6.js  # skip seed
 */
import http from "k6/http";
import { check } from "k6";
const BASE_URL = __ENV.BASE_URL || "http://localhost:8000";
const API = BASE_URL.replace(/\/$/, "") + "/api/v1";
const SEED_PRODUCTS = parseInt(__ENV.SEED_PRODUCTS || "5", 10);
const PRODUCT_IDS_ENV = __ENV.PRODUCT_IDS || "";

export const options = {
  vus: parseInt(__ENV.VUS || "20", 10),
  duration: __ENV.DURATION || "1m",
  thresholds: {
    http_req_failed: ["rate<0.05"],
    http_req_duration: ["p(95)<10000"],
  },
};

function post(path, body, headers = {}) {
  const url = `${API}${path}`;
  return http.post(url, JSON.stringify(body), {
    headers: { "Content-Type": "application/json", ...headers },
    timeout: "60s",
  });
}

export function setup() {
  const productIds = PRODUCT_IDS_ENV
    ? PRODUCT_IDS_ENV.split(",").map((s) => s.trim()).filter(Boolean)
    : seedAdminAndProducts();
  return { productIds };
}

function seedAdminAndProducts() {
  const adminEmail = `k6-admin-${Date.now()}@loadtest.adipelli.local`;
  const adminPassword = "LoadTestAdmin#1";

  const signupRes = post("/users", {
    userDetails: {
      role: "admin",
      email: adminEmail,
      name: "k6 Load Test Admin",
      auth: { password: adminPassword },
      emailVerified: true,
    },
  });
  if (signupRes.status !== 200) {
    throw new Error(`Admin signup failed: ${signupRes.status} ${signupRes.body}`);
  }
  const authToken = signupRes.json("authToken") || signupRes.json("token");

  const sessionRes = post("/session", { authToken, force: true });
  if (sessionRes.status !== 200) {
    throw new Error(`Session failed: ${sessionRes.status}`);
  }
  const token = sessionRes.json("token");
  const authHeader = { Authorization: `Bearer ${token}` };

  const productIds = [];
  for (let i = 1; i <= SEED_PRODUCTS; i++) {
    const productId = `K6-PROD-${Date.now()}-${i}`;
    const upc = `K6-UPC-${String(100000 + i).padStart(6, "0")}`;
    const res = post(
      "/products",
      {
        productId,
        name: `k6 Product ${i}`,
        description: `k6 seed product ${i}`,
        upc,
        price: 100 + i,
        currency: "INR",
        category: "load-test",
      },
      authHeader
    );
    if (res.status !== 200 && res.status !== 201) {
      throw new Error(`Product create failed: ${res.status} ${res.body}`);
    }
    const id = res.json("_id") || res.json("id") || productId;
    productIds.push(String(id));
  }
  return productIds;
}

export default function (data) {
  const { productIds } = data;
  const uid = __VU * 10000 + __ITER;
  const email = `k6-owner-${uid}-${Date.now()}@loadtest.adipelli.local`;
  const password = "LoadTest#1";

  // 1) Signup
  const signupRes = post("/users", {
    userDetails: {
      role: "owner",
      email,
      name: `k6 Owner ${uid}`,
      auth: { password },
      emailVerified: true,
    },
  });
  const signupOk = check(signupRes, {
    "signup ok": (r) => r.status === 200 && (r.json("authToken") || r.json("user")),
  });
  if (!signupOk) return;

  const authToken = signupRes.json("authToken") || signupRes.json("token");

  // 2) Session
  const sessionRes = post("/session", { authToken, force: true });
  const sessionOk = check(sessionRes, {
    "session ok": (r) => r.status === 200 && r.json("token"),
  });
  if (!sessionOk) return;

  const token = sessionRes.json("token");
  const user = signupRes.json("user");
  const userId = user && (user._id || user.id);
  if (!userId) return;

  const authHeader = { Authorization: `Bearer ${token}` };

  // 3) Create store
  const storeRes = post(
    "/stores",
    {
      ownerId: userId,
      name: `k6 Store ${uid}-${Date.now()}`,
      category: "load-test",
      description: "k6 load test store",
    },
    authHeader
  );
  check(storeRes, {
    "store ok": (r) => r.status === 200 || r.status === 201,
  });
  const storeId = storeRes.json("_id") || storeRes.json("id");
  if (!storeId) return;

  // 4) Add inventory for each product
  for (const productId of productIds) {
    const invRes = post(
      "/inventories",
      {
        storeId: String(storeId),
        productId,
        quantity: 50,
        thresholdLow: 5,
      },
      authHeader
    );
    check(invRes, {
      "inventory ok": (r) => r.status === 200 || r.status === 201,
    });
  }
}
