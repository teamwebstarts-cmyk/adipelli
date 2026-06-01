/**
 * Sign In screen assets — Figma node 504:1328.
 * Folder: assets/icons/auth/sign-in + assets/images/auth/sign-in
 */

import IconBackArrow from '../../assets/icons/auth/sign-in/icon-back-arrow.svg';
import IconBackBg from '../../assets/icons/auth/sign-in/icon-back-bg.svg';
import IconCoinText from '../../assets/icons/auth/sign-in/icon-coin-text.svg';
import IconEmail from '../../assets/icons/auth/sign-in/icon-email.svg';
import IconEye from '../../assets/icons/auth/sign-in/icon-eye.svg';
import IconEyeOff from '../../assets/icons/auth/sign-in/icon-eye-off.svg';
import IconGoogle from '../../assets/icons/auth/sign-in/icon-google.svg';
import IconLock from '../../assets/icons/auth/sign-in/icon-lock.svg';
export const SIGN_IN_ASSETS = {
  headerBg: require('../../assets/images/auth/sign-in/header-bg.png'),
  mascotFox: require('../../assets/images/auth/sign-in/mascot-fox.png'),
  lineOrDivider: require('../../assets/images/auth/line-or-divider.png'),
  iconBackBg: IconBackBg,
  iconBackArrow: IconBackArrow,
  iconCoinText: IconCoinText,
  iconEmail: IconEmail,
  iconLock: IconLock,
  iconEye: IconEye,
  iconEyeOff: IconEyeOff,
  iconGoogle: IconGoogle,
} as const;

/** Figma 504:1328 — absolute frame positions (428×926). */
export const SIGN_IN_LAYOUT = {
  contentLeft: 21.904296875,
  cardTop: 141.732421875,

  title: {
    top: 178.00973510742188,
    left: 21.26953125,
    width: 133,
    height: 53,
    fontSize: 35,
    lineHeight: 33,
    fontWeight: '600' as const,
  },
  subtitle: {
    top: 236.525390625,
    left: 21.26953125,
    width: 258.219,
    height: 48,
    fontSize: 18,
    lineHeight: 24,
    opacity: 0.7,
  },

  /** Title/subtitle vertical rhythm — see AUTH_CONTENT_LAYOUT in theme/figmaTheme.ts. */
  titleToSubtitleGap: 8,
  subtitleToBodyGap: 26.644609375,

  emailLabel: {
    top: 311.17,
    left: 21.9,
    width: 106,
    height: 22,
    fontSize: 16,
    lineHeight: 16,
    letterSpacing: 0.16,
  },
  emailField: { top: 342.89, height: 60 },
  emailInput: {
    left: 76.9,
    width: 266.25,
    height: 16.667,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '500' as const,
  },

  passwordLabel: {
    top: 416.92,
    left: 21.75,
    width: 106,
    height: 22,
    fontSize: 16,
    lineHeight: 16,
    letterSpacing: 0.16,
  },
  passwordField: { top: 448.64, height: 60 },
  passwordPlaceholder: {
    left: 76.75,
    width: 235.812,
    height: 16.667,
    fontSize: 16,
    lineHeight: 20,
  },

  /** Vertical gaps between stacked blocks. */
  labelToFieldGap: 9.72,
  emailFieldToPasswordLabelGap: 14.03,
  passwordFieldToForgotGap: 10.96,
  forgotToSignInGap: 18.48,
  signInToOrGap: 21.09,
  orToGoogleGap: 24.14,

  forgotLink: {
    top: 519.6,
    left: 273.75,
    width: 133,
    height: 22,
    fontSize: 16,
    fontWeight: '500' as const,
  },
  signInButton: { top: 560.08, height: 60 },
  orDivider: { top: 641.17 },
  googleButton: { top: 685.31, height: 55 },
  googleLabel: {
    top: 702.09,
    left: 130.48,
    width: 197.52,
    height: 21.44,
    fontSize: 16,
    lineHeight: 20,
  },

  fieldIconInsetLeft: 20.09,
  fieldTextInsetLeft: 55,

  mascot: {
    top: 64.79,
    left: 277.82,
    width: 92.12,
    height: 76.94,
    coinText: { right: -6, bottom: -4, width: 17, height: 4 },
  },
} as const;
