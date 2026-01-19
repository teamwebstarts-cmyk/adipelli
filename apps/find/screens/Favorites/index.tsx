import React, { useEffect, useState } from "react";
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator, StatusBar } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { MapPin, Star, Clock, Navigation } from "lucide-react-native";
import * as Location from "expo-location";
import { styles } from "./styles";
import { favoriteService } from "../../services";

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
                            <Ionicons name="heart" size={20} color="#EF4444" />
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
            <StatusBar barStyle="light-content" />
            <LinearGradient
                colors={["#8B5CF6", "#7C3AED", "#6D28D9"]}
                style={styles.headerGradient}
            >
                <View style={styles.headerRow}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>My Favorites</Text>
                </View>
            </LinearGradient>

            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#7C3AED" />
                </View>
            ) : (
                <FlatList
                    data={favorites}
                    renderItem={renderItem}
                    keyExtractor={(item) => item._id}
                    contentContainerStyle={styles.contentContainer}
                    ListEmptyComponent={
                        <View style={styles.emptyState}>
                            <Ionicons name="heart-outline" size={64} color="#CBD5E1" />
                            <Text style={styles.emptyStateText}>No favorite stations yet.</Text>
                        </View>
                    }
                />
            )}
        </View>
    );
};

export default FavoritesScreen;
