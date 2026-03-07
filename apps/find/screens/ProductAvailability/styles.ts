import { StyleSheet, Platform } from "react-native";

export const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#F8F9FA",
    },
    // Skeleton Styles
    skeletonBox: {
        backgroundColor: "#E2E8F0",
        overflow: "hidden",
    },
    skeletonLineContainer: {
        position: "relative",
        overflow: "hidden",
    },
    skeletonLine: {
        backgroundColor: "#E2E8F0",
        borderRadius: 4,
    },
    skeletonTitle: {
        width: "70%",
        height: 18,
        borderRadius: 8,
    },
    skeletonHeader: {
        width: "60%",
        height: 20,
        borderRadius: 8,
    },
    skeletonBadge: {
        backgroundColor: "#E2E8F0",
        borderRadius: 8,
        height: 24,
    },
    skeletonStockBadge: {
        width: 90,
        height: 28,
    },
    skeletonMetaBadge: {
        width: 70,
        height: 24,
    },
    skeletonArrow: {
        width: 20,
        height: 20,
        borderRadius: 10,
    },
    shimmerOverlay: {
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "#FFFFFF",
        opacity: 0.6,
    },
    // Header
    headerGradient: {
        paddingTop: Platform.OS === "ios" ? 48 : 44,
        paddingBottom: 18,
        paddingHorizontal: 20,
        borderBottomLeftRadius: 24,
        borderBottomRightRadius: 24,
        ...Platform.select({
            ios: {
                shadowColor: "#166534",
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.3,
                shadowRadius: 16,
            },
            android: {
                elevation: 12,
            },
        }),
    },
    navBar: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    backButton: {
        justifyContent: "center",
        alignItems: "center",
    },
    backButtonCircle: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: "#FFFFFF",
        justifyContent: "center",
        alignItems: "center",
        ...Platform.select({
            ios: {
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 4,
            },
            android: {
                elevation: 3,
            },
        }),
    },
    headerTitleContainer: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    headerIconContainer: {
        width: 44,
        height: 44,
        borderRadius: 16,
        backgroundColor: "rgba(255, 255, 255, 0.2)",
        justifyContent: "center",
        alignItems: "center",
    },
    headerTextContainer: {
        flex: 1,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: "800",
        color: "#FFFFFF",
        letterSpacing: -0.5,
    },
    headerSubtitle: {
        fontSize: 13,
        color: "rgba(255, 255, 255, 0.9)",
        marginTop: 2,
        fontWeight: "500",
    },
    contentWrapper: {
        flex: 1,
    },
    // Content
    scrollContent: {
        padding: 20,
        paddingBottom: 40,
    },
    headerSection: {
        marginBottom: 20,
        paddingTop: 4,
    },
    itemsHeader: {
        fontSize: 18,
        fontWeight: "700",
        color: "#1E293B",
        letterSpacing: -0.3,
    },
    // Cards
    storeCard: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#FFFFFF",
        padding: 16,
        borderRadius: 16,
        marginBottom: 12,
        ...Platform.select({
            ios: {
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.08,
                shadowRadius: 8,
            },
            android: {
                elevation: 2,
            },
        }),
    },
    storeIconBox: {
        width: 52,
        height: 52,
        borderRadius: 16,
        backgroundColor: "#dcfce7",
        justifyContent: "center",
        alignItems: "center",
        marginRight: 14,
    },
    storeInfoColumn: {
        flex: 1,
        gap: 6,
    },
    storeHeaderRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 4,
    },
    storeNameValue: {
        fontSize: 16,
        fontWeight: "700",
        color: "#1E293B",
        flex: 1,
        letterSpacing: -0.3,
    },
    stockBadge: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
        gap: 6,
    },
    stockBadgeAvailable: {
        backgroundColor: "#D1FAE5",
    },
    stockBadgeOut: {
        backgroundColor: "#FEE2E2",
    },
    stockText: {
        fontSize: 12,
        fontWeight: "700",
    },
    stockAvailable: {
        color: "#15803D",
    },
    stockOut: {
        color: "#B91C1C",
    },
    storeMeta: {
        flexDirection: "row",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 8,
        marginTop: 4,
    },
    metaBadge: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#F1F5F9",
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        gap: 6,
    },
    metaBadgeText: {
        fontSize: 12,
        fontWeight: "600",
        color: "#64748B",
    },

    // Empty
    emptyState: {
        alignItems: "center",
        justifyContent: "center",
        paddingTop: 60,
        paddingBottom: 40,
        paddingHorizontal: 40,
    },
    emptyIconContainer: {
        marginBottom: 20,
    },
    emptyIconCircle: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: "#dcfce7",
        justifyContent: "center",
        alignItems: "center",
    },
    emptyTitle: {
        fontSize: 20,
        fontWeight: "800",
        color: "#1E293B",
        marginBottom: 12,
        textAlign: "center",
        letterSpacing: -0.5,
    },
    emptyText: {
        fontSize: 15,
        color: "#64748B",
        textAlign: "center",
        lineHeight: 24,
        fontWeight: "500",
    },
});
