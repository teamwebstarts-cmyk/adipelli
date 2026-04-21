import type { TextStyle } from 'react-native';

/** Shared typography for the “no store” / auth-required empty state (Cart, Dashboard, Inventory, Purchase History). */
export function storeNotFoundTitleStyle(
  isSmallScreen: boolean,
  isShortScreen: boolean
): TextStyle {
  return {
    marginTop: 0,
    fontSize: isSmallScreen || isShortScreen ? 24 : 28,
    fontWeight: '800',
    color: '#1F2937',
    marginBottom: 8,
    textAlign: 'center',
  };
}

export function storeNotFoundSubtitleStyle(
  isSmallScreen: boolean,
  isShortScreen: boolean
): TextStyle {
  return {
    fontSize: isSmallScreen || isShortScreen ? 14 : 15,
    color: '#6B7280',
    lineHeight: isSmallScreen || isShortScreen ? 20 : 22,
    maxWidth: 300,
    marginBottom: isShortScreen ? 20 : 28,
    textAlign: 'center',
  };
}

export function storeNotFoundCtaLabelStyle(
  isSmallScreen: boolean,
  isShortScreen: boolean
): TextStyle {
  return {
    fontSize: isSmallScreen || isShortScreen ? 15 : 16,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  };
}
