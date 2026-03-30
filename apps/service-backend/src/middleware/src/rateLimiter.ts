import rateLimit from "express-rate-limit";
import { Request, Response } from "express";
import logger from "../../utils/src/logger";

// Check if we're in development mode
const isDevelopment = process.env.NODE_ENV === "development" || !process.env.NODE_ENV;

// Skip function to bypass rate limiting in development
const skipRateLimit = (req: Request) => {
  if (isDevelopment) {
    logger.debug(`Rate limiting bypassed in development mode for: ${req.path}`);
    return true;
  }
  return false;
};

// General API rate limiter
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: "Too many requests from this IP, please try again later.",
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  skip: skipRateLimit, // Bypass in development
  handler: (req: Request, res: Response) => {
    logger.warn(`Rate limit exceeded for IP: ${req.ip}, Path: ${req.path}`);
    res.status(429).json({
      message: "Too many requests from this IP, please try again later.",
    });
  },
});

// Stricter rate limiter for authentication endpoints
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Limit each IP to 5 requests per windowMs
  message: "Too many authentication attempts, please try again later.",
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true, // Don't count successful requests
  skip: skipRateLimit, // Bypass in development
  handler: (req: Request, res: Response) => {
    logger.warn(`Auth rate limit exceeded for IP: ${req.ip}, Path: ${req.path}`);
    res.status(429).json({
      message: "Too many authentication attempts, please try again later.",
    });
  },
});

// Rate limiter for password reset endpoints
export const passwordResetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3, // Limit each IP to 3 password reset requests per hour
  message: "Too many password reset attempts, please try again later.",
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipRateLimit, // Bypass in development
  handler: (req: Request, res: Response) => {
    logger.warn(`Password reset rate limit exceeded for IP: ${req.ip}`);
    res.status(429).json({
      message: "Too many password reset attempts, please try again later.",
    });
  },
});

// Stricter rate limiter for AI-powered receipt scanning
export const streakScanLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 50, // Max 50 scans per hour per user
  message: "Too many receipt scans. Please try again in 1 hour.",
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipRateLimit, // Bypass in development
  keyGenerator: (req: Request) => {
    // Rate limit by user ID instead of IP for better accuracy
    const userId = (req as any).user?._id?.toString();
    return userId || req.ip || 'anonymous';
  },
  handler: (req: Request, res: Response) => {
    const userId = (req as any).user?._id?.toString();
    logger.warn(`Streak scan rate limit exceeded`, { userId, ip: req.ip });
    res.status(429).json({
      success: false,
      message: "Too many receipt scans. Please try again later.",
      rejectionReason: "RATE_LIMIT_EXCEEDED",
    });
  },
});
