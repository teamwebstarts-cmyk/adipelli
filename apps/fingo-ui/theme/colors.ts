/**
 * FYNGO global color tokens — merge Figma MCP values here as screens are implemented.
 * Sign In screen uses #fe5200 from Figma; rules reference #FF5C00 as brand orange.
 */
export const colors = {
  primary: '#FF5C00',
  primaryAlt: '#FF6B00',
  primaryFigma: '#fe5200',
  background: '#FFFFFF',
  card: '#FFFFFF',
  surface: '#F5F5F5',
  surfaceAlt: '#F8F8F8',
  textPrimary: '#1A1A1A',
  textSecondary: '#666666',
  textMuted: '#888888',
  placeholder: '#AAAAAA',
  link: '#FF5C00',
  success: '#4CAF50',
  error: '#FF3B30',
  border: '#E0E0E0',
  borderLight: '#EEEEEE',
  overlay: 'rgba(0,0,0,0.4)',
  timer: '#999999',
  tabBarBorder: '#F0F0F0',
  tabInactive: '#AAAAAA',
} as const;

export type ColorToken = keyof typeof colors;
