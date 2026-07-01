import type { TaskWithProgress } from '@/services/task';
import type { RewardsWallet } from '@/services/task';

import {
  GOLD_TIER_MODAL,
  SILVER_TIER_MODAL,
  type TierModalContent,
} from './shared/rewardsTierModalFigmaUi';

/** Mirrors `customerRewardsTier.ts` — monthly rewards-receipt spend thresholds. */
export const UNLOCK_SILVER_MONTH_USD = 400;
export const UNLOCK_GOLD_MONTH_USD = 800;

export function formatCash(n: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
}

export function formatCoinBalance(
  wallet: RewardsWallet | null,
  displayCoins?: string | number | null,
): string {
  if (displayCoins != null && displayCoins !== '') {
    return String(displayCoins);
  }
  if (!wallet) return '0';
  const bronze = wallet.bronze ?? 0;
  const silver = wallet.silver ?? 0;
  const gold = wallet.gold ?? 0;
  const totalCashback = wallet.totalCashback ?? bronze + silver + gold;
  const tierPoints = bronze * 10 + silver * 25 + gold * 50;
  const base = tierPoints > 0 ? tierPoints : Math.round(totalCashback * 100);
  return String(base);
}

export type TierJourneyView = {
  spendRemaining: string;
  nextTierLabel: 'Silver' | 'Gold';
  bronzeToSilverProgress: number;
  unlockSilver: boolean;
  unlockGold: boolean;
};

export function getTierJourneyView(wallet: RewardsWallet | null): TierJourneyView {
  const spend = wallet?.monthSpend ?? 0;
  const unlockSilver = wallet?.unlockSilver ?? spend >= UNLOCK_SILVER_MONTH_USD;
  const unlockGold = wallet?.unlockGold ?? spend >= UNLOCK_GOLD_MONTH_USD;

  if (!unlockSilver) {
    const remaining = Math.max(0, UNLOCK_SILVER_MONTH_USD - spend);
    return {
      spendRemaining: formatCash(remaining),
      nextTierLabel: 'Silver',
      bronzeToSilverProgress: Math.min(1, spend / UNLOCK_SILVER_MONTH_USD),
      unlockSilver: false,
      unlockGold: false,
    };
  }

  if (!unlockGold) {
    const remaining = Math.max(0, UNLOCK_GOLD_MONTH_USD - spend);
    const span = UNLOCK_GOLD_MONTH_USD - UNLOCK_SILVER_MONTH_USD;
    const progressInSpan = Math.max(0, spend - UNLOCK_SILVER_MONTH_USD);
    return {
      spendRemaining: formatCash(remaining),
      nextTierLabel: 'Gold',
      bronzeToSilverProgress: Math.min(1, progressInSpan / span),
      unlockSilver: true,
      unlockGold: false,
    };
  }

  return {
    spendRemaining: formatCash(0),
    nextTierLabel: 'Gold',
    bronzeToSilverProgress: 1,
    unlockSilver: true,
    unlockGold: true,
  };
}

export function isCustomerTaskFullyDone(task: TaskWithProgress): boolean {
  const p = task.progress;
  if (!p || !p.progressTarget || p.progressTarget <= 0) return false;
  if (p.status === 'rewarded') return true;
  return (
    p.status === 'completed' &&
    (p.progressPercent >= 100 || p.progressValue >= p.progressTarget)
  );
}

export function taskProgressPercent(task: TaskWithProgress): number {
  if (!task.progress || task.progress.progressTarget <= 0) return 0;
  const pct =
    task.progress.progressPercent ??
    (task.progress.progressValue / task.progress.progressTarget) * 100;
  return Math.min(100, Math.max(0, pct || 0));
}

export function taskProgressValues(task: TaskWithProgress): { current: number; goal: number } {
  if (!task.progress || task.progress.progressTarget <= 0) {
    return { current: 0, goal: 0 };
  }
  const goal = task.progress.progressTarget;
  const current = Math.min(task.progress.progressValue, goal);
  return { current, goal };
}

export function taskAmountLabel(task: TaskWithProgress): string {
  const { goal } = taskProgressValues(task);
  if (goal > 0 && task.progress?.metric === 'spend_amount') {
    return formatCash(goal);
  }
  if (goal > 0) {
    return String(goal);
  }
  return '—';
}

export function countOpenTasks(tasks: TaskWithProgress[]): number {
  return tasks.filter((t) => !isCustomerTaskFullyDone(t)).length;
}

export function buildTierModalContent(
  tier: 'silver' | 'gold',
  wallet: RewardsWallet | null,
): TierModalContent {
  const spend = wallet?.monthSpend ?? 0;
  const base = tier === 'silver' ? SILVER_TIER_MODAL : GOLD_TIER_MODAL;
  const goal = tier === 'silver' ? UNLOCK_SILVER_MONTH_USD : UNLOCK_GOLD_MONTH_USD;
  const current = Math.min(spend, goal);
  const ratio = goal > 0 ? Math.min(1, current / goal) : 0;

  return {
    ...base,
    spendCurrent: current,
    spendGoal: goal,
    progressRatio: ratio,
    unlockDescription:
      tier === 'silver'
        ? `Spend $${UNLOCK_SILVER_MONTH_USD} on reward receipt scans this month (UTC).`
        : `Spend $${UNLOCK_GOLD_MONTH_USD} on reward receipt scans this month (UTC).`,
  };
}
