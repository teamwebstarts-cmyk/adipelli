import { StyleSheet, Platform, Dimensions } from "react-native";

const { width } = Dimensions.get("window");

export const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#F8F9FA", // Light grey background like Zomato/modern apps
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        paddingTop: Platform.OS === "ios" ? 30 : 24, // Reduced by half as requested
        paddingBottom: 12,
        paddingHorizontal: 16,
        backgroundColor: "#FFFFFF",
    },
    shadowProp: {
        elevation: 4,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    backButton: {
        padding: 8,
        marginRight: 0, // Removed margin to reduce gap
    },
    searchBarContainer: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#FFFFFF",
        marginTop: 8, // Added top margin as requested for better spacing
        borderRadius: 12,
        borderWidth: 1, // Optional: might remove for pure shadow look
        borderColor: "#F1F5F9",
        paddingHorizontal: 4, // Reduced horizontal padding
        height: 48,
    },
    searchInput: {
        flex: 1,
        fontSize: 16,
        color: "#1E293B",
        marginLeft: 8, // Added margin as requested
        height: "100%",
    },
    clearButton: {
        padding: 4,
    },
    contentContainer: {
        flex: 1,
    },
    scrollContent: {
        paddingBottom: 40,
    },
    section: {
        marginTop: 16,
        borderBottomWidth: 8,
        borderBottomColor: "#F1F5F9",
        paddingBottom: 8,
    },
    lastSection: {
        borderBottomWidth: 0,
    },
    sectionHeader: {
        paddingHorizontal: 16,
        marginBottom: 12,
        marginTop: 4,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: "700",
        color: "#1E293B",
    },
    sectionAction: {
        fontSize: 12,
        color: "#7C3AED",
        fontWeight: "600",
    },
    // Row Items
    row: {
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 12,
        paddingHorizontal: 16,
        backgroundColor: "#FFFFFF",
    },
    rowPressed: {
        backgroundColor: "#F8FAFC",
    },
    iconBox: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: "center",
        alignItems: "center",
        marginRight: 16,
        backgroundColor: "#F1F5F9",
    },
    productImage: {
        width: 44,
        height: 44,
        borderRadius: 8,
        marginRight: 16,
        backgroundColor: "#F1F5F9",
        borderWidth: 1,
        borderColor: "#E2E8F0",
    },
    rowContent: {
        flex: 1,
        gap: 2,
    },
    rowTitle: {
        fontSize: 15,
        fontWeight: "600",
        color: "#1E293B",
    },
    rowSubtitle: {
        fontSize: 13,
        color: "#64748B",
    },
    rowMeta: {
        flexDirection: "row",
        alignItems: "center",
        marginTop: 2,
    },
    metaBadge: {
        backgroundColor: "#F1F5F9",
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
        marginRight: 8,
    },
    metaText: {
        fontSize: 11,
        fontWeight: "600",
        color: "#64748B",
    },
    // History Specific
    historyMeta: {
        flexDirection: "row",
        alignItems: "center",
        marginTop: 4,
    },
    typePill: {
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
        marginRight: 8,
        backgroundColor: "#F1F5F9",
    },
    typePillText: {
        fontSize: 10,
        fontWeight: "700",
        color: "#64748B",
        textTransform: "uppercase",
    },
    statusText: {
        fontSize: 11,
        fontWeight: "500",
    },
    statusAvailable: {
        color: "#10B981", // Green
    },
    statusUnavailable: {
        color: "#EF4444", // Red
    },
    // Empty State
    emptyState: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        paddingTop: 80,
        paddingHorizontal: 40,
    },
    emptyTitle: {
        fontSize: 18,
        fontWeight: "700",
        color: "#1E293B",
        marginTop: 16,
        marginBottom: 8,
    },
    emptyText: {
        fontSize: 14,
        color: "#94A3B8",
        textAlign: "center",
        lineHeight: 22,
    },
    loadingContainer: {
        marginTop: 40,
        alignItems: "center",
    },
    // Separator
    separator: {
        height: 1,
        backgroundColor: "#F1F5F9",
        marginLeft: 72, // Offset by icon width + margins
    },
});
