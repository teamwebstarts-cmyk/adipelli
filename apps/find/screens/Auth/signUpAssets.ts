/**
 * Sign Up screen assets — Figma node 93:432.
 * Folder: assets/icons/auth/sign-up + assets/images/auth/sign-up
 */

import IconBackArrow from '../../assets/icons/auth/sign_up/icon_back_arrow.svg';
import IconBackBg from '../../assets/icons/auth/sign_up/icon_back_bg.svg';
import IconEmail from '../../assets/icons/auth/sign_up/icon_email.svg';
import IconEye from '../../assets/icons/auth/sign_up/icon_eye.svg';
import IconEyeOff from '../../assets/icons/auth/sign_up/icon_eye_off.svg';
import IconGoogle from '../../assets/icons/auth/sign_up/icon_google.svg';
import IconLock from '../../assets/icons/auth/sign_up/icon_lock.svg';
import IconName from '../../assets/icons/auth/sign_up/icon_name.svg';
import MascotSignUp from '../../assets/images/auth/sign_in/sing_up_sceee_cahrate.svg';

export const SIGN_UP_ASSETS = {
  headerBg: require('../../assets/images/auth/sign_up/header_bg.png'),
  lineOrDivider: require('../../assets/images/auth/line_or_divider.png'),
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
