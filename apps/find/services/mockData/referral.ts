/**
 * Mock referral data — stats and history. Shapes mirror the
 * `ReferralStats` / `MyReferralsResponse` types in
 * `services/referral.ts`.
 */

import { daysAgo, newId } from "./helpers";
import { userAvatar } from "./images";

export const MOCK_REFERRAL_CODE = "FRANK-2026";

export const MOCK_REFERRAL_STATS = {
  referralCode: MOCK_REFERRAL_CODE,
  referralLink: `https://fyngo.app/r/${MOCK_REFERRAL_CODE}`,
  totalEarned: 65.0,
  totalClaims: 13,
  totalSignups: 13,
  successfulReferrals: 9,
  conversionRate: 69.2,
  successRate: 69.2,
  rewardPerReferral: 5.0,
  welcomeBonus: 2.5,
};

const REFERRAL_NAMES = [
  "Sarah Johnson",
  "Marcus Lee",
  "Priya Patel",
  "Emily Chen",
  "David Kim",
  "Jessica Williams",
  "Aisha Khan",
  "Michael Brown",
  "Olivia Garcia",
  "James Wilson",
  "Sofia Martinez",
  "Liam Anderson",
  "Mia Thompson",
  "Noah Robinson",
  "Ava Lewis",
  "Ethan Walker",
  "Isabella Hall",
  "Mason Young",
  "Charlotte King",
  "Lucas Wright",
  "Amelia Scott",
];

const STATUSES = [
  "PENDING",
  "SIGNED_UP",
  "SCAN_COMPLETED",
  "REWARD_CREDITED",
  "FAILED",
  "SIGNED_UP",
  "SCAN_COMPLETED",
  "REWARD_CREDITED",
  "SIGNED_UP",
  "REWARD_CREDITED",
  "REWARD_CREDITED",
  "REWARD_CREDITED",
  "REWARD_CREDITED",
  "REWARD_CREDITED",
  "REWARD_CREDITED",
  "PENDING",
  "SIGNED_UP",
  "REWARD_CREDITED",
  "REWARD_CREDITED",
  "FAILED",
  "PENDING",
] as const;

export const MOCK_REFERRALS = REFERRAL_NAMES.map((name, i) => {
  const status = STATUSES[i];
  const step1Complete = status !== "PENDING";
  const step2Complete = status === "SCAN_COMPLETED" || status === "REWARD_CREDITED";
  const rewardCredited = status === "REWARD_CREDITED";
  const firstName = name.split(" ")[0].toLowerCase();
  const initial = name.split(" ")[1]?.charAt(0).toUpperCase() ?? "";
  return {
    _id: newId("ref_"),
    referredUserId: newId("user_"),
    referredUserName: name,
    referredUserPhone: `+1555${(1000000 + i * 1234).toString().slice(-7)}`,
    status,
    rewardAmount: 5,
    rewardCreditedAt: rewardCredited ? daysAgo(i * 0.4) : undefined,
    createdAt: daysAgo(i * 0.4 + 1),
    updatedAt: daysAgo(i * 0.4),
    step1Complete,
    step2Complete,
    rewardCredited,
    signedUpAt: step1Complete ? daysAgo(i * 0.4 + 0.9) : undefined,
    firstScanAt: step2Complete ? daysAgo(i * 0.4 + 0.5) : undefined,
    avatar: userAvatar(i, i % 2 === 0 ? "women" : "men"),
    // Mock-only: a small search-friendly handle for the UI
    handle: `${firstName}${initial}`.toLowerCase(),
  };
});
