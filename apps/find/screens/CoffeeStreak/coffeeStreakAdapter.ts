import {
  type StreakHistoryItem,
  type StreakStatusResponse,
} from '../../services/streak';

import {
  COFFEE_STREAK_COPY,
  type CoffeeStreakDay,
  type CoffeeStreakDayStatus,
  type CoffeeStreakHistoryItem,
  type CoffeeStreakHistoryItemType,
} from './coffeeStreakScreenAssets';

const DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

function formatReceiptDate(value: string | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return DATE_FORMATTER.format(date);
}

function formatAmount(value: number | undefined, invalid: boolean): string {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return invalid ? '-$0.00' : '+$0.00';
  }
  const sign = invalid ? '-' : '+';
  return `${sign}$${Math.abs(value).toFixed(2)}`;
}

function statusToHistoryType(
  status: StreakHistoryItem['validationStatus'],
): CoffeeStreakHistoryItemType {
  if (status === 'reward_claimed') return 'claimed';
  if (status === 'superseded') return 'invalid';
  return status === 'valid' ? 'counted' : 'invalid';
}

/** Ensure claim row appears when status has lastRedeemedAt but history API missed it. */
export function mergeClaimIntoHistory(
  raw: StreakHistoryItem[] | undefined,
  opts: { lastRedeemedAt?: string | null; storeId?: string },
): StreakHistoryItem[] {
  const list = [...(raw ?? [])];
  const { lastRedeemedAt, storeId } = opts;
  if (!lastRedeemedAt || !storeId) return list;

  if (list.some((entry) => entry.validationStatus === 'reward_claimed')) {
    return list;
  }

  const claimId = `reward-claimed-${storeId}`;
  const claimDate = lastRedeemedAt.includes('T')
    ? lastRedeemedAt.split('T')[0]
    : lastRedeemedAt;

  list.push({
    _id: claimId,
    validationStatus: 'reward_claimed',
    receiptDate: claimDate,
    createdAt: lastRedeemedAt,
  });

  return list
    .sort(
      (a, b) =>
        new Date(b.createdAt ?? b.receiptDate ?? 0).getTime() -
        new Date(a.createdAt ?? a.receiptDate ?? 0).getTime(),
    )
    .slice(0, 4);
}

export function buildHistoryItems(
  raw: StreakHistoryItem[] | undefined,
  opts?: { lastRedeemedAt?: string | null; storeId?: string },
): CoffeeStreakHistoryItem[] {
  const merged = mergeClaimIntoHistory(raw, opts ?? {});
  if (merged.length === 0) return [];
  return merged.map((entry, idx) => {
    const type = statusToHistoryType(entry.validationStatus);
    const dayNumber = entry.dayNumber ?? 0;
    return {
      id: entry._id ?? `streak-history-${idx}`,
      date: formatReceiptDate(entry.receiptDate ?? entry.createdAt),
      type,
      dayLabel:
        type === 'claimed'
          ? COFFEE_STREAK_COPY.historyFreeCoffeeClaimed
          : type === 'counted' && dayNumber > 0
            ? COFFEE_STREAK_COPY.historyDayCounted(dayNumber)
            : undefined,
      amount:
        type === 'claimed'
          ? 'Free'
          : formatAmount(entry.totalAmount, type === 'invalid'),
    } satisfies CoffeeStreakHistoryItem;
  });
}

/** Canonical journey length: scan days (1–6) + claim day (7). */
export function resolveJourneyMaxDays(
  streak: StreakStatusResponse['streak'],
): number {
  const required = Math.max(1, streak.requiredScans ?? 6);
  const claimDay = required + 1;
  const fromApi = streak.maxDays ?? 0;
  return Math.max(fromApi, claimDay);
}

/**
 * Build the 7-day chip array for the Journey card.
 *
 * The "today" highlight is the next un-completed day in the cycle
 * (e.g. 1 of 6, 2 of 6, etc.) — independent of the calendar date so
 * a streak started on day 5 of a month still highlights the right cell.
 * Day 7 is always the gift / claim slot.
 */
export function buildJourneyDays(
  streak: StreakStatusResponse['streak'],
  maxDays?: number,
): CoffeeStreakDay[] {
  const journeyDays = maxDays ?? resolveJourneyMaxDays(streak);
  const scanDays = Math.max(1, journeyDays - 1);
  const completed = new Set<number>(streak.completedDays ?? []);
  const completedCount = streak.completedDays?.length ?? 0;
  const rewardUnlocked = isRewardReady(streak);
  const todayIndex =
    streak.canScanToday && !rewardUnlocked
      ? Math.min(completedCount + 1, scanDays)
      : -1;

  const days: CoffeeStreakDay[] = [];
  for (let day = 1; day <= journeyDays; day += 1) {
    let status: CoffeeStreakDayStatus;
    if (day === journeyDays) {
      status = rewardUnlocked ? 'rewardReady' : 'reward';
    } else if (completed.has(day)) {
      status = 'complete';
    } else if (todayIndex > 0 && day === todayIndex) {
      status = 'today';
    } else {
      status = 'upcoming';
    }
    days.push({ day, status });
  }
  return days;
}

/** Scans left until the 7th day (the claim day) — never below zero. */
export function buildScansLeft(streak: StreakStatusResponse['streak']): number {
  if (streak.status === 'completed' || streak.status === 'redeemed') return 0;
  const journeyDays = resolveJourneyMaxDays(streak);
  const scanDays = Math.max(1, journeyDays - 1);
  const remaining = scanDays - (streak.completedDays?.length ?? 0);
  return Math.max(0, remaining);
}

/** Whether the cycle has completed and the reward is ready to claim at the store. */
export function isRewardReady(streak: StreakStatusResponse['streak']): boolean {
  if (streak.status === 'redeemed') return false;
  if (streak.status === 'completed') return true;
  const scanDays = Math.max(1, (streak.requiredScans ?? resolveJourneyMaxDays(streak) - 1));
  return (streak.completedDays?.length ?? 0) >= scanDays;
}

/** Hero headline dynamically derived from current streak progress. */
export function buildHeroHeadline(streak: StreakStatusResponse['streak']): string {
  if (streak.status === 'expired') {
    return 'Reward expired';
  }
  if (isRewardReady(streak)) {
    return 'Reward is ready!';
  }
  const done = streak.currentStreak || streak.completedDays?.length || 0;
  if (!streak.canScanToday && done > 0) {
    return `Day ${done} complete`;
  }
  return `Day ${done + 1} is ready`;
}

/** Subtitle under the hero headline on the Coffee Streak card. */
export function buildHeroSubtitle(streak: StreakStatusResponse['streak']): string {
  if (streak.status === 'expired') {
    return COFFEE_STREAK_COPY.expiredSubtitle;
  }
  if (isRewardReady(streak)) {
    return COFFEE_STREAK_COPY.rewardBody;
  }
  if (!streak.canScanToday && (streak.currentStreak || 0) > 0) {
    return COFFEE_STREAK_COPY.doneTodaySubtitle;
  }
  return COFFEE_STREAK_COPY.body;
}
