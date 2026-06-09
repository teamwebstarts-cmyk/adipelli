/**
 * Forgot Password — Figma node 504:1472.
 * Reuses sign-up icons/images; screen-specific mascot in sign-up images folder.
 */

import IconQuestionMark from '../../assets/icons/auth/sign-up/icon-question-mark.svg';
import MascotForgotSvg from '../../assets/images/auth/sign-in/forget scree charager.svg';

import { SIGN_UP_ASSETS } from './signUpAssets';

export const FORGOT_PASSWORD_ASSETS = {
  headerBg: SIGN_UP_ASSETS.headerBg,
  iconBackBg: SIGN_UP_ASSETS.iconBackBg,
  iconBackArrow: SIGN_UP_ASSETS.iconBackArrow,
  iconEmail: SIGN_UP_ASSETS.iconEmail,
  iconQuestionMark: IconQuestionMark,
  mascotForgot: require('../../assets/images/auth/sign-up/mascot-forgot.png'),
  mascotForgotSvg: MascotForgotSvg,
} as const;

export const FORGOT_PASSWORD_LAYOUT = {
  frameHeight: 926,
  subtitleMaxWidth: 268.569,
  labelGap: 10,
  primaryCtaMarginTop: 16,
  promptMarginTop: 32,
  mascot: {
    top: 51.45,
    left: 286.21,
    width: 87.29,
    height: 90.28,
    questionMark: { right: -6, bottom: 6, width: 48, height: 12 },
  },
} as const;
