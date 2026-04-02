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
 * Individual referral record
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
}
