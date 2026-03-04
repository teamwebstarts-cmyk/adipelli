import React, { useState, useEffect, useRef, useMemo } from "react";
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ScrollView,
    StatusBar,
    ActivityIndicator,
    Image,
    LayoutAnimation,
    Platform,
    UIManager,
    Keyboard,
    Animated,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import {
    ArrowLeft,
    X,
    Search,
    Clock,
    ArrowUpLeft,
    Store,
    Package,
    MapPin,
    Star,
    SearchX,
    ScanBarcode,
} from "lucide-react-native";
import { DeviceEventEmitter } from "react-native";

import { styles } from "./styles";
import { searchService, locationService, storeService, productService, session } from "../../services";
import { resolveImageUrl, calculateStockStatus } from "../../services/utils";
import { filterStationsForUser, filterProductsForUser } from "../../services/ageRestriction";
import { StationSuggestion, ProductSuggestion } from "../../services/search";

// Enable animations
if (
    Platform.OS === "android" &&
    UIManager.setLayoutAnimationEnabledExperimental
) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function SearchScreen() {
    const navigation = useNavigation<any>();
    const inputRef = useRef<TextInput>(null);

    const [query, setQuery] = useState("");
    const [loading, setLoading] = useState(false);
    const [history, setHistory] = useState<any[]>([]);
    const [user, setUser] = useState<any>(null);

    // Results
    const [stations, setStations] = useState<StationSuggestion[]>([]);
    const [products, setProducts] = useState<ProductSuggestion[]>([]);

    const [location, setLocation] = useState<{ lat: number, lng: number } | null>(null);
    const [popularStores, setPopularStores] = useState<any[]>([]);
    const [popularProducts, setPopularProducts] = useState<any[]>([]);
    const [historyProductImages, setHistoryProductImages] = useState<Record<string, string>>({});

    // Animation values
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(20)).current;

    // Load user for age-based filtering (minors: hide alcohol, cigarettes, vape, smoke shop)
    useEffect(() => {
        let mounted = true;
        session.getUser().then((u) => { if (mounted) setUser(u); });
        return () => { mounted = false; };
    }, []);

    const displayedStations = useMemo(() => filterStationsForUser(stations, user), [stations, user]);
    const displayedProducts = useMemo(() => filterProductsForUser(products, user), [products, user]);
    const displayedPopularStores = useMemo(() => filterStationsForUser(popularStores, user), [popularStores, user]);
    const displayedPopularProducts = useMemo(() => filterProductsForUser(popularProducts, user), [popularProducts, user]);

    // Initial Setup: Focus input, Load History, Get Location
    useEffect(() => {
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
    }, []);

    useEffect(() => {
        // 1. Focus
        setTimeout(() => {
            inputRef.current?.focus();
        }, 100);

        // 3. Get Selected Location from locationService (not GPS)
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

        return () => {
            unsubscribe();
            focusUnsubscribe();
            eventSubscription.remove();
        };
    }, [navigation]);

    // Load history when location is available
    useEffect(() => {
        if (location) {
            loadHistory();
        }
    }, [location]);

    const loadHistory = async () => {
        try {
            const res = await searchService.getHistory();
            if (res && res.history) {
                setHistory(res.history);

                // Fetch images for product history items
                const productHistoryItems = res.history.filter((item: any) =>
                    (item.type || "").toLowerCase() === "product" && item.target
                );

                if (productHistoryItems.length > 0) {
                    const imagePromises = productHistoryItems.map(async (item: any) => {
                        try {
                            const productId = item.target || item.targetId;
                            if (!productId) return null;

                            // Fetch product details to get image
                            const inv = await searchService.getByProductId(productId, {
                                lat: location?.lat,
                                lng: location?.lng
                            });

                            if (inv?.product) {
                                const product = inv.product;
                                const imageUrl = product.images?.[0] || product.image || null;
                                return { productId, imageUrl };
                            }
                        } catch (e) {
                            console.log("Error fetching product image for history", e);
                        }
                        return null;
                    });

                    const imageResults = await Promise.all(imagePromises);
                    const imageMap: Record<string, string> = {};
                    imageResults.forEach((result) => {
                        if (result && result.imageUrl) {
                            imageMap[result.productId] = result.imageUrl;
                        }
                    });
                    setHistoryProductImages(imageMap);
                }
            }
        } catch (e) {
            console.log("Error loading history", e);
        }
    };

    // Search Logic
    useEffect(() => {
        if (!query.trim()) {
            setStations([]);
            setProducts([]);
            return;
        }

        setLoading(true);
        const timeoutId = setTimeout(async () => {
            try {
                const res = await searchService.suggest({
                    q: query,
                    types: "both",
                    lat: location?.lat,
                    lng: location?.lng,
                });

                LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                setProducts(res?.products || []);
                setStations(res?.stations || []);
            } catch (err) {
                console.warn("Search failed", err);
            } finally {
                setLoading(false);
            }
        }, 300); // 300ms debounce

        return () => clearTimeout(timeoutId);
    }, [query, location]);

    // Popular Items Logic – only when lat/lng change (not on every focus/new object ref)
    const lastPopularCoordsRef = useRef<string | null>(null);
    useEffect(() => {
        if (!location?.lat || !location?.lng) return;
        const key = `${location.lat.toFixed(6)}_${location.lng.toFixed(6)}`;
        if (lastPopularCoordsRef.current === key) return;
        lastPopularCoordsRef.current = key;
        loadPopularItems(location.lat, location.lng);
    }, [location?.lat, location?.lng]);

    const loadPopularItems = async (lat: number, lng: number) => {
        try {
            const [stores, prods] = await Promise.all([
                // Use getNearestStores instead of getPopularStores to ensure consistent distance calculation with Dashboard
                storeService.getNearestStores({ lat, lng, radius: 15000, limit: 10 }),
                productService.getPopularNearby({ lat, lng, limit: 10 })
            ]);
            // Normalize stores to match Dashboard format - ensure distance field is consistent
            const normalizedStores = stores.map((s: any) => ({
                ...s,
                distance: s._distanceText || "Nearby"
            }));
            setPopularStores(normalizedStores);
            setPopularProducts(prods);
        } catch (e) {
            console.log("Error loading popular items", e);
        }
    };

    const handleSelectHistory = (item: any) => {
        // Resolve ID from various potential fields
        // Prioritize 'target' (from history API) over 'id'/'_id' (history record ID)
        const targetId = item.target || item.targetId || item.id || item._id || item.stationId || item.productId;

        // Resolve Type (normalize)
        const type = (item.type || "").toLowerCase();

        // Redirection Logic
        if ((type === 'station' || type === 'store') && targetId) {
            navigation.navigate("station-profile", { stationId: targetId });
            return;
        }
        if (type === 'product' && targetId) {
            navigation.navigate("product-availability", { productId: targetId });
            return;
        }

        // Fallback: Populate Search Bar
        // Ensure term is a string to prevent objects breaking TextInput
        const term = item.term || item.name || (typeof item === 'string' ? item : "");
        if (term) {
            setQuery(term);
        }
    };

    const handleSelectProduct = (product: ProductSuggestion) => {
        // Record selection
        searchService.record({
            term: product.name,
            type: 'product',
            targetId: product.id || product.productId
        });
        // Navigate to Availability Screen first
        navigation.navigate("product-availability", { productId: product.id || product.productId });
    };

    const handleSelectStation = (station: StationSuggestion) => {
        // Record selection
        searchService.record({
            term: station.name,
            type: 'station',
            targetId: station.id
        });
        // Navigate
        navigation.navigate("station-profile", { stationId: station.id });
    };

    const handleRemoveHistoryItem = async (id: string) => {
        // Optimistic Update
        setHistory(prev => prev.filter(item => (item.id || item._id) !== id));
        await searchService.removeHistoryItem(id);
    };

    const handleClearHistory = async () => {
        // Optimistic Update
        setHistory([]);
        await searchService.clearHistory();
    };

    const renderHistory = () => {
        if (history.length === 0) {
            return (
                <View style={styles.emptyState}>
                    <View style={styles.emptyIconContainer}>
                        <View style={styles.emptyIconCircle}>
                            <Clock size={32} color="#7C3AED" strokeWidth={1.5} />
                        </View>
                    </View>
                    <Text style={styles.emptyTitle}>No recent searches</Text>
                    <Text style={styles.emptyText}>
                        Start searching to see your recent searches here
                    </Text>
                </View>
            );
        }

        return (
            <View style={styles.section}>
                <View style={styles.sectionHeader}>
                    <View style={styles.sectionTitleContainer}>
                        <Clock size={16} color="#7C3AED" />
                        <Text style={styles.sectionTitle}>Recent Searches</Text>
                    </View>
                    <TouchableOpacity
                        onPress={handleClearHistory}
                        style={styles.clearAllButton}
                    >
                        <Text style={styles.clearAllText}>Clear All</Text>
                    </TouchableOpacity>
                </View>
                {history.map((item, index) => {
                    // Determine Type and Style (Normalize)
                    const type = (item.type || "").toLowerCase();
                    const isProduct = type === "product";
                    const isStation = type === "station" || type === "store";

                    // ID for removal
                    const itemId = item.id || item._id;
                    const productId = item.target || item.targetId;

                    // Get product image if available
                    const productImageUrl = isProduct && productId ? historyProductImages[productId] : null;
                    const finalImageUrl = productImageUrl ? (productImageUrl.startsWith('http') || productImageUrl.startsWith('file') ? productImageUrl : resolveImageUrl(productImageUrl)) : null;
                    // Check if finalImageUrl is actually a valid URL (not a short emoji string)
                    const isValidImageUrl = isProduct && finalImageUrl && (finalImageUrl.startsWith('http') || finalImageUrl.startsWith('file'));
                    const isEmojiOrText = isProduct && finalImageUrl && !isValidImageUrl;

                    let Icon = Clock;
                    let iconBg = "#F1F5F9";
                    let iconColor = "#94A3B8";
                    let typeLabel = "Search";

                    if (isProduct) {
                        Icon = Package;
                        iconBg = "#E0F2FE"; // Light Blue
                        iconColor = "#0EA5E9"; // Blue
                        typeLabel = "Product";
                    } else if (isStation) {
                        Icon = Store;
                        iconBg = "#F3E8FF"; // Light Purple
                        iconColor = "#7C3AED"; // Purple
                        typeLabel = "Store";
                    }

                    return (
                        <View key={`${itemId || 'hist'}-${index}`} style={styles.historyCard}>
                            <TouchableOpacity
                                style={styles.historyRow}
                                onPress={() => handleSelectHistory(item)}
                                activeOpacity={0.7}
                            >
                                {isValidImageUrl ? (
                                    <View style={styles.historyProductImageContainer}>
                                        <Image
                                            source={{ uri: finalImageUrl! }}
                                            style={styles.historyProductImage}
                                            resizeMode="contain"
                                        />
                                    </View>
                                ) : isEmojiOrText ? (
                                    <View style={styles.historyProductImageContainer}>
                                        <Text style={styles.productEmoji}>{finalImageUrl}</Text>
                                    </View>
                                ) : (
                                    <View style={[styles.iconBox, { backgroundColor: iconBg }]}>
                                        <Icon size={20} color={iconColor} strokeWidth={2} />
                                    </View>
                                )}
                                <View style={styles.rowContent}>
                                    <Text style={styles.rowTitle} numberOfLines={1}>
                                        {item.term || item}
                                    </Text>
                                    {/* Meta Row: Type Label + Availability */}
                                    <View style={styles.historyMeta}>
                                        <View style={[styles.typePill, { backgroundColor: iconBg }]}>
                                            <Text style={[styles.typePillText, { color: iconColor }]}>{typeLabel}</Text>
                                        </View>
                                        {/* Availability Status: Only for Products */}
                                        {isProduct && (
                                            <View style={styles.availabilityBadge}>
                                                <View style={[
                                                    styles.availabilityDot,
                                                    item.status === 'unavailable' ? styles.availabilityDotUnavailable : styles.availabilityDotAvailable
                                                ]} />
                                                <Text
                                                    style={[
                                                        styles.statusText,
                                                        item.status === 'unavailable' ? styles.statusUnavailable : styles.statusAvailable
                                                    ]}
                                                >
                                                    {item.status === 'unavailable' ? "Not available" : "Available nearby"}
                                                </Text>
                                            </View>
                                        )}
                                    </View>
                                </View>
                                <ArrowUpLeft size={18} color="#CBD5E1" />
                            </TouchableOpacity>

                            {/* Remove Button - Same Row */}
                            <TouchableOpacity
                                style={styles.removeButton}
                                onPress={() => handleRemoveHistoryItem(itemId)}
                                activeOpacity={0.7}
                            >
                                <X size={18} color="#94A3B8" />
                            </TouchableOpacity>
                        </View>
                    );
                })}
            </View>
        );
    };

    const renderProducts = () => {
        if (displayedProducts.length === 0) return null;

        return (
            <View style={styles.section}>
                <View style={styles.sectionHeader}>
                    <View style={styles.sectionTitleContainer}>
                        <Package size={16} color="#0EA5E9" />
                        <Text style={[styles.sectionTitle, { color: '#0EA5E9' }]}>Products</Text>
                    </View>
                </View>
                {displayedProducts.map((p, i) => {
                    // Normalize image logic - handle both single image and images array
                    let rawImg = p.image || (p as any).images?.[0];
                    if (rawImg && typeof rawImg === 'object' && rawImg.url) {
                        rawImg = rawImg.url;
                    } else if (rawImg && typeof rawImg === 'object') {
                        // final fallback if it's an object but no .url (unlikely but safe)
                        rawImg = null;
                    }

                    // If image is already a full URL (signed URL from backend), use it directly
                    // Otherwise, resolve it using resolveImageUrl
                    let finalImgUrl: string | null = null;
                    if (rawImg && typeof rawImg === 'string') {
                        if (rawImg.startsWith('http') || rawImg.startsWith('file')) {
                            finalImgUrl = rawImg; // Already a full URL (signed)
                        } else {
                            finalImgUrl = resolveImageUrl(rawImg) || rawImg;
                        }
                    }

                    // Check if finalImgUrl is actually a valid URL (not a short emoji string)
                    const isValidImageUrl = finalImgUrl && (finalImgUrl.startsWith('http') || finalImgUrl.startsWith('file'));
                    const isEmojiOrText = finalImgUrl && !isValidImageUrl;

                    const displayName = [p.brand, p.name, p.variant].filter(Boolean).join(" ");

                    // Check if stock information is available (might come from API even if not in type)
                    const productAny = p as any;
                    const hasStockInfo = productAny.quantity !== undefined || productAny.status !== undefined || productAny.inStock !== undefined;
                    let stockInfo = null;
                    if (hasStockInfo) {
                        const quantity = Number(productAny.quantity ?? 0);
                        const thresholdLow = Number(productAny.thresholdLow ?? 5);
                        stockInfo = calculateStockStatus(quantity, thresholdLow, productAny.status);
                    }

                    return (
                        <TouchableOpacity
                            key={p.id || i}
                            style={styles.resultCard}
                            onPress={() => handleSelectProduct(p)}
                            activeOpacity={0.7}
                        >
                            {isValidImageUrl ? (
                                <View style={styles.productImageContainer}>
                                    <Image
                                        source={{ uri: finalImgUrl! }}
                                        style={styles.productImage}
                                        resizeMode="contain"
                                    />
                                </View>
                            ) : isEmojiOrText ? (
                                <View style={styles.productImageContainer}>
                                    <Text style={styles.productEmoji}>{finalImgUrl}</Text>
                                </View>
                            ) : (
                                <View style={styles.productImagePlaceholder}>
                                    <Package size={22} color="#0EA5E9" strokeWidth={2} />
                                </View>
                            )}
                            <View style={styles.rowContent}>
                                <Text style={styles.rowTitle} numberOfLines={2}>{displayName}</Text>
                                <View style={styles.rowMeta}>
                                    <View style={styles.badgeRow}>
                                        <View style={styles.categoryBadge}>
                                            <Text style={styles.categoryText}>{p.category || "Product"}</Text>
                                        </View>
                                        {stockInfo && (
                                            <View style={[styles.stockBadgeInline, { backgroundColor: stockInfo.bgColor, marginLeft: 8 }]}>
                                                <View style={[styles.stockDotInline, { backgroundColor: stockInfo.color }]} />
                                                <Text style={[styles.stockTextInline, { color: stockInfo.color }]}>
                                                    {stockInfo.label}
                                                </Text>
                                            </View>
                                        )}
                                    </View>
                                </View>
                            </View>
                            <ArrowUpLeft size={18} color="#CBD5E1" />
                        </TouchableOpacity>
                    );
                })}
            </View >
        );
    };

    const renderStations = () => {
        if (displayedStations.length === 0) return null;

        return (
            <View style={[styles.section, styles.lastSection]}>
                <View style={styles.sectionHeader}>
                    <View style={styles.sectionTitleContainer}>
                        <Store size={16} color="#7C3AED" />
                        <Text style={[styles.sectionTitle, { color: '#7C3AED' }]}>Stores</Text>
                    </View>
                </View>
                {displayedStations.map((s, i) => {
                    // Normalize image logic
                    let rawImg = (s as any).image || (s as any).imageUrl || (s as any).photos?.[0];
                    if (rawImg && typeof rawImg === 'object' && rawImg.url) {
                        rawImg = rawImg.url;
                    } else if (rawImg && typeof rawImg === 'object') {
                        rawImg = null;
                    }
                    const finalImgUrl = resolveImageUrl(rawImg);
                    // Check if finalImgUrl is actually a valid URL (not a short emoji string)
                    const isValidImageUrl = finalImgUrl && (finalImgUrl.startsWith('http') || finalImgUrl.startsWith('file'));

                    return (
                        <TouchableOpacity
                            key={s.id || i}
                            style={styles.resultCard}
                            onPress={() => handleSelectStation(s)}
                            activeOpacity={0.7}
                        >
                            <View style={[styles.storeIconBox, isValidImageUrl && { padding: 0, overflow: 'hidden' }]}>
                                {isValidImageUrl ? (
                                    <Image
                                        source={{ uri: finalImgUrl! }}
                                        style={{ width: '100%', height: '100%', resizeMode: 'cover' }}
                                    />
                                ) : (
                                    <Store size={22} color="#7C3AED" strokeWidth={2} />
                                )}
                            </View>
                            <View style={styles.rowContent}>
                                <Text style={styles.rowTitle}>{s.name}</Text>
                                <View style={styles.rowMeta}>
                                    {/* Safe check for rating to avoid rendering number 0 outside Text */}
                                    {!!s.rating && (
                                        <View style={styles.ratingBadge}>
                                            <Star size={12} color="#F59E0B" fill="#F59E0B" />
                                            <Text style={styles.ratingText}>{s.rating}</Text>
                                        </View>
                                    )}
                                    {s.distance && (
                                        <View style={styles.distanceBadge}>
                                            <MapPin size={12} color="#64748B" />
                                            <Text style={styles.distanceText}>{s.distance}</Text>
                                        </View>
                                    )}
                                    <Text style={styles.rowSubtitle} numberOfLines={1}>
                                        {s.address || s.location || "Nearby"}
                                    </Text>
                                </View>
                            </View>
                            <ArrowUpLeft size={18} color="#CBD5E1" />
                        </TouchableOpacity>
                    );
                })}
            </View>
        );
    };

    const renderPopularStores = () => {
        if (displayedPopularStores.length === 0) return null;
        return (
            <View style={[styles.horizontalSection, { marginTop: 24 }]}>
                <View style={styles.horizontalSectionHeader}>
                    <View style={styles.sectionTitleContainer}>
                        <View style={styles.iconBadge}>
                            <Store size={18} color="#7C3AED" strokeWidth={2.5} />
                        </View>
                        <View>
                            <Text style={[styles.sectionTitle, { color: '#1E293B' }]}>Popular Nearby</Text>
                            <Text style={styles.sectionSubtitle}>Top rated stores</Text>
                        </View>
                    </View>
                </View>
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.horizontalScrollContent}
                    decelerationRate="fast"
                    snapToInterval={152}
                    snapToAlignment="start"
                >
                    {displayedPopularStores.map((s, i) => {
                        // Normalize image logic
                        let rawImg = (s as any).photos?.[0] || (s as any).image || (s as any).imageUrl;
                        if (rawImg && typeof rawImg === 'object' && rawImg.url) {
                            rawImg = rawImg.url;
                        } else if (rawImg && typeof rawImg === 'object') {
                            rawImg = null;
                        }
                        const finalImgUrl = resolveImageUrl(rawImg);
                        const hasValidImage = finalImgUrl && typeof finalImgUrl === 'string' && (finalImgUrl.startsWith('http') || finalImgUrl.startsWith('file'));
                        const rating = (s as any).rating?.avg || 0;
                        const reviewCount = (s as any).rating?.count || 0;
                        // Use same distance field as Dashboard for consistency
                        const distance = (s as any).distance || (s as any)._distanceText || '';

                        return (
                            <TouchableOpacity
                                key={s._id || i}
                                style={styles.popularStoreCard}
                                onPress={() => handleSelectStation({ ...s, id: s._id })}
                                activeOpacity={0.8}
                            >
                                <View style={styles.storeImageContainer}>
                                    <View style={styles.storeCardImagePlaceholder}>
                                        <LinearGradient
                                            colors={["#7C3AED", "#8B5CF6", "#6D28D9"]}
                                            start={{ x: 0, y: 0 }}
                                            end={{ x: 1, y: 1 }}
                                            style={styles.storeCardGradient}
                                        >
                                            <View style={styles.storeIconWrapper}>
                                                <Store size={28} color="#FFFFFF" strokeWidth={2.5} />
                                            </View>
                                        </LinearGradient>
                                    </View>
                                    {hasValidImage && (
                                        <Image
                                            source={{ uri: finalImgUrl }}
                                            style={styles.storeCardImage}
                                            resizeMode="cover"
                                        />
                                    )}
                                    {rating > 0 && (
                                        <View style={styles.storeRatingBadge}>
                                            <Star size={11} color="#F59E0B" fill="#F59E0B" />
                                            <Text style={styles.storeRatingText}>{rating.toFixed(1)}</Text>
                                        </View>
                                    )}
                                </View>
                                <View style={styles.storeCardContent}>
                                    <Text style={styles.storeCardTitle} numberOfLines={1}>{s.name}</Text>
                                    <View style={styles.storeCardMeta}>
                                        {s.category && (
                                            <View style={styles.storeCategoryBadge}>
                                                <Text style={styles.storeCategoryText}>{s.category}</Text>
                                            </View>
                                        )}
                                        {distance && (
                                            <View style={styles.storeDistanceBadge}>
                                                <MapPin size={10} color="#64748B" />
                                                <Text style={styles.storeDistanceText}>{distance}</Text>
                                            </View>
                                        )}
                                    </View>
                                    {reviewCount > 0 && (
                                        <View style={styles.storeReviewRow}>
                                            <Text style={styles.storeReviewText}>{reviewCount} reviews</Text>
                                        </View>
                                    )}
                                </View>
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>
            </View>
        );
    };

    const renderPopularProducts = () => {
        if (displayedPopularProducts.length === 0) return null;
        return (
            <View style={styles.horizontalSection}>
                <View style={styles.horizontalSectionHeader}>
                    <View style={styles.sectionTitleContainer}>
                        <View style={styles.iconBadge}>
                            <Package size={16} color="#7C3AED" strokeWidth={2.5} />
                        </View>
                        <View>
                            <Text style={[styles.sectionTitle, { color: '#1E293B' }]}>Trending Products</Text>
                            <Text style={styles.sectionSubtitle}>Hot picks nearby</Text>
                        </View>
                    </View>
                </View>
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.horizontalScrollContent}
                    decelerationRate="fast"
                    snapToInterval={132}
                    snapToAlignment="start"
                >
                    {displayedPopularProducts.map((p, i) => {
                        // Normalize image logic
                        let rawImg = p.image || (p.images && p.images.length > 0 ? p.images[0] : null);
                        if (rawImg && typeof rawImg === 'object' && rawImg.url) {
                            rawImg = rawImg.url;
                        } else if (rawImg && typeof rawImg === 'object') {
                            rawImg = null;
                        }

                        // If image is already a full URL (signed URL from backend), use it directly
                        // Otherwise, resolve it using resolveImageUrl
                        let finalImgUrl: string | null = null;
                        if (rawImg && typeof rawImg === 'string') {
                            if (rawImg.startsWith('http') || rawImg.startsWith('file')) {
                                finalImgUrl = rawImg; // Already a full URL (signed)
                            } else {
                                finalImgUrl = resolveImageUrl(rawImg) || rawImg;
                            }
                        }

                        // Check if finalImgUrl is actually a valid URL (not a short emoji string)
                        const isValidImageUrl = finalImgUrl && (finalImgUrl.startsWith('http') || finalImgUrl.startsWith('file'));
                        const isEmojiOrText = finalImgUrl && !isValidImageUrl;

                        const displayName = [p.brand, p.name, p.variant].filter(Boolean).join(" ") || p.name;

                        return (
                            <TouchableOpacity
                                key={p._id || i}
                                style={styles.trendingProductCard}
                                onPress={() => handleSelectProduct({ ...p, id: p._id })}
                                activeOpacity={0.8}
                            >
                                <View style={styles.productImageWrapper}>
                                    <View style={styles.productImageBackground}>
                                        {isValidImageUrl ? (
                                            <Image
                                                source={{ uri: finalImgUrl! }}
                                                style={styles.trendingProductImage}
                                                resizeMode="contain"
                                            />
                                        ) : isEmojiOrText ? (
                                            <Text style={styles.productEmoji}>{finalImgUrl}</Text>
                                        ) : (
                                            <LinearGradient
                                                colors={["#E0F2FE", "#BAE6FD"]}
                                                start={{ x: 0, y: 0 }}
                                                end={{ x: 1, y: 1 }}
                                                style={styles.trendingProductPlaceholder}
                                            >
                                                <View style={styles.productIconWrapper}>
                                                    <Package size={24} color="#0EA5E9" strokeWidth={2} />
                                                </View>
                                            </LinearGradient>
                                        )}
                                    </View>
                                    {i < 3 && (
                                        <View style={styles.trendingBadge}>
                                            <LinearGradient
                                                colors={["#7C3AED", "#6D28D9"]}
                                                style={styles.trendingBadgeGradient}
                                            >
                                                <Text style={styles.trendingBadgeText}>#{i + 1}</Text>
                                            </LinearGradient>
                                        </View>
                                    )}
                                </View>
                                <View style={styles.productCardContent}>
                                    <Text style={styles.productCardTitle} numberOfLines={2}>{displayName}</Text>
                                    {p.category && (
                                        <View style={styles.productCategoryTag}>
                                            <Text style={styles.productCategoryTagText}>{p.category}</Text>
                                        </View>
                                    )}
                                </View>
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>
            </View >
        );
    };

    const hasResults = displayedProducts.length > 0 || displayedStations.length > 0;
    const isTyping = query.length > 0;

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor="#8B5CF6" />

            {/* Gradient Header */}
            <LinearGradient
                colors={["#8B5CF6", "#7C3AED", "#6D28D9"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.headerGradient}
            >
                <View style={styles.header}>
                    <TouchableOpacity
                        style={styles.backButton}
                        onPress={() => navigation.goBack()}
                        activeOpacity={0.7}
                    >
                        <View style={styles.backButtonCircle}>
                            <ArrowLeft size={20} color="#7C3AED" />
                        </View>
                    </TouchableOpacity>

                    <View style={styles.searchBarContainer}>
                        <Search size={20} color="#7C3AED" style={styles.searchIcon} />
                        <TextInput
                            ref={inputRef}
                            style={styles.searchInput}
                            placeholder="Search stores, products..."
                            placeholderTextColor="#94A3B8"
                            value={query}
                            onChangeText={setQuery}
                            returnKeyType="search"
                        />
                        <TouchableOpacity
                            style={styles.scanButton}
                            onPress={() => navigation.navigate("upc-scanner")}
                            activeOpacity={0.7}
                        >
                            <ScanBarcode size={22} color="#7C3AED" strokeWidth={2} />
                        </TouchableOpacity>
                        {query.length > 0 && (
                            <TouchableOpacity
                                style={styles.clearButton}
                                onPress={() => setQuery("")}
                                activeOpacity={0.7}
                            >
                                <View style={styles.clearButtonCircle}>
                                    <X size={16} color="#64748B" />
                                </View>
                            </TouchableOpacity>
                        )}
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
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    {/* Loading */}
                    {loading && (
                        <View style={styles.loadingContainer}>
                            <ActivityIndicator size="large" color="#7C3AED" />
                            <Text style={styles.loadingText}>Searching...</Text>
                        </View>
                    )}


                    {!loading && !isTyping && (
                        <>
                            {renderPopularStores()}
                            {renderPopularProducts()}
                            {renderHistory()}
                        </>
                    )}

                    {!loading && isTyping && (
                        <>
                            {renderProducts()}
                            {renderStations()}

                            {!hasResults && (
                                <View style={styles.emptyState}>
                                    <View style={styles.emptyIconContainer}>
                                        <View style={styles.emptyIconCircle}>
                                            <SearchX size={40} color="#7C3AED" strokeWidth={1.5} />
                                        </View>
                                    </View>
                                    <Text style={styles.emptyTitle}>No matches found</Text>
                                    <Text style={styles.emptyText}>
                                        We couldn't find any stores or products matching "{query}". Try different keywords or check your spelling.
                                    </Text>
                                </View>
                            )}
                        </>
                    )}
                </ScrollView>
            </Animated.View>
        </View>
    );
}
