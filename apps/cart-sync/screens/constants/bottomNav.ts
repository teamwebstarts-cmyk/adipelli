/**
 * Bottom tab bar layout (Figma 101:1352).
 * WRAPPER_HEIGHT = curved bar (100) + FAB protrusion (39).
 */
export const BOTTOM_NAV_WRAPPER_HEIGHT = 139;

/** Figma 428px baseline — scale with `windowWidth / FIGMA_BASE_WIDTH`. */
export const BOTTOM_NAV_FIGMA_BASE_WIDTH = 428;

/**
 * Scroll / FAB clearance above the curved bar + center FAB.
 * @param scale — typically `windowWidth / BOTTOM_NAV_FIGMA_BASE_WIDTH`
 */
export function bottomNavContentInset(scale: number, safeBottom: number): number {
  return BOTTOM_NAV_WRAPPER_HEIGHT * scale + safeBottom;
}

/** Tab routes that show the 5-item bottom navigation bar. */
export const BOTTOM_TAB_BAR_VISIBLE_ROUTES = [
  "home",
  "inventory",
  "cart",
  "purchase-history",
  "profile",
] as const;

export type BottomTabBarVisibleRoute = (typeof BOTTOM_TAB_BAR_VISIBLE_ROUTES)[number];

/** Routes registered on the tab navigator but without the bottom bar. */
export const BOTTOM_TAB_BAR_HIDDEN_ROUTES = ["store-setup", "alerts"] as const;

export function isBottomTabBarVisible(routeName: string | undefined): boolean {
  if (!routeName) return false;
  return (BOTTOM_TAB_BAR_VISIBLE_ROUTES as readonly string[]).includes(routeName);
}
