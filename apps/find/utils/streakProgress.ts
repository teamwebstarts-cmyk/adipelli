export interface StreakState {
  currentStreak: number;
  lastScanDate: string | null;
  rewardUnlocked: boolean;
}

export interface ApplyScanOptions {
  now?: Date;
  maxDays?: number;
  onRewardUnlocked?: () => void;
}

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

function toDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function isConsecutiveDay(previousDateKey: string, currentDateKey: string): boolean {
  const previous = new Date(`${previousDateKey}T00:00:00.000Z`).getTime();
  const current = new Date(`${currentDateKey}T00:00:00.000Z`).getTime();
  return current - previous === ONE_DAY_MS;
}

export function applyCoffeeScan(
  state: StreakState,
  options: ApplyScanOptions = {}
): StreakState {
  const now = options.now ?? new Date();
  /** Consecutive scans required to unlock reward (matches backend STREAK_REQUIRED_SCANS). */
  const maxDays = options.maxDays ?? 6;
  const todayKey = toDateKey(now);

  if (state.lastScanDate === todayKey) {
    return state;
  }

  const nextStreak =
    state.lastScanDate && isConsecutiveDay(state.lastScanDate, todayKey)
      ? state.currentStreak + 1
      : 1;

  const rewardUnlocked = nextStreak >= maxDays;
  if (rewardUnlocked && !state.rewardUnlocked) {
    options.onRewardUnlocked?.();
  }

  return {
    currentStreak: nextStreak,
    lastScanDate: todayKey,
    rewardUnlocked,
  };
}
