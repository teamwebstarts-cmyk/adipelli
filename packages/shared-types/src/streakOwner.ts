/** Owner dashboard list APIs (cart-sync store app) */

export interface OwnerStreakActiveItem {
  customerName: string;
  currentStreak: number;
  lastScanDate?: string;
  storeId: string;
  storeName: string;
}

export interface OwnerStreakRewardItem {
  customerName: string;
  redeemedAt: string;
  storeId: string;
  storeName: string;
  rewardIssuedAt?: string;
}

export interface OwnerStreakScanTodayItem {
  customerName: string;
  scannedAt: string;
  storeId: string;
  storeName: string;
  receiptTime?: string;
}

export interface OwnerStreakPaginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}
