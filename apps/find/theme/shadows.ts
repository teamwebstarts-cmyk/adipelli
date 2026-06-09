import { FIGMA_SHADOWS } from './figmaTheme';

export const shadows = {
  card: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  figmaField: FIGMA_SHADOWS.field,
  figmaPrimaryButton: FIGMA_SHADOWS.primaryButtonGlow,
} as const;
