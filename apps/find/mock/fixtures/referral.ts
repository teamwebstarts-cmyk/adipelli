/**
 * `/referral/*` endpoints.
 */

import { ok, type MockHandler, type MockRequest } from "../router";

function isoDaysAgo(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString();
}

const REFERRAL_CODE = "FYNGO24";
const REFERRAL_LINK = "https://fyngo.app/r/FYNGO24";

const MOCK_REFERRALS = [
  {
    _id: "mock-ref-1",
    referredUserId: "mock-user-0002",
    referredUserName: "Jordan Smith",
    referredUserPhone: "+15550000002",
    status: "REWARD_CREDITED" as const,
    rewardAmount: 5,
    rewardCreditedAt: isoDaysAgo(6),
    createdAt: isoDaysAgo(14),
    updatedAt: isoDaysAgo(6),
    step1Complete: true,
    step2Complete: true,
    rewardCredited: true,
    signedUpAt: isoDaysAgo(14),
    firstScanAt: isoDaysAgo(6),
  },
  {
    _id: "mock-ref-2",
    referredUserId: "mock-user-0003",
    referredUserName: "Priya Patel",
    referredUserPhone: "+15550000003",
    status: "SCAN_COMPLETED" as const,
    rewardAmount: 5,
    createdAt: isoDaysAgo(5),
    updatedAt: isoDaysAgo(2),
    step1Complete: true,
    step2Complete: true,
    rewardCredited: false,
    signedUpAt: isoDaysAgo(5),
    firstScanAt: isoDaysAgo(2),
  },
  {
    _id: "mock-ref-3",
    referredUserId: "mock-user-0004",
    referredUserName: "Sam Okafor",
    referredUserPhone: "+15550000004",
    status: "SIGNED_UP" as const,
    rewardAmount: 5,
    createdAt: isoDaysAgo(3),
    updatedAt: isoDaysAgo(3),
    step1Complete: true,
    step2Complete: false,
    rewardCredited: false,
    signedUpAt: isoDaysAgo(3),
  },
  {
    _id: "mock-ref-4",
    referredUserId: "mock-user-0005",
    status: "PENDING" as const,
    rewardAmount: 5,
    createdAt: isoDaysAgo(1),
    updatedAt: isoDaysAgo(1),
    step1Complete: false,
    step2Complete: false,
    rewardCredited: false,
  },
];

export const mockReferralHandlers: MockHandler[] = [
  // POST /referral/generate
  (request: MockRequest) => {
    if (request.method !== "post" || request.path !== "referral/generate") return null;
    return ok({
      referralCode: REFERRAL_CODE,
      referralLink: REFERRAL_LINK,
      message: "Share your code and earn $5 per friend",
    });
  },

  // GET /referral/stats
  (request: MockRequest) => {
    if (request.method !== "get" || request.path !== "referral/stats") return null;
    return ok({
      referralCode: REFERRAL_CODE,
      referralLink: REFERRAL_LINK,
      totalEarned: 5,
      totalClaims: 2,
      totalSignups: 4,
      successfulReferrals: 1,
      conversionRate: 25,
      successRate: 25,
      rewardPerReferral: 5,
      welcomeBonus: 3,
    });
  },

  // GET /referral/my-referrals
  (request: MockRequest) => {
    if (request.method !== "get" || request.path !== "referral/my-referrals") return null;
    return ok({
      referrals: MOCK_REFERRALS,
      total: MOCK_REFERRALS.length,
      page: 1,
      limit: 20,
    });
  },

  // POST /referral/track
  (request: MockRequest) => {
    if (request.method !== "post" || request.path !== "referral/track") return null;
    return ok({ success: true, message: "Referral tracked", referralId: "mock-ref-new" });
  },

  // GET /referral/can-claim
  (request: MockRequest) => {
    if (request.method !== "get" || request.path !== "referral/can-claim") return null;
    return ok({ canClaim: true, claimStatus: "claimed" });
  },

  // GET /referral/claim-status
  (request: MockRequest) => {
    if (request.method !== "get" || request.path !== "referral/claim-status") return null;
    return ok({
      isReferred: true,
      referredByCode: "FRIEND10",
      referredByUserId: "mock-user-0009",
      step1Complete: true,
      step2Complete: true,
      rewardCredited: true,
      rewardAmount: 3,
      referrerName: "Alex Morgan",
    });
  },

  // GET /referral/validate/:code
  (request: MockRequest) => {
    if (request.method !== "get") return null;
    const match = /^referral\/validate\/(.+)$/.exec(request.path);
    if (!match) return null;
    return ok({ valid: true, referrerName: "Anurag", rewardAmount: 5 });
  },
];
