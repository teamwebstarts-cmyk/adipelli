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
  return status === 'valid' ? 'counted' : 'invalid';
}

/** Build the 7-day chip array for the Journey card. */
export function buildJourneyDays(
  status: StreakStatusResponse['streak'],
  maxDays: number,
): CoffeeStreakDay[] {
  const completed = new Set<number>(status.completedDays ?? []);
  const days: CoffeeStreakDay[] = [];
  const today = new Date(status.today ?? new Date().toISOString());
  const todayDate = today.getDate();

  for (let day = 1; day <= maxDays; day += 1) {
    let next: CoffeeStreakDayStatus;
    if (day === maxDays) {
      next = 'reward';
    } else if (completed.has(day)) {
      next = 'complete';
    } else if (day === todayDate) {
      next = 'today';
    } else {
      next = 'upcoming';
    }
    days.push({ day, status: next });
  }
  return days;
}

export function buildHistoryItems(
  raw: StreakHistoryItem[] | undefined,
): CoffeeStreakHistoryItem[] {
  if (!raw || raw.length === 0) return [];
  return raw.slice(0, 4).map((entry, idx) => {
    const type = statusToHistoryType(entry.validationStatus);
    const dayNumber = entry.dayNumber ?? 0;
    return {
      id: entry._id ?? `streak-history-${idx}`,
      date: formatReceiptDate(entry.receiptDate ?? entry.createdAt),
      type,
      dayLabel:
        type === 'counted' && dayNumber > 0
          ? COFFEE_STREAK_COPY.historyDayCounted(dayNumber)
          : undefined,
      amount: formatAmount(entry.totalAmount, type === 'invalid'),
    } satisfies CoffeeStreakHistoryItem;
  });
}

/** Scans left until reward — never below zero. */
export function buildScansLeft(status: StreakStatusResponse['streak']): number {
  const remaining = Math.max(0, status.maxDays - status.completedDays.length - 1);
  return Math.max(0, remaining);
}

/** Hero headline dynamically derived from current streak progress. */
export function buildHeroHeadline(status: StreakStatusResponse['streak']): string {
  const today = status.completedDays.length + 1;
  if (status.status === 'completed' || status.status === 'redeemed') {
    return 'Reward is ready!';
  }
  return `Day ${today} is ready`;
}
