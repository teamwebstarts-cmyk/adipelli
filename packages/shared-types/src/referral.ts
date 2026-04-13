/**
 * Referral Program Types
 * Defines the structure for referral tracking and rewards
 */

/**
 * Referral status enum - tracks the lifecycle of a referral
 */
export const REFERRAL_STATUSES = [
  "pending",      // Link clicked but user hasn't signed up
  "signed_up",    // User signed up but hasn't scanned receipt
  "scan_completed", // User completed first scan, reward pending
  "reward_credited", // Reward successfully credited to both users
  "failed",       // Referral failed (fraud, duplicate, etc.)
  "expired",      // Referral expired (user never completed)
] as const;

export type ReferralStatus = (typeof REFERRAL_STATUSES)[number];

/**
 * Referral record interface
 * Tracks individual referrals from one user to another
 */
export interface IReferral<T = string> {
  _id: T;
  
  // The user who shared the referral code
  referrerId: T;
  referrerCode: string;
  
  // The user who was referred (populated after signup)
  referredUserId?: T;
  referredUserName?: string;
  referredUserPhone?: string;
  
  // Tracking
  status: ReferralStatus;
  
  // Reward info
  rewardAmount: number;
  referrerRewardCredited: boolean;
  referredRewardCredited: boolean;
  rewardCreditedAt?: Date;
  
  // Attribution
  source?: string; // "whatsapp", "sms", "copy", etc.
  deviceInfo?: string;
  ipAddress?: string;
  
  // Fraud prevention
  flaggedForReview: boolean;
  reviewNotes?: string;
  
  // Timestamps
  createdAt: Date;
  updatedAt: Date;
  signedUpAt?: Date;
  firstScanAt?: Date;
}

/**
 * User referral profile - stored on User model
 * Contains the user's unique referral code and summary stats
 */
export interface IUserReferralProfile {
  referralCode: string;
  referralLink: string;
  totalReferrals: number;
  successfulReferrals: number;
  totalEarned: number;
  referredBy?: string; // Code of the user who referred this user
  referredByUserId?: string;
  joinedViaReferral: boolean;
  welcomeBonusCredited: boolean;
}

/**
 * Referral configuration - system-wide settings
 */
export interface IReferralConfig {
  enabled: boolean;
  rewardPerReferral: number; // Amount in USD (each side per completed referral)
  welcomeBonus: number; // Bonus for new user
  /** Lifetime cap on USD earned by the referrer from referral bonuses (not applied to referred user's welcome bonus). */
  maxReferrerEarningsFromReferrals: number;
  minWithdrawalAmount: number;
  maxWithdrawalAmount: number;
  dailyWithdrawalLimit: number;
  referralCodePrefix: string; // e.g., "FIND"
  referralLinkBase: string; // e.g., "https://findapp.in/ref/"
  expirationDays: number; // Days before pending referral expires
}

/**
 * Default referral configuration
 */
export const DEFAULT_REFERRAL_CONFIG: IReferralConfig = {
  enabled: true,
  rewardPerReferral: 5,
  welcomeBonus: 5,
  maxReferrerEarningsFromReferrals: 50,
  minWithdrawalAmount: 2,
  maxWithdrawalAmount: 100,
  dailyWithdrawalLimit: 50,
  referralCodePrefix: "FIND",
  referralLinkBase: "https://findapp.in/ref/",
  expirationDays: 30,
};
