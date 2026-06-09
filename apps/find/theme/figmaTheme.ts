/**
 * Fyngo design tokens — sourced from Figma file erW6xrIs2v1AUQvlV9KI6J (Sign In 93:175).
 */

export const FIGMA_COLORS = {
  primary: '#fe5200',
  screenBg: '#ffffff',
  title: '#000e12',
  subtitle: '#020202',
  label: '#282727',
  placeholder: '#c7c7c7',
  inputText: 'rgba(0,0,0,0.8)',
  border: '#dddddd',
  googleLabel: '#242424',
  orText: '#000000',
  linkPrompt: '#8a8a8a',
  homeIndicator: 'rgba(143,143,143,0.15)',
} as const;

export const FIGMA_GRADIENTS = {} as const;

export const FIGMA_SHADOWS = {
  field: {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 0, height: 15 } as const,
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  primaryButtonGlow: {
    shadowColor: '#fe5200',
    shadowOffset: { width: 0, height: 4 } as const,
    shadowOpacity: 0.45,
    shadowRadius: 7.5,
    elevation: 6,
  },
} as const;

export const FIGMA_RADII = {
  field: 13,
  primaryButton: 13,
  cardTop: 30,
  homeIndicator: 100,
} as const;

export const FIGMA_LAYOUT = {
  frameWidth: 428,
  frameHeight: 926,
  contentWidth: 385,
  headerHeight: 165.589599609375,
  cardTop: 141.732421875,
  cardBorderRadius: 30,
  fieldHeight: 60,
  googleButtonHeight: 55,
  primaryButtonHeight: 60,
  contentPadX: 21.904296875,
  /** Figma back control — white rounded square (504:1604). */
  backButtonSize: 34.1,
  backButtonLeft: 22.11,
  backButtonTop: 68.65,
  backArrowWidth: 6.85,
  backArrowHeight: 11.67,
  /** Shared auth card gradient mask — bottom → middle (428×640). */
  cardBackgroundHeight: 640,
} as const;

/**
 * Shared title/subtitle block — all AuthLayout hero+card screens.
 * Baseline: Forgot Password Figma 504:1472 (card top → title → subtitle → form).
 */
export const AUTH_CONTENT_LAYOUT = {
  titleTopFromCard: 50.51,
  titleToSubtitleGap: 8,
  subtitleMarginBottom: 26.644609375,
  titleWidth: 324.2,
  subtitleMaxWidth: 290.4,
} as const;
