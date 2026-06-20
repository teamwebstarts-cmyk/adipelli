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
    Image,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import {
    Store,
    Package,
    MapPin,
    Clock,
    ArrowRight,
} from "lucide-react-native";
import { styles } from "./styles";
import { searchService, locationService } from "../../services";
import { fetchWithCache, queryKeys, queryTTL } from "../../hooks/query";
import { Header } from "../../components/Header";
import { resolveImageUrl } from "../../services/utils";
import { getStorePlaceholder } from "../../utils/fallbackImages";

const AvailabilityStoreImage = React.memo(({
  imageUrl,
  storeId,
  storeName,
}: {
  imageUrl: string;
  storeId?: string | null;
  storeName?: string | null;
}) => {
  const [imageError, setImageError] = useState(false);

  if (imageError) {
    return (
      <Image
        source={getStorePlaceholder(storeId ?? storeName)}
        style={{ width: '100%', height: '100%', resizeMode: 'cover' }}
      />
    );
  }

  return (
    <Image
      source={{ uri: imageUrl }}
      onError={() => setImageError(true)}
      style={{ width: '100%', height: '100%', resizeMode: 'cover' }}
    />
  );
});

export default function ProductAvailabilityScreen() {
    const navigation = useNavigation<any>();
    const route = useRoute<any>();
    const productId = route.params?.productId;
    const paramLat = route.params?.lat;
    const paramLng = route.params?.lng;

    const [loading, setLoading] = useState(true);
    const [availability, setAvailability] = useState<any[]>([]);
    const [productName, setProductName] = useState("Product");
    const [location, setLocation] = useState<{ lat: number; lng: number } | null>(
        typeof paramLat === "number" && typeof paramLng === "number"
            ? { lat: paramLat, lng: paramLng }
            : null
    );

    // Animation values
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(20)).current;

    // Get Selected Location: prefer route params (from SearchScreen), else locationService
    useEffect(() => {
        if (typeof paramLat === "number" && typeof paramLng === "number") {
            setLocation({ lat: paramLat, lng: paramLng });
            Animated.parallel([
                Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
                Animated.timing(slideAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
            ]).start();
            return;
        }

        const updateLocation = () => {
            const current = locationService.getCurrentLocation();
            if (current) {
                setLocation({
                    lat: current.lat,
                    lng: current.lng
                });
            }
        };

        updateLocation();

        const unsubscribe = locationService.subscribe((addr) => {
            if (addr) {
                setLocation({
                    lat: addr.lat,
                    lng: addr.lng
                });
            }
        });

        const focusUnsubscribe = navigation.addListener('focus', updateLocation);
        const eventSubscription = DeviceEventEmitter.addListener('location_updated', updateLocation);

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
    }, [navigation, paramLat, paramLng]);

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
            const res = await fetchWithCache(
                queryKeys.productAvailability(productId, {
                    lat: location.lat,
                    lng: location.lng,
                }),
                () =>
                    searchService.getByProductId(productId, {
                        lat: location.lat,
                        lng: location.lng,
                        radius: 50000, // 50km radius
                    }),
                { staleTime: queryTTL.short },
            );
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
            <Header title="Product Availability" icon={Package} />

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
                                    <Package size={40} color="#166534" strokeWidth={1.5} />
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
                                const thresholdLow = Number(store.thresholdLow ?? 5);
                                // const stockInfo = calculateStockStatus(storeStock, thresholdLow, store.status);

                                return (
                                    <TouchableOpacity
                                        key={`${store.stationId || 'store'}-${idx}`}
                                        style={styles.storeCard}
                                        onPress={() => {
                                            if (store.stationId) {
                                                navigation.navigate("top-deals-detail", {
                                                    productId: productId,
                                                    storeId: store.stationId,
                                                });
                                            }
                                        }}
                                        activeOpacity={0.7}
                                    >
                                        <View style={[styles.storeIconBox, (store.image || store.imageUrl || (Array.isArray(store.photos) && store.photos.length > 0)) && { padding: 0, overflow: 'hidden' }]}>
                                            {(() => {
                                                const rawImg = store.image || store.imageUrl || (Array.isArray(store.photos) && store.photos.length > 0 ? store.photos[0] : null);
                                                const imageUrl = rawImg ? resolveImageUrl(rawImg) : null;
                                                const isValidImageUrl = imageUrl && (imageUrl.startsWith('http') || imageUrl.startsWith('file'));
                                                return isValidImageUrl ? (
                                                    <AvailabilityStoreImage
                                                        imageUrl={imageUrl}
                                                        storeId={store.stationId}
                                                        storeName={store.stationName}
                                                    />
                                                ) : (
                                                    <Store size={24} color="#166534" strokeWidth={2} />
                                                );
                                            })()}
                                        </View>
                                        <View style={styles.storeInfoColumn}>
                                            <View style={styles.storeHeaderRow}>
                                                <Text style={styles.storeNameValue} numberOfLines={1}>
                                                    {store.stationName || "Unknown Store"}
                                                </Text>
                                                {/* Product stock status hidden
                                                <View style={[
                                                    styles.stockBadge,
                                                    stockInfo.isOutOfStock ? styles.stockBadgeOut : styles.stockBadgeAvailable,
                                                    { backgroundColor: stockInfo.bgColor }
                                                ]}>
                                                    {stockInfo.isOutOfStock ? (
                                                        <XCircle size={14} color={stockInfo.color} />
                                                    ) : (
                                                        <CheckCircle2 size={14} color={stockInfo.color} />
                                                    )}
                                                    <Text style={[
                                                        styles.stockText,
                                                        stockInfo.isOutOfStock ? styles.stockOut : styles.stockAvailable,
                                                        { color: stockInfo.color }
                                                    ]}>
                                                        {stockInfo.label}
                                                    </Text>
                                                </View>
                                                */}
                                            </View>

                                            <View style={styles.storeMeta}>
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
