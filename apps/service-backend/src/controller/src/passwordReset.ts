import express, { Request } from 'express';
import { Exception } from '../../utils/src/exception';
import { json } from '../../middleware/src/middlewareFactory';
import { otpManager } from './helper/otpManager';
import { sendEmail } from './helper/sendEmail';
import Crypt from '../../utils/src/crypt';
import { assertPasswordStrength } from './helper/passwordValidation';

const router = express.Router();
const crypt = new Crypt();

// Function to send OTP to email
const forgotPassword = async (req: Request) => {
  const { email } = req.body as any;
  
  if (!email) {
    throw new Exception('Email is required', Exception.Type.InvalidParam);
  }

  const normalizedEmail = String(email).toLowerCase().trim();

  const User = (req as any).models.user;

  // Check if user exists with this email and has local auth
  const user = await User.findOne({ 
    email: normalizedEmail,
    authType: 'local'
  });

  if (!user) {
    throw new Exception('No account found with this email', Exception.Type.NotFound);
  }

  // Generate OTP keyed by email
  const otp = await otpManager.generateOTP(normalizedEmail);

  // Send OTP email
  const subject = 'Password Reset OTP - Adipelli';
  const emailText = `Your password reset OTP is: ${otp}

This OTP will expire in 5 minutes.

If you didn't request this password reset, please ignore this email.

Best regards,
Adipelli Team`;

  await sendEmail(normalizedEmail, subject, emailText);

  return { 
    message: 'OTP sent to your email address',
    email: normalizedEmail,
    expiresIn: 5 // minutes
  };
};

// Verify OTP without consuming it (used before the new-password screen)
const verifyOtp = async (req: Request) => {
  const { email, otp } = req.body as { email?: string; otp?: string };

  if (!email || !otp) {
    throw new Exception('Email and OTP are required', Exception.Type.InvalidParam);
  }

  const normalizedEmail = String(email).toLowerCase().trim();
  const otpCode = String(otp).replace(/\D/g, '').trim();

  if (otpCode.length !== 6) {
    throw new Exception('OTP must be 6 digits', Exception.Type.InvalidParam);
  }

  const User = (req as any).models.user;
  const user = await User.findOne({
    email: normalizedEmail,
    authType: 'local',
  });

  if (!user) {
    throw new Exception('No account found with this email', Exception.Type.NotFound);
  }

  const isValidOTP = await otpManager.validateOTP(normalizedEmail, otpCode, false);

  if (!isValidOTP) {
    const remainingAttempts = otpManager.getRemainingAttempts(normalizedEmail);
    throw new Exception('Invalid OTP', Exception.Type.AuthFailed, remainingAttempts);
  }

  return {
    message: 'OTP verified successfully',
    verified: true,
  };
};

// Function to verify OTP and reset password
const resetPassword = async (req: Request) => {
  const { email, otp, newPassword } = req.body as any;
  
  if (!email || !otp || !newPassword) {
    throw new Exception('Email, OTP, and new password are required', Exception.Type.InvalidParam);
  }

  assertPasswordStrength(String(newPassword));

  const normalizedEmail = String(email).toLowerCase().trim();

  const User = (req as any).models.user;

  // Find user with matching email
  const user = await User.findOne({ 
    email: normalizedEmail,
    authType: 'local'
  });

  if (!user) {
    throw new Exception('No account found with this email', Exception.Type.NotFound);
  }

  const otpCode = String(otp).replace(/\D/g, '').trim();
  if (otpCode.length !== 6) {
    throw new Exception('OTP must be 6 digits', Exception.Type.InvalidParam);
  }

  // Validate OTP (keyed by email); consumes OTP on success
  const isValidOTP = await otpManager.validateOTP(normalizedEmail, otpCode);
  
  if (!isValidOTP) {
    const remainingAttempts = otpManager.getRemainingAttempts(normalizedEmail);
    throw new Exception('Invalid OTP', Exception.Type.AuthFailed, remainingAttempts);
  }

  // Hash new password
  const hashedPassword = await crypt.encrypt(String(newPassword));

  // Update user password directly
  await User.findByIdAndUpdate(user._id, {
    'local.password': hashedPassword
  });

  return { 
    message: 'Password reset successfully',
    email: normalizedEmail
  };
};

router.post('/forgot-password', json(forgotPassword));
router.post('/verify-otp', json(verifyOtp));
router.post('/reset-password', json(resetPassword));

export { router }; 