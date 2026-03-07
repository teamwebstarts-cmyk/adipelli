/**
 * Cart-sync app theme – dark green primary, orange accent (matching Find app).
 * Use primary for headers, nav; accent for main CTAs and highlights.
 */
export const colors = {
  primary: "#166534",
  primaryLight: "#15803d",
  primaryDark: "#14532d",
  accent: "#ea580c",
  accentLight: "#f97316",
  primaryTint: "#dcfce7",
  primaryTintBorder: "#bbf7d0",
  purple: "#166534",
  purpleLight: "#15803d",
  purpleDark: "#14532d",
} as const;

export type ThemeColors = typeof colors;
