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
  floatingBasketWrap: {
    position: "absolute",
    right: 20,
    zIndex: 40,
  },
  floatingBasketButton: {
    minWidth: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: "#166534",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
    shadowColor: "#166534",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.24,
    shadowRadius: 18,
    elevation: 12,
  },
  floatingBasketLabel: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "800",
    marginTop: 2,
  },
  floatingBasketBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#F97316",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
    borderWidth: 2,
    borderColor: "#F8FAFC",
  },
  floatingBasketBadgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
  },
});
