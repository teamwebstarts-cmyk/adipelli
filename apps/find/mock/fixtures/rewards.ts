/**
 * Rewards: tasks, wallet tiers, receipts, coffee streak.
 */

import { MOCK_PRODUCTS, MOCK_STORES } from "../data/catalog";
import { matchId, ok, type MockHandler, type MockRequest } from "../router";

function isoDaysAgo(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString();
}

function isoDaysAhead(days: number): string {
  return new Date(Date.now() + days * 86_400_000).toISOString();
}

/** Daily / streak / store tasks shown on the Rewards screen. */
export const MOCK_TASKS = [
  {
    _id: "mock-task-1",
    heading: "Scan 3 receipts today",
    subHeading: "Earn cashback on every scan",
    reward: "5",
    expiresAt: isoDaysAhead(1),
    description: "Scan any 3 store receipts to unlock today's bronze cashback bonus.",
    storeTypeTags: ["Convenience Store", "Grocery"],
    inStoreOnly: true,
    image: MOCK_PRODUCTS[0].images?.[0],
    category: "daily" as const,
    badge: "new" as const,
    receiptRequired: true,
    rewardType: "cashback" as const,
    rewardCashbackAmount: 5,
    automation: {
      metric: "receipt_count" as const,
      target: 3,
      window: "daily_utc" as const,
      rewardTier: "bronze" as const,
      repeatable: true,
    },
    progress: {
      status: "in_progress" as const,
      progressValue: 2,
      progressTarget: 3,
      progressPercent: 67,
      metric: "receipt_count" as const,
      window: "daily_utc" as const,
      rewardedCashback: 0,
    },
  },
  {
    _id: "mock-task-2",
    heading: "Spend $50 this month",
    subHeading: "Silver tier unlock",
    reward: "12",
    expiresAt: isoDaysAhead(18),
    description: "Reach $50 in scanned spend this month to unlock the silver tier bonus.",
    storeTypeTags: ["Grocery", "Convenience Store"],
    inStoreOnly: true,
    image: MOCK_PRODUCTS[4].images?.[0],
    category: "store" as const,
    badge: "boost" as const,
    receiptRequired: true,
    rewardType: "cashback" as const,
    rewardCashbackAmount: 12,
    automation: {
      metric: "spend_amount" as const,
      target: 50,
      window: "monthly_utc" as const,
      rewardTier: "silver" as const,
      repeatable: true,
    },
    progress: {
      status: "in_progress" as const,
      progressValue: 34.5,
      progressTarget: 50,
      progressPercent: 69,
      metric: "spend_amount" as const,
      window: "monthly_utc" as const,
      rewardedCashback: 0,
    },
  },
  {
    _id: "mock-task-3",
    heading: "Coffee streak — 5 days",
    subHeading: "Free coffee on us",
    reward: "Free coffee",
    expiresAt: isoDaysAhead(3),
    description: "Buy coffee at a streak partner 5 days in a row to earn a free one.",
    storeTypeTags: ["Coffee", "Convenience Store"],
    inStoreOnly: true,
    image: MOCK_PRODUCTS[3].images?.[0],
    category: "streak" as const,
    badge: null,
    receiptRequired: true,
    rewardType: "non_cashback" as const,
    automation: {
      metric: "streak_days" as const,
      target: 5,
      window: "lifetime" as const,
      rewardTier: "bronze" as const,
      repeatable: false,
    },
    progress: {
      status: "in_progress" as const,
      progressValue: 4,
      progressTarget: 5,
      progressPercent: 80,
      metric: "streak_days" as const,
      window: "lifetime" as const,
      rewardedCashback: 0,
    },
  },
  {
    _id: "mock-task-4",
    heading: "First scan of the week",
    subHeading: "Completed",
    reward: "2",
    expiresAt: isoDaysAgo(2),
    description: "Scan your first receipt of the week. Completed — reward credited.",
    storeTypeTags: ["Any"],
    inStoreOnly: false,
    image: MOCK_PRODUCTS[8].images?.[0],
    category: "daily" as const,
    badge: null,
    receiptRequired: true,
    rewardType: "cashback" as const,
    rewardCashbackAmount: 2,
    automation: {
      metric: "receipt_count" as const,
      target: 1,
      window: "daily_utc" as const,
      rewardTier: "bronze" as const,
      repeatable: true,
    },
    progress: {
      status: "rewarded" as const,
      progressValue: 1,
      progressTarget: 1,
      progressPercent: 100,
      metric: "receipt_count" as const,
      window: "daily_utc" as const,
      rewardedCashback: 2,
    },
  },
];

export const MOCK_RECEIPTS = [
  {
    _id: "mock-receipt-1",
    storeId: MOCK_STORES[0]._id,
    storeName: MOCK_STORES[0].name,
    storeImage: MOCK_STORES[0].photos?.[0],
    receiptDate: isoDaysAgo(1),
    total: 18.45,
    items: [
      { name: MOCK_PRODUCTS[0].name, quantity: 3, price: 1.65 },
      { name: MOCK_PRODUCTS[1].name, quantity: 2, price: 2.2 },
      { name: MOCK_PRODUCTS[11].name, quantity: 1, price: 1.85 },
    ],
    coinsEarned: 45,
    cashbackEarned: 0.85,
    status: "processed",
    createdAt: isoDaysAgo(1),
  },
  {
    _id: "mock-receipt-2",
    storeId: MOCK_STORES[4]._id,
    storeName: MOCK_STORES[4].name,
    storeImage: MOCK_STORES[4].photos?.[0],
    receiptDate: isoDaysAgo(4),
    total: 42.1,
    items: [
      { name: MOCK_PRODUCTS[4].name, quantity: 1, price: 2.55 },
      { name: MOCK_PRODUCTS[5].name, quantity: 2, price: 4.2 },
      { name: MOCK_PRODUCTS[7].name, quantity: 1, price: 4.99 },
    ],
    coinsEarned: 120,
    cashbackEarned: 2.1,
    status: "processed",
    createdAt: isoDaysAgo(4),
  },
  {
    _id: "mock-receipt-3",
    storeId: MOCK_STORES[6]._id,
    storeName: MOCK_STORES[6].name,
    storeImage: MOCK_STORES[6].photos?.[0],
    receiptDate: isoDaysAgo(9),
    total: 7.8,
    items: [
      { name: MOCK_PRODUCTS[3].name, quantity: 1, price: 3.45 },
      { name: MOCK_PRODUCTS[2].name, quantity: 2, price: 1.1 },
    ],
    coinsEarned: 30,
    cashbackEarned: 0.39,
    status: "processed",
    createdAt: isoDaysAgo(9),
  },
];

