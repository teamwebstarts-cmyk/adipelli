/**
 * Mock data set for testing the Coffee Streak feature end-to-end without
 * needing a live streak backend. Toggle via:
 *
 *   EXPO_PUBLIC_USE_MOCK_STREAK=1   in apps/find/.env.local
 *
 * The mock is keyed by store id, so we can flip between three demo
 * scenarios by passing different `storeId` route params:
 *
 *   - mock-store-active       — partner store, day 3 of 7, history mix
 *   - mock-store-completed    — partner store, full 7-day streak, reward ready
 *   - mock-store-non-partner  — non-partner store, empty-state UI
 *
 * Any other store id returns a 404-shaped error so the real backend
 * still flows normally for non-mocked ids.
 */

import type {
  ScanReceiptFile,
  ScanReceiptResponse,
  StreakHistoryItem,
  StreakStatusResponse,
} from './streak';

type StoreId = string;

/** ponytail: relative dates so mock streak data stays fresh without manual edits */
function mockToday(): string {
  return new Date().toISOString().slice(0, 10);
}
function mockDateDaysAgo(days: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}
function mockTimestampDaysAgo(days: number, time = '08:00:00.000Z'): string {
  return `${mockDateDaysAgo(days)}T${time}`;
}

const STORE_IDS = {
  active: 'mock-store-active',
  completed: 'mock-store-completed',
  nonPartner: 'mock-store-non-partner',
} as const;

const ACTIVE_PARTNER_STORE = {
  _id: STORE_IDS.active,
  name: 'Brew & Beans',
  photos: [] as string[],
  location: {
    geo: {
      type: 'Point',
      coordinates: [77.5946, 12.9716] as [number, number],
    },
  },
  isStreakPartner: true,
};

const COMPLETED_PARTNER_STORE = {
  _id: STORE_IDS.completed,
  name: 'Latte Loft',
  photos: [] as string[],
  location: {
    geo: {
      type: 'Point',
      coordinates: [77.6101, 12.9352] as [number, number],
    },
  },
  isStreakPartner: true,
};

const NON_PARTNER_STORE = {
  _id: STORE_IDS.nonPartner,
  name: 'Quick Mart',
  photos: [] as string[],
  location: {
    geo: {
      type: 'Point',
      coordinates: [77.6044, 12.9698] as [number, number],
    },
  },
  isStreakPartner: false,
};

const ACTIVE_STREAK_PAYLOAD: StreakStatusResponse = {
  store: ACTIVE_PARTNER_STORE,
  streak: {
    currentStreak: 3,
    longestStreak: 5,
    totalCompletedCycles: 0,
    status: 'active',
    lastScanDate: mockDateDaysAgo(1),
    rewardIssuedAt: null,
    rewardCode: null,
    canScanToday: true,
    daysRemaining: 4,
    maxDays: 7,
    requiredScans: 6,
    completedDays: [1, 2, 3],
    today: mockToday(),
  },
};

const COMPLETED_STREAK_PAYLOAD: StreakStatusResponse = {
  store: COMPLETED_PARTNER_STORE,
  streak: {
    currentStreak: 7,
    longestStreak: 7,
    totalCompletedCycles: 1,
    status: 'completed',
    lastScanDate: mockToday(),
    rewardIssuedAt: mockTimestampDaysAgo(0, '09:42:00.000Z'),
    rewardCode: 'COFFEE-FREE-7K2P',
    canScanToday: false,
    daysRemaining: 0,
    maxDays: 7,
    requiredScans: 6,
    completedDays: [1, 2, 3, 4, 5, 6, 7],
    today: mockToday(),
  },
};

const NON_PARTNER_PAYLOAD: StreakStatusResponse = {
  store: NON_PARTNER_STORE,
  streak: {
    currentStreak: 0,
    longestStreak: 0,
    totalCompletedCycles: 0,
    status: 'active',
    rewardIssuedAt: null,
    rewardCode: null,
    canScanToday: false,
    daysRemaining: 0,
    maxDays: 7,
    requiredScans: 6,
    completedDays: [],
    today: mockToday(),
  },
};

