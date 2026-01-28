import React, { useEffect, useState, useRef } from "react";
import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    StatusBar,
    Animated,
    DeviceEventEmitter,
    Easing,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import {
    Store,
    Package,
    MapPin,
    Clock,
    CheckCircle2,
    XCircle,
    ArrowRight,
    Box,
} from "lucide-react-native";
import { styles } from "./styles";
import { searchService, locationService } from "../../services";

export default function ProductAvailabilityScreen() {
    const navigation = useNavigation<any>();
    const route = useRoute<any>();
    const productId = route.params?.productId;

    const [loading, setLoading] = useState(true);
    const [availability, setAvailability] = useState<any[]>([]);
    const [productName, setProductName] = useState("Product");
    const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
    
    // Animation values
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(20)).current;

    // Get Selected Location from locationService
    useEffect(() => {
        const updateLocation = () => {
            const current = locationService.getCurrentLocation();
            if (current) {
                setLocation({
                    lat: current.lat,
                    lng: current.lng
                });
            }
        };

        // Initial load
        updateLocation();

        // Subscribe to location changes
        const unsubscribe = locationService.subscribe((addr) => {
            if (addr) {
                setLocation({
                    lat: addr.lat,
                    lng: addr.lng
                });
            }
        });

        // Listen for navigation focus to update location
        const focusUnsubscribe = navigation.addListener('focus', updateLocation);
        
        // Listen for location_updated event
        const eventSubscription = DeviceEventEmitter.addListener('location_updated', updateLocation);

        // Animate content in
        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 300,
                useNativeDriver: true,
            }),
            Animated.timing(slideAnim, {
                toValue: 0,
                duration: 300,
                useNativeDriver: true,
            }),
        ]).start();

        return () => {
            unsubscribe();
            focusUnsubscribe();
            eventSubscription.remove();
        };
    }, [navigation]);

    useEffect(() => {
        if (!productId) return;
        // Don't fetch if location is not ready yet
        if (!location || !location.lat || !location.lng) {
            return;
        }
        fetchAvailability();
    }, [productId, location]);

    const fetchAvailability = async () => {
        // Double check location is available before fetching
        if (!location || !location.lat || !location.lng) {
            return;
        }
        
        setLoading(true);
        try {
            const res = await searchService.getByProductId(productId, {
                lat: location.lat,
                lng: location.lng,
                radius: 50000, // 50km radius
            });
            if (res) {
                if (res.product?.name) setProductName(res.product.name);
                setAvailability(res.availability || []);
            }
        } catch (err) {
            console.warn("Availability fetch failed", err);
            // On error, don't show empty state - keep loading or show error
            setAvailability([]);
        } finally {
            setLoading(false);
        }
    };

    // Shared shimmer animation
    const shimmerAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (loading) {
            Animated.loop(
                Animated.timing(shimmerAnim, {
                    toValue: 1,
                    duration: 1500,
                    easing: Easing.linear,
                    useNativeDriver: true,
                })
            ).start();
        }
    }, [loading]);

    const shimmerTranslateX = shimmerAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [-200, 200],
    });

    const shimmerOpacity = shimmerAnim.interpolate({
        inputRange: [0, 0.3, 0.5, 0.7, 1],
        outputRange: [0.3, 0.6, 0.9, 0.6, 0.3],
    });

    // Skeleton Loader Component
    const SkeletonCard = () => {

        return (
            <View style={styles.storeCard}>
                <View style={[styles.storeIconBox, styles.skeletonBox]}>
                    <Animated.View
                        style={[
                            styles.shimmerOverlay,
                            {
                                transform: [{ translateX: shimmerTranslateX }],
                                opacity: shimmerOpacity,
                            },
                        ]}
                    />
                </View>
                <View style={styles.storeInfoColumn}>
                    <View style={styles.storeHeaderRow}>
                        <View style={styles.skeletonLineContainer}>
                            <View style={[styles.skeletonLine, styles.skeletonTitle]} />
                            <Animated.View
                                style={[
                                    styles.shimmerOverlay,
                                    {
                                        transform: [{ translateX: shimmerTranslateX }],
                                        opacity: shimmerOpacity,
                                    },
                                ]}
                            />
                        </View>
                        <View style={[styles.skeletonBadge, styles.skeletonStockBadge]}>
                            <Animated.View
                                style={[
                                    styles.shimmerOverlay,
                                    {
                                        transform: [{ translateX: shimmerTranslateX }],
                                        opacity: shimmerOpacity,
                                    },
                                ]}
                            />
                        </View>
                    </View>
                    <View style={styles.storeMeta}>
                        <View style={[styles.skeletonBadge, styles.skeletonMetaBadge]}>
                            <Animated.View
                                style={[
                                    styles.shimmerOverlay,
                                    {
                                        transform: [{ translateX: shimmerTranslateX }],
                                        opacity: shimmerOpacity,
                                    },
                                ]}
                            />
                        </View>
                        <View style={[styles.skeletonBadge, styles.skeletonMetaBadge]}>
                            <Animated.View
                                style={[
                                    styles.shimmerOverlay,
                                    {
                                        transform: [{ translateX: shimmerTranslateX }],
                                        opacity: shimmerOpacity,
                                    },
                                ]}
                            />
                        </View>
                        <View style={[styles.skeletonBadge, styles.skeletonMetaBadge]}>
                            <Animated.View
                                style={[
                                    styles.shimmerOverlay,
                                    {
                                        transform: [{ translateX: shimmerTranslateX }],
                                        opacity: shimmerOpacity,
                                    },
                                ]}
                            />
                        </View>
                    </View>
                </View>
                <View style={[styles.skeletonArrow, styles.skeletonBox]}>
                    <Animated.View
                        style={[
                            styles.shimmerOverlay,
                            {
                                transform: [{ translateX: shimmerTranslateX }],
                                opacity: shimmerOpacity,
                            },
                        ]}
                    />
                </View>
            </View>
        );
    };

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor="#8B5CF6" />

            {/* Header */}
            <LinearGradient
                colors={["#8B5CF6", "#7C3AED", "#6D28D9"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.headerGradient}
            >
                <View style={styles.navBar}>
                    <TouchableOpacity 
                        style={styles.backButton} 
                        onPress={() => navigation.goBack()}
                        activeOpacity={0.7}
                    >
                        <View style={styles.backButtonCircle}>
                            <Feather name="arrow-left" size={20} color="#7C3AED" />
                        </View>
                    </TouchableOpacity>
                    <View style={styles.headerTitleContainer}>
                        <View style={styles.headerIconContainer}>
                            <Package size={20} color="#FFFFFF" />
                        </View>
                        <View style={styles.headerTextContainer}>
                            <Text style={styles.headerTitle} numberOfLines={1}>Product Availability</Text>
                            <Text style={styles.headerSubtitle} numberOfLines={1}>{productName}</Text>
                        </View>
                    </View>
                </View>
            </LinearGradient>

            <Animated.View 
                style={[
                    styles.contentWrapper,
                    {
                        opacity: fadeAnim,
                        transform: [{ translateY: slideAnim }],
                    },
                ]}
            >
                <ScrollView 
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                >
                    {/* Header Section */}
                    {!loading && (
                        <View style={styles.headerSection}>
                            <Text style={styles.itemsHeader}>
                                {availability.length > 0 
                                    ? `Available at ${availability.length} ${availability.length === 1 ? 'store' : 'stores'}`
                                    : 'No stores found'
                                }
                            </Text>
                        </View>
                    )}

                    {loading || !location ? (
                        <>
                            <View style={styles.headerSection}>
                                <View style={styles.skeletonLineContainer}>
                                    <View style={[styles.skeletonLine, styles.skeletonHeader]} />
                                    <Animated.View
                                        style={[
                                            styles.shimmerOverlay,
                                            {
                                                transform: [{ translateX: shimmerTranslateX }],
                                                opacity: shimmerOpacity,
                                            },
                                        ]}
                                    />
                                </View>
                            </View>
                            {[1, 2, 3].map((i) => (
                                <SkeletonCard key={i} />
                            ))}
                        </>
                    ) : !loading && location && availability.length === 0 ? (
                        <View style={styles.emptyState}>
                            <View style={styles.emptyIconContainer}>
                                <View style={styles.emptyIconCircle}>
                                    <Package size={40} color="#7C3AED" strokeWidth={1.5} />
                                </View>
                            </View>
                            <Text style={styles.emptyTitle}>Not available nearby</Text>
                            <Text style={styles.emptyText}>
                                This product is not available at any stores near your selected location. Try changing your location or check back later.
                            </Text>
                        </View>
                    ) : !loading && location ? (
                        <>
                            {availability.map((store, idx) => {
                                const storeStock = Number(store.quantity ?? 0);
                                const isStoreInStock = storeStock > 0;

                                return (
                                    <TouchableOpacity
                                        key={`${store.stationId || 'store'}-${idx}`}
                                        style={styles.storeCard}
                                        onPress={() => {
                                            if (store.stationId) {
                                                navigation.navigate("product-details", {
                                                    productId: productId,
                                                    stationId: store.stationId
                                                });
                                            }
                                        }}
                                        activeOpacity={0.7}
                                    >
                                        <View style={styles.storeIconBox}>
                                            <Store size={24} color="#7C3AED" strokeWidth={2} />
                                        </View>
                                        <View style={styles.storeInfoColumn}>
                                            <View style={styles.storeHeaderRow}>
                                                <Text style={styles.storeNameValue} numberOfLines={1}>
                                                    {store.stationName || "Unknown Store"}
                                                </Text>
                                                <View style={[
                                                    styles.stockBadge,
                                                    isStoreInStock ? styles.stockBadgeAvailable : styles.stockBadgeOut
                                                ]}>
                                                    {isStoreInStock ? (
                                                        <CheckCircle2 size={14} color="#10B981" />
                                                    ) : (
                                                        <XCircle size={14} color="#EF4444" />
                                                    )}
                                                    <Text style={[
                                                        styles.stockText,
                                                        isStoreInStock ? styles.stockAvailable : styles.stockOut
                                                    ]}>
                                                        {isStoreInStock ? "In Stock" : "Out of Stock"}
                                                    </Text>
                                                </View>
                                            </View>

                                            <View style={styles.storeMeta}>
                                                {storeStock > 0 && (
                                                    <View style={styles.metaBadge}>
                                                        <Box size={14} color="#0284C7" />
                                                        <Text style={styles.metaBadgeText}>{storeStock} units</Text>
                                                    </View>
                                                )}
                                                {store.distance && (
                                                    <View style={styles.metaBadge}>
                                                        <MapPin size={14} color="#64748B" />
                                                        <Text style={styles.metaBadgeText}>{store.distance}</Text>
                                                    </View>
                                                )}
                                                {store.time && (
                                                    <View style={styles.metaBadge}>
                                                        <Clock size={14} color="#64748B" />
                                                        <Text style={styles.metaBadgeText}>{store.time}</Text>
                                                    </View>
                                                )}
                                            </View>
                                        </View>
                                        <ArrowRight size={20} color="#CBD5E1" />
                                    </TouchableOpacity>
                                );
                            })}
                        </>
                    ) : null}
                </ScrollView>
            </Animated.View>
        </View>
    );
}
