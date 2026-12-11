import IconVerificationLock from '../../../assets/icons/withdraw/icon_verification_lock.svg';

/** Figma 978:2446 — Verification bottom sheet. */
/** Figma 978:2602 — Withdrawal Successful bottom sheet. */
export const WITHDRAW_MODAL_LAYOUT = {
  sheetWidth: 410,
  sheetRadius: 20,
  sheetBorderColor: '#ffebdd',
  sheetBottom: 10.01,
  verificationSheetMinHeight: 535.924,
  successSheetMinHeight: 388.008,
  handleWidth: 60,
  handleHeight: 5,
  handleColor: '#d9d9d9',
  handleMarginTop: 11,
  iconOuterSize: 107.493,
  iconInnerSize: 72.996,
  iconBorderColor: '#ffebdd',
  iconLockWidth: 44.36,
  iconLockHeight: 20.51,
  iconMarginTop: 20,
  titleSize: 24,
  titleColor: '#000e12',
  titleLineHeight: 30,
  titleMarginTop: 20,
  subtitleSize: 16,
  subtitleColor: '#020202',
  subtitleOpacity: 0.7,
  subtitleLineHeight: 24,
  subtitleMaxWidth: 330,
  verificationSubtitleMaxWidth: 272.344,
  otpBoxWidth: 75,
  otpBoxHeight: 55,
  otpBoxRadius: 10,
  otpBoxBorderColor: '#e0e0e0',
  otpBoxGap: 15,
  otpMarginTop: 20,
  otpDigitSize: 22,
  otpDigitLineHeight: 28,
  resendTextSize: 18,
  resendLineHeight: 30,
  resendMarginTop: 16,
  buttonWidth: 375,
  buttonHeight: 60,
  buttonRadius: 13,
  buttonLetterSpacing: 1,
  buttonMarginTop: 24,
  homeIndicatorWidth: 148.373,
  homeIndicatorHeight: 5.707,
  homeIndicatorColor: 'rgba(143,143,143,0.15)',
  homeIndicatorMarginTop: 12,
  contentPadX: 17.5,
} as const;

export const WITHDRAW_MODAL_ICONS = {
  verificationLock: IconVerificationLock,
} as const;

export const WITHDRAW_MODAL_COPY = {
  verificationTitle: 'Verification',
  verificationSubtitle: 'Verify your identity to complete withdrawal process',
  resendPrompt: "Didn't receive the code?",
  verifyButton: 'VERIFY',
  successTitle: 'Withdrawal Successful!',
  successSubtitle:
    'Your withdrawal request has been submitted successfully and is being processed.',
  backToWalletButton: 'BACK TO WALLET',
} as const;

export const WITHDRAW_OTP_LENGTH = 4;
