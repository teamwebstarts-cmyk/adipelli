/**
 * General Sans — static weights from Fontshare (CDN).
 * Each weight is a separate font file so React Native never synthesizes faux-bold.
 */

export const FIGMA_FONT = {
  regular: 'GeneralSans-Regular',
  medium: 'GeneralSans-Medium',
  semibold: 'GeneralSans-Semibold',
  dsDigital: 'DS-Digital',
} as const;

/** Default body font — Regular 400. */
export const FIGMA_FONT_FAMILY = FIGMA_FONT.regular;

export const FIGMA_FONT_FILES: Record<string, number> = {
  [FIGMA_FONT.regular]: require('../assets/fonts/GeneralSans-Regular.ttf'),
  [FIGMA_FONT.medium]: require('../assets/fonts/GeneralSans-Medium.ttf'),
  [FIGMA_FONT.semibold]: require('../assets/fonts/GeneralSans-Semibold.ttf'),
  // DS-Digital.ttf is not loaded here — the file on disk is an HTML page (bad
  // download), which makes expo-font never resolve and blocks the splash screen.
  // Add back once a valid .ttf is in assets/fonts/.
};

/** Legacy — prefer picking `FIGMA_FONT.*` per style instead of fontWeight. */
export const FIGMA_FONT_WEIGHT = {
  regular: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
};

export const FIGMA_TYPOGRAPHY = {
  title: {
    fontFamily: FIGMA_FONT.semibold,
    fontSize: 35,
    lineHeight: 33,
    letterSpacing: 0,
    color: '#000e12',
    textTransform: 'capitalize' as const,
  },
  signInTitle: {
    fontFamily: FIGMA_FONT.semibold,
    fontSize: 30,
    /** Figma 33 — use 40 in RN so descenders (e.g. g) are not clipped. */
    lineHeight: 42,
    letterSpacing: 0,
    color: '#000e12',
    textTransform: 'capitalize' as const,
  },
  subtitle: {
    fontFamily: FIGMA_FONT.regular,
    fontSize: 18,
    lineHeight: 24,
    color: 'rgba(2, 2, 2, 0.7)',
  },
  forgotPasswordTitle: {
    fontFamily: FIGMA_FONT.semibold,
    fontSize: 30,
    lineHeight: 42,
    letterSpacing: 0,
    color: '#000e12',
    textTransform: 'capitalize' as const,
  },
  signUpTitle: {
    fontFamily: FIGMA_FONT.semibold,
    fontSize: 40,
    lineHeight: 33,
    letterSpacing: 0,
    color: '#000e12',
    textTransform: 'capitalize' as const,
  },
  label: {
    fontFamily: FIGMA_FONT.regular,
    fontSize: 16,
    lineHeight: 16,
    letterSpacing: 0.16,
    color: '#282727',
  },
  input: {
    fontFamily: FIGMA_FONT.regular,
    fontSize: 16,
    lineHeight: 20,
  },
  inputFilled: {
    fontFamily: FIGMA_FONT.medium,
    fontSize: 16,
    lineHeight: 20,
  },
  forgotLink: {
    fontFamily: FIGMA_FONT.medium,
    fontSize: 16,
    /** Figma 100% (16) clips descenders on g — use 20 in RN */
    lineHeight: 20,
    letterSpacing: 0,
    color: '#fe5200',
    textAlign: 'right' as const,
  },
  primaryCta: {
    fontFamily: FIGMA_FONT.semibold,
    fontSize: 16,
    lineHeight: 23,
    letterSpacing: 1,
    color: '#ffffff',
    textTransform: 'uppercase' as const,
  },
  or: {
    fontFamily: FIGMA_FONT.regular,
    fontSize: 16,
    lineHeight: 20,
    color: '#000000',
    textTransform: 'capitalize' as const,
  },
  google: {
    fontFamily: FIGMA_FONT.regular,
    fontSize: 16,
    lineHeight: 20,
    color: '#242424',
    textTransform: 'capitalize' as const,
  },
  changeLink: {
    fontFamily: FIGMA_FONT.regular,
    fontSize: 16,
    lineHeight: 20,
    color: '#fe5200',
    textDecorationLine: 'underline' as const,
  },
  otpTimer: {
    fontFamily: FIGMA_FONT.regular,
    fontSize: 14,
    lineHeight: 25,
    color: '#3e4958',
  },
  resendPrompt: {
    fontFamily: FIGMA_FONT.regular,
    fontSize: 16,
    lineHeight: 20,
    color: '#1c1b1f',
  },
  resendAction: {
    fontFamily: FIGMA_FONT.semibold,
    fontSize: 16,
    lineHeight: 20,
    color: '#fe5200',
    textDecorationLine: 'underline' as const,
  },
  passwordSuccessTitle: {
    fontFamily: FIGMA_FONT.semibold,
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: 0,
    color: '#000e12',
    textTransform: 'capitalize' as const,
    textAlign: 'center' as const,
  },
  passwordSuccessSubtitle: {
    fontFamily: FIGMA_FONT.regular,
    fontSize: 16,
    lineHeight: 24,
    color: 'rgba(2, 2, 2, 0.7)',
    textAlign: 'center' as const,
  },
} as const;
