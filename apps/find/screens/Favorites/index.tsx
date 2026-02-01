import React, { useEffect, useState, useRef } from "react";
import { View, Text, FlatList, TouchableOpacity, Animated, Easing } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { MapPin, Star, Clock, Navigation, Heart } from "lucide-react-native";
import * as Location from "expo-location";
import { styles } from "./styles";
import { favoriteService } from "../../services";
import { Header } from "../../components/Header";

const FavoritesScreen: React.FC = () => {
    const navigation = useNavigation();
    const [favorites, setFavorites] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [location, setLocation] = useState<{ lat: number, lng: number } | null>(null);

    const loadFavorites = async () => {
        setLoading(true);
        try {
            // Get location if not already set (or refresh it)
            let currentLoc = location;
            if (!currentLoc) {
                try {
                    const { status } = await Location.getForegroundPermissionsAsync();
                    if (status === 'granted') {
                        const loc = await Location.getLastKnownPositionAsync({});
                        // or getCurrentPositionAsync which is slower
                        if (loc) {
                            currentLoc = { lat: loc.coords.latitude, lng: loc.coords.longitude };
                            setLocation(currentLoc);
                        }
                    }
                } catch (e) { console.warn("Location permission/fetch failed", e); }
            }

            const data = await favoriteService.list(currentLoc?.lat, currentLoc?.lng);
            setFavorites(data || []);
        } catch (error) {
            console.error("Failed to load favorites", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const unsubscribe = navigation.addListener('focus', () => {
            loadFavorites();
        });
        return unsubscribe;
    }, [navigation]); // Removing 'location' dependency to avoid loops, explicit load in focus listener handles it sufficient for now.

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
                    {/* Left Icon Box */}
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
                    </View>
                </View>

                {/* Bottom Metrics Section */}
                <View style={styles.metricsContainer}>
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

                    <View style={styles.vertLine} />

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
                </View>
            </View>
        );
    };

    const renderItem = ({ item }: { item: any }) => {
        const station = item.station;
        if (!station) return null;

        return (
            <TouchableOpacity
                style={styles.stationCard}
                activeOpacity={0.95}
                onPress={() => (navigation as any).navigate("station-profile", { stationId: station._id })}
            >
                <View style={styles.cardHeader}>
                    <View style={styles.iconBox}>
                        <MapPin size={24} color="#7C3AED" />
                    </View>

                    <View style={styles.cardInfo}>
                        <Text style={styles.cardTitle}>{station.name}</Text>
                        <View style={styles.openBadge}>
                            <View style={styles.openDot} />
                            <Text style={styles.openText}>Open Now</Text>
                            {/* Assuming Open Now as status logic is complex to duplicate without more data */}
                        </View>
                    </View>

                    <View style={styles.cardActions}>
                        <TouchableOpacity style={styles.likeButton} onPress={() => handleUnlike(station._id)}>
                            <Heart size={20} color="#EF4444" fill="#EF4444" />
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.actionBtnNav}>
                            <Navigation size={18} color="#FFFFFF" fill="#FFFFFF" />
                        </TouchableOpacity>
                    </View>
                </View>

                <View style={styles.metricsContainer}>
                    <View style={styles.metricCol}>
                        <View style={styles.metricIconBoxRating}>
                            <Star size={14} color="#F59E0B" fill="#F59E0B" />
                        </View>
                        <View>
                            <Text style={styles.metricValue}>{typeof station.rating === 'number' ? station.rating.toFixed(1) : (station.rating?.avg?.toFixed(1) || "New")}</Text>
                            <Text style={styles.metricLabel}>{station.rating?.count || station.reviews || 0} reviews</Text>
                        </View>
                    </View>

                    <View style={styles.vertLine} />

                    <View style={styles.metricCol}>
                        <View style={styles.metricIconBoxDistance}>
                            <MapPin size={14} color="#7C3AED" />
                        </View>
                        <View>
                            <Text style={styles.metricValue}>{station._distanceText || station.distanceText || "-"}</Text>
                            <Text style={styles.metricLabel}>Distance</Text>
                        </View>
                    </View>
                    <View style={styles.vertLine} />

                    <View style={styles.metricCol}>
                        <View style={styles.metricIconBoxDuration}>
                            <Clock size={14} color="#06B6D4" />
                        </View>
                        <View>
                            <Text style={styles.metricValue}>{station._durationText || station.durationText || "-"}</Text>
                            <Text style={styles.metricLabel}>ETA</Text>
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
                            <Heart size={64} color="#CBD5E1" />
                            <Text style={styles.emptyStateText}>No favorite stations yet.</Text>
                        </View>
                    }
                />
            )}
        </View>
    );
};

export default FavoritesScreen;
