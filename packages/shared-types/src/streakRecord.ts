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
  lastScanDate: string | null; // "YYYY-MM-DD" in user's timezone
  streakStartDate: Date | null;
  rewardIssuedAt?: Date | null;
  rewardCouponId?: _Id | null;
  createdAt?: Date;
  updatedAt?: Date;
}
