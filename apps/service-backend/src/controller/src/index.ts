import express from "express";
import { router as authRouter } from "./authenticate";
import { router as sessionRouter } from "./session";
import { router as passwordResetRouter } from "./passwordReset";
import { sendVerificationCode, verifyEmail, sendPhoneVerificationCode, verifyPhone } from "./emailVerification";

import Authenticator from "../../middleware/src/authenticator";
import { json } from "../../middleware/src/middlewareFactory";
import { add as registerUser, router as userRouter, resetPassword, sendForgotPasswordCode } from "./user";
import { router as storeRouter } from "./store"; // Import store router
import { router as productRouter } from "./product";
import { router as inventoryRouter } from "./inventory";
import { router as cartRouter } from "./cart";
import { router as purchaseRouter } from "./purchase";
import { router as warehouseRouter } from "./warehouse";
import { router as adCampaignRouter } from "./adCampaign";
import { router as eventRouter } from "./event";
import { router as notificationRouter } from "./notification";
import { router as categoryRouter } from "./category"; // Import category router
import { router as companyRouter } from "./company";
import { router as favoriteRouter } from "./favorite"; // Import favorite router
import { router as locationRouter } from "./location";
import { router as uploadRouter } from "./upload"; // Import upload router
import { router as couponRouter } from "./coupon"; // Import coupon router
import { router as reviewRouter, publicRoutes as reviewPublicRoutes } from "./review"; // Import review router
import { setting } from "../../utils/src/setting";
import { yesno } from "../../utils/src/misc";
import logger from "../../utils/src/logger";
import { apiLimiter, authLimiter, passwordResetLimiter } from "../../middleware/src/rateLimiter";
import { router as demandRouter } from "./demand";
import { router as issueRouter } from "./issue";
import { router as streakRouter, listCoffeeStreakEnrollments } from "./streak";
import { router as referralRouter } from "./referral";
import { router as walletRouter, publicRouter as walletPublicRouter } from "./wallet";
import { router as storeProductConfigRouter } from "./storeProductConfig";
import { router as taskRouter } from "./task";
import { router as dealsHubRouter } from "./dealsHub";
import { router as homeRouter } from "./home";

import { router as searchRouter } from "./search"
import { router as promoProductRouter } from "./promoProduct";

const router = express.Router({ mergeParams: true });

// Apply general rate limiting to all routes
router.use(apiLimiter);

// Public routes with specific rate limiters
router.use("/auth", authLimiter, authRouter);
router.use("/session", authLimiter, sessionRouter);
router.use("/password-reset", passwordResetLimiter, passwordResetRouter);

// Email verification routes (public) - MUST be registered as specific routes BEFORE router.use("/users")
// Express matches routes in order, so these specific POST routes will be matched before the generic router.use
console.log("[Route Registration] sendVerificationCode type:", typeof sendVerificationCode);
console.log("[Route Registration] verifyEmail type:", typeof verifyEmail);
console.log("[Route Registration] Registering /users/send-verification-code");
router.post("/users/send-verification-code", json(sendVerificationCode));
console.log("[Route Registration] Registering /users/verify-email");
router.post("/users/verify-email", json(verifyEmail));
router.post("/users/send-phone-verification-code", json(sendPhoneVerificationCode));
router.post("/users/verify-phone", json(verifyPhone));
console.log("[Route Registration] Registering /users/reset-password");
router.post("/users/reset-password", json(resetPassword));
router.post("/users/send-forgot-password-code", json(sendForgotPasswordCode));

// Test route to verify routing is working
router.get("/users/test-email-route", (req, res) => {
  res.json({ message: "Email verification routes are working!", timestamp: new Date().toISOString() });
});

// Self-registration route - must be before router.use("/users") with userRouter
router.post("/users", json(registerUser));

// Public review routes (anyone can view reviews and stats)
router.use("/reviews", reviewPublicRoutes);

// PayPal webhook must be public (no JWT) — register BEFORE Authenticator
router.use("/wallet", walletPublicRouter);

// Auth ON by default; explicit authentication.disable bypasses JWT (audited warning).
const authDisabled = yesno(setting("authentication.disable"), false);
if (authDisabled) {
  logger.warn(
    "[security] authentication.disable is enabled — JWT auth is bypassed for all protected routes"
  );
} else {
  router.use(Authenticator);
}

// Protected user management routes
router.use("/users", userRouter);

// Protected store management routes
router.use("/stores", storeRouter);

// Protected product management routes
router.use("/products", productRouter);

// Protected inventory management routes
router.use("/inventories", inventoryRouter);

// Per-store product pricing / deal config (inventory product details)
router.use("/store-product-configs", storeProductConfigRouter);

// Protected cart management routes
router.use("/carts", cartRouter);

// Protected purchase management routes
router.use("/purchases", purchaseRouter);

// Protected warehouse management routes
router.use("/warehouses", warehouseRouter);

// Protected ad campaign management routes
router.use("/ad-campaigns", adCampaignRouter);

// Protected event management routes
router.use("/events", eventRouter);

// Protected notification management routes
router.use("/notifications", notificationRouter);

router.use("/search", searchRouter);

// Protected category management routes
router.use("/categories", categoryRouter);  // Use category router

// Protected company management routes
router.use("/companies", companyRouter);

// Protected favorite routes
router.use("/favorites", favoriteRouter);

// Protected coupon management routes
router.use("/coupons", couponRouter);

// Admin tasks (rewards / offers)
router.use("/tasks", taskRouter);

// Finder deals hub (store discovery, personalized offers, smart basket)
router.use("/deals-hub", dealsHubRouter);

// FYNGO home / dashboard aggregated feed
router.use("/home", homeRouter);

// Promotional Products (admin CRUD + public reads)
router.use("/promo-products", promoProductRouter);

// Protected review management routes
router.use("/reviews", reviewRouter);

router.use("/location", locationRouter);

// Protected upload routes
router.use("/upload", uploadRouter); // Use upload router


router.use("/demand", demandRouter);
router.use("/issues", issueRouter);
router.get("/coffee-streak-enrollments/enrollments", json(listCoffeeStreakEnrollments));
router.use("/streak", streakRouter);
router.use("/referral", referralRouter);
router.use("/wallet", walletRouter);



export { router };
