import type { TaskWithProgress } from '../../services/task';
import type { RewardsWallet } from '../../services/task';
import type { DigitalReceiptListItem, CustomerReceiptDetail } from '../../services/purchaseRewards';

/** Dev-only UI preview — merges mock tasks/receipts when lists are sparse. */
export const USE_REWARDS_UI_MOCK = __DEV__;

export const MOCK_REWARDS_WALLET: RewardsWallet = {
  bronze: 24.5,
  silver: 0,
  gold: 0,
  totalCashback: 24.5,
  monthSpend: 156,
  unlockSilver: false,
  unlockGold: false,
};

export const MOCK_REWARDS_TASKS: TaskWithProgress[] = [
  {
    _id: 'mock-task-1',
    heading: 'Scan 3 receipts this week',
    subHeading: 'Earn $5 cash back',
    reward: '$5.00',
    expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
    description: 'Scan any eligible receipt at participating stores.',
    storeTypeTags: ['Grocery', 'Convenience'],
    inStoreOnly: false,
    category: 'daily',
    badge: 'new',
    receiptRequired: true,
    rewardType: 'cashback',
    rewardCashbackAmount: 5,
    createdBy: 'mock',
    progress: {
      status: 'in_progress',
      progressValue: 1,
      progressTarget: 3,
      progressPercent: 33,
      metric: 'receipt_count',
      window: 'daily_utc',
    },
  },
  {
    _id: 'mock-task-2',
    heading: 'Spend $50 at grocery stores',
    subHeading: 'Limited-time boost',
    reward: '$8.00',
    expiresAt: new Date(Date.now() + 14 * 86400000).toISOString(),
    description: 'Qualifying grocery purchases count toward this offer.',
    storeTypeTags: ['Grocery'],
    inStoreOnly: true,
    category: 'store',
    badge: 'boost',
    receiptRequired: true,
    rewardType: 'cashback',
    rewardCashbackAmount: 8,
    createdBy: 'mock',
    progress: {
      status: 'in_progress',
      progressValue: 32,
      progressTarget: 50,
      progressPercent: 64,
      metric: 'spend_amount',
      window: 'monthly_utc',
    },
  },
  {
    _id: 'mock-task-3',
    heading: '7-day coffee streak',
    subHeading: 'Free drink reward',
    reward: 'Free coffee',
    expiresAt: new Date(Date.now() + 30 * 86400000).toISOString(),
    description: 'Buy coffee or tea and scan your receipt each day.',
    storeTypeTags: ['Café'],
    inStoreOnly: true,
    category: 'streak',
    badge: null,
    receiptRequired: true,
    rewardType: 'non_cashback',
    createdBy: 'mock',
    progress: {
      status: 'in_progress',
      progressValue: 4,
      progressTarget: 7,
      progressPercent: 57,
      metric: 'streak_days',
      window: 'daily_utc',
    },
  },
  {
    _id: 'mock-task-4',
    heading: 'First scan bonus',
    subHeading: 'Welcome offer',
    reward: '$3.00',
    expiresAt: new Date(Date.now() + 3 * 86400000).toISOString(),
    description: 'Complete your first rewards receipt scan.',
    storeTypeTags: [],
    inStoreOnly: false,
    category: 'daily',
    badge: 'new',
    receiptRequired: true,
    rewardType: 'cashback',
    rewardCashbackAmount: 3,
    createdBy: 'mock',
    progress: {
      status: 'completed',
      progressValue: 1,
      progressTarget: 1,
      progressPercent: 100,
      metric: 'receipt_count',
      window: 'lifetime',
    },
  },
];

export const MOCK_DIGITAL_RECEIPTS: DigitalReceiptListItem[] = [
  {
    _id: 'mock-receipt-1',
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    grandTotal: 24.87,
    lineCount: 12,
    notes: 'Whole Foods Market — Organic Produce & Snacks',
  },
  {
    _id: 'mock-receipt-2',
    createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
    grandTotal: 8.45,
    lineCount: 4,
    notes: 'Starbucks — Morning Coffee & Pastry',
  },
  {
    _id: 'mock-receipt-3',
    createdAt: new Date(Date.now() - 4 * 86400000).toISOString(),
    grandTotal: 56.2,
    lineCount: 18,
    notes: 'Target — Household Essentials',
  },
  {
    _id: 'mock-receipt-4',
    createdAt: new Date(Date.now() - 6 * 86400000).toISOString(),
    grandTotal: 15.99,
    lineCount: 6,
    notes: 'CVS Pharmacy — Health & Beauty',
  },
  {
    _id: 'mock-receipt-5',
    createdAt: new Date(Date.now() - 8 * 86400000).toISOString(),
    grandTotal: 42.1,
    lineCount: 9,
    notes: 'Trader Joe\'s — Weekly Groceries',
  },
  {
    _id: 'mock-receipt-6',
    createdAt: new Date(Date.now() - 10 * 86400000).toISOString(),
    grandTotal: 19.75,
    lineCount: 7,
    notes: 'Panera Bread — Lunch Combo',
  },
];

export function mergeRewardsWallet(
  wallet: RewardsWallet | null,
): RewardsWallet | null {
  if (!USE_REWARDS_UI_MOCK) return wallet;
  if (!wallet) return MOCK_REWARDS_WALLET;
  return {
    ...wallet,
    monthSpend: wallet.monthSpend ?? MOCK_REWARDS_WALLET.monthSpend,
  };
}

export function mergeRewardsTasks(tasks: TaskWithProgress[]): TaskWithProgress[] {
  if (!USE_REWARDS_UI_MOCK) return tasks;
  if (tasks.length >= 4) return tasks;
  const existing = new Set(tasks.map((t) => t._id));
  const extras = MOCK_REWARDS_TASKS.filter((t) => !existing.has(t._id));
  return [...tasks, ...extras.slice(0, 4 - tasks.length)];
}

export function mergeDigitalReceipts(
  receipts: DigitalReceiptListItem[],
  totalSpending: number,
): { receipts: DigitalReceiptListItem[]; totalSpending: number } {
  if (!USE_REWARDS_UI_MOCK) return { receipts, totalSpending };
  if (receipts.length >= 4) return { receipts, totalSpending };
  const existing = new Set(receipts.map((r) => r._id));
  const extras = MOCK_DIGITAL_RECEIPTS.filter((r) => !existing.has(r._id));
  const merged = [...receipts, ...extras];
  const mockTotal = MOCK_DIGITAL_RECEIPTS.reduce((s, r) => s + r.grandTotal, 0);
  return {
    receipts: merged,
    totalSpending: totalSpending > 0 ? totalSpending : mockTotal,
  };
}

export function getMockReceiptDetail(id: string): CustomerReceiptDetail | null {
  const item = MOCK_DIGITAL_RECEIPTS.find((r) => r._id === id);
  if (!item) return null;
  const sub = Math.round(item.grandTotal * 0.92 * 100) / 100;
  const tax = Math.round((item.grandTotal - sub) * 100) / 100;
  return {
    _id: item._id,
    createdAt: item.createdAt,
    notes: item.notes,
    totals: { subTotal: sub, tax, grandTotal: item.grandTotal },
    items: [
      { name: 'Item 1', qty: 1, unitPrice: sub * 0.4, totalPrice: sub * 0.4 },
      { name: 'Item 2', qty: 2, unitPrice: sub * 0.3, totalPrice: sub * 0.6 },
    ],
  };
}
