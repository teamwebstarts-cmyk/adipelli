import express, { Request } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { otpManager } from "./helper/otpManager";
import { sendEmail } from "./helper/sendEmail";

const router = express.Router();

// Send verification OTP to email
const sendVerificationCode = async (req: Request) => {
  const { email } = req.body;

  if (!email) {
    throw new Exception("Email is required", Exception.Type.InvalidParam);
  }

  const normalizedEmail = String(email).toLowerCase().trim();

  // Basic email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(normalizedEmail)) {
    throw new Exception("Invalid email format", Exception.Type.InvalidParam);
  }

  // Check if user with this email already exists
  const User = (req as any).models?.user;
  if (User) {
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      throw new Exception(
        "This email is already registered. Please sign in instead.",
        Exception.Type.InvalidParam
      );
    }
  }

  // Generate OTP
  const otp = await otpManager.generateOTP(normalizedEmail);

  // Send OTP email
  const subject = "Email Verification Code - Adipelli";
  const emailText = `Your email verification code is: ${otp}

This code will expire in 5 minutes.

If you didn't request this verification code, please ignore this email.

Best regards,
Adipelli Team`;

  try {
    await sendEmail(normalizedEmail, subject, emailText);
  } catch (error: any) {
    throw new Exception(
      `Failed to send verification email: ${error.message}`,
      Exception.Type.InternalError
    );
  }

  return {
    message: "Verification code sent to your email",
    email: normalizedEmail,
    expiresIn: 5, // minutes
  };
};

/** Send OTP to the authenticated user's email (e.g. for account deletion). Does not reject existing users. */
const sendVerificationCodeForDeletion = async (req: Request) => {
  const user = (req as any).user;
  if (!user?.email) {
    throw new Exception("You must be signed in to request a verification code.", Exception.Type.AuthFailed);
  }

  const normalizedEmail = String(user.email).toLowerCase().trim();

  const otp = await otpManager.generateOTP(normalizedEmail);

  const subject = "Verify Account Deletion - Adipelli";
  const emailText = `Your verification code for account deletion is: ${otp}

This code will expire in 5 minutes.

If you didn't request to delete your account, please ignore this email and consider changing your password.

Best regards,
Adipelli Team`;

  try {
    await sendEmail(normalizedEmail, subject, emailText);
  } catch (error: any) {
    throw new Exception(
      `Failed to send verification email: ${error.message}`,
      Exception.Type.InternalError
    );
  }

  return {
    message: "Verification code sent to your email",
    email: normalizedEmail,
    expiresIn: 5,
  };
};

// Verify OTP and mark email as verified
const verifyEmail = async (req: Request) => {
  const { email, otp } = req.body;

  if (!email || !otp) {
    throw new Exception("Email and OTP are required", Exception.Type.InvalidParam);
  }

  const normalizedEmail = String(email).toLowerCase().trim();

  // Validate OTP
  const isValid = await otpManager.validateOTP(normalizedEmail, otp);

  if (!isValid) {
    throw new Exception("Invalid or expired verification code", Exception.Type.InvalidParam);
  }

  // OTP is valid - return success
  // The actual email verification status will be set during user registration
  return {
    message: "Email verified successfully",
    email: normalizedEmail,
    verified: true,
  };
};

router.post("/send-verification-code", json(sendVerificationCode));
router.post("/verify-email", json(verifyEmail));

export { router, sendVerificationCode, sendVerificationCodeForDeletion, verifyEmail };