const ACTIVE_HISTORY: StreakHistoryItem[] = [
  {
    _id: 'h-active-6',
    merchantName: 'Brew & Beans',
    receiptDate: mockToday(),
    receiptTime: '08:02',
    totalAmount: 295,
    validationStatus: 'valid',
    dayNumber: 3,
    createdAt: mockTimestampDaysAgo(0, '08:02:00.000Z'),
  },
  {
    _id: 'h-active-5',
    merchantName: 'Brew & Beans',
    receiptDate: mockToday(),
    receiptTime: '07:45',
    totalAmount: 0,
    validationStatus: 'rejected',
    rejectionReason: 'DUPLICATE_SCAN',
    dayNumber: 0,
    createdAt: mockTimestampDaysAgo(0, '07:45:00.000Z'),
  },
  {
    _id: 'h-active-1',
    merchantName: 'Brew & Beans',
    receiptDate: mockDateDaysAgo(1),
    receiptTime: '08:14',
    totalAmount: 285,
    validationStatus: 'valid',
    dayNumber: 3,
    createdAt: mockTimestampDaysAgo(1, '08:14:00.000Z'),
  },
  {
    _id: 'h-active-2',
    merchantName: 'Brew & Beans',
    receiptDate: mockDateDaysAgo(2),
    receiptTime: '07:58',
    totalAmount: 240,
    validationStatus: 'valid',
    dayNumber: 2,
    createdAt: mockTimestampDaysAgo(2, '07:58:00.000Z'),
  },
  {
    _id: 'h-active-3',
    merchantName: 'Brew & Beans',
    receiptDate: mockDateDaysAgo(3),
    receiptTime: '09:02',
    totalAmount: 0,
    validationStatus: 'rejected',
    rejectionReason: 'COFFEE_NOT_FOUND',
    dayNumber: 0,
    createdAt: mockTimestampDaysAgo(3, '09:02:00.000Z'),
  },
  {
    _id: 'h-active-4',
    merchantName: 'Brew & Beans',
    receiptDate: mockDateDaysAgo(4),
    receiptTime: '08:21',
    totalAmount: 310,
    validationStatus: 'valid',
    dayNumber: 1,
    createdAt: mockTimestampDaysAgo(4, '08:21:00.000Z'),
  },
];

const COMPLETED_HISTORY: StreakHistoryItem[] = [
  {
    _id: 'h-c-7',
    merchantName: 'Latte Loft',
    receiptDate: mockToday(),
    receiptTime: '08:42',
    totalAmount: 350,
    validationStatus: 'valid',
    dayNumber: 7,
    createdAt: mockTimestampDaysAgo(0, '08:42:00.000Z'),
  },
  {
    _id: 'h-c-6',
    merchantName: 'Latte Loft',
    receiptDate: mockDateDaysAgo(1),
    receiptTime: '08:15',
    totalAmount: 290,
    validationStatus: 'valid',
    dayNumber: 6,
    createdAt: mockTimestampDaysAgo(1, '08:15:00.000Z'),
  },
  {
    _id: 'h-c-5',
    merchantName: 'Latte Loft',
    receiptDate: mockDateDaysAgo(2),
    receiptTime: '08:01',
    totalAmount: 320,
    validationStatus: 'valid',
    dayNumber: 5,
    createdAt: mockTimestampDaysAgo(2, '08:01:00.000Z'),
  },
  {
    _id: 'h-c-4',
    merchantName: 'Latte Loft',
    receiptDate: mockDateDaysAgo(3),
    receiptTime: '08:33',
    totalAmount: 0,
    validationStatus: 'rejected',
    rejectionReason: 'DATE_MISMATCH',
    dayNumber: 0,
    createdAt: mockTimestampDaysAgo(3, '08:33:00.000Z'),
  },
  {
    _id: 'h-c-3',
    merchantName: 'Latte Loft',
    receiptDate: mockDateDaysAgo(4),
    receiptTime: '09:10',
    totalAmount: 280,
    validationStatus: 'valid',
    dayNumber: 4,
    createdAt: mockTimestampDaysAgo(4, '09:10:00.000Z'),
  },
  {
    _id: 'h-c-2',
    merchantName: 'Latte Loft',
    receiptDate: mockDateDaysAgo(5),
    receiptTime: '07:55',
    totalAmount: 305,
    validationStatus: 'valid',
    dayNumber: 3,
    createdAt: mockTimestampDaysAgo(5, '07:55:00.000Z'),
  },
  {
    _id: 'h-c-1',
    merchantName: 'Latte Loft',
    receiptDate: mockDateDaysAgo(6),
    receiptTime: '08:21',
    totalAmount: 295,
    validationStatus: 'valid',
    dayNumber: 2,
    createdAt: mockTimestampDaysAgo(6, '08:21:00.000Z'),
  },
  {
    _id: 'h-c-0',
    merchantName: 'Latte Loft',
    receiptDate: mockDateDaysAgo(7),
    receiptTime: '08:04',
    totalAmount: 270,
    validationStatus: 'valid',
    dayNumber: 1,
    createdAt: mockTimestampDaysAgo(7, '08:04:00.000Z'),
  },
];

