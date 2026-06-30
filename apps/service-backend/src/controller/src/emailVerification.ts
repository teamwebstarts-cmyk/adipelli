import express, { Request } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { otpManager, normalizePhone } from "./helper/otpManager";
import { sendEmail } from "./helper/sendEmail";
import { sendSms } from "./helper/sendSms";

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
    if (error instanceof Exception) throw error;
    throw new Exception(
      error?.message || "Unable to send verification email right now. Please try again in a few minutes.",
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
    if (error instanceof Exception) throw error;
    throw new Exception(
      error?.message || "Unable to send verification email right now. Please try again in a few minutes.",
      Exception.Type.InternalError
    );
  }

  return {
    message: "Verification code sent to your email",
    email: normalizedEmail,
    expiresIn: 5,
  };
};

/** Send OTP to the authenticated user's phone (e.g. for account deletion). For phone-only users. */
const sendPhoneVerificationCodeForDeletion = async (req: Request) => {
  const user = (req as any).user;
  if (!user?.phone) {
    throw new Exception("You must have a phone number to request a verification code.", Exception.Type.AuthFailed);
  }

  const normalizedPhone = normalizePhone(String(user.phone).trim());
  if (!normalizedPhone || normalizedPhone.length < 10) {
    throw new Exception("Invalid phone number on account.", Exception.Type.InvalidParam);
  }

  const otp = await otpManager.generateOTPForPhone(normalizedPhone);
  const message = `Your verification code for account deletion is: ${otp}. Valid for 5 minutes.`;
  try {
    await sendSms(normalizedPhone, message);
  } catch (error: any) {
    throw new Exception(
      `Failed to send verification SMS: ${error.message}`,
      Exception.Type.InternalError
    );
  }

  return {
    message: "Verification code sent to your mobile number",
    phone: normalizedPhone,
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

// ----- Phone verification (for sign-up) -----

const sendPhoneVerificationCode = async (req: Request) => {
  const { phone } = req.body;
  if (!phone) {
    throw new Exception("Phone is required", Exception.Type.InvalidParam);
  }
  const normalizedPhone = normalizePhone(String(phone).trim());
  if (!normalizedPhone || normalizedPhone.length < 10) {
    throw new Exception("Invalid phone number", Exception.Type.InvalidParam);
  }

  const User = (req as any).models?.user;
  if (User) {
    const existingUser = await User.findOne({ phone: normalizedPhone });
    if (existingUser) {
      throw new Exception(
        "This mobile number is already registered. Please sign in instead.",
        Exception.Type.InvalidParam
      );
    }
  }

  const otp = await otpManager.generateOTPForPhone(normalizedPhone);
  const message = `Your Adipelli verification code is: ${otp}. Valid for 5 minutes.`;
  try {
    await sendSms(normalizedPhone, message);
  } catch (error: any) {
    throw new Exception(
      `Failed to send verification SMS: ${error.message}`,
      Exception.Type.InternalError
    );
  }
  return {
    message: "Verification code sent to your mobile number",
    phone: normalizedPhone,
    expiresIn: 5,
  };
};

const verifyPhone = async (req: Request) => {
  const { phone, otp } = req.body;
  if (!phone || !otp) {
    throw new Exception("Phone and OTP are required", Exception.Type.InvalidParam);
  }
  const normalizedPhone = normalizePhone(String(phone).trim());
  const isValid = await otpManager.validateOTPForPhone(normalizedPhone, otp);
  if (!isValid) {
    throw new Exception("Invalid or expired verification code", Exception.Type.InvalidParam);
  }
  return {
    message: "Mobile number verified successfully",
    phone: normalizedPhone,
    verified: true,
  };
};

router.post("/send-verification-code", json(sendVerificationCode));
router.post("/verify-email", json(verifyEmail));
router.post("/send-phone-verification-code", json(sendPhoneVerificationCode));
router.post("/verify-phone", json(verifyPhone));

export { router, sendVerificationCode, sendVerificationCodeForDeletion, sendPhoneVerificationCodeForDeletion, verifyEmail, sendPhoneVerificationCode, verifyPhone };

