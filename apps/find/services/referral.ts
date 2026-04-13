import { apiWithAuth } from "./utils";

/**
 * Referral status enum matching backend statuses
 */
export type ReferralStatus =
  | "PENDING"
  | "SIGNED_UP"
  | "SCAN_COMPLETED"
  | "REWARD_CREDITED"
  | "FAILED";

/**
 * Individual referral record with step tracking
 */
export interface ReferralRecord {
  _id: string;
  referredUserId: string;
  referredUserName?: string;
  referredUserPhone?: string;
  status: ReferralStatus;
  rewardAmount: number;
  rewardCreditedAt?: string;
  createdAt: string;
  updatedAt: string;
  // Step tracking for UI
  step1Complete: boolean;
  step2Complete: boolean;
  rewardCredited: boolean;
  signedUpAt?: string;
  firstScanAt?: string;
}

/**
 * Referral statistics for the user's dashboard
 */
export interface ReferralStats {
  referralCode: string;
  referralLink: string;
  totalEarned: number;
  totalClaims: number;
  totalSignups: number;
  successfulReferrals: number;
  conversionRate: number;
  successRate: number;
  rewardPerReferral: number;
  /** Welcome bonus for the referred user when they complete first scan (USD). */
  welcomeBonus?: number;
}

/**
 * Response from generating/getting referral code
 */
export interface GenerateReferralResponse {
  referralCode: string;
  referralLink: string;
  message?: string;
}

/**
 * Response from tracking a referral (used during signup)
 */
export interface TrackReferralResponse {
  success: boolean;
  message: string;
  referralId?: string;
}

/**
 * Response from getting user's referrals list
 */
export interface MyReferralsResponse {
  referrals: ReferralRecord[];
  total: number;
  page: number;
  limit: number;
}

/**
 * Response from can-claim check
 */
export interface CanClaimResponse {
  canClaim: boolean;
  reason?: string;
  alreadyClaimedCode?: string;
  claimStatus?: "claimed" | "pending_scan" | "completed";
}

/**
 * Response from claim-status check
 */
export interface ClaimStatusResponse {
  isReferred: boolean;
  referredByCode?: string;
  referredByUserId?: string;
  step1Complete: boolean;
  step2Complete: boolean;
  rewardCredited: boolean;
  rewardAmount?: number;
  referrerName?: string;
}

/**
 * Referral Service - Handles all referral-related API calls
 */
export class ReferralService {
  constructor(private readonly mountPath: string) {}

  /**
   * Get or create the user's referral code
   */
  async generateReferralCode(): Promise<GenerateReferralResponse> {
    const res = await apiWithAuth.post(`${this.mountPath}/generate`, {});
    return (res?.data ?? res) as GenerateReferralResponse;
  }

  /**
   * Get referral statistics for the dashboard
   */
  async getStats(): Promise<ReferralStats> {
    const res = await apiWithAuth.get(`${this.mountPath}/stats`);
    return (res?.data ?? res) as ReferralStats;
  }

  /**
   * Get list of user's referrals with pagination
   */
  async getMyReferrals(page: number = 1, limit: number = 20): Promise<MyReferralsResponse> {
    const params = new URLSearchParams();
    params.append("page", page.toString());
    params.append("limit", limit.toString());
    const url = `${this.mountPath}/my-referrals?${params.toString()}`;
    const res = await apiWithAuth.get(url);
    return (res?.data ?? res) as MyReferralsResponse;
  }

  /**
   * Track a referral claim (called during signup with referral code)
   * Note: This is typically called by the auth flow, not directly by UI
   */
  async trackReferral(referralCode: string): Promise<TrackReferralResponse> {
    const res = await apiWithAuth.post(`${this.mountPath}/track`, { referralCode });
    return (res?.data ?? res) as TrackReferralResponse;
  }

  /**
   * Check if the current user can still claim a referral code
   * (One-time claim per user lifetime)
   */
  async canClaim(): Promise<CanClaimResponse> {
    const res = await apiWithAuth.get(`${this.mountPath}/can-claim`);
    return (res?.data ?? res) as CanClaimResponse;
  }

  /**
   * Get the current user's referral claim status
   * (For users who were referred - shows their progress through 2-step claim)
   */
  async getClaimStatus(): Promise<ClaimStatusResponse> {
    const res = await apiWithAuth.get(`${this.mountPath}/claim-status`);
    return (res?.data ?? res) as ClaimStatusResponse;
  }

  /**
   * Validate a referral code before using it
   */
  async validateCode(code: string): Promise<{ valid: boolean; referrerName?: string; rewardAmount?: number }> {
    const res = await apiWithAuth.get(`${this.mountPath}/validate/${encodeURIComponent(code)}`);
    return (res?.data ?? res) as { valid: boolean; referrerName?: string; rewardAmount?: number };
  }
}
