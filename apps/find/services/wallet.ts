import { apiWithAuth } from "./utils";

/**
 * Transaction types for wallet history
 */
export type TransactionType =
  | "REFERRAL_BONUS"
  | "WELCOME_BONUS"
  | "WITHDRAWAL"
  | "PURCHASE"
  | "REFUND"
  | "ADJUSTMENT"
  | "CASHBACK";

/**
 * Transaction status
 */
export type TransactionStatus = "pending" | "completed" | "failed" | "cancelled";

/**
 * Withdrawal status
 */
export type WithdrawalStatus = "pending" | "processing" | "completed" | "failed";

/**
 * KYC verification status
 */
export type KYCStatus = "none" | "pending" | "verified" | "rejected";

/**
 * Wallet transaction record
 */
export interface WalletTransaction {
  _id: string;
  type: TransactionType;
  amount: number;
  description: string;
  status: TransactionStatus;
  referenceId?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Wallet balance and summary
 */
export interface WalletBalance {
  balance: number;
  availableBalance: number;
  totalEarned: number;
  totalSpent: number;
  totalWithdrawn: number;
  pendingWithdrawals: number;
  currency: string;
  displayCoins?: number;
  withdrawableCoins?: number;
  coinsPerUsd?: number;
  coinRateLabel?: string;
}

/**
 * PayPal payout destination (saved on the server)
 */
export interface PayPalWalletInfo {
  linked: boolean;
  emailMasked?: string;
  payoutsEnabled: boolean;
}

/**
 * Wallet limits configuration
 */
export interface WalletLimits {
  minWithdrawalAmount: number;
  maxWithdrawalAmount: number;
  dailyWithdrawalLimit: number;
  withdrawalsToday: number;
  remainingDailyLimit: number;
}

/**
 * Full wallet info response
 */
export interface WalletInfoResponse {
  balance: WalletBalance;
  limits: WalletLimits;
  paypal: PayPalWalletInfo;
  kycStatus: KYCStatus;
}

/**
 * Transaction history response
 */
export interface TransactionHistoryResponse {
  transactions: WalletTransaction[];
  total: number;
  page: number;
  limit: number;
}

/**
 * Withdrawal response
 */
export interface WithdrawalResponse {
  success: boolean;
  message: string;
  withdrawalId?: string;
  amount?: number;
  estimatedArrival?: string;
}

/**
 * Withdrawal history item
 */
export interface WithdrawalRecord {
  _id: string;
  amount: number;
  coinsDebited?: number;
  status: WithdrawalStatus;
  bankAccountMask?: string;
  paypalPayoutBatchId?: string;
  createdAt: string;
  processedAt?: string;
  failureReason?: string;
}

/**
 * Withdrawal history response
 */
export interface WithdrawalHistoryResponse {
  withdrawals: WithdrawalRecord[];
  total: number;
  page: number;
  limit: number;
}

/**
 * Wallet Service - wallet balance, PayPal linking, withdrawals
 */
export class WalletService {
  constructor(private readonly mountPath: string) { }

  /**
   * Get wallet balance and summary
   */
  async getBalance(): Promise<WalletInfoResponse> {
    const res = await apiWithAuth.get(`${this.mountPath}/balance`);
    const data = res?.data ?? res;

    const available =
      typeof data.availableBalance === "number"
        ? data.availableBalance
        : data.balance ?? 0;

    return {
      balance: {
        balance: data.balance ?? available,
        availableBalance: available,
        totalEarned: data.totalEarned ?? 0,
        totalSpent: data.totalSpent ?? 0,
        totalWithdrawn: data.totalWithdrawn ?? 0,
        pendingWithdrawals: data.pendingWithdrawals ?? 0,
        currency: data.currency ?? "USD",
        displayCoins: data.displayCoins,
        withdrawableCoins: data.withdrawableCoins,
        coinsPerUsd: data.coinsPerUsd,
        coinRateLabel: data.coinRateLabel,
      },
      limits:
        data.limits ?? {
          minWithdrawalAmount: 20,
          maxWithdrawalAmount: 50,
          dailyWithdrawalLimit: 50,
          withdrawalsToday: 0,
          remainingDailyLimit: 50,
        },
      paypal: data.paypal ?? { linked: false, payoutsEnabled: false },
      kycStatus: data.kycStatus ?? "none",
    };
  }

