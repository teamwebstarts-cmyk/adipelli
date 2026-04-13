import { Platform, StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  mainColumn: {
    flex: 1,
  },
  tabBody: {
    flex: 1,
    minHeight: 0,
  },
  /** Sits above the main app tab bar — thumb-friendly segment control (DESIGN.md: primary #166534, neutrals #64748B) */
  bottomSegmentWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    paddingHorizontal: 14,
    paddingTop: 10,
    ...Platform.select({
      ios: {
        shadowColor: "#0F172A",
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
      },
      android: {
        elevation: 10,
      },
    }),
  },
  bottomSegmentInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#F1F5F9",
    borderRadius: 14,
    padding: 4,
  },
  bottomTabButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
  },
  bottomTabButtonActive: {
    backgroundColor: "#166534",
  },
  bottomTabLabel: {
    fontSize: 13,
    fontWeight: "800",
    color: "#64748B",
  },
  bottomTabLabelActive: {
    color: "#FFFFFF",
  },
  /** Header basket — matches translucent header controls (DESIGN.md accent for count) */
  headerBasketBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.22)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.32)",
  },
  headerBasketBadge: {
    position: "absolute",
    top: 2,
    right: 2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#DCFCE7",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
    borderWidth: 1,
    borderColor: "#166534",
  },
  headerBasketBadgeText: {
    color: "#166534",
    fontSize: 10,
    fontWeight: "800",
  },
});
