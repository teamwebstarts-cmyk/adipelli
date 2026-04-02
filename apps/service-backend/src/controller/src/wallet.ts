import express, { Request, Response } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { apiLimiter } from "../../middleware/src/rateLimiter";
import {
  getWalletBalance,
  getTransactions,
  createPlaidLinkToken,
  exchangePlaidToken,
  requestWithdrawal,
  getWithdrawals,
} from "../../services/src/walletService";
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
  logger.error("[wallet-controller] Unexpected error", { error: error?.message });
  return res.status(500).json({ message: error?.message || "Something went wrong" });
}

/**
 * GET /wallet/balance
 * Get user's wallet balance and limits
 */
router.get(
  "/balance",
  apiLimiter,
  json(async (req: Request) => {
    const user = (req as any).user;
    const models = (req as any).models;
    const userId = user._id.toString();
    
    logger.info("[wallet] Balance request", { userId });
    
    try {
      const balance = await getWalletBalance(models, userId);
      
      return {
        success: true,
        ...balance,
      };
    } catch (error) {
      logger.error("[wallet] Balance request failed", { userId, error });
      throw error;
    }
  })
);

/**
 * GET /wallet/transactions
 * Get wallet transaction history
 */
router.get(
  "/transactions",
  apiLimiter,
  json(async (req: Request) => {
    const user = (req as any).user;
    const models = (req as any).models;
    const userId = user._id.toString();
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const type = req.query.type as string | undefined;
    
    logger.info("[wallet] Transactions request", { userId, page, limit, type });
    
    try {
      const result = await getTransactions(models, userId, { 
        page, 
        limit,
        type: type as any,
      });
      
      return {
        success: true,
        ...result,
      };
    } catch (error) {
      logger.error("[wallet] Transactions request failed", { userId, error });
      throw error;
    }
  })
);

/**
 * POST /wallet/link-bank/create-token
 * Create Plaid Link token for bank account linking
 */
router.post(
  "/link-bank/create-token",
  apiLimiter,
  json(async (req: Request) => {
    const user = (req as any).user;
    const models = (req as any).models;
    const userId = user._id.toString();
    
    logger.info("[wallet] Create Plaid link token request", { userId });
    
    try {
      const result = await createPlaidLinkToken(models, userId);
      
      return {
        success: true,
        ...result,
      };
    } catch (error) {
      logger.error("[wallet] Create Plaid link token failed", { userId, error });
      throw error;
    }
  })
);

/**
 * POST /wallet/link-bank/exchange
 * Exchange Plaid public token and save bank account
 */
router.post(
  "/link-bank/exchange",
  apiLimiter,
  json(async (req: Request) => {
    const user = (req as any).user;
    const models = (req as any).models;
    const userId = user._id.toString();
    const { 
      publicToken, 
      accountId, 
      accountName, 
      accountMask,
      institutionId,
      institutionName,
      accountHolderName,
    } = req.body;
    
    if (!publicToken) {
      throw new Exception("Public token is required", Exception.Type.InvalidParam);
    }
    
    if (!accountId) {
      throw new Exception("Account ID is required", Exception.Type.InvalidParam);
    }
    
    logger.info("[wallet] Exchange Plaid token request", { userId, accountId });
    
    try {
      const result = await exchangePlaidToken(models, userId, publicToken, accountId, {
        accountName,
        accountMask,
        institutionId,
        institutionName,
        accountHolderName,
      });
      
      return result;
    } catch (error) {
      logger.error("[wallet] Exchange Plaid token failed", { userId, error });
      throw error;
    }
  })
);

/**
 * POST /wallet/withdraw
 * Request a withdrawal to linked bank account
 */
router.post(
  "/withdraw",
  apiLimiter,
  json(async (req: Request) => {
    const user = (req as any).user;
    const models = (req as any).models;
    const userId = user._id.toString();
    const { amount } = req.body;
    
    if (typeof amount !== "number" || amount <= 0) {
      throw new Exception("Valid amount is required", Exception.Type.InvalidParam);
    }
    
    logger.info("[wallet] Withdrawal request", { userId, amount });
    
    try {
      const result = await requestWithdrawal(models, userId, amount);
      
      return result;
    } catch (error) {
      logger.error("[wallet] Withdrawal request failed", { userId, amount, error });
      throw error;
    }
  })
);

/**
 * GET /wallet/withdrawals
 * Get withdrawal history
 */
router.get(
  "/withdrawals",
  apiLimiter,
  json(async (req: Request) => {
    const user = (req as any).user;
    const models = (req as any).models;
    const userId = user._id.toString();
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const status = req.query.status as string | undefined;
    
    logger.info("[wallet] Withdrawals history request", { userId, page, limit, status });
    
    try {
      const result = await getWithdrawals(models, userId, {
        page,
        limit,
        status: status as any,
      });
      
      return {
        success: true,
        ...result,
      };
    } catch (error) {
      logger.error("[wallet] Withdrawals history failed", { userId, error });
      throw error;
    }
  })
);

export { router };
