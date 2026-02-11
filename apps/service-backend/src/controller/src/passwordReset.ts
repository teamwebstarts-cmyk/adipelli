import express, { Request } from 'express';
import { Exception } from '../../utils/src/exception';
import { json } from '../../middleware/src/middlewareFactory';
import { otpManager } from './helper/otpManager';
import { sendEmail } from './helper/sendEmail';
import Crypt from '../../utils/src/crypt';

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

// Function to verify OTP and reset password
const resetPassword = async (req: Request) => {
  const { email, otp, newPassword } = req.body as any;
  
  if (!email || !otp || !newPassword) {
    throw new Exception('Email, OTP, and new password are required', Exception.Type.InvalidParam);
  }

  // Validate password strength
  if (String(newPassword).length < 6) {
    throw new Exception('Password must be at least 6 characters long', Exception.Type.InvalidData);
  }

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

  // Validate OTP (keyed by email)
  const isValidOTP = await otpManager.validateOTP(normalizedEmail, otp);
  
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

// Routes - Only 2 endpoints needed!
router.post('/forgot-password', json(forgotPassword));
router.post('/reset-password', json(resetPassword));

export { router }; 