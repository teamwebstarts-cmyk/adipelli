import React, { useEffect, useState, useRef } from "react";
import { View, Text, FlatList, TouchableOpacity, Animated, Easing, Image, Alert, DeviceEventEmitter } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { MapPin, Star, Clock, Navigation, Heart } from "lucide-react-native";
import * as Location from "expo-location";
import { styles } from "./styles";
import { favoriteService, locationService } from "../../services";
import { Header } from "../../components/Header";
import { resolveImageUrl } from "../../services/utils";
import { formatDuration } from "../../utils/formatters";

const FavoritesScreen: React.FC = () => {
    const navigation = useNavigation();
    const [favorites, setFavorites] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [location, setLocation] = useState<{ lat: number, lng: number } | null>(null);

    // Get location from locationService (same as Dashboard)
    useEffect(() => {
        const updateLocation = () => {
            const current = locationService.getCurrentLocation();
            if (current) {
                setLocation({
                    lat: current.lat,
                    lng: current.lng
                });
            } else {
                // Fallback to GPS if no selected location
                (async () => {
                    try {
                        const { status } = await Location.getForegroundPermissionsAsync();
                        if (status === 'granted') {
                            const loc = await Location.getLastKnownPositionAsync({}) || await Location.getCurrentPositionAsync({});
                            if (loc) {
                                setLocation({
                                    lat: loc.coords.latitude,
                                    lng: loc.coords.longitude
                                });
                            }
                        }
                    } catch (e) {
                        console.warn("Location permission/fetch failed", e);
                    }
                })();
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

    const loadFavorites = async () => {
        setLoading(true);
        try {
            // Use location from state (which comes from locationService)
            const data = await favoriteService.list(location?.lat, location?.lng);
            setFavorites(data || []);
        } catch (error) {
            console.error("Failed to load favorites", error);
        } finally {
            setLoading(false);
        }
    };

    // Load favorites when location changes
    useEffect(() => {
        if (location) {
            loadFavorites();
        }
    }, [location]);

    // Also reload on focus
    useEffect(() => {
        const unsubscribe = navigation.addListener('focus', () => {
            if (location) {
                loadFavorites();
            }
        });
        return unsubscribe;
    }, [navigation, location]);

    const handleUnlike = async (stationId: string) => {
        try {
            // Optimistic update
            setFavorites(prev => prev.filter(f => f.station?._id !== stationId));
            await favoriteService.toggle(stationId);
        } catch (error) {
            console.error("Failed to unlike", error);
            loadFavorites(); // Revert on error
        }
    };

    // Professional Skeleton Loader Component - Matches exact StationCard layout
    const SkeletonCard = () => {
        const shimmerAnim = useRef(new Animated.Value(0)).current;

        useEffect(() => {
            Animated.loop(
                Animated.timing(shimmerAnim, {
                    toValue: 1,
                    duration: 1500,
                    easing: Easing.linear,
                    useNativeDriver: true,
                })
            ).start();
        }, []);

        // Smooth shimmer effect with gradient-like animation
        const shimmerTranslateX = shimmerAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [-200, 200],
        });

        const shimmerOpacity = shimmerAnim.interpolate({
            inputRange: [0, 0.3, 0.5, 0.7, 1],
            outputRange: [0.3, 0.6, 0.9, 0.6, 0.3],
        });

        return (
            <View style={styles.stationCard}>
                {/* Top Section: Icon | Info | Actions */}
                <View style={styles.cardHeader}>
                    {/* Left Icon Box with Container */}
                    <View style={styles.iconBoxContainer}>
                        <View style={[styles.iconBox, styles.skeletonBox]}>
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
                    
                    {/* Middle Info */}
                    <View style={styles.cardInfo}>
                        {/* Title Row */}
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
                        
                        {/* Badge Row */}
                        <View style={styles.skeletonLineContainer}>
                            <View style={[styles.skeletonBadge, styles.skeletonOpenBadge]} />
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

                    {/* Right Actions */}
                    <View style={styles.cardActions}>
                        <View style={[styles.actionBtnNav, styles.skeletonButton]}>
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
                        <View style={[styles.likeButton, styles.skeletonButton]}>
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

                {/* Bottom Metrics Section */}
                <View style={styles.metricsContainer}>
                    {/* Distance Column */}
                    <View style={styles.metricCol}>
                        <View style={[styles.metricIconBoxDistance, styles.skeletonMetricIcon]}>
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
                        <View>
                            <View style={styles.skeletonLineContainer}>
                                <View style={[styles.skeletonLine, styles.skeletonMetricValue]} />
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
                            <View style={styles.skeletonLineContainer}>
                                <View style={[styles.skeletonLine, styles.skeletonMetricLabel]} />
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

                    <View style={styles.vertLine} />

                    {/* Duration Column */}
                    <View style={styles.metricCol}>
                        <View style={[styles.metricIconBoxDuration, styles.skeletonMetricIcon]}>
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
                        <View>
                            <View style={styles.skeletonLineContainer}>
                                <View style={[styles.skeletonLine, styles.skeletonMetricValue]} />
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
                            <View style={styles.skeletonLineContainer}>
                                <View style={[styles.skeletonLine, styles.skeletonMetricLabel]} />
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

                    <View style={styles.vertLine} />

                    {/* Rating Column */}
                    <View style={styles.metricCol}>
                        <View style={[styles.metricIconBoxRating, styles.skeletonMetricIcon]}>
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
                        <View>
                            <View style={styles.skeletonLineContainer}>
                                <View style={[styles.skeletonLine, styles.skeletonMetricValue]} />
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
                            <View style={styles.skeletonLineContainer}>
                                <View style={[styles.skeletonLine, styles.skeletonMetricLabel]} />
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
                </View>
            </View>
        );
    };

    const renderItem = ({ item }: { item: any }) => {
        const station = item.station;
        if (!station) return null;

        // Map data to match Dashboard format exactly (same as Dashboard line 310-311)
        const distance = station._distanceText || station.distanceText || station.distance || "-";
        const time = station._durationText ? formatDuration(station._durationText) : (station.durationText ? formatDuration(station.durationText) : (station.time ? formatDuration(station.time) : "-"));
        
        // Rating handling - match Dashboard format
        let ratingDisplay: string | number = "New";
        let reviewsCount = 0;
        if (typeof station.rating === 'number') {
            ratingDisplay = station.rating;
            reviewsCount = station.reviews || station.rating?.count || 0;
        } else if (station.rating?.avg) {
            ratingDisplay = station.rating.avg;
            reviewsCount = station.rating.count || 0;
        } else if (station.rating) {
            ratingDisplay = station.rating;
            reviewsCount = station.reviews || 0;
        }

        // Determine if store is open - check status field
        const isOpen = station.status === 'active' || station.status === 'open' || true; // Default to open if status not available

        // Get station image
        const stationImage = station.photos && station.photos.length > 0 
            ? station.photos[0] 
            : station.imageUrl || station.image || null;

        // Categories handling - limit to 2 with +X more
        const maxCategories = 2;
        const categoriesToShow = station.categories && Array.isArray(station.categories) && station.categories.length > 0 
            ? station.categories.slice(0, maxCategories)
            : station.category 
                ? [station.category] 
                : [];
        const remainingCount = station.categories && Array.isArray(station.categories) && station.categories.length > maxCategories
            ? station.categories.length - maxCategories
            : 0;

        return (
            <TouchableOpacity
                style={styles.stationCard}
                activeOpacity={0.95}
                onPress={() => (navigation as any).navigate("station-profile", { stationId: station._id })}
            >
                {/* Top Section: Icon | Info | Actions */}
                <View style={styles.cardHeader}>
                    {/* Left Icon Box with Status Dot Overlay */}
                    <View style={styles.iconBoxContainer}>
                        <View style={[styles.iconBox, stationImage && { padding: 0, overflow: 'hidden' }]}>
                            {(() => {
                                const imageUrl = stationImage ? resolveImageUrl(stationImage) : null;
                                const isValidImageUrl = imageUrl && (imageUrl.startsWith('http') || imageUrl.startsWith('file'));
                                return isValidImageUrl ? (
                                    <Image
                                        source={{ uri: imageUrl }}
                                        style={{ width: '100%', height: '100%', resizeMode: 'cover' }}
                                    />
                                ) : (
                                    <MapPin size={28} color="#7C3AED" strokeWidth={2.5} />
                                );
                            })()}
                        </View>
                        {/* Status Dot - Green for Open, Red for Closed - Overlay on Icon */}
                        <View style={[
                            styles.statusDotOverlay,
                            { backgroundColor: isOpen ? "#10B981" : "#EF4444" }
                        ]} />
                    </View>

                    {/* Middle Info */}
                    <View style={styles.cardInfo}>
                        <View style={styles.cardTitleRow}>
                            <Text style={styles.cardTitle} numberOfLines={1}>{station.name}</Text>
                        </View>

                        <View style={styles.badgeRow}>
                            {categoriesToShow.map((cat: string, index: number) => (
                                <View key={index} style={styles.categoryBadge}>
                                    <Text style={styles.categoryText} numberOfLines={1}>
                                        {cat}
                                    </Text>
                                </View>
                            ))}
                            {remainingCount > 0 && (
                                <View style={styles.categoryBadgeMore}>
                                    <Text style={styles.categoryTextMore}>
                                        +{remainingCount}
                                    </Text>
                                </View>
                            )}
                        </View>
                    </View>

                    {/* Right Actions */}
                    <View style={styles.cardActions}>
                        <TouchableOpacity
                            style={styles.actionBtnNav}
                            onPress={async (e) => {
                                e.stopPropagation();
                                if (station.location?.geo?.coordinates) {
                                    const [lng, lat] = station.location.geo.coordinates;
                                    // Get current user location for origin
                                    const userLoc = locationService.getCurrentLocation();

                                    if (userLoc) {
                                        (navigation as any).navigate("navigation-screen", {
                                            origin: { lat: userLoc.lat, lng: userLoc.lng, isCurrentLocation: true },
                                            destination: { lat: lat, lng: lng, name: station.name }
                                        });
                                    } else {
                                        // Fallback: try to get current location from GPS
                                        try {
                                            const { status } = await Location.requestForegroundPermissionsAsync();
                                            if (status === 'granted') {
                                                const location = await Location.getCurrentPositionAsync({});
                                                (navigation as any).navigate("navigation-screen", {
                                                    origin: { lat: location.coords.latitude, lng: location.coords.longitude, isCurrentLocation: true },
                                                    destination: { lat: lat, lng: lng, name: station.name }
                                                });
                                            } else {
                                                Alert.alert("Location Permission", "Please enable location permissions to get directions");
                                            }
                                        } catch (error) {
                                            console.error("Failed to get current location:", error);
                                            Alert.alert("Error", "Unable to get your current location");
                                        }
                                    }
                                }
                            }}
                        >
                            <Navigation size={20} color="#FFFFFF" fill="#FFFFFF" />
                        </TouchableOpacity>
                        <TouchableOpacity 
                            style={styles.likeButton} 
                            onPress={(e) => {
                                e.stopPropagation();
                                handleUnlike(station._id);
                            }}
                        >
                            <Heart size={20} color="#EF4444" fill="#EF4444" />
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Bottom Metrics Section */}
                <View style={styles.metricsContainer}>
                    {/* Distance Column */}
                    <View style={styles.metricCol}>
                        <View style={styles.metricIconBoxDistance}>
                            <MapPin size={16} color="#7C3AED" />
                        </View>
                        <View>
                            <Text style={styles.metricValue}>{distance}</Text>
                            <Text style={styles.metricLabel}>Distance</Text>
                        </View>
                    </View>

                    <View style={styles.vertLine} />

                    {/* Duration Column */}
                    <View style={styles.metricCol}>
                        <View style={styles.metricIconBoxDuration}>
                            <Clock size={16} color="#06B6D4" />
                        </View>
                        <View>
                            <Text style={styles.metricValue}>{time}</Text>
                            <Text style={styles.metricLabel}>Duration</Text>
                        </View>
                    </View>

                    <View style={styles.vertLine} />

                    {/* Rating Column */}
                    <View style={styles.metricCol}>
                        <View style={styles.metricIconBoxRating}>
                            <Star size={16} color="#F59E0B" fill="#F59E0B" />
                        </View>
                        <View>
                            <Text style={styles.metricValue}>
                                {typeof ratingDisplay === 'number' ? ratingDisplay.toFixed(1) : ratingDisplay}
                            </Text>
                            <Text style={styles.metricLabel}>
                                {reviewsCount} reviews
                            </Text>
                        </View>
                    </View>
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <View style={styles.container}>
            <Header title="My Favorites" icon={Heart} />

            {loading ? (
                <FlatList
                    data={[1, 2, 3]}
                    renderItem={() => <SkeletonCard />}
                    keyExtractor={(item) => item.toString()}
                    contentContainerStyle={styles.contentContainer}
                />
            ) : (
                <FlatList
                    data={favorites}
                    renderItem={renderItem}
                    keyExtractor={(item) => item._id}
                    contentContainerStyle={styles.contentContainer}
                    ListEmptyComponent={
                        <View style={styles.emptyState}>
                            <LinearGradient
                                colors={['#FEE2E2', '#FECACA', '#FCA5A5']}
                                style={styles.emptyIconBg}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                            >
                                <View style={styles.emptyIconGlow} />
                                <Heart size={56} color="#EF4444" strokeWidth={2} />
                            </LinearGradient>
                            <Text style={styles.emptyStateText}>No Favorites Yet</Text>
                            <Text style={styles.emptyStateSubtext}>
                                Start exploring stores and tap the heart icon to save your favorites!
                            </Text>
                        </View>
                    }
                />
            )}
        </View>
    );
};

export default FavoritesScreen;
