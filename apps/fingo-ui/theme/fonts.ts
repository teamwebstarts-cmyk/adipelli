/** General Sans — matches Figma `General Sans` family (Fontshare variable font). */

export const FIGMA_FONT_FAMILY = 'GeneralSans-Variable';

export const FIGMA_FONT_FILES: Record<string, number> = {
  'GeneralSans-Variable': require('../assets/fonts/GeneralSans-Variable.ttf'),
};

export const FIGMA_FONT_WEIGHT = {
  regular: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
};

export const FIGMA_TYPOGRAPHY = {
  title: {
    fontFamily: FIGMA_FONT_FAMILY,
    fontWeight: FIGMA_FONT_WEIGHT.semibold,
    fontSize: 35,
    lineHeight: 33,
    letterSpacing: 0,
    color: '#000e12',
    textTransform: 'capitalize' as const,
  },
  forgotPasswordTitle: {
    fontFamily: FIGMA_FONT_FAMILY,
    fontWeight: FIGMA_FONT_WEIGHT.semibold,
    fontSize: 30,
    lineHeight: 33,
    letterSpacing: 0,
    color: '#000e12',
    textTransform: 'capitalize' as const,
  },
  subtitle: {
    fontFamily: FIGMA_FONT_FAMILY,
    fontWeight: FIGMA_FONT_WEIGHT.regular,
    fontSize: 18,
    lineHeight: 24,
    color: '#020202',
    opacity: 0.7,
  },
  label: {
    fontFamily: FIGMA_FONT_FAMILY,
    fontWeight: FIGMA_FONT_WEIGHT.regular,
    fontSize: 16,
    letterSpacing: 0.16,
    color: '#282727',
  },
  input: {
    fontFamily: FIGMA_FONT_FAMILY,
    fontWeight: FIGMA_FONT_WEIGHT.regular,
    fontSize: 16,
    lineHeight: 20,
  },
  inputFilled: {
    fontFamily: FIGMA_FONT_FAMILY,
    fontWeight: FIGMA_FONT_WEIGHT.medium,
    fontSize: 16,
    lineHeight: 20,
  },
  forgotLink: {
    fontFamily: FIGMA_FONT_FAMILY,
    fontWeight: FIGMA_FONT_WEIGHT.medium,
    fontSize: 16,
    color: '#fe5200',
  },
  primaryCta: {
    fontFamily: FIGMA_FONT_FAMILY,
    fontWeight: FIGMA_FONT_WEIGHT.semibold,
    fontSize: 16,
    lineHeight: 23,
    letterSpacing: 1,
    color: '#ffffff',
    textTransform: 'uppercase' as const,
  },
  or: {
    fontFamily: FIGMA_FONT_FAMILY,
    fontWeight: FIGMA_FONT_WEIGHT.regular,
    fontSize: 16,
    lineHeight: 20,
    color: '#000000',
    textTransform: 'capitalize' as const,
  },
  google: {
    fontFamily: FIGMA_FONT_FAMILY,
    fontWeight: FIGMA_FONT_WEIGHT.regular,
    fontSize: 16,
    lineHeight: 20,
    color: '#242424',
    textTransform: 'capitalize' as const,
  },
} as const;
