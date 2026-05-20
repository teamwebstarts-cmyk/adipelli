/**
 * Figma Webstart 101:8514 / paint0_linear_101_8514 — primary CTA + selected filter chip (#083B30 → #FFC508).
 * Vector from filter chip SVG (62×40 reference); start/end match Figma linearGradient x1/y1/x2/y2.
 * Locofy angle ~78.86°; expo uses normalized start/end (equivalent to the SVG stops).
 */
const REF_W = 62;
const REF_H = 40;

export const FIGMA_PRIMARY_BTN_GRADIENT = {
  colors: ['#083B30', '#FFC508'] as const,
  locations: [0, 1] as const,
  start: { x: 21.5975 / REF_W, y: 14.9702 / REF_H },
  end: { x: 99.4976 / REF_W, y: -8.81607 / REF_H },
} as const;

/** @deprecated Use FIGMA_PRIMARY_BTN_GRADIENT — alias for older imports */
export const FIGMA_BTN_GRADIENT = FIGMA_PRIMARY_BTN_GRADIENT;
