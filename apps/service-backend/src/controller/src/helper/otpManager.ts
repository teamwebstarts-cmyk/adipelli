import { Exception } from '../../../utils/src/exception';
import crypto from 'crypto';

export type OTPChannel = 'email' | 'phone';

interface OTPData {
  recipient: string;  // email or phone
  channel: OTPChannel;
  otp: string;
  attempts: number;
  expiresAt: Date;
  createdAt: Date;
}

function recipientKey(channel: OTPChannel, recipient: string): string {
  return `${channel}:${recipient}`;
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
   * Check if recipient (email or phone) has exceeded rate limit
   */
  private checkRateLimit(channel: OTPChannel, recipient: string): boolean {
    const now = new Date();
    const windowStart = new Date(now.getTime() - this.RATE_LIMIT_WINDOW);
    const prefix = recipientKey(channel, recipient);

    let requestCount = 0;
    for (const [key, data] of this.otpStore.entries()) {
      if (data.channel === channel && data.recipient === recipient && data.createdAt >= windowStart) {
        requestCount++;
      }
    }
    return requestCount >= this.MAX_OTP_REQUESTS;
  }

  /**
   * Generate and store OTP for email
   */
  async generateOTP(email: string): Promise<string> {
    const normalized = String(email).toLowerCase().trim();
    if (this.checkRateLimit('email', normalized)) {
      throw new Exception('Too many OTP requests. Please try again later.');
    }
    const otp = this.generateOTPCode();
    const expiresAt = new Date(Date.now() + this.OTP_EXPIRY_MINUTES * 60 * 1000);
    const otpData: OTPData = {
      recipient: normalized,
      channel: 'email',
      otp,
      attempts: 0,
      expiresAt,
      createdAt: new Date(),
    };
    const key = `email:${normalized}_${Date.now()}`;
    this.otpStore.set(key, otpData);
    this.cleanupExpiredOTPs();
    return otp;
  }

  /**
   * Validate OTP for email
   */
  async validateOTP(email: string, inputOTP: string): Promise<boolean> {
    const normalized = String(email).toLowerCase().trim();
    return this.validateOTPInternal('email', normalized, inputOTP);
  }

  /**
   * Generate and store OTP for phone
   */
  async generateOTPForPhone(phone: string): Promise<string> {
    const normalized = normalizePhone(phone);
    if (this.checkRateLimit('phone', normalized)) {
      throw new Exception('Too many OTP requests. Please try again later.');
    }
    const otp = this.generateOTPCode();
    const expiresAt = new Date(Date.now() + this.OTP_EXPIRY_MINUTES * 60 * 1000);
    const otpData: OTPData = {
      recipient: normalized,
      channel: 'phone',
      otp,
      attempts: 0,
      expiresAt,
      createdAt: new Date(),
    };
    const key = `phone:${normalized}_${Date.now()}`;
    this.otpStore.set(key, otpData);
    this.cleanupExpiredOTPs();
    return otp;
  }

  /**
   * Validate OTP for phone
   */
  async validateOTPForPhone(phone: string, inputOTP: string): Promise<boolean> {
    const normalized = normalizePhone(phone);
    return this.validateOTPInternal('phone', normalized, inputOTP);
  }

  private async validateOTPInternal(channel: OTPChannel, recipient: string, inputOTP: string): Promise<boolean> {
    const now = new Date();
    let latestOTPKey: string | null = null;
    let latestOTPTime = 0;

    for (const [key, data] of this.otpStore.entries()) {
      if (data.channel === channel && data.recipient === recipient && data.expiresAt > now) {
        const parts = key.split('_');
        const timestamp = parseInt(parts[parts.length - 1], 10);
        if (!isNaN(timestamp) && timestamp > latestOTPTime) {
          latestOTPTime = timestamp;
          latestOTPKey = key;
        }
      }
    }

    if (!latestOTPKey) {
      throw new Exception('OTP expired or not found', Exception.Type.NotFound);
    }

    const otpData = this.otpStore.get(latestOTPKey)!;
    if (otpData.attempts >= this.MAX_ATTEMPTS) {
      this.otpStore.delete(latestOTPKey);
      throw new Exception('Maximum OTP attempts exceeded');
    }
    otpData.attempts++;
    this.otpStore.set(latestOTPKey, otpData);
    const isValid = otpData.otp === inputOTP;
    if (isValid) this.otpStore.delete(latestOTPKey);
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
    return this.getRemainingAttemptsInternal('email', String(email).toLowerCase().trim());
  }

  /**
   * Check if OTP exists and is valid for email
   */
  hasValidOTP(email: string): boolean {
    return this.hasValidOTPInternal('email', String(email).toLowerCase().trim());
  }

  private getRemainingAttemptsInternal(channel: OTPChannel, recipient: string): number {
    const now = new Date();
    for (const [, data] of this.otpStore.entries()) {
      if (data.channel === channel && data.recipient === recipient && data.expiresAt > now) {
        return this.MAX_ATTEMPTS - data.attempts;
      }
    }
    return this.MAX_ATTEMPTS;
  }

  private hasValidOTPInternal(channel: OTPChannel, recipient: string): boolean {
    const now = new Date();
    for (const [, data] of this.otpStore.entries()) {
      if (data.channel === channel && data.recipient === recipient && data.expiresAt > now) {
        return true;
      }
    }
    return false;
  }
}

/** Normalize phone for storage: digits only, optional + prefix (e.g. +919876543210) */
export function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (!digits.length) return '';
  const withPlus = digits.startsWith('0') ? digits.slice(1) : digits;
  return withPlus.length >= 10 ? `+${withPlus}` : withPlus;
}

export const otpManager = OTPManager.getInstance(); 