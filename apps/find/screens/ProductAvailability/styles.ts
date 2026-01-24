import { StyleSheet, Platform } from "react-native";

export const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#F8F9FA",
    },
    loadingContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },
    // Header
    headerGradient: {
        paddingTop: Platform.OS === "ios" ? 60 : 40,
        paddingBottom: 20,
        paddingHorizontal: 16,
    },
    navBar: {
        flexDirection: "row",
        alignItems: "center",
    },
    headerTitleContainer: {
        marginLeft: 16,
        flex: 1,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: "700",
        color: "#FFFFFF",
    },
    headerSubtitle: {
        fontSize: 13,
        color: "rgba(255, 255, 255, 0.9)",
        marginTop: 2,
    },
    navButton: {
        padding: 8,
        backgroundColor: "rgba(255, 255, 255, 0.2)",
        borderRadius: 20,
    },
    // Content
    scrollContent: {
        padding: 16,
        paddingBottom: 40,
    },
    itemsHeader: {
        fontSize: 16,
        fontWeight: "700",
        color: "#1E293B",
        marginBottom: 16,
    },
    // Cards
    storeCard: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#FFFFFF",
        padding: 16,
        borderRadius: 16,
        marginBottom: 12,
        // Shadow
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    storeIconBox: {
        width: 48,
        height: 48,
        borderRadius: 12,
        backgroundColor: "#F3E8FF", // Light Purple
        justifyContent: "center",
        alignItems: "center",
        marginRight: 16,
    },
    storeInfoColumn: {
        flex: 1,
    },
    storeNameValue: {
        fontSize: 16,
        fontWeight: "700",
        color: "#1E293B",
        marginBottom: 4,
    },
    storeMeta: {
        flexDirection: "row",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 12,
        marginTop: 6,
    },
    storeMetaItem: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
    },
    storeMetaText: {
        fontSize: 12,
        color: "#64748B",
        fontWeight: "500",
    },
    stockText: {
        fontSize: 12,
        fontWeight: "600",
        marginBottom: 2,
    },
    stockAvailable: {
        color: "#15803D",
    },
    stockOut: {
        color: "#B91C1C",
    },

    // Empty
    emptyState: {
        alignItems: "center",
        marginTop: 60,
    },
    emptyText: {
        color: "#94A3B8",
        fontSize: 14,
        marginTop: 12,
        fontStyle: "italic",
    },
});
