/**
 * Delete-account OTP bottom-sheet design tokens. Mirrors the
 * profile-account / logout sheet proportions so the visual rhythm
 * (drag handle, hero icon, title block, dual buttons) is identical
 * across all the profile sheets.
 *
 * Reference: PROFILE_ACCOUNT_SHEET_LAYOUT (figma 807:4197 / 807:4523 / 807:4860).
 */
export const DELETE_ACCOUNT_OTP_SHEET_LAYOUT = {
  frameWidth: 428,
  sheetWidth: 410,
  sheetRadius: 20,
  sheetBottom: 10,
  sheetPadX: 21,
  contentWidth: 385,

  handleWidth: 60,
  handleHeight: 5,
  handleColor: '#d9d9d9',

  /** Body hosts hero + title + subtitle + OTP row + resend + dual buttons. */
  sheetHeight: 548,

  heroOuterSize: 74.981,
  heroInnerSize: 57.84,
  heroOuterBg: 'rgba(254,82,0,0.06)',
  heroInnerBg: 'rgba(254,82,0,0.1)',
  heroBorder: 'rgba(255,127,38,0.08)',

  titleSize: 22,
  subtitleSize: 15,
  /** Same OTP box sizing the Verify-OTP sheet uses for consistency. */
  otpBoxSize: 55,
  otpBoxGap: 11,
  otpBoxRadius: 15,
  otpDigitFontSize: 22,
  otpDigitLineHeight: 28,
  fieldLabelSize: 16,

  buttonWidth: 185,
  buttonHeight: 55,
  buttonGap: 10,
  cancelRadius: 10,
  cancelBorder: 'rgba(8,59,48,0.17)',
  primaryRadius: 13,
  primaryBg: '#fe5200',
} as const;

export const DELETE_ACCOUNT_OTP_SHEET_COPY = {
  title: 'Verify before deleting',
  subtitle:
    'We sent a 6-digit code to your registered contact. Enter it below to confirm account deletion.',
  otpLabel: 'OTP',
  cancel: 'Cancel',
  verify: 'Verify',
  verifying: 'Verifying…',
  resendIdle: 'Resend code',
  resendSending: 'Sending…',
  resendCountdown: (seconds: number) => `Resend in ${seconds}s`,
} as const;