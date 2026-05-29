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
  linkPrompt: '#1c1b1f',
  homeIndicator: 'rgba(143,143,143,0.15)',
} as const;

export const FIGMA_GRADIENTS = {} as const;

export const FIGMA_SHADOWS = {
  field: {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 } as const,
    shadowOpacity: 0.25,
    shadowRadius: 45,
    elevation: 4,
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
} as const;
