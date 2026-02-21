/**
 * Seed phase for load testing: create one admin user and N products.
 * Run once before load phase. Uses API only (no direct DB).
 */
import axios, { AxiosInstance } from "axios";
import { loadTestConfig } from "./config";

const { baseUrl, seedProductCount, skipEmailVerification } = loadTestConfig;
const api = baseUrl.replace(/\/$/, "") + "/api/v1";

function client(): AxiosInstance {
  return axios.create({
    baseURL: api,
    headers: { "Content-Type": "application/json" },
    timeout: 30000,
    validateStatus: () => true,
  });
}

async function getAccessToken(email: string, password: string): Promise<string> {
  const res = await client().post("/auth", {
    authType: "local",
    username: email,
    password,
  });
  if (res.status !== 200 || !res.data?.authToken) {
    throw new Error(`Login failed: ${res.status} ${JSON.stringify(res.data)}`);
  }
  return res.data.authToken;
}

async function getSessionToken(authToken: string): Promise<string> {
  const res = await client().post("/session", { authToken, force: true });
  if (res.status !== 200 || !res.data?.token) {
    throw new Error(`Session failed: ${res.status} ${JSON.stringify(res.data)}`);
  }
  return res.data.token;
}

export async function seedAdminAndProducts(): Promise<{
  adminEmail: string;
  adminPassword: string;
  productIds: string[];
}> {
  const adminEmail = `loadtest-admin-${Date.now()}@loadtest.adipelli.local`;
  const adminPassword = "LoadTestAdmin#1";

  const c = client();

  // 1) Register admin (admin can sign up without email verification)
  const signupRes = await c.post("/users", {
    userDetails: {
      role: "admin",
      email: adminEmail,
      name: "Load Test Admin",
      auth: { password: adminPassword },
      emailVerified: true,
    },
  });

  if (signupRes.status !== 200) {
    throw new Error(
      `Admin signup failed: ${signupRes.status} ${JSON.stringify(signupRes.data)}`
    );
  }

  const authToken =
    signupRes.data.authToken ?? signupRes.data.token;
  const token = authToken.includes(".") && authToken.split(".").length === 3
    ? await getSessionToken(authToken)
    : authToken;

  const authClient = axios.create({
    baseURL: api,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    timeout: 30000,
    validateStatus: () => true,
  });

  // 2) Create products
  const productIds: string[] = [];
  for (let i = 1; i <= seedProductCount; i++) {
    const productId = `LOADTEST-PROD-${Date.now()}-${i}`;
    const upc = `LOADTEST-UPC-${String(100000 + i).padStart(6, "0")}`;
    const res = await authClient.post("/products", {
      productId,
      name: `Load Test Product ${i}`,
      description: `Seed product for load test ${i}`,
      upc,
      price: 100 + i,
      currency: "INR",
      category: "load-test",
    });
    if (res.status !== 200 && res.status !== 201) {
      throw new Error(
        `Product create failed: ${res.status} ${JSON.stringify(res.data)}`
      );
    }
    const id = res.data?._id ?? res.data?.id ?? productId;
    productIds.push(typeof id === "string" ? id : String(id));
  }

  return { adminEmail, adminPassword, productIds };
}

export async function runSeed(): Promise<string[]> {
  console.log("[Seed] Creating admin and", seedProductCount, "products...");
  const { productIds } = await seedAdminAndProducts();
  console.log("[Seed] Done. Product IDs:", productIds);
  return productIds;
}

if (require.main === module) {
  runSeed()
    .then((ids) => {
      console.log("Export for load-only run: LOAD_TEST_PRODUCT_IDS=" + ids.join(","));
      process.exit(0);
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
