import type { ComponentProps } from 'react';
import { Ionicons } from '@expo/vector-icons';

/**
 * Figma Webstart toast components:
 * - 730:1234 / 725:1212 — error
 * - 730:1534 — info
 * - 730:2087 — success
 * Shared paint: linear-gradient(-67.044deg, #fff 17.534%, accent 91.246%).
 */

export const FIGMA_TOAST_REF_W = 428;
export const FIGMA_TOAST_WIDTH_PT = 385;
export const FIGMA_TOAST_MIN_HEIGHT_PT = 80;
export const FIGMA_TOAST_RADIUS_PT = 15;
export const FIGMA_TOAST_ICON_PT = 35;
export const FIGMA_TOAST_ICON_RADIUS_PT = 8;
/** Status glyph inside the 35pt icon tile (Figma 730:1534). */
export const FIGMA_TOAST_ICON_GLYPH_PT = 22;
/** Close (×) glyph — Figma 730:1534. */
export const FIGMA_TOAST_CLOSE_PT = 24;
/** Touch target around the close control. */
export const FIGMA_TOAST_CLOSE_HIT_PT = 28;
export const FIGMA_TOAST_CONTENT_GAP_PT = 12;

/** CSS linear-gradient angle from Figma dev mode */
export const FIGMA_TOAST_GRADIENT_ANGLE_DEG = -67.043682;

/** Color stop positions from Figma */
export const FIGMA_TOAST_GRADIENT_LOCATIONS = [0.17534, 0.91246] as const;

export type FigmaToastVariant = 'success' | 'error' | 'warning' | 'info';

export function figmaToastGradientEndpoints(angleDeg: number = FIGMA_TOAST_GRADIENT_ANGLE_DEG) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return {
    start: { x: 0.5 - cos * 0.5, y: 0.5 - sin * 0.5 },
    end: { x: 0.5 + cos * 0.5, y: 0.5 + sin * 0.5 },
  };
}

export const FIGMA_TOAST_GRADIENT = figmaToastGradientEndpoints();

export type FigmaToastTheme = {
  colors: readonly [string, string, ...string[]];
  locations: readonly [number, number, ...number[]];
  icon: ComponentProps<typeof Ionicons>['name'];
  iconColor: string;
  iconBorder: string;
  titleColor: string;
  bodyColor: string;
  closeColor: string;
};

/** 730:1234 / 725:1212 — error & access denied (white → #ffdbdb) */
const ERROR_THEME: FigmaToastTheme = {
  colors: ['#ffffff', '#ffdbdb'],
  locations: FIGMA_TOAST_GRADIENT_LOCATIONS,
  icon: 'warning',
  iconColor: '#f51414',
  iconBorder: '#fffcfb',
  titleColor: '#070606',
  bodyColor: '#262626',
  closeColor: '#9f9e9e',
};

/** 730:2087 — success (white → mint #f3fff5, same angle/stops) */
const SUCCESS_THEME: FigmaToastTheme = {
  colors: ['#ffffff', '#f3fff5'],
  locations: FIGMA_TOAST_GRADIENT_LOCATIONS,
  icon: 'checkmark-circle',
  iconColor: '#04c129',
  iconBorder: '#f7fffb',
  titleColor: '#070606',
  bodyColor: '#262626',
  closeColor: '#9f9e9e',
};

const WARNING_THEME: FigmaToastTheme = {
  colors: ['#ffffff', '#fff4d6'],
  locations: FIGMA_TOAST_GRADIENT_LOCATIONS,
  icon: 'warning',
  iconColor: '#ffc508',
  iconBorder: '#fffdf5',
  titleColor: '#070606',
  bodyColor: '#262626',
  closeColor: '#9f9e9e',
};

/** 730:1534 — info (white → #eef8f2) */
const INFO_THEME: FigmaToastTheme = {
  colors: ['#ffffff', '#eef8f2'],
  locations: FIGMA_TOAST_GRADIENT_LOCATIONS,
  icon: 'information-circle',
  iconColor: '#083b30',
  iconBorder: '#f7fffb',
  titleColor: '#070606',
  bodyColor: '#262626',
  closeColor: '#9f9e9e',
};

export const FIGMA_TOAST_THEMES: Record<FigmaToastVariant, FigmaToastTheme> = {
  error: ERROR_THEME,
  success: SUCCESS_THEME,
  warning: WARNING_THEME,
  info: INFO_THEME,
};

export function parseFigmaToastCopy(message: string, explicitTitle?: string) {
  if (explicitTitle) {
    return { title: explicitTitle, body: message };
  }
  const colonIdx = message.indexOf(':');
  // "Access Denied: …" style — only split when colon is in the title segment
  if (colonIdx > 0 && colonIdx < 48) {
    return {
      title: message.slice(0, colonIdx).trim(),
      body: message.slice(colonIdx + 1).trim(),
    };
  }
  return { title: '', body: message };
}

export function uFigmaToast(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}
