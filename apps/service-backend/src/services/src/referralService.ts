import { randomBytes } from "crypto";
import { Types } from "mongoose";
import logger from "../../utils/src/logger";
import { Exception } from "../../utils/src/exception";
import { ReferralStatus, IUserReferralProfile } from "@adipeli/shared-types";

// Configuration — referral rewards in coins (USD wallet payout deferred).
const REFERRAL_COIN_REWARD = parseInt(process.env.REFERRAL_COIN_REWARD || "50", 10);
const REFERRAL_WELCOME_COIN = parseInt(process.env.REFERRAL_WELCOME_COIN || "50", 10);
const REFERRAL_REFERRER_MAX_COINS = parseInt(
  process.env.REFERRAL_REFERRER_MAX_COINS || "500",
  10
);
/** When true, also credit legacy wallet USD (off by default). */
const REFERRAL_PAY_WALLET = process.env.REFERRAL_PAY_WALLET === "true";
const REFERRAL_REWARD_AMOUNT = parseFloat(process.env.REFERRAL_REWARD_AMOUNT || "5");
const REFERRAL_WELCOME_BONUS = parseFloat(process.env.REFERRAL_WELCOME_BONUS || "5");
const REFERRAL_CODE_PREFIX = process.env.REFERRAL_CODE_PREFIX || "FIND";
const REFERRAL_LINK_BASE = process.env.REFERRAL_LINK_BASE || "https://findapp.in/ref/";
const REFERRAL_EXPIRATION_DAYS = parseInt(process.env.REFERRAL_EXPIRATION_DAYS || "30", 10);

type Models = any;

// Generates a unique referral code: PREFIX + 6 alphanumeric chars
// Uses crypto-quality randomness. Example: "FIND-A3K8M2"
const REFERRAL_CODE_CHARS = "ABCDEFGHJKMNPQRSTVWXYZ23456789";
function generateReferralCode(): string {
  const bytes = randomBytes(6);
  const suffix = Array.from(bytes)
    .map((b) => REFERRAL_CODE_CHARS[b % REFERRAL_CODE_CHARS.length])
    .join("");
  return `${REFERRAL_CODE_PREFIX}-${suffix}`;
}

function toObjectId(value: string | Types.ObjectId): Types.ObjectId {
  return value instanceof Types.ObjectId ? value : new Types.ObjectId(value);
}

/**
 * Get or create a user's referral code
 */
export async function getOrCreateReferralCode(
  models: Models,
  userId: string
): Promise<{ code: string; link: string }> {
  const user = await models.user.findById(userId, "referralProfile");

  if (!user) {
    throw new Exception("User not found", Exception.Type.NotFound);
  }

  // Return existing code if user already has one
  if (user.referralProfile?.referralCode) {
    return {
      code: user.referralProfile.referralCode,
      link: `${REFERRAL_LINK_BASE}${user.referralProfile.referralCode}`,
    };
  }

  // Generate new code
  let code = "";
  let attempts = 0;
  const maxAttempts = 5;

  while (attempts < maxAttempts) {
    code = generateReferralCode();

    // Check uniqueness
    const existing = await models.user.findOne({
      "referralProfile.referralCode": code,
    });

    if (!existing) break;
    attempts++;
  }

  if (attempts >= maxAttempts) {
    logger.error("[referral] Failed to generate unique code after max attempts", { userId });
    throw new Exception("Failed to generate referral code", Exception.Type.InternalError);
  }

  // Update user with referral profile
  const referralProfile: IUserReferralProfile = {
    referralCode: code,
    referralLink: `${REFERRAL_LINK_BASE}${code}`,
    totalReferrals: 0,
    successfulReferrals: 0,
    totalEarned: 0,
    joinedViaReferral: false,
    welcomeBonusCredited: false,
  };

  await models.user.findByIdAndUpdate(userId, {
    $set: { referralProfile },
  });

  logger.info("[referral] Generated new referral code", { userId, code });

  return {
    code,
    link: `${REFERRAL_LINK_BASE}${code}`,
  };
}

