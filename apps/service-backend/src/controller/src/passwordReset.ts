import express, { Request } from 'express';
import { Exception } from '../../utils/src/exception';
import { json } from '../../middleware/src/middlewareFactory';
import { otpManager } from './helper/otpManager';
import { sendEmail } from './helper/sendEmail';
import { getPartner } from './authenticate';
import Crypt from '../../utils/src/crypt';

const router = express.Router();
const crypt = new Crypt();

// Function to send OTP to email with username validation
const forgotPassword = async (req: Request) => {
  const { email, username } = req.body as any;
  
  if (!email || !username) {
    throw new Exception('Email and username are required', Exception.Type.InvalidParam);
  }

  const normalizedEmail = String(email).toLowerCase().trim();
  const normalizedUsername = String(username).trim();

  const organization = await getPartner(req);
  const User = (req as any).models.user;

  // Check if user exists and username matches email for this org
  const user = await User.findOne({ 
    email: normalizedEmail, 
    id: normalizedUsername,
    orgId: organization._id,
    isActive: true 
  });

  if (!user) {
    throw new Exception('User not found for provided email and username', Exception.Type.NotFound);
  }

  // Generate OTP keyed by email
  const otp = await otpManager.generateOTP(normalizedEmail);

  // Send OTP email
  const subject = 'Password Reset OTP - Skillr';
  const emailText = `Your password reset OTP is: ${otp}

This OTP will expire in 5 minutes.

If you didn't request this password reset, please ignore this email.

Best regards,
Skillr Team`;

  await sendEmail(normalizedEmail, subject, emailText);

  return { 
    message: 'OTP sent to your email address',
    email: normalizedEmail,
    expiresIn: 5 // minutes
  };
};

// Function to verify OTP and reset password directly (email + username)
const resetPassword = async (req: Request) => {
  const { email, username, otp, newPassword } = req.body as any;
  
  if (!email || !username || !otp || !newPassword) {
    throw new Exception('Email, username, OTP, and new password are required', Exception.Type.InvalidParam);
  }

  // Validate password strength
  if (String(newPassword).length < 6) {
    throw new Exception('Password must be at least 6 characters long', Exception.Type.InvalidData);
  }

  const normalizedEmail = String(email).toLowerCase().trim();
  const normalizedUsername = String(username).trim();

  const organization = await getPartner(req);
  const User = (req as any).models.user;

  // Find user with matching email and username in org
  const user = await User.findOne({ 
    email: normalizedEmail, 
    id: normalizedUsername,
    orgId: organization._id,
    isActive: true 
  });

  if (!user) {
    throw new Exception('User not found for provided email and username', Exception.Type.NotFound);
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
    userId: user.id
  };
};

// Routes - Only 2 endpoints needed!
router.post('/forgot-password', json(forgotPassword));
router.post('/reset-password', json(resetPassword));

export { router }; 