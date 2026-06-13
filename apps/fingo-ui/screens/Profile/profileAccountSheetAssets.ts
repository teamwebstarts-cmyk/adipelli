import IconEmail from '../../assets/icons/auth/sign-in/icon-email.svg';
import IconLock from '../../assets/icons/auth/sign-in/icon-lock.svg';
import IconEye from '../../assets/icons/auth/sign-in/icon-eye.svg';
import IconEyeOff from '../../assets/icons/auth/sign-in/icon-eye-off.svg';
import IconChevron from '../../assets/icons/settingicons/Group.svg';

/** Figma 807:4197 / 807:4523 / 807:4860 — profile account bottom sheets. */
export const PROFILE_ACCOUNT_SHEET_LAYOUT = {
  frameWidth: 428,
  sheetWidth: 410,
  sheetRadius: 20,
  sheetBottom: 10,
  sheetPadX: 21,
  contentWidth: 385,
  handleWidth: 60,
  handleHeight: 5,
  handleColor: '#d9d9d9',
  homeIndicatorWidth: 148.373,
  homeIndicatorHeight: 5.707,
  /** Account sheet */
  accountSheetHeight: 312.462,
  accountTitleSize: 22,
  accountSubtitleSize: 15,
  accountMenuHeight: 135.996,
  accountMenuRadius: 13,
  accountMenuBorder: '#f4f4f4',
  accountRowIconSize: 40,
  accountRowIconRadius: 10,
  accountRowIconBg: '#fff3ee',
  /** Change email / password / verify OTP sheets */
  formSheetEmailHeight: 454.131,
  formSheetOtpHeight: 548,
  formSheetPasswordHeight: 636.583,
  otpBoxSize: 55,
  otpBoxGap: 11,
  otpBoxRadius: 15,
  otpDigitFontSize: 22,
  otpDigitLineHeight: 28,
  heroOuterSize: 74.981,
  heroInnerSize: 57.84,
  heroOuterBg: 'rgba(254,82,0,0.06)',
  heroInnerBg: 'rgba(254,82,0,0.1)',
  heroBorder: 'rgba(255,127,38,0.08)',
  formTitleSize: 22,
  formSubtitleSize: 15,
  fieldLabelSize: 16,
  fieldHeight: 60,
  fieldRadius: 13,
  fieldBorder: '#dddddd',
  buttonWidth: 185,
  buttonHeight: 55,
  buttonGap: 10,
  cancelRadius: 10,
  cancelBorder: 'rgba(8,59,48,0.17)',
  primaryRadius: 13,
  primaryBg: '#fe5200',
  /** Logout / delete-account sheets — 312.462 height matches the account menu. */
  confirmSheetHeight: 312.462,
  confirmSheetPadX: 21,
  confirmIconSize: 24,
} as const;

export const PROFILE_ACCOUNT_SHEET_ICONS = {
  email: IconEmail,
  lock: IconLock,
  eye: IconEye,
  eyeOff: IconEyeOff,
  chevron: IconChevron,
} as const;

export const PROFILE_ACCOUNT_SHEET_COPY = {
  accountTitle: 'Account',
  accountSubtitle: 'Update your email or passwprd',
  changeEmail: 'Change Email',
  changePassword: 'Change Password',
  emailTitle: 'Change Email',
  emailSubtitle: 'Enter your new email and we’ll send a verification code to confirm.',
  emailLabel: 'Email Address',
  emailPlaceholder: 'designer.linkstores@gmail.com',
  sendCode: 'Send code',
  verifyOtpTitle: 'Verify OTP',
  verifyOtpSubtitle: 'Please enter 6 digit code sent to your email.',
  verifyOtpChange: 'Change',
  verifyOtpLabel: 'OTP',
  verifyOtp: 'Verify OTP',
  passwordTitle: 'Change Password',
  passwordSubtitle: 'Enter your password amd choose a new one.',
  currentPasswordLabel: 'Current Password',
  newPasswordLabel: 'New Password (min 6 character)',
  confirmPasswordLabel: 'Confirm Password',
  passwordPlaceholder: 'enter password',
  update: 'Update',
  cancel: 'Cancel',
  /** Logout / delete-account confirmation sheets (same scheme, separate mode). */
  logoutTitle: 'Log out?',
  logoutSubtitle: 'You’ll need to sign in again to view your coins, receipts and rewards.',
  logoutPrimary: 'Log Out',
  deleteAccountTitle: 'Delete account?',
  deleteAccountSubtitle: 'This permanently removes your profile, coins, receipts and saved data. This action cannot be undone.',
  deleteAccountPrimary: 'Delete',
} as const;

export const PROFILE_ACCOUNT_DEFAULT_EMAIL = 'Designer.linkstores@gmail.com';
