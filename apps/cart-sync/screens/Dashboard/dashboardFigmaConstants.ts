import { Platform } from 'react-native';

/** Figma reference width — same as newUIScreensLinkStores dashboard. */
export const FIGMA_W = 428;

export const FIGMA_COLORS = {
  screenBg: '#ffffff',
  headerGreen: '#083b30',
  primaryText: '#070606',
  bodyMuted: '#7d7b7b',
  linkGreen: '#04c129',
  bodyText: '#2a2929',
  accentYellow: '#ffc508',
  statBorderInv: 'rgba(4, 193, 41, 0.28)',
  statBorderStock: 'rgba(255, 197, 8, 0.35)',
  statBorderLow: 'rgba(251, 198, 170, 0.35)',
  cardBorder: '#f3f3f3',
  imageWellBorder: '#f8f8f8',
} as const;

export function u(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

/** Brand + name — same as Inventory list/grid (`formatProductName`). */
export function formatCatalogProductName(product: {
  brand?: string;
  name?: string;
}): string {
  const brand = (product.brand || '').trim();
  const name = (product.name || 'Unknown Product').trim();
  return brand ? `${brand} ${name}` : name;
}

export { bottomNavContentInset } from '../constants/bottomNav';

export function tileCardShadow() {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.25,
    shadowRadius: 45,
    elevation: 4,
  };
}

export function cardShadowStrong() {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.62,
    shadowRadius: 45,
    elevation: 6,
  };
}

export function countsShadow() {
  return {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.08,
    shadowRadius: 21,
    elevation: 3,
  };
}

export const androidNoFontPadding =
  Platform.OS === 'android' ? ({ includeFontPadding: false } as const) : {};