/**
 * Get referral statistics for a user
 */
export async function getReferralStats(
  models: Models,
  userId: string
): Promise<{
  referralCode: string;
  referralLink: string;
  totalReferrals: number;
  successfulReferrals: number;
  pendingReferrals: number;
  totalEarned: number;
  rewardPerReferral: number;
  welcomeBonus: number;
}> {
  // Ensure user has a referral code
  const { code, link } = await getOrCreateReferralCode(models, userId);

  // Count referrals by status
  const [successful, pending] = await Promise.all([
    models.referral.countDocuments({
      referrerId: toObjectId(userId),
      status: "reward_credited",
    }),
    models.referral.countDocuments({
      referrerId: toObjectId(userId),
      status: { $in: ["pending", "signed_up", "scan_completed"] },
    }),
  ]);

  const totalReferrals = successful + pending;

  const userDoc = await models.user.findById(userId, "referralProfile").lean();
  const totalEarned = Math.max(
    0,
    userDoc?.referralProfile?.totalEarned ?? 0
  );

  return {
    referralCode: code,
    referralLink: link,
    totalReferrals,
    successfulReferrals: successful,
    pendingReferrals: pending,
    totalEarned,
    rewardPerReferral: REFERRAL_COIN_REWARD,
    welcomeBonus: REFERRAL_WELCOME_COIN,
  };
}

/**
 * Get list of user's referrals with pagination
 */
