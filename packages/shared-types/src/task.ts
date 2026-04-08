export const TASK_LEVELS = ["bronze", "silver", "gold"] as const;
export type TaskLevel = (typeof TASK_LEVELS)[number];

/** Matches list filters: Daily, Streaks, Stores */
export const TASK_CATEGORIES = ["daily", "streak", "store"] as const;
export type TaskCategory = (typeof TASK_CATEGORIES)[number];

export const TASK_BADGES = ["new", "boost"] as const;
export type TaskBadge = (typeof TASK_BADGES)[number];

export const TASK_PROGRESS_METRICS = ["receipt_count", "spend_amount", "streak_days"] as const;
export type TaskProgressMetric = (typeof TASK_PROGRESS_METRICS)[number];

export const TASK_PROGRESS_WINDOWS = ["daily_utc", "monthly_utc", "lifetime"] as const;
export type TaskProgressWindow = (typeof TASK_PROGRESS_WINDOWS)[number];

export const TASK_REWARD_TYPES = ["cashback", "non_cashback"] as const;
export type TaskRewardType = (typeof TASK_REWARD_TYPES)[number];

export interface ITaskAutomationRule {
  metric: TaskProgressMetric;
  target: number;
  window: TaskProgressWindow;
  /** Where cashback should be credited; defaults to bronze when omitted. */
  rewardTier?: TaskLevel;
  /** If true, task can repeat every window; otherwise one-time lifetime completion. */
  repeatable?: boolean;
}

export interface ITask<_Id = string> {
  _id: _Id;
  heading: string;
  subHeading?: string;
  reward: string;
  expiresAt: Date | string;
  description: string;
  /** Store category names (from admin store category list) */
  storeTypeTags: string[];
  /** When true, show "In-store only" style tag */
  inStoreOnly: boolean;
  image?: string;
  category: TaskCategory;
  badge?: TaskBadge | null;
  receiptRequired: boolean;
  rewardType?: TaskRewardType;
  rewardCashbackAmount?: number;
  automation?: ITaskAutomationRule;
  createdBy: _Id;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

/**
 * If the reward is a plain number (e.g. "5" or "5.99"), prefix with $.
 * Text rewards like "Free coffee" are left unchanged. Already-$ amounts are normalized.
 */
export function normalizeTaskReward(reward: string): string {
  const t = reward.trim();
  if (!t) return t;
  const withDollar = /^\$\s*(\d+(\.\d{1,2})?)\s*$/;
  const m = t.match(withDollar);
  if (m) return `$${m[1]}`;
  if (/^\d+(\.\d{1,2})?$/.test(t)) return `$${t}`;
  return t;
}
