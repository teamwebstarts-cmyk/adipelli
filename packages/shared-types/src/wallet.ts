/**
 * Wallet Types
 * Defines the structure for user wallet, transactions, and withdrawals
 */

/**
 * Transaction types enum
 */
export const TRANSACTION_TYPES = [
  "referral_bonus",    // Earned from successful referral
  "welcome_bonus",     // New user signup bonus
  "withdrawal",        // Withdrawal to bank account
  "purchase",          // In-app purchase
  "refund",           // Refund from failed transaction
  "adjustment",       // Manual adjustment by admin
  "cashback",         // Cashback from purchase
] as const;

export type TransactionType = (typeof TRANSACTION_TYPES)[number];

/**
 * Transaction status enum
 */
export const TRANSACTION_STATUSES = [
  "pending",
  "completed",
  "failed",
  "cancelled",
] as const;

export type TransactionStatus = (typeof TRANSACTION_STATUSES)[number];

/**
 * Withdrawal status enum
 */
export const WITHDRAWAL_STATUSES = [
  "pending",      // Withdrawal requested
  "processing",   // Being processed by PayPal
  "completed",    // Successfully transferred
  "failed",       // Transfer failed
  "cancelled",    // Cancelled by user or admin
] as const;

export type WithdrawalStatus = (typeof WITHDRAWAL_STATUSES)[number];

/**
 * KYC verification status
 */
export const KYC_STATUSES = [
  "none",
  "pending",
  "verified",
  "rejected",
] as const;

export type KYCStatus = (typeof KYC_STATUSES)[number];

/**
 * Wallet transaction interface
 */
export interface IWalletTransaction<T = string> {
  _id: T;
  walletId: T;
  userId: T;
  type: TransactionType;
  amount: number; // Positive for credit, negative for debit
  balanceAfter: number;
  description: string;
  status: TransactionStatus;
  referenceId?: string; // External reference (referral ID, withdrawal ID, etc.)
  referenceType?: string; // "referral", "withdrawal", "purchase"
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Wallet interface
 */
export interface IWallet<T = string> {
  _id: T;
  userId: T;
  
  // Balance info
  balance: number; // Current available balance
  totalEarned: number;
  totalSpent: number;
  totalWithdrawn: number;
  pendingWithdrawals: number;
  
  // Currency
  currency: string; // "USD"
  
  /** PayPal email that receives Payouts (Payouts API) */
  paypalEmail?: string | null;
  
  // KYC status
  kycStatus: KYCStatus;
  kycVerifiedAt?: Date;
  
  // Limits
  dailyWithdrawalUsed: number;
  lastWithdrawalDate?: string; // YYYY-MM-DD for resetting daily limit
  
  // Timestamps
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Withdrawal record interface
 */
export interface IWithdrawal<T = string> {
  _id: T;
  walletId: T;
  userId: T;
  
  amount: number;
  /** Coins debited when request was created (coins → USD redemption). */
  coinsDebited?: number;
  status: WithdrawalStatus;
  
  // Display snapshot
  bankAccountMask?: string;
  bankAccountName?: string;
  institutionName?: string;
  
  /** PayPal recipient at time of request */
  paypalRecipientEmail?: string;
  
  paypalPayoutBatchId?: string;
  paypalBatchStatus?: string;
  
  // Processing
  processedAt?: Date;
  estimatedArrival?: Date;
  failureReason?: string;
  
  // Timestamps
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Wallet limits configuration
 */
export interface IWalletLimits {
  minWithdrawalAmount: number;
  maxWithdrawalAmount: number;
  dailyWithdrawalLimit: number;
  withdrawalsToday: number;
  remainingDailyLimit: number;
}
