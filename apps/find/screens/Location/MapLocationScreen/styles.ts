import { StyleSheet, Dimensions, Platform } from "react-native";

const { width, height } = Dimensions.get("window");

export const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#FFFFFF",
    },
    map: {
        width,
        height: height, // Full screen
    },
    // Top Search Over Map
    topOverlay: {
        position: "absolute",
        top: Platform.OS === 'ios' ? 50 : 40,
        left: 16,
        right: 16,
        zIndex: 10,
    },
    backButton: {
        position: 'absolute',
        left: 0,
        top: 0,
        bottom: 0,
        width: 48,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 20,
    },
    searchBox: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#FFFFFF",
        borderRadius: 12,
        height: 48,
        paddingLeft: 48, // space for back button
        paddingRight: 16,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 4,
    },
    searchInput: {
        flex: 1,
        fontSize: 16,
        color: "#1E293B",
    },

    // Center Pin
    centerMarker: {
        position: "absolute",
        top: "50%",
        left: "50%",
        marginTop: -35, // Adjust based on icon size
        marginLeft: -17.5,
        zIndex: 2,
        alignItems: 'center',
    },
    pinTooltip: {
        backgroundColor: "#1E293B",
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 8,
        marginBottom: 8,
    },
    pinText: {
        color: "#FFFFFF",
        fontSize: 12,
        fontWeight: "600",
    },

    // Bottom Sheet (Confirm Location)
    bottomSheet: {
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: "#FFFFFF",
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 24,
        paddingBottom: Platform.OS === 'ios' ? 40 : 24,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 10,
    },
    sheetHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 16,
    },
    locationInfo: {
        flex: 1,
    },
    locationTitle: {
        fontSize: 20,
        fontWeight: "700",
        color: "#1E293B",
        marginBottom: 6,
    },
    locationSub: {
        fontSize: 14,
        color: "#64748B",
        lineHeight: 20,
    },
    changeBtn: {
        paddingHorizontal: 12,
        paddingVertical: 6,
    },
    changeText: {
        fontSize: 12,
        fontWeight: "700",
        color: "#059669", // Green
    },
    confirmButton: {
        backgroundColor: "#166534", // Purple primary
        height: 50,
        borderRadius: 12,
        justifyContent: "center",
        alignItems: "center",
        marginTop: 8,
    },
    confirmText: {
        color: "#FFFFFF",
        fontSize: 16,
        fontWeight: "700",
    },
    currentLocBtn: {
        position: 'absolute',
        top: -70,
        right: 16,
        backgroundColor: "#FFFFFF",
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 20,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 4,
    },
    currentLocText: {
        fontSize: 13,
        fontWeight: "600",
        color: "#166534",
        marginLeft: 8,
    },
    storeMarker: {
        padding: 4,
        backgroundColor: '#166534',
        borderRadius: 12,
        borderWidth: 1.5,
        borderColor: 'white',
        elevation: 3,
        shadowColor: '#000',
        shadowOpacity: 0.2,
        shadowRadius: 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    storeLabelContainer: {
        marginBottom: 0,
        width: 200, // Allow wide text
        alignItems: 'center',
    },
    storeLabel: {
        fontSize: 12,
        fontWeight: '700',
        color: '#166534',
        textAlign: 'center',
        // White text shadow/glow for readability since BG is removed
        textShadowColor: 'rgba(255, 255, 255, 1)',
        textShadowOffset: { width: 1, height: 1 },
        textShadowRadius: 3,
    },

    // Store View controls
    simpleBackBtn: {
        position: 'absolute',
        top: Platform.OS === 'ios' ? 50 : 40,
        left: 16,
        width: 44, height: 44,
        borderRadius: 22,
        backgroundColor: 'white',
        justifyContent: 'center', alignItems: 'center',
        elevation: 5,
        shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 4,
        zIndex: 20,
    },
    floatingLocBtn: {
        position: 'absolute',
        bottom: 40,
        right: 20,
        width: 56, height: 56,
        borderRadius: 28,
        backgroundColor: '#166534', // Primary Theme Color
        justifyContent: 'center', alignItems: 'center',
        elevation: 6,
        shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 6,
        zIndex: 20,
    }
});
