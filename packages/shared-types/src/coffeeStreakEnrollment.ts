/**
 * Coffee Streak enrollment data — the list of stores the user is currently
 * enrolled in for the Coffee Streak loyalty program.
 *
 * This is the lightweight, UI-shaped payload for the "Coffee Streak" screen
 * in the Find app. The single-store streak history / hero / scan flow
 * (used by `apps/find/screens/CoffeeStreak/`) keeps its own types in
 * `streak.ts`; this is intentionally separate so the enrollments list can
 * evolve independently.
 */

export interface ICoffeeStreakEnrollment<_Id = string> {
  /** Stable enrollment identifier (server-generated when persisted). */
  enrollmentId: _Id;
  /** Store identifier — used for navigation to the station profile. */
  storeId: _Id;
  /** Display name of the store (e.g. "Zenvista Store"). */
  storeName: string;
  /** Optional URL for the store's icon. Falls back to the orange store badge when absent. */
  storeIcon?: string;
  /** How many of the streak days the user has completed so far. */
  completedDays: number;
  /** Total days in the streak program (e.g. 5 for a "5-day streak"). */
  streakLength: number;
  /** ISO date string for the most recent scanned receipt, if any. */
  lastReceiptDate?: string;
}
