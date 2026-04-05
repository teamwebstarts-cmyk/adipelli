import { Connection, Model, Schema, Types } from "mongoose";
import { 
  IWallet, 
  IWalletTransaction, 
  IWithdrawal,
  IBankAccount,
  TRANSACTION_TYPES,
  TRANSACTION_STATUSES,
  WITHDRAWAL_STATUSES,
  KYC_STATUSES,
} from "@adipeli/shared-types";

// MongoDB-specific types
type _Wallet = IWallet<Types.ObjectId>;
type _WalletTransaction = IWalletTransaction<Types.ObjectId>;
type _Withdrawal = IWithdrawal<Types.ObjectId>;

// Bank Account sub-schema
const BankAccountSchema = new Schema<IBankAccount>(
  {
    plaidAccountId: { type: String, required: true },
    plaidAccessToken: { type: String, select: false }, // Encrypted, hidden by default
    mask: { type: String, required: true },
    name: { type: String, required: true },
    accountHolderName: { type: String },
    institutionId: { type: String },
    institutionName: { type: String },
    isVerified: { type: Boolean, default: false },
    linkedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

// Wallet Schema
const WalletSchema = new Schema<_Wallet>(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    userId: { 
      type: Schema.Types.ObjectId, 
      ref: "User", 
      required: true, 
      unique: true,
      index: true,
    },
    
    // Balance info
    balance: { type: Number, default: 0, min: 0 },
    totalEarned: { type: Number, default: 0, min: 0 },
    totalSpent: { type: Number, default: 0, min: 0 },
    totalWithdrawn: { type: Number, default: 0, min: 0 },
    pendingWithdrawals: { type: Number, default: 0, min: 0 },
    
    // Currency
    currency: { type: String, default: "USD" },
    
    // Bank account
    bankAccount: { type: BankAccountSchema, default: null },
    
    // Stripe Connect account ID for payouts
    stripeConnectedAccountId: { type: String, default: null },
    stripeCustomerId: { type: String, default: null },
    
    // KYC
    kycStatus: {
      type: String,
      enum: [...KYC_STATUSES],
      default: "none",
    },
    kycVerifiedAt: { type: Date },
    
    // Daily limits tracking
    dailyWithdrawalUsed: { type: Number, default: 0 },
    lastWithdrawalDate: { type: String }, // YYYY-MM-DD
  },
  {
    timestamps: { createdAt: "createdAt", updatedAt: "updatedAt" },
  }
);

// Wallet Transaction Schema
const WalletTransactionSchema = new Schema<_WalletTransaction>(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    walletId: { 
      type: Schema.Types.ObjectId, 
      ref: "Wallet", 
      required: true,
      index: true,
    },
    userId: { 
      type: Schema.Types.ObjectId, 
      ref: "User", 
      required: true,
      index: true,
    },
    
    type: {
      type: String,
      enum: [...TRANSACTION_TYPES],
      required: true,
      index: true,
    },
    
    amount: { type: Number, required: true },
    balanceAfter: { type: Number, required: true },
    description: { type: String, required: true },
    
    status: {
      type: String,
      enum: [...TRANSACTION_STATUSES],
      default: "completed",
      index: true,
    },
    
    referenceId: { type: String, index: true, sparse: true },
    referenceType: { type: String },
    metadata: { type: Schema.Types.Mixed },
  },
  {
    timestamps: { createdAt: "createdAt", updatedAt: "updatedAt" },
  }
);

// Indexes for transaction queries
WalletTransactionSchema.index({ userId: 1, createdAt: -1 });
WalletTransactionSchema.index({ walletId: 1, type: 1, createdAt: -1 });

// Withdrawal Schema
const WithdrawalSchema = new Schema<_Withdrawal>(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    walletId: { 
      type: Schema.Types.ObjectId, 
      ref: "Wallet", 
      required: true,
      index: true,
    },
    userId: { 
      type: Schema.Types.ObjectId, 
      ref: "User", 
      required: true,
      index: true,
    },
    
    amount: { type: Number, required: true, min: 0 },
    
    status: {
      type: String,
      enum: [...WITHDRAWAL_STATUSES],
      default: "pending",
      index: true,
    },
    
    // Bank info snapshot (optional when using Stripe Connect)
    bankAccountMask: { type: String, required: false },
    bankAccountName: { type: String, required: false },
    institutionName: { type: String },
    
    // Stripe info
    stripePayoutId: { type: String, sparse: true },
    stripeTransferId: { type: String, sparse: true },
    
    // Processing
    processedAt: { type: Date },
    estimatedArrival: { type: Date },
    failureReason: { type: String },
  },
  {
    timestamps: { createdAt: "createdAt", updatedAt: "updatedAt" },
  }
);

// Indexes for withdrawal queries
WithdrawalSchema.index({ userId: 1, status: 1, createdAt: -1 });
WithdrawalSchema.index({ stripePayoutId: 1 }, { sparse: true });

// Export model factories
export const wallet = (connection: Connection): Model<_Wallet> =>
  connection.model<_Wallet>("Wallet", WalletSchema);

export const walletTransaction = (connection: Connection): Model<_WalletTransaction> =>
  connection.model<_WalletTransaction>("WalletTransaction", WalletTransactionSchema);

export const withdrawal = (connection: Connection): Model<_Withdrawal> =>
  connection.model<_Withdrawal>("Withdrawal", WithdrawalSchema);
