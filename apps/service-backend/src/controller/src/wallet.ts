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
  createStripeConnectAccount,
  getStripeAccountStatus,
  handleStripeWebhook,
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

/**
 * POST /wallet/stripe/create-account
 * Create a Stripe Connect account for the user
 */
router.post(
  "/stripe/create-account",
  apiLimiter,
  json(async (req: Request) => {
    const user = (req as any).user;
    const models = (req as any).models;
    const userId = user._id.toString();
    
    logger.info("[wallet] Creating Stripe Connect account", { userId });
    
    try {
      const result = await createStripeConnectAccount(models, userId, user.email);
      
      return {
        success: true,
        ...result,
      };
    } catch (error) {
      logger.error("[wallet] Stripe account creation failed", { userId, error });
      throw error;
    }
  })
);

/**
 * GET /wallet/stripe/account-status
 * Get Stripe Connect account status and onboarding URL if needed
 */
router.get(
  "/stripe/account-status",
  apiLimiter,
  json(async (req: Request) => {
    const user = (req as any).user;
    const models = (req as any).models;
    const userId = user._id.toString();
    
    logger.info("[wallet] Getting Stripe account status", { userId });
    
    try {
      const result = await getStripeAccountStatus(models, userId);
      
      return {
        success: true,
        ...result,
      };
    } catch (error) {
      logger.error("[wallet] Stripe account status failed", { userId, error });
      throw error;
    }
  })
);

// Shared webhook handler (used by publicRouter — no auth required)
async function stripeWebhookHandler(req: Request, res: Response) {
  const sig = req.headers["stripe-signature"] as string;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!webhookSecret) {
    logger.error("[wallet] Stripe webhook secret not configured");
    return res.status(500).json({ error: "Webhook not configured" });
  }

  let event: any;

  try {
    const Stripe = require("stripe").default || require("stripe");
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
      apiVersion: "2025-03-31.basil",
    });
    event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    logger.error("[wallet] Stripe webhook signature verification failed", { error: message });
    return res.status(400).json({ error: `Webhook Error: ${message}` });
  }

  try {
    const models = (req as any).models;
    const result = await handleStripeWebhook(models, event);
    logger.info("[wallet] Webhook processed", {
      eventType: event.type,
      handled: result.handled,
      message: result.message,
    });
    return res.json({ received: true, ...result });
  } catch (error) {
    logger.error("[wallet] Webhook processing failed", {
      eventType: event.type,
      error: error instanceof Error ? error.message : "Unknown error",
    });
    return res.status(500).json({ error: "Webhook processing failed" });
  }
}

/**
 * POST /wallet/stripe/webhook
 * Public router — must be mounted BEFORE the auth middleware in the main router.
 */
const publicRouter = express.Router({ mergeParams: true });
// Raw body is applied in apps/service-backend/src/index.ts before express.json (required for signature verification).
publicRouter.post("/stripe/webhook", stripeWebhookHandler);

export { router, publicRouter };
