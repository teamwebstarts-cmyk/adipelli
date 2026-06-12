import { Platform, StyleSheet } from "react-native";
import { DH, DH_RADIUS } from "./dealsHubTheme";

export const styles = StyleSheet.create({
  gradientRoot: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: "transparent",
  },
  mainColumn: {
    flex: 1,
  },
  tabBody: {
    flex: 1,
    minHeight: 0,
  },
  bottomSegmentPosition: {
    position: "absolute",
    left: 16,
    right: 16,
  },
  /** iOS: frosted glass floating segment */
  bottomSegmentBlur: {
    borderRadius: DH_RADIUS.segment,
    overflow: "hidden",
    padding: 5,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.7)",
    ...Platform.select({
      ios: {
        shadowColor: "#000000",
        shadowOffset: { width: 0, height: 14 },
        shadowOpacity: 0.12,
        shadowRadius: 28,
      },
    }),
  },
  /** Android: opaque surface (blur not used) */
  bottomSegmentSolid: {
    borderRadius: DH_RADIUS.segment,
    overflow: "hidden",
    padding: 5,
    backgroundColor: "rgba(255,255,255,0.98)",
    borderWidth: 1,
    borderColor: DH.borderHair,
    ...Platform.select({
      android: {
        elevation: 16,
      },
    }),
  },
  bottomSegmentInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(15, 23, 42, 0.05)",
    borderRadius: 18,
    padding: 4,
  },
  bottomTabButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 15,
  },
  bottomTabButtonActive: {
    backgroundColor: DH.primary,
    ...Platform.select({
      ios: {
        shadowColor: DH.primary,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.38,
        shadowRadius: 10,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  bottomTabLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: DH.textMuted,
    letterSpacing: 0.15,
  },
  bottomTabLabelActive: {
    color: "#FFFFFF",
  },
  headerBasketBadge: {
    position: "absolute",
    top: 2,
    right: 2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#fff5ee",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
    borderWidth: 1,
    borderColor: "#fe5200",
  },
  headerBasketBadgeText: {
    color: "#fe5200",
    fontSize: 10,
    fontWeight: "800",
  },
});
