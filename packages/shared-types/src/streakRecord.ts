// ---- Constants ----
export const STREAK_STATUSES = ["active", "completed", "broken", "redeemed", "expired"] as const;
export type StreakStatus = typeof STREAK_STATUSES[number];

// ---- Interfaces ----
export interface IStreakRecord<_Id = string> {
  _id: _Id;
  userId: _Id;
  storeId: _Id;
  currentStreak: number;
  longestStreak: number;
  totalCompletedCycles: number;
  status: StreakStatus;
  lastScanDate?: string; // "YYYY-MM-DD" in user's local timezone
  streakStartDate?: Date;
  rewardIssuedAt?: Date;
  rewardCode?: string; // one-time barcode code; present only when status === "completed"
  /** Set when the store redeems the reward; used for history and cycle reset. */
  lastRedeemedAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}