export async function getMyReferrals(
  models: Models,
  userId: string,
  options: { page?: number; limit?: number } = {}
): Promise<{
  referrals: Array<{
    id: string;
    referredUserName: string;
    status: ReferralStatus;
    rewardAmount: number;
    createdAt: Date;
    signedUpAt?: Date;
    firstScanAt?: Date;
    rewardCreditedAt?: Date;
    // Step tracking for UI
    step1Complete: boolean;  // Signed up
    step2Complete: boolean;  // Scanned receipt
    rewardCredited: boolean;
  }>;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}> {
  const page = Math.max(1, options.page || 1);
  const limit = Math.min(50, Math.max(1, options.limit || 20));
  const skip = (page - 1) * limit;

  const [referrals, total] = await Promise.all([
    models.referral
      .find({ referrerId: toObjectId(userId) })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    models.referral.countDocuments({ referrerId: toObjectId(userId) }),
  ]);

  return {
    referrals: referrals.map((r: any) => ({
      id: r._id.toString(),
      referredUserName: r.referredUserName || "Pending signup",
      status: r.status,
      rewardAmount: r.rewardAmount,
      createdAt: r.createdAt,
      signedUpAt: r.signedUpAt,
      firstScanAt: r.firstScanAt,
      rewardCreditedAt: r.rewardCreditedAt,
      // Step tracking
      step1Complete: ["signed_up", "scan_completed", "reward_credited"].includes(r.status),
      step2Complete: ["scan_completed", "reward_credited"].includes(r.status),
      rewardCredited: r.status === "reward_credited",
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

/**
 * Track a referral when a new user signs up with a referral code
 */
export async function trackReferralSignup(
  models: Models,
  referredUserId: string,
  referralCode: string,
  metadata: {
    referredUserName?: string;
    referredUserPhone?: string;
    source?: string;
    deviceInfo?: string;
    ipAddress?: string;
  } = {}
): Promise<{ success: boolean; message: string; referralId?: string }> {
  // Find the referrer by code
  const referrer = await models.user.findOne({
    "referralProfile.referralCode": referralCode.toUpperCase(),
  });

  if (!referrer) {
    logger.warn("[referral] Invalid referral code", { referralCode, referredUserId });
    return {
      success: false,
      message: "Invalid referral code",
    };
  }

  // Prevent self-referral
  if (referrer._id.toString() === referredUserId) {
    logger.warn("[referral] Self-referral attempt", { userId: referredUserId });
    return {
      success: false,
      message: "Cannot use your own referral code",
    };
  }

  // Check if this referred user already has a referral
  const existingReferral = await models.referral.findOne({
    referredUserId: toObjectId(referredUserId),
  });

  if (existingReferral) {
    logger.warn("[referral] User already referred", { referredUserId });
    return {
      success: false,
      message: "User already has a referral",
    };
  }

  // Create referral record
  const referral = await models.referral.create({
    referrerId: referrer._id,
    referrerCode: referralCode.toUpperCase(),
    referredUserId: toObjectId(referredUserId),
    referredUserName: metadata.referredUserName,
    referredUserPhone: metadata.referredUserPhone,
    status: "signed_up",
    rewardAmount: REFERRAL_REWARD_AMOUNT,
    source: metadata.source,
    deviceInfo: metadata.deviceInfo,
    ipAddress: metadata.ipAddress,
    signedUpAt: new Date(),
  });

  // Update referrer's stats
  await models.user.findByIdAndUpdate(referrer._id, {
    $inc: { "referralProfile.totalReferrals": 1 },
  });

  // Update referred user's profile
  await models.user.findByIdAndUpdate(referredUserId, {
    $set: {
      "referralProfile.referredBy": referralCode.toUpperCase(),
      "referralProfile.referredByUserId": referrer._id.toString(),
      "referralProfile.joinedViaReferral": true,
    },
  });

  logger.info("[referral] Signup tracked", {
    referralId: referral._id,
    referrerId: referrer._id,
    referredUserId,
    code: referralCode,
  });

  return {
    success: true,
    message: "Referral tracked successfully",
    referralId: referral._id.toString(),
  };
}

/**
 * Complete a referral after the referred user completes their first scan
 * This should be called from the streak service after a successful first scan
 */
export async function completeReferral(
  models: Models,
  referredUserId: string
): Promise<{
  success: boolean;
  message: string;
  referrerReward?: number;
  referredReward?: number;
  /** Set when inviter earned $0 on this completion because they already reached the lifetime referral bonus cap. */
  referrerHitReferralEarningsCap?: boolean;
  referrerId?: string;
}> {
  // Find the referral for this user
  const referral = await models.referral.findOne({
    referredUserId: toObjectId(referredUserId),
    status: "signed_up",
  });

  if (!referral) {
    // Not an error - user might not have been referred
    return {
      success: false,
      message: "No pending referral found",
    };
  }

  try {
    const referrerUser = await models.user
      .findById(referral.referrerId, "referralProfile referralCoins")
      .lean();
    const prevReferrerEarned = Math.max(
      0,
      referrerUser?.referralProfile?.totalEarned ?? 0
    );
    const roomUnderCap = Math.max(
      0,
      REFERRAL_REFERRER_MAX_COINS - prevReferrerEarned
    );
    const referrerCoinCredit = Math.min(REFERRAL_COIN_REWARD, roomUnderCap);

    // Update referral status to scan_completed
    await models.referral.findByIdAndUpdate(referral._id, {
      $set: {
        status: "scan_completed",
        firstScanAt: new Date(),
      },
    });

    const creditPromises: Promise<unknown>[] = [];
    if (referrerCoinCredit > 0) {
      creditPromises.push(
        models.user.findByIdAndUpdate(referral.referrerId, {
          $inc: {
            referralCoins: referrerCoinCredit,
            "referralProfile.totalEarned": referrerCoinCredit,
          },
        })
      );
    } else {
      logger.info("[referral] Referrer at referral coin cap; no referrer coin credit", {
        referralId: referral._id,
        referrerId: referral.referrerId,
        prevReferrerEarned,
        cap: REFERRAL_REFERRER_MAX_COINS,
      });
    }

    creditPromises.push(
      models.user.findByIdAndUpdate(referredUserId, {
        $inc: { referralCoins: REFERRAL_WELCOME_COIN },
        $set: { "referralProfile.welcomeBonusCredited": true },
      })
    );

    if (REFERRAL_PAY_WALLET) {
      const { creditWallet } = await import("./walletService");
      const walletCap = parseFloat(process.env.REFERRAL_REFERRER_MAX_EARNINGS || "50");
      const walletReferrerCredit = Math.min(
        REFERRAL_REWARD_AMOUNT,
        Math.max(0, walletCap - prevReferrerEarned)
      );
      if (walletReferrerCredit > 0) {
        creditPromises.push(
          creditWallet(
            models,
            referral.referrerId.toString(),
            walletReferrerCredit,
            "referral_bonus",
            `Referral reward for inviting ${referral.referredUserName || "a friend"}`
          )
        );
      }
      creditPromises.push(
        creditWallet(
          models,
          referredUserId,
          REFERRAL_WELCOME_BONUS,
          "welcome_bonus",
          "Welcome bonus for joining via referral"
        )
      );
    }

    await Promise.all(creditPromises);

    // Update referral status to reward_credited
    await models.referral.findByIdAndUpdate(referral._id, {
      $set: {
        status: "reward_credited",
        referrerRewardCredited: referrerCoinCredit > 0,
        referredRewardCredited: true,
        rewardCreditedAt: new Date(),
        rewardAmount: referrerCoinCredit,
      },
    });

    // Update referrer's stats (successful count always; earnings in coins)
    await models.user.findByIdAndUpdate(referral.referrerId, {
      $inc: {
        "referralProfile.successfulReferrals": 1,
      },
    });

    const referrerHitReferralEarningsCap =
      referrerCoinCredit === 0 &&
      prevReferrerEarned >= REFERRAL_REFERRER_MAX_COINS;

    logger.info("[referral] Referral completed and coin rewards credited", {
      referralId: referral._id,
      referrerId: referral.referrerId,
      referrerCoinCredit,
      referredWelcomeCoins: REFERRAL_WELCOME_COIN,
    });

    return {
      success: true,
      message: "Referral completed successfully",
      referrerReward: referrerCoinCredit,
      referredReward: REFERRAL_WELCOME_COIN,
      referrerHitReferralEarningsCap,
      referrerId: referral.referrerId.toString(),
    };
  } catch (error) {
    logger.error("[referral] Error completing referral", {
      referralId: referral._id,
      error: error instanceof Error ? error.message : "Unknown error",
    });

    // Mark referral as failed
    await models.referral.findByIdAndUpdate(referral._id, {
      $set: {
        status: "failed",
        flaggedForReview: true,
        reviewNotes: `Error completing referral: ${error instanceof Error ? error.message : "Unknown error"}`,
      },
    });

    return {
      success: false,
      message: "Failed to process referral rewards",
    };
  }
}

/**
 * Validate a referral code
 */
export async function validateReferralCode(
  models: Models,
  code: string
): Promise<{
  valid: boolean;
  referrerName?: string;
  rewardAmount?: number;
}> {
  const referrer = await models.user.findOne(
    { "referralProfile.referralCode": code.toUpperCase() },
    "firstName lastName"
  );

  if (!referrer) {
    return { valid: false };
  }

  return {
    valid: true,
    referrerName: `${referrer.firstName || ""} ${referrer.lastName?.[0] || ""}`.trim() || "A friend",
    rewardAmount: REFERRAL_WELCOME_BONUS,
  };
}

/**
 * Check if a user can still claim a referral code
 * Returns false if user has already used a referral code (one-time claim per user)
 */
export async function canClaimReferral(
  models: Models,
  userId: string
): Promise<{
  canClaim: boolean;
  reason?: string;
  alreadyClaimedCode?: string;
  claimStatus?: string;
}> {
  const user = await models.user.findById(userId, "referralProfile").lean();

  if (!user) {
    return { canClaim: false, reason: "User not found" };
  }

  // Check if user has already used a referral code
  if (user.referralProfile?.referredBy) {
    // Find the referral record to get status
    const existingReferral = await models.referral.findOne({
      referredUserId: toObjectId(userId),
    }).lean();

    let claimStatus = "claimed";
    if (existingReferral) {
      if (existingReferral.status === "reward_credited") {
        claimStatus = "completed";
      } else if (existingReferral.status === "signed_up") {
        claimStatus = "pending_scan";
      }
    }

    return {
      canClaim: false,
      reason: "You have already used a referral code",
      alreadyClaimedCode: user.referralProfile.referredBy,
      claimStatus,
    };
  }

  return { canClaim: true };
}

/**
 * Get referral claim status for a referred user
 * Shows which step they're on in the 2-step claim process
 */
export async function getReferralClaimStatus(
  models: Models,
  userId: string
): Promise<{
  isReferred: boolean;
  referredByCode?: string;
  referredByUserId?: string;
  step1Complete: boolean;  // Signed up
  step2Complete: boolean;  // Scanned first receipt
  rewardCredited: boolean;
  rewardAmount?: number;
  referrerName?: string;
}> {
  const user = await models.user.findById(userId, "referralProfile").lean();

  if (!user || !user.referralProfile?.referredBy) {
    return {
      isReferred: false,
      step1Complete: false,
      step2Complete: false,
      rewardCredited: false,
    };
  }

  // Get the referral record
  const referral = await models.referral.findOne({
    referredUserId: toObjectId(userId),
  }).lean();

  // Get referrer info
  const referrer = await models.user.findOne({
    "referralProfile.referralCode": user.referralProfile.referredBy,
  }, "name firstName lastName").lean();

  const referrerName = referrer?.name ||
    `${referrer?.firstName || ""} ${referrer?.lastName?.[0] || ""}`.trim() ||
    "A friend";

  const status = referral?.status || "signed_up";

  return {
    isReferred: true,
    referredByCode: user.referralProfile.referredBy,
    referredByUserId: user.referralProfile.referredByUserId,
    step1Complete: true, // They must have signed up to be here
    step2Complete: ["scan_completed", "reward_credited"].includes(status),
    rewardCredited: status === "reward_credited",
    rewardAmount: referral?.rewardAmount || REFERRAL_WELCOME_BONUS,
    referrerName,
  };
}

/**
 * Get analytics for referral program (admin use)
 */
export async function getReferralAnalytics(
  models: Models,
  options: { startDate?: Date; endDate?: Date } = {}
): Promise<{
  totalReferrals: number;
  successfulReferrals: number;
  pendingReferrals: number;
  failedReferrals: number;
  totalRewardsIssued: number;
  conversionRate: number;
}> {
  const dateFilter: any = {};
  if (options.startDate) dateFilter.$gte = options.startDate;
  if (options.endDate) dateFilter.$lte = options.endDate;

  const matchStage: any = {};
  if (options.startDate || options.endDate) {
    matchStage.createdAt = dateFilter;
  }

  const stats = await models.referral.aggregate([
    ...(Object.keys(matchStage).length ? [{ $match: matchStage }] : []),
    {
      $group: {
        _id: "$status",
        count: { $sum: 1 },
        totalRewards: {
          $sum: {
            $cond: [
              { $eq: ["$status", "reward_credited"] },
              { $multiply: ["$rewardAmount", 2] }, // Both referrer and referred
              0,
            ],
          },
        },
      },
    },
  ]);

  const statusCounts: Record<string, number> = {};
  let totalRewardsIssued = 0;

  for (const s of stats) {
    statusCounts[s._id] = s.count;
    totalRewardsIssued += s.totalRewards;
  }

  const totalReferrals = Object.values(statusCounts).reduce((a, b) => a + b, 0);
  const successfulReferrals = statusCounts["reward_credited"] || 0;
  const conversionRate = totalReferrals > 0
    ? Math.round((successfulReferrals / totalReferrals) * 100)
    : 0;

  return {
    totalReferrals,
    successfulReferrals,
    pendingReferrals: (statusCounts["pending"] || 0) + (statusCounts["signed_up"] || 0) + (statusCounts["scan_completed"] || 0),
    failedReferrals: (statusCounts["failed"] || 0) + (statusCounts["expired"] || 0),
    totalRewardsIssued,
    conversionRate,
  };
}
