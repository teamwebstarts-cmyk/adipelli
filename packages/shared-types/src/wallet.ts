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
  "processing",   // Being processed by Stripe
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
 * Bank account interface
 */
export interface IBankAccount {
  plaidAccountId: string;
  plaidAccessToken?: string; // Encrypted, select: false
  mask: string; // Last 4 digits
  name: string; // Account name (e.g., "Checking")
  accountHolderName?: string;
  institutionId?: string;
  institutionName?: string;
  isVerified: boolean;
  linkedAt: Date;
}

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
  
  // Bank account (for withdrawals)
  bankAccount?: IBankAccount | null;
  
  // Stripe Connect (for payouts)
  stripeConnectedAccountId?: string | null;
  stripeCustomerId?: string | null;
  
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
  status: WithdrawalStatus;
  
  // Bank info snapshot
  bankAccountMask: string;
  bankAccountName: string;
  institutionName?: string;
  
  // Stripe info
  stripePayoutId?: string;
  stripeTransferId?: string;
  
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
