import React, { useEffect, useState, useCallback } from "react";
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StatusBar,
    ScrollView,
    ActivityIndicator,
    Keyboard,
    FlatList,
    DeviceEventEmitter,
} from "react-native";
import { Feather, MaterialCommunityIcons, Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
// import debounce from "lodash.debounce"; // Use if available, else custom or timeout
import { styles } from "./styles";
import { Address, LocationSuggestion } from "../../../services/location";
import { locationService } from "../../../services";
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';

export default function LocationSelectScreen() {
    const navigation = useNavigation<any>();
    const [recentLocations, setRecentLocations] = useState<Address[]>([]);
    const [loading, setLoading] = useState(true);
    const [currentLocationText, setCurrentLocationText] = useState("Fetching...");

    // Search State
    const [searchQuery, setSearchQuery] = useState("");
    const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([]);
    const [isSearching, setIsSearching] = useState(false);

    useEffect(() => {
        loadData();
        getCurrentLocationName();
    }, []);

    const loadData = async () => {
        setLoading(true);
        try {
            const recent = await locationService.getRecentLocations();
            setRecentLocations(recent || []);
        } catch (err) {
            console.warn("Failed to load addresses", err);
        } finally {
            setLoading(false);
        }
    };

    const getCurrentLocationName = async () => {
        try {
            let { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                setCurrentLocationText("Permission denied");
                return;
            }

            // Try last known first for speed
            let location = await Location.getLastKnownPositionAsync({});
            if (!location) {
                location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
            }

            if (location) {
                const reverse = await Location.reverseGeocodeAsync({
                    latitude: location.coords.latitude,
                    longitude: location.coords.longitude
                });
                if (reverse && reverse.length > 0) {
                    const r = reverse[0];
                    const name = [r.street, r.district, r.city, r.region].filter(Boolean).join(", ");
                    setCurrentLocationText(name);
                } else {
                    setCurrentLocationText("Unknown Location");
                }
            } else {
                setCurrentLocationText("Location unavailable");
            }
        } catch (e) {
            setCurrentLocationText("Location unavailable");
        }
    }

    // Debounced Search
    useEffect(() => {
        const timer = setTimeout(async () => {
            if (searchQuery.trim().length > 2) {
                setIsSearching(true);
                try {
                    const results = await locationService.searchOnce(searchQuery);
                    setSuggestions(results);
                } catch (e) {
                    console.warn(e);
                } finally {
                    setIsSearching(false);
                }
            } else {
                setSuggestions([]);
            }
        }, 400); // 400ms debounce

        return () => clearTimeout(timer);
    }, [searchQuery]);

    const handleUseCurrentLocation = async () => {
        setLoading(true);
        try {
            let { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                setCurrentLocationText("Permission denied");
                setLoading(false);
                return;
            }

            // FAST Location Fetch: Try Last Known first
            let loc = await Location.getLastKnownPositionAsync({});
            if (!loc) {
                // Fallback to fresh fetch if no cached location, but use Balanced accuracy for speed
                loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
            }

            if (!loc) {
                throw new Error("Could not fetch location");
            }

            const reverse = await Location.reverseGeocodeAsync({
                latitude: loc.coords.latitude,
                longitude: loc.coords.longitude
            });

            let addressName = "Current Location";
            if (reverse && reverse.length > 0) {
                const r = reverse[0];
                addressName = [r.street, r.district, r.city, r.region].filter(Boolean).join(", ");
            }

            const newAddr: Address = {
                id: "curr",
                type: "Other",
                label: "Current Location",
                address: addressName,
                lat: loc.coords.latitude,
                lng: loc.coords.longitude
            };

            locationService.setCurrentLocation(newAddr);
            locationService.addRecentLocation(newAddr);

            // FORCE Update via Event Emitter
            DeviceEventEmitter.emit('location_updated');

            // FORCE NAVIGATION
            navigation.navigate('AppTabs', { screen: 'home' });

        } catch (e) {
            console.warn("Failed to get location", e);
            setCurrentLocationText("Failed to get location");
        } finally {
            setLoading(false);
        }
    };

    const handleAddAddress = () => {
        navigation.navigate("map-location", { mode: 'new' });
    };

    const handleSelectAddress = (addr: Address) => {
        // SELECT Logic: Update Global Service
        locationService.setCurrentLocation(addr);
        locationService.addRecentLocation(addr); // Add to recents as well

        // FORCE Update via Event Emitter
        DeviceEventEmitter.emit('location_updated');

        // FORCE NAVIGATION
        navigation.navigate('AppTabs', { screen: 'home' });
    };

    // handleRemoveAddress removed as Saved Addresses are gone

    const handleRemoveRecent = async (id: string) => {
        await locationService.removeRecentLocation(id);
        loadData();
    };

    const handleSelectSuggestion = async (item: LocationSuggestion) => {
        Keyboard.dismiss();
        // 1. Get Details (Lat/Lng)
        try {
            const details = await locationService.fetchPlaceDetailsOnce(item.placeId);
            if (details) {
                // 2. Create Address object and set it directly without opening map
                const newAddr: Address = {
                    id: Math.random().toString(36).substr(2, 9),
                    type: "Other",
                    label: item.description?.split(",")[0] || "Selected Location",
                    address: details.formattedAddress || item.description,
                    lat: details.lat,
                    lng: details.lng
                };

                // 3. Set as current location and add to recent locations
                locationService.setCurrentLocation(newAddr);
                locationService.addRecentLocation(newAddr);

                // 4. Emit location update event
                DeviceEventEmitter.emit('location_updated');

                // 5. Navigate back to home
                navigation.navigate('AppTabs', { screen: 'home' });
            }
        } catch (e) {
            console.warn("Failed to fetch details", e);
        }
    };

    // Render Suggestion Item
    const renderSuggestion = ({ item }: { item: LocationSuggestion }) => (
        <TouchableOpacity style={styles.actionItem} onPress={() => handleSelectSuggestion(item)}>
            <View style={styles.actionIconBox}>
                <MaterialCommunityIcons name="map-marker-outline" size={22} color="#64748B" />
            </View>
            <View style={styles.actionContent}>
                <Text style={styles.actionTitle} numberOfLines={1}>{item.description}</Text>
                <Text style={styles.actionSubtitle} numberOfLines={1}>Global Search</Text>
            </View>
            <Feather name="arrow-up-left" size={20} color="#CBD5E1" />
        </TouchableOpacity>
    );



    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor="#8B5CF6" />

            {/* Header */}
            <LinearGradient
                colors={["#8B5CF6", "#7C3AED", "#6D28D9"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.header}
            >
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Feather name="chevron-left" size={28} color="#FFFFFF" />
                </TouchableOpacity>
                <View style={styles.headerTitleContainer}>
                    <Text style={styles.headerTitle}>Select a location</Text>
                </View>
            </LinearGradient>

            {/* Search */}
            <View style={styles.searchContainer}>
                <View style={styles.searchBar}>
                    <Feather name="search" size={20} color="#7C3AED" />
                    <TextInput
                        placeholder="Search for area, street name..."
                        placeholderTextColor="#94A3B8"
                        style={styles.searchInput}
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                        autoFocus={false}
                    />
                    {searchQuery.length > 0 && (
                        <TouchableOpacity onPress={() => setSearchQuery("")}>
                            <Feather name="x" size={18} color="#94A3B8" />
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            {/* Content: Either Suggestions OR Default View */}
            {searchQuery.length > 0 ? (
                <View style={{ flex: 1, paddingHorizontal: 16 }}>
                    {isSearching && (
                        <ActivityIndicator size="small" color="#7C3AED" style={{ marginTop: 20 }} />
                    )}
                    <FlatList
                        data={suggestions}
                        keyExtractor={(item) => item.placeId}
                        renderItem={renderSuggestion}
                        keyboardShouldPersistTaps="always"
                    />
                </View>
            ) : (
                <ScrollView contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
                    {/* Actions */}
                    <View style={styles.actionGroup}>
                        <TouchableOpacity style={styles.actionItem} onPress={handleUseCurrentLocation} disabled={loading}>
                            <View style={styles.actionIconBox}>
                                {loading ? (
                                    <ActivityIndicator size="small" color="#7C3AED" />
                                ) : (
                                    <MaterialCommunityIcons name="crosshairs-gps" size={22} color="#7C3AED" />
                                )}
                            </View>
                            <View style={styles.actionContent}>
                                <Text style={[styles.actionTitle, styles.textGreen]}>Use current location</Text>
                                <Text style={styles.actionSubtitle}>{currentLocationText}</Text>
                            </View>
                            <Feather name="chevron-right" size={20} color="#CBD5E1" />
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.actionItem} onPress={handleAddAddress}>
                            <View style={styles.actionIconBox}>
                                <Feather name="map" size={22} color="#7C3AED" />
                            </View>
                            <View style={styles.actionContent}>
                                <Text style={[styles.actionTitle, styles.textGreen]}>Select Location on Map</Text>
                            </View>
                            <Feather name="chevron-right" size={20} color="#CBD5E1" />
                        </TouchableOpacity>
                    </View>



                    {/* Recent Locations */}
                    <View style={styles.sectionHeader}>
                        <View style={styles.sectionLine} />
                        <Text style={styles.sectionTitle}>RECENT LOCATIONS</Text>
                        <View style={styles.sectionLine} />
                    </View>

                    <View style={styles.addressList}>
                        {recentLocations.map((addr) => (
                            <View key={addr.id} style={styles.addressCard}>
                                <TouchableOpacity style={{ flex: 1, flexDirection: 'row' }} onPress={() => handleSelectAddress(addr)}>
                                    <View style={styles.recentIcon}>
                                        <Feather name="clock" size={20} color="#64748B" />
                                    </View>
                                    <View style={styles.recentContent}>
                                        <Text style={styles.recentTitle}>{addr.label || "Recent Location"}</Text>
                                        <Text style={styles.recentDistance}>
                                            {/* Distance calc/mock */}
                                        </Text>
                                        <Text style={styles.recentSub} numberOfLines={1}>{addr.address}</Text>
                                    </View>
                                </TouchableOpacity>

                                <TouchableOpacity style={{ padding: 10 }} onPress={() => handleRemoveRecent(addr.id)}>
                                    <Feather name="x" size={16} color="#94A3B8" />
                                </TouchableOpacity>
                            </View>
                        ))}
                    </View>

                </ScrollView>
            )}
        </View>
    );
}
