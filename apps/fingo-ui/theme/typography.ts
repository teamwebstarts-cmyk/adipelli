import { FIGMA_FONT, FIGMA_FONT_FAMILY, FIGMA_TYPOGRAPHY } from './fonts';

export const typography = {
  fontFamily: FIGMA_FONT_FAMILY,
  headingLarge: {
    fontFamily: FIGMA_FONT.semibold,
    fontSize: 28,
    lineHeight: 34,
    color: '#1A1A1A',
  },
  headingMedium: {
    fontFamily: FIGMA_FONT.semibold,
    fontSize: 22,
    lineHeight: 28,
    color: '#1A1A1A',
  },
  headingSmall: {
    fontFamily: FIGMA_FONT.semibold,
    fontSize: 18,
    lineHeight: 24,
    color: '#1A1A1A',
  },
  body: {
    fontFamily: FIGMA_FONT.regular,
    fontSize: 14,
    lineHeight: 20,
    color: '#666666',
  },
  bodySmall: {
    fontFamily: FIGMA_FONT.regular,
    fontSize: 12,
    lineHeight: 16,
    color: '#888888',
  },
  label: {
    fontFamily: FIGMA_FONT.medium,
    fontSize: 13,
    lineHeight: 18,
    color: '#1A1A1A',
  },
  button: {
    fontFamily: FIGMA_FONT.semibold,
    fontSize: 16,
    lineHeight: 22,
    color: '#FFFFFF',
  },
  link: {
    fontFamily: FIGMA_FONT.medium,
    fontSize: 14,
    lineHeight: 20,
    color: '#FF5C00',
  },
  caption: {
    fontFamily: FIGMA_FONT.regular,
    fontSize: 11,
    lineHeight: 14,
    color: '#AAAAAA',
  },
  figma: FIGMA_TYPOGRAPHY,
} as const;
