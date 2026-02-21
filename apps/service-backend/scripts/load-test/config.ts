/**
 * Load test configuration for cart-sync application.
 * Override via environment variables when running on VM.
 */
const env = process.env;

export const loadTestConfig = {
  /** Base URL of the API (e.g. http://localhost:8000 or your VM URL) */
  baseUrl: env.LOAD_TEST_BASE_URL || "https://api.adipelli.com/api/v1/",

  /** Number of virtual users to simulate (signup → store → inventory) */
  numUsers: parseInt(env.LOAD_TEST_NUM_USERS || "100", 10),

  /** Concurrency: how many users to run in parallel (avoid overwhelming server) */
  concurrency: parseInt(env.LOAD_TEST_CONCURRENCY || "10", 10),

  /** Number of products to seed (admin creates these; each user adds them to inventory) */
  seedProductCount: parseInt(env.LOAD_TEST_SEED_PRODUCTS || "5", 10),

  /** Skip email verification by sending emailVerified: true (load test only) */
  skipEmailVerification: env.LOAD_TEST_SKIP_VERIFICATION !== "false",

  /** Run only the seed phase (admin + products), then exit */
  seedOnly: env.LOAD_TEST_SEED_ONLY === "true",

  /** Run only the load phase (assumes seed was already run; needs existing product IDs) */
  loadOnly: env.LOAD_TEST_LOAD_ONLY === "true",

  /** Pre-seeded product IDs (comma-separated) when using loadOnly */
  productIds: env.LOAD_TEST_PRODUCT_IDS
    ? env.LOAD_TEST_PRODUCT_IDS.split(",").map((s) => s.trim()).filter(Boolean)
    : [] as string[],
};

export type LoadTestConfig = typeof loadTestConfig;
