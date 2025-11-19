import { Exception } from '../../../utils/src/exception';
import crypto from 'crypto';

interface OTPData {
  email: string;
  otp: string;
  attempts: number;
  expiresAt: Date;
  createdAt: Date;
}

export class OTPManager {
  private static instance: OTPManager;
  private otpStore: Map<string, OTPData> = new Map();
  private readonly OTP_EXPIRY_MINUTES = 5;
  private readonly MAX_ATTEMPTS = 3;
  private readonly RATE_LIMIT_WINDOW = 60 * 60 * 1000; // 1 hour
  private readonly MAX_OTP_REQUESTS = 3;

  private constructor() {}

  static getInstance(): OTPManager {
    if (!OTPManager.instance) {
      OTPManager.instance = new OTPManager();
    }
    return OTPManager.instance;
  }

  /**
   * Generate a 6-digit OTP
   */
  private generateOTPCode(): string {
    return crypto.randomInt(100000, 999999).toString();
  }

  /**
   * Check if email has exceeded rate limit
   */
  private checkRateLimit(email: string): boolean {
    const now = new Date();
    const windowStart = new Date(now.getTime() - this.RATE_LIMIT_WINDOW);
    
    // Count requests in the last hour
    let requestCount = 0;
    for (const [key, data] of this.otpStore.entries()) {
      if (key.includes(email) && data.createdAt >= windowStart) {
        requestCount++;
      }
    }
    
    return requestCount >= this.MAX_OTP_REQUESTS;
  }

  /**
   * Generate and store OTP for email
   */
  async generateOTP(email: string): Promise<string> {
    // Check rate limit
    if (this.checkRateLimit(email)) {
      throw new Exception('Too many OTP requests. Please try again later.');
    }

    const otp = this.generateOTPCode();
    const expiresAt = new Date(Date.now() + this.OTP_EXPIRY_MINUTES * 60 * 1000);
    
    const otpData: OTPData = {
      email,
      otp,
      attempts: 0,
      expiresAt,
      createdAt: new Date()
    };

    // Store with unique key (email + timestamp)
    const key = `${email}_${Date.now()}`;
    this.otpStore.set(key, otpData);

    // Clean up expired OTPs
    this.cleanupExpiredOTPs();

    return otp;
  }

  /**
   * Validate OTP for email
   */
  async validateOTP(email: string, inputOTP: string): Promise<boolean> {
    const now = new Date();
    
    // Find the most recent OTP for this email
    let latestOTPKey: string | null = null;
    let latestOTPTime = 0;
    
    for (const [key, data] of this.otpStore.entries()) {
      if (data.email === email && data.expiresAt > now) {
        const timestamp = parseInt(key.split('_')[1]);
        if (timestamp > latestOTPTime) {
          latestOTPTime = timestamp;
          latestOTPKey = key;
        }
      }
    }

    if (!latestOTPKey) {
      throw new Exception('OTP expired or not found', Exception.Type.NotFound);
    }

    const otpData = this.otpStore.get(latestOTPKey)!;
    
    // Check if max attempts exceeded
    if (otpData.attempts >= this.MAX_ATTEMPTS) {
      this.otpStore.delete(latestOTPKey);
      throw new Exception('Maximum OTP attempts exceeded');
    }

    // Increment attempts
    otpData.attempts++;
    this.otpStore.set(latestOTPKey, otpData);

    // Validate OTP
    const isValid = otpData.otp === inputOTP;
    
    if (isValid) {
      // Remove OTP after successful validation
      this.otpStore.delete(latestOTPKey);
    }

    return isValid;
  }

  /**
   * Clean up expired OTPs
   */
  private cleanupExpiredOTPs(): void {
    const now = new Date();
    for (const [key, data] of this.otpStore.entries()) {
      if (data.expiresAt <= now) {
        this.otpStore.delete(key);
      }
    }
  }

  /**
   * Get remaining attempts for email
   */
  getRemainingAttempts(email: string): number {
    const now = new Date();
    
    for (const [key, data] of this.otpStore.entries()) {
      if (data.email === email && data.expiresAt > now) {
        return this.MAX_ATTEMPTS - data.attempts;
      }
    }
    
    return this.MAX_ATTEMPTS;
  }

  /**
   * Check if OTP exists and is valid for email
   */
  hasValidOTP(email: string): boolean {
    const now = new Date();
    
    for (const [key, data] of this.otpStore.entries()) {
      if (data.email === email && data.expiresAt > now) {
        return true;
      }
    }
    
    return false;
  }


}

export const otpManager = OTPManager.getInstance(); 