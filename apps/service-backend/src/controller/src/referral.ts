import express, { Request, Response } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { apiLimiter } from "../../middleware/src/rateLimiter";
import {
  getOrCreateReferralCode,
  getReferralStats,
  getMyReferrals,
  trackReferralSignup,
  validateReferralCode,
  canClaimReferral,
  getReferralClaimStatus,
} from "../../services/src/referralService";
import logger from "../../utils/src/logger";

const router = express.Router({ mergeParams: true });

function getStatusCode(type: Exception.Type) {
  switch (type) {
    case Exception.Type.InvalidParam:
      return 400;
    case Exception.Type.AlreadyExists:
      return 409;
    case Exception.Type.NotFound:
      return 404;
    case Exception.Type.AuthFailed:
      return 403;
    case Exception.Type.InternalError:
    default:
      return 500;
  }
}

function sendError(res: Response, error: any) {
  if (error instanceof Exception) {
    return res.status(getStatusCode(error.type)).json({ message: error.message });
  }
  logger.error("[referral-controller] Unexpected error", { error: error?.message });
  return res.status(500).json({ message: error?.message || "Something went wrong" });
}

/**
 * POST /referral/generate
 * Generate or retrieve user's referral code
 */
router.post(
  "/generate",
  apiLimiter,
  json(async (req: Request) => {
    const user = (req as any).user;
    const models = (req as any).models;
    const userId = user._id.toString();
    
    logger.info("[referral] Generate code request", { userId });
    
    try {
      const result = await getOrCreateReferralCode(models, userId);
      
      return {
        success: true,
        referralCode: result.code,
        referralLink: result.link,
      };
    } catch (error) {
      logger.error("[referral] Generate code failed", { userId, error });
      throw error;
    }
  })
);

/**
 * GET /referral/stats
 * Get user's referral statistics
 */
router.get(
  "/stats",
  apiLimiter,
  json(async (req: Request) => {
    const user = (req as any).user;
    const models = (req as any).models;
    const userId = user._id.toString();
    
    logger.info("[referral] Stats request", { userId });
    
    try {
      const stats = await getReferralStats(models, userId);
      
      return {
        success: true,
        ...stats,
      };
    } catch (error) {
      logger.error("[referral] Stats request failed", { userId, error });
      throw error;
    }
  })
);

/**
 * GET /referral/my-referrals
 * Get list of user's referrals with pagination
 */
router.get(
  "/my-referrals",
  apiLimiter,
  json(async (req: Request) => {
    const user = (req as any).user;
    const models = (req as any).models;
    const userId = user._id.toString();
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    
    logger.info("[referral] My referrals request", { userId, page, limit });
    
    try {
      const result = await getMyReferrals(models, userId, { page, limit });
      
      return {
        success: true,
        ...result,
      };
    } catch (error) {
      logger.error("[referral] My referrals request failed", { userId, error });
      throw error;
    }
  })
);

/**
 * POST /referral/track
 * Track a referral signup (called during new user registration)
 */
router.post(
  "/track",
  apiLimiter,
  json(async (req: Request) => {
    const models = (req as any).models;
    const { referralCode, referredUserId, referredUserName, referredUserPhone, source } = req.body;
    
    if (!referralCode) {
      throw new Exception("Referral code is required", Exception.Type.InvalidParam);
    }
    
    if (!referredUserId) {
      throw new Exception("Referred user ID is required", Exception.Type.InvalidParam);
    }
    
    logger.info("[referral] Track signup request", { referralCode, referredUserId, source });
    
    try {
      // Get device info from request
      const deviceInfo = req.headers["user-agent"] || "";
      const ipAddress = req.ip || req.socket?.remoteAddress || "";
      
      const result = await trackReferralSignup(
        models,
        referredUserId,
        referralCode,
        {
          referredUserName,
          referredUserPhone,
          source,
          deviceInfo,
          ipAddress,
        }
      );
      
      return result;
    } catch (error) {
      logger.error("[referral] Track signup failed", { referralCode, referredUserId, error });
      throw error;
    }
  })
);

/**
 * GET /referral/validate/:code
 * Validate a referral code
 */
router.get(
  "/validate/:code",
  apiLimiter,
  json(async (req: Request) => {
    const models = (req as any).models;
    const code = Array.isArray(req.params.code) ? req.params.code[0] : req.params.code;
    
    if (!code) {
      throw new Exception("Referral code is required", Exception.Type.InvalidParam);
    }
    
    logger.info("[referral] Validate code request", { code });
    
    try {
      const result = await validateReferralCode(models, code);
      
      return {
        success: true,
        ...result,
      };
    } catch (error) {
      logger.error("[referral] Validate code failed", { code, error });
      throw error;
    }
  })
);

/**
 * GET /referral/can-claim
 * Check if the current user can still claim a referral code
 * (One-time claim per user)
 */
router.get(
  "/can-claim",
  apiLimiter,
  json(async (req: Request) => {
    const user = (req as any).user;
    const models = (req as any).models;
    const userId = user._id.toString();
    
    logger.info("[referral] Can claim check", { userId });
    
    try {
      const result = await canClaimReferral(models, userId);
      
      return {
        success: true,
        ...result,
      };
    } catch (error) {
      logger.error("[referral] Can claim check failed", { userId, error });
      throw error;
    }
  })
);

/**
 * GET /referral/claim-status
 * Get the current user's referral claim status (for referred users)
 * Shows progress through the 2-step claim process
 */
router.get(
  "/claim-status",
  apiLimiter,
  json(async (req: Request) => {
    const user = (req as any).user;
    const models = (req as any).models;
    const userId = user._id.toString();
    
    logger.info("[referral] Claim status request", { userId });
    
    try {
      const result = await getReferralClaimStatus(models, userId);
      
      return {
        success: true,
        ...result,
      };
    } catch (error) {
      logger.error("[referral] Claim status request failed", { userId, error });
      throw error;
    }
  })
);

export { router };
