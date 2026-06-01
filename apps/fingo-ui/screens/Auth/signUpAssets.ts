/**
 * Sign Up screen assets — Figma node 93:432.
 * Folder: assets/icons/auth/sign-up + assets/images/auth/sign-up
 */

import IconBackArrow from '../../assets/icons/auth/sign-up/icon-back-arrow.svg';
import IconBackBg from '../../assets/icons/auth/sign-up/icon-back-bg.svg';
import IconEmail from '../../assets/icons/auth/sign-up/icon-email.svg';
import IconEye from '../../assets/icons/auth/sign-up/icon-eye.svg';
import IconEyeOff from '../../assets/icons/auth/sign-up/icon-eye-off.svg';
import IconGoogle from '../../assets/icons/auth/sign-up/icon-google.svg';
import IconLock from '../../assets/icons/auth/sign-up/icon-lock.svg';
import IconName from '../../assets/icons/auth/sign-up/icon-name.svg';
import MascotSignUp from '../../assets/images/auth/sign-in/sing up sceee cahrate.svg';

export const SIGN_UP_ASSETS = {
  headerBg: require('../../assets/images/auth/sign-up/header-bg.png'),
  lineOrDivider: require('../../assets/images/auth/line-or-divider.png'),
  iconBackBg: IconBackBg,
  iconBackArrow: IconBackArrow,
  iconName: IconName,
  iconEmail: IconEmail,
  iconLock: IconLock,
  iconEye: IconEye,
  iconEyeOff: IconEyeOff,
  iconGoogle: IconGoogle,
  mascotSignUp: MascotSignUp,
} as const;

export const SIGN_UP_LAYOUT = {
  frameHeight: 1003,
  subtitleMaxWidth: 319,
  fieldGap: 14,
  labelGap: 10,
} as const;
