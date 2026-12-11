/**
 * Verify OTP — Figma node 504:1545.
 * Header/back/card deco match Forgot Password (504:1472).
 */

import MascotVerifyOtp from '../../assets/images/auth/sign_in/verfy_otp.svg';
import { FORGOT_PASSWORD_ASSETS } from './forgotPasswordAssets';

export const VERIFY_OTP_ASSETS = {
  headerBg: FORGOT_PASSWORD_ASSETS.headerBg,
  iconBackBg: FORGOT_PASSWORD_ASSETS.iconBackBg,
  iconBackArrow: FORGOT_PASSWORD_ASSETS.iconBackArrow,
  /** Header fox — clean export without baked-in “SKIP” label. */
  mascotVerifyOtp: MascotVerifyOtp,
} as const;

/** Figma 504:1545 — screen-specific layout (title block uses AUTH_CONTENT_LAYOUT). */
export const VERIFY_OTP_LAYOUT = {
  labelToBoxesGap: 12,
  boxesToButtonGap: 22,
  buttonToTimerGap: 15,
  timerToResendGap: 17,
  /** Wider subtitle for inline “Change” link. */
  subtitleMaxWidth: 290.4,
  mascot: {
    top: 47,
    left: 308.2,
    width: 77.607,
    height: 94.732,
  },
  otp: {
    boxSize: 55,
    boxRadius: 15,
    boxGap: 11,
    digitFontSize: 22,
    digitLineHeight: 28,
  },
} as const;
