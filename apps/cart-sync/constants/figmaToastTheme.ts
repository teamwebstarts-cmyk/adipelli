import type { ComponentProps } from 'react';
import { Ionicons } from '@expo/vector-icons';

/**
 * Figma Webstart toast components (file mK7IzOwgQSAi7MZqIfXnqu):
 * - 730:1495 — error title + body (80px)
 * - 730:1496 — success inline-rich (80px)
 * - 730:1801 — error single-line (70px)
 * - 730:2076 — error stacked (92px)
 * - 730:2346 — warning stacked (92px)
 */

export const FIGMA_TOAST_REF_W = 428;
export const FIGMA_TOAST_WIDTH_PT = 385;
export const FIGMA_TOAST_RADIUS_PT = 15;
export const FIGMA_TOAST_ICON_PT = 35;
export const FIGMA_TOAST_ICON_RADIUS_PT = 8;
/** Status glyph inside the 35pt icon tile. */
export const FIGMA_TOAST_ICON_GLYPH_PT = 22;
/** Close (×) glyph. */
export const FIGMA_TOAST_CLOSE_PT = 24;
/** Touch target around the close control. */
export const FIGMA_TOAST_CLOSE_HIT_PT = 28;
export const FIGMA_TOAST_CONTENT_GAP_PT = 12;

/** Horizontal padding inside toast card (icon at 37.5 − 21.5 frame inset). */
export const FIGMA_TOAST_PADDING_H_PT = 16;

/** Color stop positions from Figma */
export const FIGMA_TOAST_GRADIENT_LOCATIONS = [0.17534, 0.91246] as const;

export type FigmaToastVariant = 'success' | 'error' | 'warning' | 'info';

export type FigmaToastLayout =
  | 'title-body'
  | 'inline-rich'
  | 'single-line'
  | 'stacked';

export function figmaToastGradientEndpoints(angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return {
    start: { x: 0.5 - cos * 0.5, y: 0.5 - sin * 0.5 },
    end: { x: 0.5 + cos * 0.5, y: 0.5 + sin * 0.5 },
  };
}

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

/** 730:1495 / 730:1801 / 730:2076 — error (white → #ffdbdb) */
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

/** 730:1496 — success (white → #ccffd6) */
const SUCCESS_THEME: FigmaToastTheme = {
  colors: ['#ffffff', '#ccffd6'],
  locations: FIGMA_TOAST_GRADIENT_LOCATIONS,
  icon: 'checkmark-circle',
  iconColor: '#04c129',
  iconBorder: '#f7fffb',
  titleColor: '#070606',
  bodyColor: '#262626',
  closeColor: '#9f9e9e',
};

/** 730:2346 — warning (white → #ffeeb7) */
const WARNING_THEME: FigmaToastTheme = {
  colors: ['#ffffff', '#ffeeb7'],
  locations: FIGMA_TOAST_GRADIENT_LOCATIONS,
  icon: 'warning',
  iconColor: '#ffc508',
  iconBorder: '#fffdf5',
  titleColor: '#070606',
  bodyColor: '#262626',
  closeColor: '#9f9e9e',
};

/** Info (white → #eef8f2) */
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

/** Gradient angle per layout — from Figma dev mode per frame height. */
export const FIGMA_TOAST_LAYOUT_GRADIENT_ANGLE: Record<FigmaToastLayout, number> = {
  'title-body': -67.043682,
  'inline-rich': -67.043682,
  'single-line': -64.169021,
  stacked: -69.749892,
};

/** Vertical padding per layout so card height matches Figma at reference width. */
export const FIGMA_TOAST_LAYOUT_PADDING_Y: Record<FigmaToastLayout, number> = {
  'title-body': 14,
  'inline-rich': 14,
  'single-line': 17.5,
  stacked: 18.5,
};

