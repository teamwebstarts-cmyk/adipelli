import { StyleSheet, Platform, Dimensions } from "react-native";

const { width } = Dimensions.get("window");

export const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#F8F9FA",
    },
    headerGradient: {
        paddingTop: Platform.OS === "ios" ? 50 : 40,
        paddingBottom: 16,
        paddingHorizontal: 20,
        borderBottomLeftRadius: 24,
        borderBottomRightRadius: 24,
        ...Platform.select({
            ios: {
                shadowColor: "#7C3AED",
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.3,
                shadowRadius: 16,
            },
            android: {
                elevation: 12,
            },
        }),
    },
    header: {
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
    searchBarContainer: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#FFFFFF",
        borderRadius: 16,
        paddingHorizontal: 16,
        height: 52,
        ...Platform.select({
            ios: {
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.15,
                shadowRadius: 12,
            },
            android: {
                elevation: 6,
            },
        }),
    },
    searchIcon: {
        marginRight: 12,
    },
    searchInput: {
        flex: 1,
        fontSize: 16,
        color: "#1E293B",
        fontWeight: "500",
        height: "100%",
    },
    clearButton: {
        marginLeft: 8,
    },
    clearButtonCircle: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: "#F1F5F9",
        justifyContent: "center",
        alignItems: "center",
    },
    contentWrapper: {
        flex: 1,
    },
    contentContainer: {
        flex: 1,
    },
    scrollContent: {
        paddingBottom: 40,
    },
    section: {
        marginTop: 24,
        paddingHorizontal: 20,
    },
    lastSection: {
        marginBottom: 24,
    },
    sectionHeader: {
        marginBottom: 16,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },
    sectionTitleContainer: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: "800",
        color: "#1E293B",
        letterSpacing: -0.5,
    },
    sectionAction: {
        fontSize: 13,
        color: "#7C3AED",
        fontWeight: "700",
    },
    clearAllButton: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 8,
        backgroundColor: "#FEF2F2",
    },
    clearAllText: {
        fontSize: 12,
        color: "#EF4444",
        fontWeight: "700",
    },
    // Row Items
    historyCard: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#FFFFFF",
        borderRadius: 16,
        marginBottom: 12,
        padding: 16,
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
    historyRow: {
        flexDirection: "row",
        alignItems: "center",
        flex: 1,
    },
    resultCard: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#FFFFFF",
        borderRadius: 16,
        padding: 16,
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
    iconBox: {
        width: 48,
        height: 48,
        borderRadius: 16,
        justifyContent: "center",
        alignItems: "center",
        marginRight: 14,
    },
    storeIconBox: {
        width: 52,
        height: 52,
        borderRadius: 16,
        justifyContent: "center",
        alignItems: "center",
        marginRight: 14,
        backgroundColor: "#F3E8FF",
    },
    productImage: {
        width: 64,
        height: 64,
        borderRadius: 16,
        marginRight: 14,
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderColor: "#E2E8F0",
        resizeMode: "contain",
    },
    productImagePlaceholder: {
        width: 52,
        height: 52,
        borderRadius: 16,
        marginRight: 14,
        backgroundColor: "#E0F2FE",
        justifyContent: "center",
        alignItems: "center",
        borderWidth: 1,
        borderColor: "#BAE6FD",
    },
    rowContent: {
        flex: 1,
        gap: 4,
    },
    rowTitle: {
        fontSize: 16,
        fontWeight: "700",
        color: "#1E293B",
        letterSpacing: -0.3,
    },
    rowSubtitle: {
        fontSize: 13,
        color: "#64748B",
        fontWeight: "500",
    },
    rowMeta: {
        flexDirection: "row",
        alignItems: "center",
        marginTop: 6,
        gap: 8,
        flexWrap: "wrap",
    },
    badgeRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
    },
    ratingBadge: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#FEF3C7",
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        gap: 4,
    },
    ratingText: {
        fontSize: 12,
        fontWeight: "700",
        color: "#B45309",
    },
    distanceBadge: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#F1F5F9",
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        gap: 4,
    },
    distanceText: {
        fontSize: 12,
        fontWeight: "600",
        color: "#64748B",
    },
    categoryBadge: {
        alignSelf: "flex-start",
        backgroundColor: "#E0F2FE",
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
        marginTop: 4,
    },
    categoryText: {
        fontSize: 11,
        fontWeight: "700",
        color: "#0284C7",
        textTransform: "uppercase",
        letterSpacing: 0.5,
    },
    // History Specific
    historyMeta: {
        flexDirection: "row",
        alignItems: "center",
        marginTop: 6,
        gap: 8,
        flexWrap: "wrap",
    },
    typePill: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
    },
    typePillText: {
        fontSize: 10,
        fontWeight: "700",
        textTransform: "uppercase",
        letterSpacing: 0.5,
    },
    availabilityBadge: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
    },
    availabilityDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
    },
    availabilityDotAvailable: {
        backgroundColor: "#10B981",
    },
    availabilityDotUnavailable: {
        backgroundColor: "#EF4444",
    },
    statusText: {
        fontSize: 11,
        fontWeight: "600",
    },
    statusAvailable: {
        color: "#10B981",
    },
    statusUnavailable: {
        color: "#EF4444",
    },
    removeButton: {
        padding: 8,
        marginLeft: 8,
        borderRadius: 8,
        backgroundColor: "#F8F9FA",
    },
    // Empty State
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
        backgroundColor: "#F3E8FF",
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
    loadingContainer: {
        marginTop: 60,
        alignItems: "center",
        paddingVertical: 40,
    },
    loadingText: {
        marginTop: 16,
        fontSize: 15,
        color: "#7C3AED",
        fontWeight: "600",
    },
    // Horizontal Lists
    horizontalScrollContent: {
        paddingLeft: 20,
        paddingRight: 8,
        paddingBottom: 10, // Reduced from 20
    },
    horizontalSection: {
        marginTop: 6, // Reduced from 12
    },
    horizontalSectionHeader: {
        paddingHorizontal: 20,
        marginBottom: 8, // Reduced from 12
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },
    // Circular Product Item
    circularItem: {
        alignItems: "center",
        marginRight: 10, // Reduced from 12
        width: 56, // Reduced from 70
    },
    circularImage: {
        width: 48, // Reduced from 60
        height: 48,
        borderRadius: 24,
        backgroundColor: "#F1F5F9",
        marginBottom: 4,
        borderWidth: 1,
        borderColor: "#E2E8F0",
        resizeMode: "cover",
    },
    circularPlaceholder: {
        width: 48, // Reduced from 60
        height: 48,
        borderRadius: 24,
        backgroundColor: "#F1F5F9",
        justifyContent: "center",
        alignItems: "center",
        marginBottom: 4,
        borderWidth: 1,
        borderColor: "#E2E8F0",
    },
    circularText: {
        fontSize: 10, // Reduced from 11
        fontWeight: "600",
        color: "#1E293B",
        textAlign: "center",
    },
    // Compact Store Card
    compactCard: {
        width: 140,
        backgroundColor: "#FFFFFF",
        borderRadius: 12,
        marginRight: 8, // Reduced from 10
        padding: 10,
        borderWidth: 1,
        borderColor: "#F1F5F9",
    },
    compactTitle: {
        fontSize: 13,
        fontWeight: "700",
        color: "#1E293B",
        marginBottom: 2,
    },
    compactSubtitle: {
        fontSize: 11,
        color: "#64748B",
        fontWeight: "500",
    },
});
