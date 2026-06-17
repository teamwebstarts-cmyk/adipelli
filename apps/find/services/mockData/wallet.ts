/**
 * Mock wallet data — balance, transactions, withdrawal history.
 * The shapes mirror `WalletInfoResponse` and the
 * `TransactionHistoryResponse` / `WithdrawalHistoryResponse` types
 * exported from `services/wallet.ts`.
 */

import { daysAgo, newId, randFloat, randInt } from "./helpers";

export interface MockTransaction {
  _id: string;
  type: "REFERRAL_BONUS" | "WELCOME_BONUS" | "WITHDRAWAL" | "PURCHASE" | "REFUND" | "ADJUSTMENT" | "CASHBACK";
  amount: number;
  description: string;
  status: "pending" | "completed" | "failed" | "cancelled";
  referenceId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MockWithdrawal {
  _id: string;
  amount: number;
  status: "pending" | "processing" | "completed" | "failed";
  bankAccountMask?: string;
  paypalPayoutBatchId?: string;
  createdAt: string;
  processedAt?: string;
  failureReason?: string;
}

export interface MockWalletInfo {
  balance: {
    balance: number;
    availableBalance: number;
    totalEarned: number;
    totalSpent: number;
    totalWithdrawn: number;
    pendingWithdrawals: number;
    currency: string;
  };
  limits: {
    minWithdrawalAmount: number;
    maxWithdrawalAmount: number;
    dailyWithdrawalLimit: number;
    withdrawalsToday: number;
    remainingDailyLimit: number;
  };
  paypal: {
    linked: boolean;
    emailMasked?: string;
    payoutsEnabled: boolean;
  };
  kycStatus: "none" | "pending" | "verified" | "rejected";
}

export const MOCK_WALLET_INFO: MockWalletInfo = {
  balance: {
    balance: 42.85,
    availableBalance: 42.85,
    totalEarned: 168.4,
    totalSpent: 95.55,
    totalWithdrawn: 30.0,
    pendingWithdrawals: 0,
    currency: "USD",
  },
  limits: {
    minWithdrawalAmount: 20,
    maxWithdrawalAmount: 50,
    dailyWithdrawalLimit: 50,
    withdrawalsToday: 0,
    remainingDailyLimit: 50,
  },
  paypal: {
    linked: true,
    emailMasked: "fr***@gmail.com",
    payoutsEnabled: true,
  },
  kycStatus: "verified",
};

const TX_TEMPLATES: Array<Omit<MockTransaction, "_id" | "createdAt" | "updatedAt" | "referenceId">> = [
  { type: "CASHBACK", amount: 4.5, description: "Cashback from receipt scan at Whole Foods Market", status: "completed" },
  { type: "CASHBACK", amount: 12.32, description: "Cashback from receipt scan at Shell Gas", status: "completed" },
  { type: "REFERRAL_BONUS", amount: 5.0, description: "Referral bonus — Sarah Johnson signed up", status: "completed" },
  { type: "REFERRAL_BONUS", amount: 5.0, description: "Referral bonus — Marcus Lee signed up", status: "completed" },
  { type: "WITHDRAWAL", amount: -25.0, description: "PayPal withdrawal", status: "completed" },
  { type: "WITHDRAWAL", amount: -5.0, description: "PayPal withdrawal (top-up)", status: "completed" },
  { type: "CASHBACK", amount: 0.85, description: "Cashback from Blue Bottle Coffee", status: "completed" },
  { type: "CASHBACK", amount: 2.15, description: "Cashback from CVS Pharmacy", status: "completed" },
  { type: "PURCHASE", amount: -4.95, description: "Promo purchase: Cold Brew Coffee", status: "completed" },
  { type: "PURCHASE", amount: -8.5, description: "Promo purchase: Cheeseburger", status: "completed" },
  { type: "CASHBACK", amount: 1.2, description: "Cashback from receipt scan at Peet's Coffee", status: "completed" },
  { type: "CASHBACK", amount: 3.45, description: "Cashback from receipt scan at Trader Joe's", status: "completed" },
  { type: "REFUND", amount: 4.95, description: "Refund: Cold Brew Coffee order", status: "completed" },
  { type: "CASHBACK", amount: 0.5, description: "Streak partner cashback", status: "completed" },
  { type: "WELCOME_BONUS", amount: 5.0, description: "Welcome bonus for new user", status: "completed" },
  { type: "CASHBACK", amount: 6.78, description: "Cashback from receipt scan at Sweetgreen", status: "completed" },
  { type: "CASHBACK", amount: 2.34, description: "Cashback from receipt scan at Walgreens", status: "completed" },
  { type: "ADJUSTMENT", amount: 1.0, description: "Customer service adjustment", status: "completed" },
  { type: "CASHBACK", amount: 9.99, description: "Cashback from receipt scan at Costco", status: "completed" },
  { type: "CASHBACK", amount: 1.85, description: "Cashback from receipt scan at 7-Eleven", status: "completed" },
  { type: "REFERRAL_BONUS", amount: 5.0, description: "Referral bonus — pending first scan", status: "pending" },
  { type: "WITHDRAWAL", amount: -25.0, description: "PayPal withdrawal (processing)", status: "pending" },
  { type: "CASHBACK", amount: 3.21, description: "Cashback from receipt scan at Safeway", status: "completed" },
  { type: "CASHBACK", amount: 5.67, description: "Cashback from receipt scan at Philz Coffee", status: "completed" },
  { type: "CASHBACK", amount: 0.95, description: "Cashback from receipt scan at Sightglass Coffee", status: "completed" },
  { type: "CASHBACK", amount: 1.45, description: "Cashback from receipt scan at Tartine Bakery", status: "completed" },
  { type: "CASHBACK", amount: 2.78, description: "Cashback from receipt scan at Shake Shack", status: "completed" },
  { type: "CASHBACK", amount: 0.65, description: "Cashback from receipt scan at Verve Coffee", status: "completed" },
  { type: "CASHBACK", amount: 4.5, description: "Cashback from receipt scan at Souvla", status: "completed" },
  { type: "PURCHASE", amount: -12.95, description: "Promo purchase: Caesar Salad", status: "completed" },
  { type: "CASHBACK", amount: 0.85, description: "Cashback from receipt scan at Mr. Holmes Bakehouse", status: "completed" },
];

export const MOCK_TRANSACTIONS: MockTransaction[] = TX_TEMPLATES.map((t, i) => ({
  _id: newId("tx_"),
  ...t,
  referenceId: newId("ref_"),
  createdAt: daysAgo(i * 0.7 + 0.1),
  updatedAt: daysAgo(i * 0.7 + 0.1),
}));

export const MOCK_WITHDRAWALS: MockWithdrawal[] = Array.from({ length: 15 }, (_, i) => {
  const status: MockWithdrawal["status"] = i === 0 ? "processing" : i === 1 ? "pending" : "completed";
  const amount = i === 0 ? 25.0 : i === 1 ? 42.85 : 25.0;
  return {
    _id: newId("wd_"),
    amount,
    status,
    bankAccountMask: undefined,
    paypalPayoutBatchId: status === "completed" ? `BATCH${randInt(100000, 999999)}` : undefined,
    createdAt: daysAgo(i * 5 + 1),
    processedAt: status === "completed" ? daysAgo(i * 5 + 0.5) : undefined,
  };
});