/** Max lines per text block — keeps card height within Figma range. */
export const FIGMA_TOAST_MAX_LINES: Record<FigmaToastLayout, { primary: number; secondary: number }> = {
  'title-body': { primary: 1, secondary: 2 },
  'inline-rich': { primary: 2, secondary: 0 },
  'single-line': { primary: 2, secondary: 0 },
  stacked: { primary: 2, secondary: 2 },
};

/** Product name length above which inline-rich switches to title + body. */
export const FIGMA_TOAST_INLINE_RICH_NAME_MAX = 34;

export type ResolvedFigmaToast = {
  layout: FigmaToastLayout;
  title: string;
  body: string;
  /** First line for stacked / inline-rich bold segment. */
  line1: string;
  /** Second line for stacked / inline-rich regular segment. */
  line2: string;
};

function splitSuccessRichMessage(message: string): { line1: string; line2: string } | null {
  const patterns = [' has been ', ' added to '];
  for (const pattern of patterns) {
    const idx = message.indexOf(pattern);
    if (idx > 0) {
      return {
        line1: message.slice(0, idx),
        line2: message.slice(idx),
      };
    }
  }
  return null;
}

function splitStackedMessage(message: string): { line1: string; line2: string } | null {
  const newlineIdx = message.indexOf('\n');
  if (newlineIdx > 0) {
    const line1 = message.slice(0, newlineIdx).trim();
    const line2 = message.slice(newlineIdx + 1).trim();
    if (line1 && line2) return { line1, line2 };
  }

  const dotMatch = message.match(/^(.+?\.\s*)(.+)$/s);
  if (dotMatch) {
    const line1 = dotMatch[1].trim();
    const line2 = dotMatch[2].trim();
    if (line1.length > 0 && line2.length > 10 && line1.length < 72) {
      return { line1, line2 };
    }
  }

  return null;
}

export function parseFigmaToastCopy(message: string, explicitTitle?: string) {
  if (explicitTitle) {
    return { title: explicitTitle.trim(), body: message.trim() };
  }
  const colonIdx = message.indexOf(':');
  if (colonIdx > 0 && colonIdx < 48) {
    return {
      title: message.slice(0, colonIdx).trim(),
      body: message.slice(colonIdx + 1).trim(),
    };
  }
  return { title: '', body: message.trim() };
}

/** Pick Figma layout + copy segments from title/body after parsing. */
export function resolveFigmaToastContent(
  type: FigmaToastVariant,
  title: string,
  body: string,
): ResolvedFigmaToast {
  const t = title.trim();
  const b = body.trim();

  if (type === 'success' && t && b) {
    if (t.length > FIGMA_TOAST_INLINE_RICH_NAME_MAX) {
      return {
        layout: 'title-body',
        title: t,
        body: b,
        line1: t,
        line2: b,
      };
    }
    return {
      layout: 'inline-rich',
      title: t,
      body: b,
      line1: t,
      line2: b.startsWith(' ') ? b : ` ${b}`,
    };
  }

  if (t && b) {
    return {
      layout: 'title-body',
      title: t,
      body: b,
      line1: t,
      line2: b,
    };
  }

  const message = t || b;

  if (type === 'success' && !t && b) {
    const rich = splitSuccessRichMessage(b);
    if (rich) {
      if (rich.line1.length > FIGMA_TOAST_INLINE_RICH_NAME_MAX) {
        return {
          layout: 'title-body',
          title: rich.line1,
          body: rich.line2.trim().replace(/^\s*/, ''),
          line1: rich.line1,
          line2: rich.line2.trim(),
        };
      }
      return {
        layout: 'inline-rich',
        title: rich.line1,
        body: rich.line2,
        line1: rich.line1,
        line2: rich.line2,
      };
    }
  }

  const stacked = splitStackedMessage(message);
  if (stacked) {
    return {
      layout: 'stacked',
      title: '',
      body: message,
      line1: stacked.line1,
      line2: stacked.line2,
    };
  }

  return {
    layout: 'single-line',
    title: '',
    body: message,
    line1: message,
    line2: '',
  };
}

export function uFigmaToast(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}
