/**
 * `/wallet/*` endpoints.
 */

import { ok, type MockHandler, type MockRequest } from "../router";

function isoDaysAgo(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString();
}

const MOCK_TRANSACTIONS = [
  {
    _id: "mock-txn-1",
    type: "CASHBACK" as const,
    amount: 2.1,
    description: "Cashback — The Beeston Grocery Co.",
    status: "completed" as const,
    referenceId: "mock-receipt-2",
    createdAt: isoDaysAgo(4),
    updatedAt: isoDaysAgo(4),
  },
  {
    _id: "mock-txn-2",
    type: "REFERRAL_BONUS" as const,
    amount: 5,
    description: "Referral bonus — Jordan joined",
    status: "completed" as const,
    createdAt: isoDaysAgo(6),
    updatedAt: isoDaysAgo(6),
  },
  {
    _id: "mock-txn-3",
    type: "WELCOME_BONUS" as const,
    amount: 3,
    description: "Welcome bonus",
    status: "completed" as const,
    createdAt: isoDaysAgo(21),
    updatedAt: isoDaysAgo(21),
  },
  {
    _id: "mock-txn-4",
    type: "WITHDRAWAL" as const,
    amount: 10,
    description: "Withdrawal to PayPal",
    status: "completed" as const,
    createdAt: isoDaysAgo(12),
    updatedAt: isoDaysAgo(11),
  },
  {
    _id: "mock-txn-5",
    type: "CASHBACK" as const,
    amount: 0.85,
    description: "Cashback — Victoria Convenience Store",
    status: "pending" as const,
    referenceId: "mock-receipt-1",
    createdAt: isoDaysAgo(1),
    updatedAt: isoDaysAgo(1),
  },
];

const MOCK_WITHDRAWALS = [
  {
    _id: "mock-wd-1",
    amount: 10,
    coinsDebited: 1000,
    status: "completed" as const,
    paypalPayoutBatchId: "PAYOUT-9F2A11",
    createdAt: isoDaysAgo(12),
    processedAt: isoDaysAgo(11),
  },
  {
    _id: "mock-wd-2",
    amount: 20,
    coinsDebited: 2000,
    status: "pending" as const,
    createdAt: isoDaysAgo(1),
  },
];

function walletInfo() {
  return {
    balance: {
      balance: 42.75,
      availableBalance: 32.75,
      totalEarned: 62.75,
      totalSpent: 0,
      totalWithdrawn: 10,
      pendingWithdrawals: 20,
      currency: "USD",
      displayCoins: 4275,
      withdrawableCoins: 3275,
      coinsPerUsd: 100,
      coinRateLabel: "100 coins = $1",
    },
    limits: {
      minWithdrawalAmount: 20,
      maxWithdrawalAmount: 50,
      dailyWithdrawalLimit: 50,
      withdrawalsToday: 1,
      remainingDailyLimit: 50,
    },
    paypal: {
      linked: true,
      emailMasked: "d***o@fyngo.app",
      payoutsEnabled: true,
    },
    kycStatus: "verified" as const,
  };
}

export const mockWalletHandlers: MockHandler[] = [
  // GET /wallet/balance
  (request: MockRequest) => {
    if (request.method !== "get" || request.path !== "wallet/balance") return null;
    return ok(walletInfo());
  },

  // GET /wallet/transactions
  (request: MockRequest) => {
    if (request.method !== "get" || request.path !== "wallet/transactions") return null;
    const page = Number(request.params.page ?? 1);
    const limit = Number(request.params.limit ?? 20);
    return ok({
      transactions: MOCK_TRANSACTIONS,
      total: MOCK_TRANSACTIONS.length,
      page,
      limit,
    });
  },

  // GET /wallet/withdrawals
  (request: MockRequest) => {
    if (request.method !== "get" || request.path !== "wallet/withdrawals") return null;
    return ok({
      withdrawals: MOCK_WITHDRAWALS,
      total: MOCK_WITHDRAWALS.length,
      page: 1,
      limit: 20,
    });
  },

  // POST /wallet/withdraw
  (request: MockRequest) => {
    if (request.method !== "post" || request.path !== "wallet/withdraw") return null;
    const body = (request.body ?? {}) as { amount?: number };
    return ok({
      success: true,
      message: "Withdrawal requested. It usually arrives within 1–2 business days.",
      withdrawalId: `mock-wd-${Date.now()}`,
      amount: Number(body.amount ?? 20),
      estimatedArrival: new Date(Date.now() + 2 * 86_400_000).toISOString(),
    });
  },

  // POST /wallet/withdraw/:id/cancel
  (request: MockRequest) => {
    if (request.method !== "post") return null;
    if (!/^wallet\/withdraw\/[^/]+\/cancel$/.test(request.path)) return null;
    return ok({ success: true, message: "Withdrawal cancelled" });
  },

  // POST /wallet/paypal/link, DELETE /wallet/paypal/link, GET /wallet/paypal/status
  (request: MockRequest) => {
    if (request.path !== "wallet/paypal/link" && request.path !== "wallet/paypal/status") {
      return null;
    }
    if (request.method === "post") {
      const body = (request.body ?? {}) as { email?: string };
      const email = String(body.email ?? "demo@fyngo.app");
      return ok({
        success: true,
        emailMasked: `${email.slice(0, 1)}***${email.slice(email.indexOf("@"))}`,
      });
    }
    if (request.method === "delete") {
      return ok({ success: true, message: "PayPal disconnected" });
    }
    if (request.method === "get") {
      return ok({ linked: true, payoutsEnabled: true, emailMasked: "d***o@fyngo.app" });
    }
    return null;
  },
];
