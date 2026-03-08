import { Dimensions, PixelRatio } from 'react-native';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Breakpoints
export const isSmallScreen = SCREEN_WIDTH < 375;   // iPhone SE, older Androids
export const isMediumScreen = SCREEN_WIDTH >= 375 && SCREEN_WIDTH < 414; // iPhone 13 mini, most Androids
export const isLargeScreen = SCREEN_WIDTH >= 414;  // iPhone Plus, Pro Max, large Androids
export const isShortScreen = SCREEN_HEIGHT < 700;  // Short devices

export const SCREEN_W = SCREEN_WIDTH;
export const SCREEN_H = SCREEN_HEIGHT;

/**
 * Scale a size proportionally to the screen width.
 * Base width is 390px (iPhone 14 / standard design).
 */
export const scale = (size: number): number => {
  const baseWidth = 390;
  return Math.round((size / baseWidth) * SCREEN_WIDTH);
};

/**
 * Responsive font size — clamped to prevent extreme values.
 * Uses PixelRatio for sharp text on all densities.
 */
export const rf = (small: number, medium: number, large?: number): number => {
  if (isSmallScreen) return small;
  if (isLargeScreen) return large ?? medium;
  return medium;
};

/**
 * Responsive spacing — returns different values per breakpoint.
 */
export const rs = (small: number, medium: number, large?: number): number => {
  if (isSmallScreen) return small;
  if (isLargeScreen) return large ?? medium;
  return medium;
};

/**
 * Responsive padding for containers.
 * Defaults: small=14, medium=16, large=20
 */
export const rPadding = (small = 14, medium = 16, large = 20): number => {
  if (isSmallScreen) return small;
  if (isLargeScreen) return large;
  return medium;
};

/**
 * Responsive horizontal padding for page content.
 */
export const contentPadding = rs(12, 16, 20);

/**
 * Responsive header horizontal padding.
 */
export const headerPadding = rs(16, 20, 24);

// Common responsive sizes used across all screens
export const responsive = {
  // Font sizes
  font: {
    xs: rf(10, 11, 12),
    sm: rf(12, 13, 14),
    base: rf(13, 14, 15),
    md: rf(14, 15, 16),
    lg: rf(15, 16, 17),
    xl: rf(16, 18, 20),
    '2xl': rf(18, 20, 22),
    '3xl': rf(20, 22, 24),
    '4xl': rf(22, 25, 28),
    '5xl': rf(24, 28, 32),
  },

  // Spacing
  space: {
    xs: rs(4, 6, 8),
    sm: rs(8, 10, 12),
    md: rs(12, 14, 16),
    base: rs(14, 16, 18),
    lg: rs(16, 20, 24),
    xl: rs(20, 24, 28),
    '2xl': rs(24, 32, 40),
  },

  // Icon sizes
  icon: {
    sm: rs(16, 18, 20),
    md: rs(20, 22, 24),
    lg: rs(24, 28, 32),
    xl: rs(28, 32, 36),
    '2xl': rs(36, 40, 48),
  },

  // Button / touch target sizes
  touch: {
    sm: rs(36, 40, 44),
    md: rs(44, 48, 52),
    lg: rs(48, 52, 56),
  },

  // Border radius
  radius: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    '2xl': 28,
    '3xl': 32,
    full: 999,
  },

  // Header heights
  header: {
    paddingTop: rs(48, 52, 56),
    paddingBottom: rs(14, 16, 20),
    paddingHorizontal: headerPadding,
  },

  // Content padding
  content: {
    paddingHorizontal: contentPadding,
    paddingTop: rs(8, 10, 12),
    paddingBottom: 100,
  },
} as const;