export const mockRewardsHandlers: MockHandler[] = [
  // GET /tasks/wallet
  (request: MockRequest) => {
    if (request.method !== "get" || request.path !== "tasks/wallet") return null;
    return ok({
      bronze: 4.25,
      silver: 12.8,
      gold: 0,
      totalCashback: 17.05,
      monthKey: "2026-12",
      monthSpend: 184.5,
      unlockSilver: true,
      unlockGold: false,
    });
  },

  // GET /tasks/customer-available
  (request: MockRequest) => {
    if (request.method !== "get" || request.path !== "tasks/customer-available") return null;
    return ok(MOCK_TASKS);
  },

  // GET /tasks/:id
  (request: MockRequest) => {
    if (request.method !== "get") return null;
    const taskId = matchId(request.path, "tasks");
    if (!taskId) return null;
    const task = MOCK_TASKS.find((row) => row._id === taskId);
    return ok(task ?? MOCK_TASKS[0]);
  },

  // GET /purchase-rewards/my-digital-receipts
  (request: MockRequest) => {
    if (request.method !== "get" || request.path !== "purchase-rewards/my-digital-receipts") {
      return null;
    }
    return ok({
      receipts: MOCK_RECEIPTS,
      total: MOCK_RECEIPTS.length,
      totalCoins: MOCK_RECEIPTS.reduce((sum, row) => sum + row.coinsEarned, 0),
      totalCashback: Number(
        MOCK_RECEIPTS.reduce((sum, row) => sum + row.cashbackEarned, 0).toFixed(2),
      ),
    });
  },

  // GET /purchase-rewards/customer-receipt/:id
  (request: MockRequest) => {
    if (request.method !== "get") return null;
    const receiptId = matchId(request.path, "purchase-rewards/customer-receipt");
    if (!receiptId) return null;
    return ok(MOCK_RECEIPTS.find((row) => row._id === receiptId) ?? MOCK_RECEIPTS[0]);
  },

  // POST /purchase-rewards/from-receipt-rewards
  (request: MockRequest) => {
    if (request.method !== "post" || request.path !== "purchase-rewards/from-receipt-rewards") {
      return null;
    }
    return ok({ success: true, coinsEarned: 45, cashbackEarned: 0.85 });
  },

  // ---------------------------------------------------------------- streak
  // GET /streak/:storeId/status | /streak/status
  (request: MockRequest) => {
    if (request.method !== "get") return null;
    if (!/^streak\/(?:[^/]+\/)?status$/.test(request.path)) return null;
    return ok({
      storeId: MOCK_STORES[0]._id,
      storeName: MOCK_STORES[0].name,
      currentStreak: 4,
      targetStreak: 5,
      rewardAvailable: false,
      isEnrolled: true,
      days: [true, true, true, true, false],
      lastScanAt: isoDaysAgo(1),
    });
  },

  // GET /streak/:storeId/history
  (request: MockRequest) => {
    if (request.method !== "get") return null;
    if (!/^streak\/[^/]+\/history$/.test(request.path)) return null;
    return ok({
      history: [
        { dayIndex: 1, scannedAt: isoDaysAgo(8), reward: 0 },
        { dayIndex: 2, scannedAt: isoDaysAgo(7), reward: 0 },
        { dayIndex: 3, scannedAt: isoDaysAgo(6), reward: 0 },
        { dayIndex: 4, scannedAt: isoDaysAgo(5), reward: 5 },
      ],
    });
  },

  // GET /streak/partner-stores
  (request: MockRequest) => {
    if (request.method !== "get" || request.path !== "streak/partner-stores") return null;
    return ok({
      stores: MOCK_STORES.filter((store) => store.isStreakPartner),
    });
  },

  // POST /streak/scan
  (request: MockRequest) => {
    if (request.method !== "post" || request.path !== "streak/scan") return null;
    return ok({
      success: true,
      storeName: MOCK_STORES[0].name,
      storeId: MOCK_STORES[0]._id,
      currentStreak: 5,
      targetStreak: 5,
      rewardAvailable: true,
      rewardAmount: 5,
      receiptTotal: 6.4,
      items: [{ name: "Latte", quantity: 1, price: 3.2 }],
      message: "Streak complete! Free coffee unlocked.",
    });
  },

  // GET /coffee-streak-enrollments
  (request: MockRequest) => {
    if (request.method !== "get" || request.path !== "coffee-streak-enrollments") return null;
    return ok(
      MOCK_STORES.filter((store) => store.isStreakPartner).map((store, index) => ({
        _id: `mock-enrollment-${index}`,
        storeId: store._id,
        storeName: store.name,
        storeImage: store.photos?.[0],
        currentStreak: 3 + index,
        targetStreak: 5,
        isActive: true,
        enrolledAt: isoDaysAgo(10 + index),
      })),
    );
  },
];
