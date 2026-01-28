import React, { useEffect, useState } from "react";
import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    StatusBar,
    ActivityIndicator,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import { styles } from "./styles";
import { searchService } from "../../services";

export default function ProductAvailabilityScreen() {
    const navigation = useNavigation<any>();
    const route = useRoute<any>();
    const productId = route.params?.productId;

    const [loading, setLoading] = useState(true);
    const [availability, setAvailability] = useState<any[]>([]);
    const [productName, setProductName] = useState("Product");

    useEffect(() => {
        if (!productId) return;
        fetchAvailability();
    }, [productId]);

    const fetchAvailability = async () => {
        setLoading(true);
        try {
            const res = await searchService.getByProductId(productId);
            if (res) {
                if (res.product?.name) setProductName(res.product.name);
                setAvailability(res.availability || []);
            }
        } catch (err) {
            console.warn("Availability fetch failed", err);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#7C3AED" />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

            {/* Header */}
            <LinearGradient
                colors={["#8B5CF6", "#7C3AED", "#6D28D9"]}
                style={styles.headerGradient}
            >
                <View style={styles.navBar}>
                    <TouchableOpacity style={styles.navButton} onPress={() => navigation.goBack()}>
                        <Feather name="arrow-left" size={24} color="#FFFFFF" />
                    </TouchableOpacity>
                    <View style={styles.headerTitleContainer}>
                        <Text style={styles.headerTitle} numberOfLines={1}>Availability</Text>
                        <Text style={styles.headerSubtitle} numberOfLines={1}>for {productName}</Text>
                    </View>
                </View>
            </LinearGradient>

            <ScrollView contentContainerStyle={styles.scrollContent}>
                <Text style={styles.itemsHeader}>Available at {availability.length} stores</Text>

                {availability.length === 0 ? (
                    <View style={styles.emptyState}>
                        <Feather name="slash" size={48} color="#CBD5E1" />
                        <Text style={styles.emptyText}>No nearby stores found with this product.</Text>
                    </View>
                ) : (
                    availability.map((store, idx) => {
                        const storeStock = Number(store.quantity ?? 0);
                        const isStoreInStock = storeStock > 0;

                        return (
                            <TouchableOpacity
                                key={`${store.stationId || 'store'}-${idx}`}
                                style={styles.storeCard}
                                onPress={() => {
                                    if (store.stationId) {
                                        // Navigate to Product Details for THIS specific store
                                        navigation.navigate("product-details", {
                                            productId: productId,
                                            stationId: store.stationId
                                        });
                                    }
                                }}
                            >
                                <View style={styles.storeIconBox}>
                                    <MaterialCommunityIcons name="storefront-outline" size={24} color="#7C3AED" />
                                </View>
                                <View style={styles.storeInfoColumn}>
                                    <Text style={styles.storeNameValue}>{store.stationName || "Unknown Store"}</Text>

                                    <Text style={[styles.stockText, isStoreInStock ? styles.stockAvailable : styles.stockOut]}>
                                        {isStoreInStock ? "In Stock" : "Out of Stock"}
                                    </Text>

                                    <View style={styles.storeMeta}>
                                        <View style={styles.storeMetaItem}>
                                            <Feather name="box" size={12} color="#64748B" />
                                            <Text style={styles.storeMetaText}>{storeStock} units</Text>
                                        </View>
                                        <View style={styles.storeMetaItem}>
                                            <Feather name="map-pin" size={12} color="#64748B" />
                                            <Text style={styles.storeMetaText}>{store.distance ?? "?"}</Text>
                                        </View>
                                        <View style={styles.storeMetaItem}>
                                            <Feather name="clock" size={12} color="#64748B" />
                                            <Text style={styles.storeMetaText}>{store.time ?? "?"}</Text>
                                        </View>
                                    </View>
                                </View>
                                <Feather name="chevron-right" size={20} color="#CBD5E1" />
                            </TouchableOpacity>
                        );
                    })
                )}
            </ScrollView>
        </View>
    );
}
