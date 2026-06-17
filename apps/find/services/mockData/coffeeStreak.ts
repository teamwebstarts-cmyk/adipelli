/**
 * Mock Coffee Streak data — current streak status, partner stores,
 * and enrollment records. Shapes mirror the
 * `StreakStatusResponse`, the partner-stores list, and the
 * `ICoffeeStreakEnrollment` type.
 */

import { MOCK_STORES, getStreakPartnerStores, type MockStore } from "./stores";
import { daysAgo, newId, randInt } from "./helpers";
import { userAvatar } from "./images";

const WEEK = [true, true, true, true, false, false, false];

export const MOCK_STREAK_STATUS = {
  currentStreak: 5,
  longestStreak: 12,
  totalCompletedCycles: 3,
  status: "active" as const,
  lastScanDate: daysAgo(0.2),
  rewardIssuedAt: null,
  rewardCode: null,
  canScanToday: true,
  daysRemaining: 2,
  maxDays: 7,
  requiredScans: 7,
  completedDays: [1, 2, 3, 4, 5],
  today: new Date().toISOString().slice(0, 10),
  week: WEEK,
};

export function getStreakStatusForStore(storeId: string) {
  const store = MOCK_STORES.find((s) => s._id === storeId);
  return {
    store: {
      _id: store?._id ?? newId("store_"),
      name: store?.name ?? "Unknown Cafe",
      photos: store?.photos ?? [],
      location: store?.location,
      isStreakPartner: true,
    },
    streak: MOCK_STREAK_STATUS,
  };
}

export function getStreakHistoryForStore(storeId: string) {
  return {
    history: [
      {
        _id: newId("hist_"),
        merchantName: MOCK_STORES.find((s) => s._id === storeId)?.name ?? "Blue Bottle Coffee",
        receiptDate: daysAgo(0.2),
        receiptTime: "08:34",
        totalAmount: 4.95,
        validationStatus: "valid" as const,
        dayNumber: 5,
        createdAt: daysAgo(0.2),
      },
      {
        _id: newId("hist_"),
        merchantName: MOCK_STORES.find((s) => s._id === storeId)?.name ?? "Blue Bottle Coffee",
        receiptDate: daysAgo(1.1),
        receiptTime: "09:12",
        totalAmount: 5.5,
        validationStatus: "valid" as const,
        dayNumber: 4,
        createdAt: daysAgo(1.1),
      },
      {
        _id: newId("hist_"),
        merchantName: MOCK_STORES.find((s) => s._id === storeId)?.name ?? "Blue Bottle Coffee",
        receiptDate: daysAgo(2.1),
        receiptTime: "07:45",
        totalAmount: 4.5,
        validationStatus: "valid" as const,
        dayNumber: 3,
        createdAt: daysAgo(2.1),
      },
      {
        _id: newId("hist_"),
        merchantName: MOCK_STORES.find((s) => s._id === storeId)?.name ?? "Blue Bottle Coffee",
        receiptDate: daysAgo(3.2),
        receiptTime: "08:01",
        totalAmount: 4.25,
        validationStatus: "valid" as const,
        dayNumber: 2,
        createdAt: daysAgo(3.2),
      },
      {
        _id: newId("hist_"),
        merchantName: MOCK_STORES.find((s) => s._id === storeId)?.name ?? "Blue Bottle Coffee",
        receiptDate: daysAgo(4.1),
        receiptTime: "08:22",
        totalAmount: 4.95,
        validationStatus: "valid" as const,
        dayNumber: 1,
        createdAt: daysAgo(4.1),
      },
    ],
  };
}

export function getStreakPartnerStoresResponse() {
  return {
    stores: getStreakPartnerStores().map((s: MockStore) => ({
      _id: s._id,
      name: s.name,
      photos: s.photos,
      location: s.location,
      category: s.category,
      categories: s.categories,
      isStreakPartner: s.isStreakPartner,
    })),
  };
}

export function getStreakScanResponse(storeId: string) {
  const store = MOCK_STORES.find((s) => s._id === storeId);
  return {
    success: true,
    dayNumber: MOCK_STREAK_STATUS.completedDays.length + 1,
    streakCompleted: MOCK_STREAK_STATUS.completedDays.length + 1 >= 7,
    message: "Receipt scanned successfully",
    status: getStreakStatusForStore(storeId),
    extractedData: {
      storeName: store?.name ?? "Blue Bottle Coffee",
      receiptDate: new Date().toISOString().slice(0, 10),
      itemsCount: randInt(1, 5),
      totalAmount: +(Math.random() * 8 + 3).toFixed(2),
    },
  };
}

const ENROLLMENT_STATUSES = [
  "active",
  "active",
  "active",
  "active",
  "active",
  "completed",
  "completed",
  "active",
  "expired",
  "active",
  "active",
  "completed",
  "active",
  "active",
  "active",
  "expired",
  "completed",
  "active",
  "active",
  "active",
  "active",
  "completed",
  "active",
  "active",
  "active",
  "active",
  "completed",
  "active",
  "active",
  "active",
  "active",
  "completed",
] as const;

export const MOCK_COFFEE_STREAK_ENROLLMENTS = getStreakPartnerStores().map((store, i) => {
  const status = ENROLLMENT_STATUSES[i % ENROLLMENT_STATUSES.length];
  return {
    _id: newId("cse_"),
    userId: newId("user_"),
    storeId: store._id,
    storeName: store.name,
    storeLogo: store.photos?.[0],
    status,
    enrolledAt: daysAgo(15 + i * 2),
    streakDays: status === "active" ? randInt(1, 6) : status === "completed" ? 7 : 0,
    currentStreak: status === "active" ? randInt(0, 5) : 0,
    longestStreak: status === "active" ? randInt(0, 8) : status === "completed" ? 7 : 0,
    lastScanDate: status === "active" ? daysAgo(randInt(0, 3)) : undefined,
    completedCycles: status === "completed" ? 1 : 0,
    photo: userAvatar(i, i % 2 === 0 ? "men" : "women"),
  };
});

// Some "extra" enrollments that don't have a real store mapping, so
// the screen has 30+ items even if there are fewer partner stores.
while (MOCK_COFFEE_STREAK_ENROLLMENTS.length < 30) {
  const store = MOCK_STORES[(MOCK_COFFEE_STREAK_ENROLLMENTS.length + 3) % MOCK_STORES.length];
  if (!store) break;
  MOCK_COFFEE_STREAK_ENROLLMENTS.push({
    _id: newId("cse_"),
    userId: newId("user_"),
    storeId: store._id,
    storeName: store.name,
    storeLogo: store.photos?.[0],
    status: "active",
    enrolledAt: daysAgo(15 + MOCK_COFFEE_STREAK_ENROLLMENTS.length * 2),
    streakDays: randInt(1, 6),
    currentStreak: randInt(0, 5),
    longestStreak: randInt(0, 8),
    lastScanDate: daysAgo(randInt(0, 3)),
    completedCycles: 0,
    photo: userAvatar(MOCK_COFFEE_STREAK_ENROLLMENTS.length + 10, "men"),
  });
}
