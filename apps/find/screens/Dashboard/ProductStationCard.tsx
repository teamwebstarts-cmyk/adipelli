import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, Image } from "react-native";
import { MapPin, Clock, Star, Info, Navigation, Fuel } from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import { serverBaseUrl, resolveImageUrl, calculateStockStatus } from "../../services/utils";

// Component to display product availability at a store
export const ProductStationCard = ({
    product,
    station,
}: {
    product: any;
    station: any;
}) => {
    const navigation = useNavigation<any>();

    // Resolve Image URL
    const imageUrl = resolveImageUrl(product?.image);

    // Check if image is a URL or emoji/text
    const isValidImageUrl = imageUrl && (imageUrl.startsWith("http") || imageUrl.startsWith("file"));
    const isEmojiOrText = imageUrl && !isValidImageUrl;

    return (
        <TouchableOpacity
            style={styles.productStationCard}
            activeOpacity={0.95}
            onPress={() =>
                navigation.navigate("product-details", {
                    productId: product.id ?? product._id ?? product.productId,
                    stationId: station.stationId,
                })
            }
        >
            <View style={styles.productStationHeader}>
                <View style={styles.productStationLeft}>
                    <View style={styles.productImageContainer}>
                        {isValidImageUrl ? (
                            <Image source={{ uri: imageUrl }} style={styles.productImage} />
                        ) : isEmojiOrText ? (
                            <Text style={styles.productEmoji}>{imageUrl}</Text>
                        ) : (
                            <Text style={styles.productEmoji}>{product?.image ?? "🛍️"}</Text>
                        )}
                    </View>

                    <View style={styles.productStationInfo}>
                        <Text style={styles.productName}>{product.name}</Text>
                        <Text style={styles.productCategory}>{product.category}</Text>
                    </View>
                </View>
            </View>

            <View style={styles.stationDetailsSection}>
                <View style={styles.stationHeaderRow}>
                    <View style={[styles.stationColorDot, station.image && { backgroundColor: 'transparent', borderWidth: 0, padding: 0 }]}>
                        {(() => {
                            const imageUrl = station.image ? resolveImageUrl(station.image) : null;
                            const isValidImageUrl = imageUrl && (imageUrl.startsWith('http') || imageUrl.startsWith('file'));
                            return isValidImageUrl ? (
                                <Image
                                    source={{ uri: imageUrl }}
                                    style={{ width: 14, height: 14, borderRadius: 7, resizeMode: 'cover' }}
                                />
                            ) : (
                                <View
                                    style={[
                                        styles.stationColorDot,
                                        {
                                            backgroundColor: station.color || "#8B5CF6",
                                            width: 12,
                                            height: 12,
                                            marginRight: 0
                                        },
                                    ]}
                                />
                            );
                        })()}
                    </View>
                    <Text style={styles.stationNameText}>{station.stationName}</Text>
                </View>

                <View style={styles.productStationMetrics}>
                    {station.gasStationPrice != null && !isNaN(Number(station.gasStationPrice)) ? (
                      <>
                        <View style={styles.metricItem}>
                          <Fuel color="#8B5CF6" size={14} strokeWidth={2.5} />
                          <Text style={styles.metricItemText}>
                            ${Number(station.gasStationPrice)}/{station.gasStationPriceUnit === "GALLON" ? "gal" : "L"}
                          </Text>
                        </View>
                        <View style={styles.metricDivider} />
                      </>
                    ) : null}

                    <View style={styles.metricItem}>
                        <Clock color="#06B6D4" size={14} strokeWidth={2.5} />
                        <Text style={styles.metricItemText}>{station.time ?? "—"}</Text>
                    </View>

                    <View style={styles.metricDivider} />

                    <View style={styles.metricItem}>
                        <Star
                            color="#FBBF24"
                            size={14}
                            strokeWidth={2.5}
                            fill="#FBBF24"
                        />
                        <Text style={styles.metricItemText}>
                            {typeof station.rating === 'number' ? station.rating.toFixed(1) : (station.rating ?? "—")}
                        </Text>
                    </View>
                </View>

                <View style={styles.productStationFooter}>
                    <View style={styles.priceStockSection}>
                        {(() => {
                            const quantity = Number(station.quantity ?? 0);
                            const thresholdLow = Number(station.thresholdLow ?? 5);
                            const stockInfo = calculateStockStatus(quantity, thresholdLow, station.status);

                            return (
                                <View style={styles.stockBadge}>
                                    <View
                                        style={[
                                            styles.stockDot,
                                            { backgroundColor: stockInfo.color },
                                        ]}
                                    />
                                    <Text
                                        style={[
                                            styles.stockText,
                                            { color: stockInfo.color },
                                        ]}
                                    >
                                        {stockInfo.isOutOfStock
                                            ? "Out of Stock"
                                            : `${quantity} in stock`}
                                    </Text>
                                </View>
                            );
                        })()}
                    </View>

                    <View style={styles.actionButtons}>
                        <TouchableOpacity
                            style={styles.detailsButton}
                            onPress={() =>
                                navigation.navigate("station-profile", {
                                    stationId: station.stationId,
                                })
                            }
                        >
                            <Info color="#8B5CF6" size={18} strokeWidth={2.5} />
                            <Text style={styles.detailsButtonText}>Details</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.directionButton}
                            onPress={async (e) => {
                                e.stopPropagation();
                                // Try to navigate to station profile first to get coordinates
                                // Since we don't have coordinates in the station prop
                                // The station profile screen has a directions button that works correctly
                                navigation.navigate("station-profile", {
                                    stationId: station.stationId,
                                });
                            }}
                        >
                            <Navigation color="#FFFFFF" size={18} strokeWidth={2.5} />
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    productStationCard: {
        backgroundColor: "#FFFFFF",
        borderRadius: 20,
        marginBottom: 16,
        padding: 16,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 3,
        borderWidth: 1,
        borderColor: "#F1F5F9",
    },
    productStationHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "flex-start",
        marginBottom: 16,
        paddingBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: "#F1F5F9",
    },
    productStationLeft: {
        flexDirection: "row",
        alignItems: "center",
        flex: 1,
    },
    productImageContainer: {
        width: 48,
        height: 48,
        borderRadius: 12,
        backgroundColor: "#F8FAFC",
        alignItems: "center",
        justifyContent: "center",
        marginRight: 12,
        borderWidth: 1,
        borderColor: "#E2E8F0",
        overflow: "hidden",
    },
    productImage: {
        width: "100%",
        height: "100%",
        resizeMode: "contain",
    },
    productEmoji: {
        fontSize: 24,
    },
    productStationInfo: {
        flex: 1,
    },
    productName: {
        fontSize: 16,
        fontWeight: "700",
        color: "#1E293B",
        marginBottom: 4,
    },
    productCategory: {
        fontSize: 12,
        color: "#64748B",
        fontWeight: "500",
    },
    stationDetailsSection: {
        gap: 12,
    },
    stationHeaderRow: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 4,
    },
    stationColorDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: 8,
    },
    stationNameText: {
        fontSize: 14,
        fontWeight: "600",
        color: "#334155",
    },
    productStationMetrics: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#F8FAFC",
        padding: 8,
        borderRadius: 12,
        alignSelf: "flex-start",
    },
    metricItem: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        paddingHorizontal: 4,
    },
    metricItemText: {
        fontSize: 12,
        fontWeight: "600",
        color: "#475569",
    },
    metricDivider: {
        width: 1,
        height: 12,
        backgroundColor: "#CBD5E1",
        marginHorizontal: 8,
    },
    productStationFooter: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginTop: 4,
    },
    priceStockSection: {
        flex: 1,
    },
    stationPrice: {
        fontSize: 18,
        fontWeight: "800",
        color: "#1E293B",
        marginBottom: 4,
    },
    stockBadge: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
    },
    stockDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
    },
    stockText: {
        fontSize: 12,
        fontWeight: "600",
    },
    actionButtons: {
        flexDirection: "row",
        gap: 8,
    },
    detailsButton: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#F3E8FF",
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 10,
        gap: 6,
    },
    detailsButtonText: {
        fontSize: 12,
        fontWeight: "700",
        color: "#7C3AED",
    },
    directionButton: {
        width: 36,
        height: 36,
        borderRadius: 10,
        backgroundColor: "#7C3AED",
        alignItems: "center",
        justifyContent: "center",
        shadowColor: "#7C3AED",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 2,
    },
});
