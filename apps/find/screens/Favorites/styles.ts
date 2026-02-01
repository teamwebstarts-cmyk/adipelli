import { StyleSheet, Dimensions, Platform } from "react-native";

const { width } = Dimensions.get("window");
const CARD_WIDTH = (width - 60) / 2; // Fixed card width

export const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#F8FAFC",
    },
    headerGradient: {
        paddingTop: Platform.OS === "ios" ? 60 : 50,
        paddingBottom: 40,
        paddingHorizontal: 20,
        borderBottomLeftRadius: 24,
        borderBottomRightRadius: 24,
    },
    headerRow: {
        flexDirection: "row",
        alignItems: "center",
    },
    backButton: {
        marginRight: 16,
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: "bold",
        color: "#FFFFFF",
    },
    contentContainer: {
        padding: 20,
        paddingBottom: 40,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },
    emptyState: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        marginTop: 100,
    },
    emptyStateText: {
        fontSize: 16,
        color: "#94A3B8",
        textAlign: "center",
        marginTop: 16,
    },

    // Reuse Station Card Styles (adapted from Dashboard)
    stationCard: {
        backgroundColor: "#FFFFFF",
        borderRadius: 20,
        padding: 16,
        marginBottom: 16,
        shadowColor: "#64748B",
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.1,
        shadowRadius: 24,
        elevation: 4,
    },
    cardHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "flex-start",
        marginBottom: 16,
    },
    iconBox: {
        width: 48,
        height: 48,
        borderRadius: 14,
        backgroundColor: "#F3E8FF", // Light Purple
        justifyContent: "center",
        alignItems: "center",
    },
    cardInfo: {
        flex: 1,
        marginHorizontal: 12,
    },
    cardTitle: {
        fontSize: 18,
        fontWeight: "700",
        color: "#1E293B",
        marginBottom: 6,
    },
    openBadge: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#DCFCE7",
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 100,
        alignSelf: "flex-start",
    },
    closedBadges: {
        backgroundColor: "#FEE2E2",
    },
    openDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: "#16A34A",
        marginRight: 6,
    },
    openText: {
        fontSize: 12,
        fontWeight: "600",
        color: "#16A34A",
    },
    cardActions: {
        gap: 8,
    },
    actionBtnNav: {
        width: 36,
        height: 36,
        borderRadius: 12,
        backgroundColor: "#7C3AED",
        justifyContent: "center",
        alignItems: "center",
    },
    likeButton: {
        width: 36,
        height: 36,
        borderRadius: 12,
        backgroundColor: "#F1F5F9",
        justifyContent: "center",
        alignItems: "center",
    },
    metricsContainer: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        backgroundColor: "#F8FAFC",
        padding: 12,
        borderRadius: 16,
    },
    metricCol: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },
    metricIconBoxRating: {
        width: 32,
        height: 32,
        borderRadius: 10,
        backgroundColor: "#FEF3C7",
        justifyContent: "center",
        alignItems: "center",
    },
    metricIconBoxDistance: {
        width: 32,
        height: 32,
        borderRadius: 10,
        backgroundColor: "#F3E8FF",
        justifyContent: "center",
        alignItems: "center",
    },
    metricIconBoxDuration: {
        width: 32,
        height: 32,
        borderRadius: 10,
        backgroundColor: "#CFFAFE",
        justifyContent: "center",
        alignItems: "center",
    },
    metricValue: {
        fontSize: 14,
        fontWeight: "700",
        color: "#1E293B",
    },
    metricLabel: {
        fontSize: 11,
        color: "#64748B",
    },
    vertLine: {
        width: 1,
        height: 24,
        backgroundColor: "#E2E8F0",
    },

    // Professional Skeleton Loader Styles - Matching exact StationCard layout
    skeletonBox: {
        backgroundColor: '#F1F5F9',
        overflow: 'hidden',
    },
    skeletonLine: {
        backgroundColor: '#F1F5F9',
        borderRadius: 4,
    },
    skeletonLineContainer: {
        position: 'relative',
        overflow: 'hidden',
        marginBottom: 6,
    },
    skeletonTitle: {
        width: '75%',
        height: 18,
        borderRadius: 4,
    },
    skeletonBadge: {
        backgroundColor: '#F1F5F9',
        borderRadius: 10,
        overflow: 'hidden',
        width: 75,
        height: 24,
    },
    skeletonOpenBadge: {
        width: 75,
        height: 24,
    },
    skeletonButton: {
        backgroundColor: '#F1F5F9',
        borderRadius: 12,
        overflow: 'hidden',
    },
    skeletonMetricIcon: {
        backgroundColor: '#F1F5F9',
        overflow: 'hidden',
    },
    skeletonMetricValue: {
        width: 50,
        height: 16,
        marginBottom: 2,
        borderRadius: 4,
    },
    skeletonMetricLabel: {
        width: 55,
        height: 11,
        borderRadius: 4,
    },
    shimmerOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: '#FFFFFF',
        opacity: 0.6,
        width: '50%',
    },
});
