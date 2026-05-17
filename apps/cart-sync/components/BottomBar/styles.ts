import { StyleSheet, Platform } from "react-native";

// ─── Figma node 101:1352 exact measurements ───────────────────────────────────
// Bar SVG  : buttome bg bar.svg            → 428 × 100 px
// FabBg1   : buttem midder icons 1 bg svg  → 81 × 81 px (ellipse cx=40.5 cy=38.5 r=32.5 → visual ⌀65)
// FabBg2   : secon bg of middle buttoe     → 57 × 57 px (green halo ring)
// CartIcon : Group.svg                     → 26 × 36 px
// Figma FAB button spec: Width 65 | Height 65 | Left 182 (= centered on 428px screen)
// ─────────────────────────────────────────────────────────────────────────────

export const BAR_HEIGHT = 100;          // px — from buttome bg bar.svg viewBox
export const BAR_FIGMA_WIDTH = 428;          // px — original design canvas width
/** Exact Figma path (buttome bg bar.svg) — scales with viewBox/preserveAspectRatio */
export const BAR_PATH =
  "M0 0H133.013C177.069 0 179.801 43.3886 213.508 43.425C249.749 43.725 251.965 0 296.572 0H428V100H0V0Z";

// FAB layer sizes
export const FAB_SHADOW_W = 81;            // FabBg1 SVG total width
export const FAB_SHADOW_H = 81;            // FabBg1 SVG total height
export const FAB_SHADOW_CX = 40.5;          // ellipse center-x inside FabBg1
export const FAB_SHADOW_CY = 38.5;          // ellipse center-y inside FabBg1
export const FAB_RING_SIZE = 57;            // FabBg2 size
export const FAB_ICON_W = 26;            // CartIcon width
export const FAB_ICON_H = 36;            // CartIcon height
export const FAB_SIZE = 65;            // Figma button: Width 65, Height 65

// ── Layout arithmetic ─────────────────────────────────────────────────────────
// We want the visual white circle centre  (cx=40.5, cy=38.5 inside FabBg1)
// to sit exactly at the bar's top edge.
//
// Inside the 65×65 FAB container the circle centre lives at (32.5, 32.5).
// The FabBg1 SVG is therefore offset: left = -(cx − 32.5) = -8, top = -(cy − 32.5) = -6
//
// FAB container is placed so its vertical centre (32.5) equals bar-top-from-wrapper.
// bar-top-from-wrapper = WRAPPER_HEIGHT − BAR_HEIGHT = FAB_PROTRUDE
// → container top = FAB_PROTRUDE − FAB_SIZE/2
export const FAB_PROTRUDE = Math.ceil(FAB_SHADOW_CY);          // 39 px
export const WRAPPER_HEIGHT = BAR_HEIGHT + FAB_PROTRUDE;          // 139 px
export const FAB_CONTAINER_TOP = FAB_PROTRUDE - FAB_SIZE / 2;      // 6.5 → 6

// Offsets of each SVG layer inside the 65×65 container
export const FAB_BG1_LEFT = -(FAB_SHADOW_CX - FAB_SIZE / 2);      // -8
export const FAB_BG1_TOP = -(FAB_SHADOW_CY - FAB_SIZE / 2);      // -6
export const FAB_BG2_LEFT = (FAB_SIZE - FAB_RING_SIZE) / 2;        // 4
export const FAB_BG2_TOP = (FAB_SIZE - FAB_RING_SIZE) / 2;        // 4
export const FAB_ICON_LEFT = (FAB_SIZE - FAB_ICON_W) / 2;          // 19.5
export const FAB_ICON_TOP = (FAB_SIZE - FAB_ICON_H) / 2;          // 14.5

// ── Figma shadows (node 101:1352) ─────────────────────────────────────────────
// FAB Ellipse 2317 — filter0_d_101_1367 in buttem midder icons 1 bg svg.svg:
//   dilate 4px, offset Y 2px, blur stdDev 2, black @ 7%
// Bar — soft elevation above content (top-edge lift on white curved bar)
const FIGMA_FAB_SHADOW_IOS = {
  shadowColor: "#000000",
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.07,
  shadowRadius: 4,
} as const;

