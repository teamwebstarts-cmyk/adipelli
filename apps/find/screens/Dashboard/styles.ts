import { StyleSheet, Dimensions, Platform } from "react-native";

const { width } = Dimensions.get("window");

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC", // Light Slate for contrast
  },

  // Header
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: Platform.OS === "android" ? 40 : 50, // Standard status bar clearance
    paddingBottom: 16, // Balanced bottom spacing
    backgroundColor: "#FFFFFF",
    borderBottomLeftRadius: 32, // Modern rounded corners
    borderBottomRightRadius: 32,
    // Soft, diffused shadow/glow
    shadowColor: "#64748B",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
    zIndex: 100,
  },
  headerLeft: {
    flex: 1,
  },
  headerRight: {
    flexDirection: "row",
    gap: 12,
  },
  locationSelector: {
    flexDirection: "row",
    alignItems: "center",
  },
  locationIconBg: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: "#F3E8FF", // Light purple
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  locationLabel: {
    fontSize: 12,
    color: "#64748B",
    fontWeight: "500",
  },
  locationValue: {
    fontSize: 14,
    color: "#1E293B",
    fontWeight: "700",
    maxWidth: 140, // Reduced from 180 to fit better
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F8FAFC",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  profileButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  notificationDot: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#EF4444",
    borderWidth: 1.5,
    borderColor: "#F8FAFC",
  },

  // Search Bar
  searchContainer: {
    paddingHorizontal: 20,
    marginBottom: 20,
    marginTop: 10, // Kept small margin
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 52,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 15,
    color: "#1E293B",
  },
  filterButton: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "#F3E8FF",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },

  // Scroll Content
  scrollContent: {
    paddingBottom: 120,
  },

  // Ad Banner
  bannerContainer: {
    marginBottom: 24,
  },
  bannerContent: {
    paddingHorizontal: 20,
  },
  adBanner: {
    width: width - 40,
    height: 150, // Reduced from 180
    borderRadius: 24, // Slightly tighter radius
    marginRight: 16,
    flexDirection: "row",
    overflow: "hidden",
    position: "relative",
  },
  adContent: {
    flex: 1,
    padding: 20, // Reduced padding
    justifyContent: "center",
    zIndex: 10,
    gap: 8, // Tighter gap
  },
  adTextContainer: {
    // Container for text elements
  },
  adTitle: {
    fontSize: 20, // Reduced from 24
    fontWeight: "800",
    marginBottom: 2,
    letterSpacing: -0.5,
    lineHeight: 24,
  },
  adDescription: {
    fontSize: 14, // Reduced from 15
    fontWeight: "700",
    marginBottom: 2,
    opacity: 0.9,
  },
  adSubDescription: {
    fontSize: 11, // Reduced from 12
    fontWeight: "500",
    marginBottom: 6, // Reduced significant spacing
    opacity: 0.7,
  },
  adButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16, // Compact button
    paddingVertical: 10,
    borderRadius: 100,
    alignSelf: "flex-start",
    gap: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 }, // Subtle shadow
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  adButtonText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  adDecoration: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 0,
  },
  // Decorative circles
  glassCircleSmall: {
    position: "absolute",
    top: -20,
    right: -20,
    width: 140,
    height: 140,
    borderRadius: 70,
    opacity: 0.15,
  },
  glassCircleLarge: {
    position: "absolute",
    bottom: -40,
    right: -10,
    width: 200,
    height: 200,
    borderRadius: 100,
    opacity: 0.08,
  },

  // Categories
  categorySection: {
    marginBottom: 24,
  },
  categoryList: {
    paddingHorizontal: 20,
  },
  categoryPill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: "#F8FAFC",
    marginRight: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  categoryPillSelected: {
    backgroundColor: "#7C3AED",
    borderColor: "#7C3AED",
  },
  categoryPillText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#64748B",
    marginLeft: 8,
  },
  categoryPillTextSelected: {
    color: "#FFFFFF",
  },

  // Section Header
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1E293B",
  },
  seeAllButton: {
    flexDirection: "row",
    alignItems: "center",
  },
  seeAllText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#7C3AED",
    marginRight: 4,
  },

  // Stations List
  stationsGrid: {
    paddingHorizontal: 20,
    gap: 16,
  },
  stationCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#F1F5F9",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    overflow: "hidden",
    padding: 16,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  iconBox: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: "#F3E8FF", // Light purple bg
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  cardInfo: {
    flex: 1,
    justifyContent: "center",
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1E293B",
    marginBottom: 4,
  },
  openBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#DCFCE7", // Light green
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 6,
  },
  closedBadges: {
    backgroundColor: "#FEE2E2",
  },
  openDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#10B981",
  },
  openText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#10B981",
  },
  cardActions: {
    flexDirection: "row",
    gap: 8,
  },
  actionBtnCall: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "#F3E8FF",
    alignItems: "center",
    justifyContent: "center",
  },
  actionBtnNav: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "#7C3AED", // Primary Purple (Previous style)
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#7C3AED",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  metricsContainer: {
    flexDirection: "row",
    backgroundColor: "#FDF4FF", // Very light pink/purple wash
    borderRadius: 16,
    padding: 12,
    alignItems: "center",
  },
  metricCol: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  vertLine: {
    width: 1,
    height: 24,
    backgroundColor: "#E2E8F0",
    marginHorizontal: 8,
  },
  metricIconBoxRating: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "#FEF3C7", // Light yellow
    alignItems: "center",
    justifyContent: "center",
  },
  metricIconBoxDistance: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "#F3E8FF", // Light purple
    alignItems: "center",
    justifyContent: "center",
  },
  metricIconBoxDuration: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "#CFFAFE", // Light cyan
    alignItems: "center",
    justifyContent: "center",
  },
  metricValue: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1E293B",
  },
  metricLabel: {
    fontSize: 11,
    color: "#64748B",
  },
  emptyState: {
    padding: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyStateText: {
    color: "#94A3B8",
    fontSize: 14,
  },
  // Modal basics if needed or used

  // --- Search Results Overlay ---
  searchOverlay: {
    paddingHorizontal: 20,
    marginTop: 10,
  },
  sectionTitleSmall: {
    fontSize: 14,
    fontWeight: "700",
    color: "#64748B",
    marginBottom: 12,
    marginTop: 8,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },

  // History Item
  historyItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  historyIcon: {
    marginRight: 12,
  },
  historyText: {
    fontSize: 15,
    color: "#334155",
    flex: 1,
  },

  // Product Results (Horizontal List or Grid)
  productsList: {
    marginBottom: 24,
  },
  productCard: {
    width: 140,
    marginRight: 12,
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: "#F1F5F9",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  productImagePlaceholder: {
    width: "100%",
    height: 100,
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    marginBottom: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  productName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1E293B",
    marginBottom: 4,
  },
  productCategory: {
    fontSize: 11,
    color: "#64748B",
  },

  // Clean empty state for search
  searchEmpty: {
    alignItems: 'center',
    paddingVertical: 40,
  },
});
