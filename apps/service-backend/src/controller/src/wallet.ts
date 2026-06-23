import express, { Request, Response } from "express";
import { Exception } from "../../utils/src/exception";
import { sendControllerError } from "../../utils/src/apiErrors";
import { json } from "../../middleware/src/middlewareFactory";
import { apiLimiter } from "../../middleware/src/rateLimiter";
import {
  getWalletBalance,
  getTransactions,
  requestWithdrawal,
  getWithdrawals,
  linkPayPalEmail,
  unlinkPayPalEmail,
  getPayPalAccountStatus,
  handlePayPalWebhook,
  cancelWithdrawal,
} from "../../services/src/walletService";
import { verifyPayPalWebhookSignature } from "../../services/src/paypalPayoutService";
import logger from "../../utils/src/logger";

const router = express.Router({ mergeParams: true });

function sendError(res: Response, error: unknown) {
  return sendControllerError(res, error, (msg, meta) =>
    logger.error(`[wallet-controller] ${msg}`, meta)
  );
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
 * POST /wallet/paypal/link
 * Save PayPal email for Payouts
 */
router.post(
  "/paypal/link",
  apiLimiter,
  json(async (req: Request) => {
    const user = (req as any).user;
    const models = (req as any).models;
    const userId = user._id.toString();
    const { email } = req.body;

    if (typeof email !== "string" || !email.trim()) {
      throw new Exception("PayPal email is required", Exception.Type.InvalidParam);
    }

    logger.info("[wallet] PayPal link request", { userId });

    try {
      return await linkPayPalEmail(models, userId, email);
    } catch (error) {
      logger.error("[wallet] PayPal link failed", { userId, error });
      throw error;
    }
  })
);

/**
 * DELETE /wallet/paypal/link
 * Clear saved PayPal email (disconnect)
 */
router.delete(
  "/paypal/link",
  apiLimiter,
  json(async (req: Request) => {
    const user = (req as any).user;
    const models = (req as any).models;
    const userId = user._id.toString();

    logger.info("[wallet] PayPal disconnect request", { userId });

    try {
      return await unlinkPayPalEmail(models, userId);
    } catch (error) {
      logger.error("[wallet] PayPal disconnect failed", { userId, error });
      throw error;
    }
  })
);

/**
 * GET /wallet/paypal/status
 */
router.get(
  "/paypal/status",
  apiLimiter,
  json(async (req: Request) => {
    const user = (req as any).user;
    const models = (req as any).models;
    const userId = user._id.toString();

    try {
      const result = await getPayPalAccountStatus(models, userId);
      return { success: true, ...result };
    } catch (error) {
      logger.error("[wallet] PayPal status failed", { userId, error });
      throw error;
    }
  })
);

/**
 * POST /wallet/withdraw
 * Request a withdrawal to PayPal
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

    const minWithdrawal = parseFloat(process.env.MIN_WITHDRAWAL_AMOUNT || "20");
    const maxWithdrawal = parseFloat(process.env.MAX_WITHDRAWAL_AMOUNT || "50");
    if (amount < minWithdrawal) {
      throw new Exception(`Minimum withdrawal amount is $${minWithdrawal}`, Exception.Type.InvalidParam);
    }
    if (amount > maxWithdrawal) {
      throw new Exception(`Maximum withdrawal amount is $${maxWithdrawal}`, Exception.Type.InvalidParam);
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
 * POST /wallet/withdraw/:id/cancel
 * Cancel a pending withdrawal (owner only).
 */
router.post(
  "/withdraw/:id/cancel",
  apiLimiter,
  json(async (req: Request) => {
    const user = (req as any).user;
    const models = (req as any).models;
    const userId = user._id.toString();
    const withdrawalId = String(req.params.id ?? "");

    logger.info("[wallet] Withdrawal cancel request", { userId, withdrawalId });

    try {
      return await cancelWithdrawal(models, userId, withdrawalId);
    } catch (error) {
      logger.error("[wallet] Withdrawal cancel failed", { userId, withdrawalId, error });
      throw error;
    }
  })
);

async function paypalWebhookHandler(req: Request, res: Response) {
  try {
    const body = (req.body || {}) as Record<string, unknown>;
    const verified = await verifyPayPalWebhookSignature(
      {
        authAlgo: req.header("paypal-auth-algo"),
        certUrl: req.header("paypal-cert-url"),
        transmissionId: req.header("paypal-transmission-id"),
        transmissionSig: req.header("paypal-transmission-sig"),
        transmissionTime: req.header("paypal-transmission-time"),
      },
      body
    );
    if (!verified) {
      logger.warn("[wallet] PayPal webhook rejected — missing credentials or invalid signature");
      return res.status(401).json({ error: "Invalid webhook signature" });
    }

    const models = (req as any).models;
    const result = await handlePayPalWebhook(models, body);
    return res.status(200).json({ received: true, ...result });
  } catch (error) {
    logger.error("[wallet] PayPal webhook error", {
      error: error instanceof Error ? error.message : "Unknown error",
    });
    return res.status(500).json({ error: "Webhook processing failed" });
  }
}

const publicRouter = express.Router({ mergeParams: true });
publicRouter.post("/paypal/webhook", paypalWebhookHandler);

export { router, publicRouter };
