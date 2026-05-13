/**
 * Reserve scroll/FAB space above the curved bottom bar + center FAB (Figma 101:6859).
 * Baseline height @428 logical width.
 */
export const BOTTOM_NAV_RESERVE_PT = 92;

export function bottomNavContentInset(scale: number, safeBottom: number): number {
  return BOTTOM_NAV_RESERVE_PT * scale + safeBottom;
}
