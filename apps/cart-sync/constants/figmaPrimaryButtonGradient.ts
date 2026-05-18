/**
 * Figma Webstart 338-1510 / paint0_linear_101_8514 — primary CTA fill (#083B30 → #FFC508).
 * Vector from `all buttoen backgrount colaur svg.svg` (62×40 reference); scales to any button size.
 * Locofy export also cites angle 92.27° with colors reversed along the line — SVG stops match Figma.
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