// ─────────────────────────────────────────────────────────────────────────────
const DARK = "#083B30";
const GREEN = "#04C129";
/** Cart count pill on center FAB — Figma accent yellow */
const BADGE_YELLOW = "#FFC508";

export const styles = StyleSheet.create({
  /** Outer wrapper — transparent, sits flush at device bottom */
  wrapper: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: WRAPPER_HEIGHT,    // 139 px
    backgroundColor: "transparent",
    overflow: "visible",
  },

  /** Host for curved bar — SVG FeDropShadow follows the notch path on both platforms */
  barShadowHost: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: BAR_HEIGHT,
    overflow: "visible",
    backgroundColor: "transparent",
  },

  /** The white curved bar SVG — fills barShadowHost */
  barSvg: {
    width: "100%",
    height: BAR_HEIGHT,
  },

  /** 4 outer tab items — sits on top of the bar */
  itemsRow: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: BAR_HEIGHT,
    flexDirection: "row",
    alignItems: "flex-start",
    paddingTop: 12,
    paddingHorizontal: 4,
    paddingBottom: Platform.OS === "ios" ? 24 : 14,
  },

  item: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-start",
    paddingTop: 2,
  },

  /** Invisible spacer that holds the center slot open for the FAB */
  itemCenter: {
    flex: 1,
  },

  iconWrap: {
    width: 26,
    height: 26,
    alignItems: "center",
    justifyContent: "center",
  },

  label: {
    fontFamily: "Parkinsans_500Medium",
    fontSize: 12,
    color: DARK,
    marginTop: 5,
    letterSpacing: 0.12,
    textAlign: "center",
    includeFontPadding: false,
  },

  labelActive: {
    color: GREEN,
    fontFamily: "Parkinsans_600SemiBold",
  },

  /** FAB outer shell — full-width row, centred, at the correct vertical position */
  fabShell: {
    position: "absolute",
    top: FAB_CONTAINER_TOP,   // 6
    left: 0,
    right: 0,
    alignItems: "center",
    height: FAB_SHADOW_H,     // 81 — room for Figma shadow bleed
    overflow: "visible",
  },

  /** White cart button disc — Figma 65×65 + Ellipse 2317 drop shadow */
  fabWhiteDisc: {
    position: "absolute",
    top: 0,
    left: 0,
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: FAB_SIZE / 2,
    backgroundColor: "#FFFFFF",
    ...(Platform.OS === "ios" ? FIGMA_FAB_SHADOW_IOS : { elevation: 4 }),
  },

  fabTouchable: {
    width: FAB_SIZE,
    height: FAB_SIZE,
    overflow: "visible",
  },

  fabAnimatedInner: {
    width: FAB_SIZE,
    height: FAB_SIZE,
    overflow: "visible",
  },

  /** Home-indicator pill at the very bottom */
  homeIndicatorWrap: {
    position: "absolute",
    bottom: Platform.OS === "ios" ? 8 : 5,
    left: 0,
    right: 0,
    alignItems: "center",
  },

  /** Regular tab badge */
  badge: {
    position: "absolute",
    top: -4,
    right: -8,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#EF4444",
    paddingHorizontal: 3,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },

  /** FAB badge — inset on the white disc (not hanging off the edge) */
  fabBadge: {
    position: "absolute",
    top: 2,
    right: 4,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: BADGE_YELLOW,
    paddingHorizontal: 4,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#FFFFFF",
    zIndex: 10,
  },

  badgeText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "700",
    includeFontPadding: false,
  },

  fabBadgeText: {
    color: DARK,
    fontSize: 9,
    fontFamily: "Parkinsans_700Bold",
    fontWeight: "700",
    includeFontPadding: false,
  },
});