const NON_PARTNER_HISTORY: StreakHistoryItem[] = [];

const PAYLOADS: Record<StoreId, StreakStatusResponse> = {
  [STORE_IDS.active]: ACTIVE_STREAK_PAYLOAD,
  [STORE_IDS.completed]: COMPLETED_STREAK_PAYLOAD,
  [STORE_IDS.nonPartner]: NON_PARTNER_PAYLOAD,
};

const HISTORIES: Record<StoreId, StreakHistoryItem[]> = {
  [STORE_IDS.active]: ACTIVE_HISTORY,
  [STORE_IDS.completed]: COMPLETED_HISTORY,
  [STORE_IDS.nonPartner]: NON_PARTNER_HISTORY,
};

/** Whether the requested store id matches one of our mock profiles. */
export function isMockStreakStore(storeId: string | undefined | null): boolean {
  if (!storeId) return false;
  return storeId in PAYLOADS;
}

export function getMockStatus(storeId: string): StreakStatusResponse {
  return PAYLOADS[storeId];
}

export function getMockHistory(storeId: string): { history: StreakHistoryItem[] } {
  return { history: HISTORIES[storeId] ?? [] };
}

/**
 * Mock the scan-receipt upload. Simulates a short async delay and
 * returns a deterministic successful response for the active store
 * (advancing the streak by one day) or a rejection for the non-partner.
 */
export async function getMockScanResponse(
  storeId: string,
  _file: ScanReceiptFile,
): Promise<ScanReceiptResponse> {
  // Simulate upload + AI read latency.
  await new Promise((resolve) => setTimeout(resolve, 1400));

  if (storeId === STORE_IDS.nonPartner) {
    return {
      success: false,
      message: 'This store is not part of the streak program.',
      rejectionReason: 'STORE_MISMATCH',
    };
  }

  if (storeId === STORE_IDS.completed) {
    return {
      success: true,
      streakCompleted: true,
      dayNumber: 7,
      message: 'You completed a 7-day streak!',
      extractedData: {
        storeName: 'Brew & Beans',
        receiptDate: mockToday(),
        itemsCount: 3,
        totalAmount: 8.5,
      },
    };
  }

  if (storeId === STORE_IDS.active) {
    return {
      success: true,
      streakCompleted: false,
      dayNumber: 4,
      message: 'Receipt counted! 4 scans left to your reward.',
      extractedData: {
        storeName: 'Brew & Beans',
        receiptDate: mockToday(),
        itemsCount: 2,
        totalAmount: 6.25,
      },
    };
  }

  return {
    success: false,
    message: 'Mock store id not recognised.',
    rejectionReason: 'STORE_MISMATCH',
  };
}

export const MOCK_STREAK_STORE_IDS = STORE_IDS;
