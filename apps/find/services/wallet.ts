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
  | "ADJUSTMENT";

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
 * Bank account information
 */
export interface BankAccount {
  id: string;
  mask: string;
  name: string;
  accountHolderName?: string;
  isVerified: boolean;
  institutionName?: string;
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
  bankAccount?: BankAccount | null;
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
 * Plaid link token response
 */
export interface PlaidLinkTokenResponse {
  linkToken: string;
  expiration: string;
}

/**
 * Bank link result after Plaid flow
 */
export interface BankLinkResult {
  success: boolean;
  message: string;
  bankAccount?: BankAccount;
}

/**
 * Withdrawal request payload
 */
export interface WithdrawalRequest {
  amount: number;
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
  status: WithdrawalStatus;
  bankAccountMask: string;
  stripePayoutId?: string;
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
 * Stripe Connect account status
 */
export interface StripeAccountStatus {
  hasAccount: boolean;
  accountId?: string;
  isVerified: boolean;
  payoutsEnabled: boolean;
  requiresAction: boolean;
  onboardingUrl?: string;
}

/**
 * Stripe Connect account creation response
 */
export interface StripeAccountResponse {
  success: boolean;
  accountId?: string;
  onboardingUrl?: string;
  message?: string;
}

/**
 * Wallet Service - Handles all wallet and withdrawal-related API calls
 */
export class WalletService {
  constructor(private readonly mountPath: string) {}

  /**
   * Get wallet balance and summary
   */
  async getBalance(): Promise<WalletInfoResponse> {
    const res = await apiWithAuth.get(`${this.mountPath}/balance`);
    const data = res?.data ?? res;
    
    // Map flat API response to expected nested structure
    return {
      balance: {
        balance: data.balance ?? data.availableBalance ?? 0,
        totalEarned: data.totalEarned ?? 0,
        totalSpent: data.totalSpent ?? 0,
        totalWithdrawn: data.totalWithdrawn ?? 0,
        pendingWithdrawals: data.pendingWithdrawals ?? 0,
        currency: data.currency ?? 'USD',
      },
      limits: data.limits ?? {
        minWithdrawalAmount: 2,
        maxWithdrawalAmount: 100,
        dailyWithdrawalLimit: 50,
        withdrawalsToday: 0,
        remainingDailyLimit: 50,
      },
      bankAccount: data.bankAccount ?? null,
      kycStatus: data.kycStatus ?? 'none',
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
   * Get Plaid link token to initiate bank account linking
   */
  async createPlaidLinkToken(): Promise<PlaidLinkTokenResponse> {
    const res = await apiWithAuth.post(`${this.mountPath}/link-bank/create-token`, {});
    return (res?.data ?? res) as PlaidLinkTokenResponse;
  }

  /**
   * Exchange Plaid public token after user completes bank linking
   */
  async exchangePlaidToken(publicToken: string, accountId: string): Promise<BankLinkResult> {
    const res = await apiWithAuth.post(`${this.mountPath}/link-bank/exchange`, {
      publicToken,
      accountId,
    });
    return (res?.data ?? res) as BankLinkResult;
  }

  /**
   * Verify linked bank account
   */
  async verifyBankAccount(): Promise<BankLinkResult> {
    const res = await apiWithAuth.post(`${this.mountPath}/verify-bank`, {});
    return (res?.data ?? res) as BankLinkResult;
  }

  /**
   * Unlink bank account
   */
  async unlinkBankAccount(): Promise<{ success: boolean; message: string }> {
    const res = await apiWithAuth.delete(`${this.mountPath}/bank-account`);
    return (res?.data ?? res) as { success: boolean; message: string };
  }

  /**
   * Request a withdrawal to linked bank account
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
    const url = `${this.mountPath}/withdraw/history?${params.toString()}`;
    const res = await apiWithAuth.get(url);
    return (res?.data ?? res) as WithdrawalHistoryResponse;
  }

  /**
   * Cancel a pending withdrawal
   */
  async cancelWithdrawal(withdrawalId: string): Promise<{ success: boolean; message: string }> {
    const res = await apiWithAuth.post(`${this.mountPath}/withdraw/${withdrawalId}/cancel`, {});
    return (res?.data ?? res) as { success: boolean; message: string };
  }

  // ==================== STRIPE CONNECT ====================

  /**
   * Create a Stripe Connect Express account for receiving payouts
   */
  async createStripeAccount(): Promise<StripeAccountResponse> {
    const res = await apiWithAuth.post(`${this.mountPath}/stripe/create-account`, {});
    return (res?.data ?? res) as StripeAccountResponse;
  }

  /**
   * Get Stripe Connect account status and onboarding URL if needed
   */
  async getStripeAccountStatus(): Promise<StripeAccountStatus> {
    const res = await apiWithAuth.get(`${this.mountPath}/stripe/account-status`);
    return (res?.data ?? res) as StripeAccountStatus;
  }
}
