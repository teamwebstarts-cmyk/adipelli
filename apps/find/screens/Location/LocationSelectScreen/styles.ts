import { StyleSheet, Platform, Dimensions } from "react-native";

const { width } = Dimensions.get("window");

export const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#FFFFFF",
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        paddingTop: Platform.OS === "ios" ? 50 : 40,
        paddingBottom: 20,
        paddingHorizontal: 16,
        // backgroundColor: "#FFFFFF", // Removed for Gradient
        // borderBottomWidth: 1,      // Removed for Gradient
        // borderBottomColor: "#F1F5F9",
    },
    headerTitleContainer: {
        marginLeft: 12,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: "700",
        color: "#FFFFFF", // White text
    },
    backButton: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.2)'
    },
    // Search
    searchContainer: {
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: "#FFFFFF",
    },
    searchBar: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderColor: "#E2E8F0",
        borderRadius: 12,
        height: 48,
        paddingHorizontal: 12,
        // Shadow for premium feel like screenshot
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    searchInput: {
        flex: 1,
        marginLeft: 12,
        fontSize: 15,
        color: "#1E293B",
    },

    // Action List (Current Location, Add Address)
    actionGroup: {
        marginTop: 16,
        paddingHorizontal: 16,
    },
    actionItem: {
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: "#F1F5F9",
    },
    actionIconBox: {
        width: 24,
        alignItems: "center",
        justifyContent: "center",
    },
    actionContent: {
        flex: 1,
        marginLeft: 12,
    },
    actionTitle: {
        fontSize: 15,
        fontWeight: "600",
        marginBottom: 2,
    },
    actionSubtitle: {
        fontSize: 12,
        color: "#64748B",
    },
    textGreen: {
        color: "#7C3AED", // Replaced Emerald with Theme Purple
    },

    // Section Headers
    sectionHeader: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        marginTop: 24,
        marginBottom: 8,
    },
    sectionLine: {
        height: 1,
        backgroundColor: "#E2E8F0",
        flex: 1,
        marginHorizontal: 16,
    },
    sectionTitle: {
        fontSize: 11,
        fontWeight: "700",
        color: "#64748B",
        textTransform: "uppercase",
        letterSpacing: 1,
    },

    // Saved Addresses
    addressList: {
        paddingHorizontal: 16,
    },
    addressCard: {
        flexDirection: "row",
        paddingVertical: 16,
        paddingHorizontal: 16,
        backgroundColor: "#FFFFFF",
        borderRadius: 16,
        marginBottom: 12,
        // Card Shadow
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
        borderWidth: 1,
        borderColor: "#F1F5F9",
    },
    addressIconBox: {
        marginTop: 2,
    },
    addressContent: {
        flex: 1,
        marginLeft: 16,
    },
    addressLabelRow: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 4,
    },
    addressLabel: {
        fontSize: 16,
        fontWeight: "700",
        color: "#1E293B",
    },
    addressDistance: {
        fontSize: 12,
        color: "#64748B",
        marginLeft: 8,
        backgroundColor: "#F1F5F9",
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    addressText: {
        fontSize: 13,
        color: "#334155",
        lineHeight: 20,
    },
    addressPhone: {
        fontSize: 13,
        color: "#64748B",
        marginTop: 4,
    },
    addressActions: {
        flexDirection: "row",
        marginTop: 12,
        gap: 12,
    },
    iconBtn: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: "#F8FAFC",
        justifyContent: "center",
        alignItems: "center",
        borderWidth: 1,
        borderColor: "#E2E8F0",
    },

    // Recent Locations
    recentRow: {
        flexDirection: "row",
        alignItems: "flex-start",
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: "#F1F5F9",
    },
    recentIcon: {
        marginTop: 2,
    },
    recentContent: {
        marginLeft: 16,
        flex: 1,
    },
    recentTitle: {
        fontSize: 15,
        fontWeight: "600",
        color: "#1E293B",
        marginBottom: 2,
    },
    recentSub: {
        fontSize: 13,
        color: "#64748B",
    },
    recentDistance: {
        fontSize: 11,
        color: "#64748B",
        marginTop: 4,
    },
});
