/**
 * Find app theme – dark green primary, orange accent (store/retail look).
 * Use primary for headers, nav; accent for main CTAs and highlights.
 */
export const colors = {
  // Primary – dark green (headers, active nav, primary actions)
  primary: "#166534",
  primaryLight: "#15803d",
  primaryDark: "#14532d",
  // Accent – orange (CTAs, "Boost Sales", traffic indicators)
  accent: "#ea580c",
  accentLight: "#f97316",
  // Surfaces
  primaryTint: "#dcfce7",
  primaryTintBorder: "#bbf7d0",
  // Legacy aliases for drop-in replacement
  purple: "#166534",
  purpleLight: "#15803d",
  purpleDark: "#14532d",
} as const;

export type ThemeColors = typeof colors;
