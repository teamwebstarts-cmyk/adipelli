import express from "express";
import { router as authRouter } from "./authenticate";
import { router as sessionRouter } from "./session";
import { router as passwordResetRouter } from "./passwordReset";

import Authenticator from "../../middleware/src/authenticator";
import { json } from "../../middleware/src/middlewareFactory";
import { add as registerUser, router as userRouter } from "./user";
import { setting } from "../../utils/src/setting";
import { yesno } from "../../utils/src/misc";

const router = express.Router({ mergeParams: true });

// Public routes
router.use("/auth", authRouter);
router.use("/session", sessionRouter);
router.use("/password-reset", passwordResetRouter);

// Self-registration route
router.post("/users", json(registerUser));

if (!yesno(setting("authentication.disable"))) {
  router.use(Authenticator);
}

// Protected user management routes
router.use("/users", userRouter);

export { router };
