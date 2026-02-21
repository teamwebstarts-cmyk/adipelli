/**
 * Load test runner for cart-sync: signup → store setup → inventory
 * Run on VM terminal to test application performance with many users.
 */
import axios, { AxiosInstance } from "axios";
import { loadTestConfig } from "./config";
import { seedAdminAndProducts } from "./seed";

const { baseUrl, numUsers, concurrency, seedProductCount, skipEmailVerification, seedOnly, loadOnly, productIds: configProductIds } = loadTestConfig;
const api = baseUrl.replace(/\/$/, "") + "/api/v1";

// --- Timing and stats ---
type Phase = "signup" | "session" | "store" | "inventory";
const timings: { phase: Phase; durationMs: number; success: boolean; userId?: number }[] = [];
let productIdsToUse: string[] = configProductIds;

function client(token?: string): AxiosInstance {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  return axios.create({
    baseURL: api,
    headers,
    timeout: 60000,
    validateStatus: () => true,
  });
}

function percentile(arr: number[], p: number): number {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const idx = Math.ceil((p / 100) * sorted.length) - 1;
  return sorted[Math.max(0, idx)];
}

function report(): void {
  const byPhase = (phase: Phase) => timings.filter((t) => t.phase === phase);
  const success = (phase: Phase) => byPhase(phase).filter((t) => t.success).length;
  const total = (phase: Phase) => byPhase(phase).length;
  const durations = (phase: Phase) => byPhase(phase).map((t) => t.durationMs);

  console.log("\n========== LOAD TEST REPORT ==========");
  for (const phase of ["signup", "session", "store", "inventory"] as Phase[]) {
    const n = total(phase);
    const ok = success(phase);
    const d = durations(phase).filter((x) => x >= 0);
    console.log(
      `\n${phase.toUpperCase()}: ${ok}/${n} success | ` +
        `p50=${percentile(d, 50).toFixed(0)}ms p95=${percentile(d, 95).toFixed(0)}ms p99=${percentile(d, 99).toFixed(0)}ms`
    );
  }
  const totalTime = timings.length ? Math.max(...timings.map((t) => t.durationMs)) : 0;
  console.log("\nTotal virtual users:", numUsers);
  console.log("Concurrency:", concurrency);
  console.log("======================================\n");
}

async function getSessionToken(authToken: string): Promise<string> {
  const res = await client().post("/session", { authToken, force: true });
  if (res.status !== 200 || !res.data?.token) {
    throw new Error(`Session failed: ${res.status}`);
  }
  return res.data.token;
}

async function runOneUser(userIndex: number): Promise<void> {
  const email = `loadtest-owner-${userIndex}-${Date.now()}@loadtest.adipelli.local`;
  const password = "LoadTest#1";
  const c = client();

  // 1) Signup (owner, skip email verification for load test)
  const t0Signup = Date.now();
  const signupRes = await c.post("/users", {
    userDetails: {
      role: "owner",
      email,
      name: `Load Test Owner ${userIndex}`,
      auth: { password },
      emailVerified: skipEmailVerification,
    },
  });
  const signupOk = signupRes.status === 200 && (signupRes.data?.authToken ?? signupRes.data?.user);
  timings.push({
    phase: "signup",
    durationMs: Date.now() - t0Signup,
    success: signupOk,
    userId: userIndex,
  });
  if (!signupOk) return;

  const authToken = signupRes.data.authToken ?? signupRes.data.token;

  // 2) Session (exchange auth token for access token; signup returns long-lived auth token)
  const t0Session = Date.now();
  let token: string;
  try {
    token = await getSessionToken(authToken);
  } catch {
    timings.push({ phase: "session", durationMs: Date.now() - t0Session, success: false, userId: userIndex });
    return;
  }
  timings.push({ phase: "session", durationMs: Date.now() - t0Session, success: true, userId: userIndex });

  const authClient = client(token);
  const userId = signupRes.data?.user?._id ?? signupRes.data?.user?.id;
  if (!userId) return;

  // 3) Create store
  const t0Store = Date.now();
  const storeRes = await authClient.post("/stores", {
    ownerId: userId,
    name: `Load Test Store ${userIndex}-${Date.now()}`,
    category: "load-test",
    description: "Load test store",
  });
  const storeOk = storeRes.status === 200 || storeRes.status === 201;
  timings.push({
    phase: "store",
    durationMs: Date.now() - t0Store,
    success: storeOk,
    userId: userIndex,
  });
  if (!storeOk) return;

  const storeId = storeRes.data?._id ?? storeRes.data?.id;
  if (!storeId) return;

  // 4) Add inventory for each product
  for (const productId of productIdsToUse) {
    const t0Inv = Date.now();
    const invRes = await authClient.post("/inventories", {
      storeId: typeof storeId === "string" ? storeId : String(storeId),
      productId,
      quantity: 50,
      thresholdLow: 5,
    });
    const invOk = invRes.status === 200 || invRes.status === 201;
    timings.push({
      phase: "inventory",
      durationMs: Date.now() - t0Inv,
      success: invOk,
      userId: userIndex,
    });
  }
}

async function runInBatches(): Promise<void> {
  for (let i = 0; i < numUsers; i += concurrency) {
    const batch = Array.from({ length: Math.min(concurrency, numUsers - i) }, (_, j) => i + j);
    await Promise.all(batch.map((idx) => runOneUser(idx)));
    if ((i + concurrency) % 50 < concurrency || i + concurrency >= numUsers) {
      process.stdout.write(`\rProgress: ${Math.min(i + concurrency, numUsers)}/${numUsers} users`);
    }
  }
  console.log("");
}

async function main(): Promise<void> {
  console.log("Base URL:", baseUrl);
  console.log("Users:", numUsers, "| Concurrency:", concurrency);

  if (!loadOnly) {
    if (seedOnly) {
      const { productIds } = await seedAdminAndProducts();
      console.log("Seed only done. Product IDs:", productIds.join(","));
      console.log("To run load only: LOAD_TEST_LOAD_ONLY=true LOAD_TEST_PRODUCT_IDS=" + productIds.join(","));
      return;
    }
    // Full run: seed then load
    if (configProductIds.length === 0) {
      console.log("Seeding admin and products...");
      const { productIds } = await seedAdminAndProducts();
      productIdsToUse = productIds;
      console.log("Product IDs to use:", productIdsToUse.length);
    } else {
      productIdsToUse = configProductIds;
    }
  } else {
    if (configProductIds.length === 0) {
      console.error("LOAD_TEST_LOAD_ONLY=true requires LOAD_TEST_PRODUCT_IDS=id1,id2,...");
      process.exit(1);
    }
    productIdsToUse = configProductIds;
  }

  console.log("Starting load: signup → store → inventory for", numUsers, "users...");
  const t0 = Date.now();
  await runInBatches();
  console.log("Elapsed:", ((Date.now() - t0) / 1000).toFixed(1), "s");
  report();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