  /**
   * Get transaction history with pagination
   */
  async getTransactions(
    page: number = 1,
    limit: number = 20,
    type?: TransactionType
  ): Promise<TransactionHistoryResponse> {
    const params = new URLSearchParams();
    params.append("page", page.toString());
    params.append("limit", limit.toString());
    if (type) params.append("type", type);
    const url = `${this.mountPath}/transactions?${params.toString()}`;
    const res = await apiWithAuth.get(url);
    return (res?.data ?? res) as TransactionHistoryResponse;
  }

  /**
   * Save PayPal email for payouts
   */
  async linkPayPalEmail(email: string): Promise<{ success: boolean; emailMasked: string }> {
    const res = await apiWithAuth.post(`${this.mountPath}/paypal/link`, { email });
    return (res?.data ?? res) as { success: boolean; emailMasked: string };
  }

  /**
   * Disconnect saved PayPal email (one account per user; clears to allow reconnect)
   */
  async disconnectPayPal(): Promise<{ success: boolean; message: string }> {
    const res = await apiWithAuth.delete(`${this.mountPath}/paypal/link`);
    return (res?.data ?? res) as { success: boolean; message: string };
  }

  /**
   * Whether PayPal is linked and the server can send payouts
   */
  async getPayPalStatus(): Promise<PayPalWalletInfo> {
    const res = await apiWithAuth.get(`${this.mountPath}/paypal/status`);
    const data = res?.data ?? res;
    return {
      linked: Boolean(data.linked),
      payoutsEnabled: Boolean(data.payoutsEnabled),
      emailMasked: data.emailMasked,
    };
  }

  /**
   * Request a withdrawal to the saved PayPal email
   */
  async requestWithdrawal(amount: number): Promise<WithdrawalResponse> {
    const res = await apiWithAuth.post(`${this.mountPath}/withdraw`, { amount });
    return (res?.data ?? res) as WithdrawalResponse;
  }

  /**
   * Get withdrawal history with pagination
   */
  async getWithdrawalHistory(
    page: number = 1,
    limit: number = 20
  ): Promise<WithdrawalHistoryResponse> {
    const params = new URLSearchParams();
    params.append("page", page.toString());
    params.append("limit", limit.toString());
    const url = `${this.mountPath}/withdrawals?${params.toString()}`;
    const res = await apiWithAuth.get(url);
    const data = (res?.data ?? res) as {
      withdrawals?: Array<Record<string, unknown>>;
      pagination?: { total?: number; page?: number; limit?: number };
      total?: number;
      page?: number;
      limit?: number;
    };
    const raw = data.withdrawals ?? [];
    const withdrawals: WithdrawalRecord[] = raw.map((w) => ({
      _id: String(w._id ?? w.id ?? ""),
      amount: Number(w.amount) || 0,
      coinsDebited: w.coinsDebited != null ? Number(w.coinsDebited) : undefined,
      status: w.status as WithdrawalStatus,
      bankAccountMask: w.bankAccountMask as string | undefined,
      paypalPayoutBatchId: w.paypalPayoutBatchId as string | undefined,
      createdAt: String(w.createdAt ?? ""),
      processedAt: w.processedAt ? String(w.processedAt) : undefined,
      failureReason: w.failureReason as string | undefined,
    }));
    const pagination = data.pagination;
    return {
      withdrawals,
      total: pagination?.total ?? data.total ?? withdrawals.length,
      page: pagination?.page ?? data.page ?? page,
      limit: pagination?.limit ?? data.limit ?? limit,
    };
  }

  /**
   * Cancel a pending withdrawal
   */
  async cancelWithdrawal(withdrawalId: string): Promise<{ success: boolean; message: string }> {
    const res = await apiWithAuth.post(`${this.mountPath}/withdraw/${withdrawalId}/cancel`, {});
    return (res?.data ?? res) as { success: boolean; message: string };
  }
}
