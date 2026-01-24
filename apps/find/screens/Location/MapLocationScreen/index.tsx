import React, { useState, useEffect, useRef } from "react";
import { View, Text, TouchableOpacity, StatusBar, TextInput, Animated, Platform, DeviceEventEmitter } from "react-native";
import MapView, { Marker, PROVIDER_DEFAULT, PROVIDER_GOOGLE } from "react-native-maps";
import { Feather, MaterialCommunityIcons, FontAwesome5 } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import * as Location from 'expo-location';
import { styles } from "./styles";
import { locationService, storeService } from "../../../services";
import { StationSuggestion } from "../../../services/search";

const DEFAULT_DELTA = 0.005;

// Custom Map Style to hide POIs and show only Roads + Admin Labels
const STORE_MAP_STYLE = [
    {
        "featureType": "poi",
        "elementType": "all",
        "stylers": [
            { "visibility": "off" }
        ]
    },
    {
        "featureType": "transit",
        "elementType": "labels.icon",
        "stylers": [
            { "visibility": "off" }
        ]
    },
    {
        "featureType": "road",
        "elementType": "geometry",
        "stylers": [
            { "visibility": "on" } // Ensure roads are visible
        ]
    },
    {
        "featureType": "administrative",
        "elementType": "labels",
        "stylers": [
            { "visibility": "on" } // Ensure City/Area names are visible
        ]
    }
];

export default function MapLocationScreen() {
    const navigation = useNavigation<any>();
    const route = useRoute<any>();
    const mapRef = useRef<MapView>(null);

    const [region, setRegion] = useState({
        latitude: 22.7196, // Default Indore/Ujjain area
        longitude: 75.8577,
        latitudeDelta: DEFAULT_DELTA,
        longitudeDelta: DEFAULT_DELTA,
    });

    const [addressTitle, setAddressTitle] = useState("Fetching location...");
    const [addressDetails, setAddressDetails] = useState("");
    const [isMoving, setIsMoving] = useState(false);

    // VIEW STORES MODE
    const [viewMode, setViewMode] = useState<'picker' | 'stores'>('picker');
    const [stores, setStores] = useState<StationSuggestion[]>([]);
    const [showStoreLabels, setShowStoreLabels] = useState(false); // New state for zoom level

    useEffect(() => {
        initializeMapRegion();
    }, [route.params]);

    const initializeMapRegion = async () => {
        // 0. Determine Mode safely
        const params = route.params || {};
        const mode = params.mode; // 'new' | 'view' | undefined

        // If mode is explicit 'view' (from "View on Map" button)
        if (mode === 'view') {
            setViewMode('stores');
            loadStoresOnMap();
            return;
        }

        setViewMode('picker');

        // 1. If params exist (Direct navigation with intent), trust them 100%
        if (route.params?.latitude && route.params?.longitude) {
            setRegion({
                latitude: route.params.latitude,
                longitude: route.params.longitude,
                latitudeDelta: DEFAULT_DELTA,
                longitudeDelta: DEFAULT_DELTA,
            });
            // Also set address text if provided
            if (route.params?.name) {
                setAddressTitle(route.params.name);
            }
            return;
        }

        // 2. Explicit "Use Current" flag
        if (route.params?.useCurrent) {
            await goToCurrentLocation();
            return;
        }

        // 3. Auto-Initiate: Try GPS -> Recent -> Default
        try {
            // Try GPS first
            let { status } = await Location.getForegroundPermissionsAsync();
            if (status === 'granted') {
                // Fast check
                let loc = await Location.getLastKnownPositionAsync({});
                if (loc) {
                    animateToCoords(loc.coords.latitude, loc.coords.longitude);
                    return;
                }
            }

            // If GPS unavailable or no permission, try Recent Locations
            const recents = await locationService.getRecentLocations();
            if (recents && recents.length > 0) {
                const last = recents[0];
                animateToCoords(last.lat, last.lng);
                setAddressTitle(last.label || "Recent Location");
                setAddressDetails(last.address || "");
            } else {
                // Fallback to current location request if no recents
                goToCurrentLocation();
            }
        } catch (e) {
            console.warn("Map Init Error", e);
        }
    };

    const loadStoresOnMap = async () => {
        try {
            // Get current APP SELECTED location to center map
            // This is the key requirement: Use "App Selected Location" 
            const current = locationService.getCurrentLocation();
            let lat = 22.7196, lng = 75.8577; // Default (Indore)

            if (current) {
                lat = current.lat;
                lng = current.lng;
            } else {
                // Only if NO app location is set, fallback to GPS or Default
                const loc = await Location.getLastKnownPositionAsync({});
                if (loc) {
                    lat = loc.coords.latitude;
                    lng = loc.coords.longitude;
                }
            }

            // Center map
            animateToCoords(lat, lng);

            // Fetch ALL Stores (No radius limit)
            // We use .find() to get the list without geo-restriction
            console.log("Fetching all stores...");
            const allStores = await storeService.find({ limit: 1000 });
            console.log("Raw stores count:", allStores?.length);
            if (allStores?.length > 0) {
                console.log("Sample store data:", JSON.stringify(allStores[0], null, 2));
            }

            if (!allStores || !Array.isArray(allStores)) {
                console.warn("No stores found or invalid response");
                setStores([]);
                return;
            }

            const mapped: StationSuggestion[] = allStores
                .filter(s => {
                    const loc = s.location as any;
                    // Check for nested geo object (from logs)
                    if (loc && loc.geo && Array.isArray(loc.geo.coordinates) && loc.geo.coordinates.length === 2) return true;
                    // Check for standard coordinates
                    if (loc && Array.isArray(loc.coordinates) && loc.coordinates.length === 2) return true;
                    return false;
                })
                .map(s => {
                    const loc = s.location as any;
                    let finalLoc = { latitude: 0, longitude: 0 };

                    if (loc.geo && Array.isArray(loc.geo.coordinates)) {
                        // GeoJSON in MongoDB is [lng, lat]
                        finalLoc = { latitude: loc.geo.coordinates[1], longitude: loc.geo.coordinates[0] };
                    } else if (Array.isArray(loc.coordinates)) {
                        finalLoc = { latitude: loc.coordinates[1], longitude: loc.coordinates[0] };
                    }

                    return {
                        id: s._id,
                        name: s.name,
                        location: finalLoc,
                        distance: "View details",
                        time: "",
                        rating: 4.5,
                        reviews: 0,
                        openNow: true,
                        address: (s as any).address || (loc.address)
                    };
                });
            setStores(mapped);

            // Focus on App Selected Location with 10km Zoom
            const ZOOM_10KM = 0.1;
            const region = {
                latitude: lat,
                longitude: lng,
                latitudeDelta: ZOOM_10KM,
                longitudeDelta: ZOOM_10KM,
            };
            setRegion(region);
            mapRef.current?.animateToRegion(region, 1000);

            // Manually trigger label visibility for the initial zoom
            setShowStoreLabels(true);

        } catch (e) {
            console.warn("Failed to load stores on map", e);
        }
    };

    const animateToCoords = (lat: number, lng: number) => {
        const newReg = {
            latitude: lat,
            longitude: lng,
            latitudeDelta: DEFAULT_DELTA,
            longitudeDelta: DEFAULT_DELTA,
        };
        setRegion(newReg);
        mapRef.current?.animateToRegion(newReg, 1000);
    };

    const goToCurrentLocation = async () => {
        try {
            let { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') return;

            let location = await Location.getCurrentPositionAsync({});
            animateToCoords(location.coords.latitude, location.coords.longitude);
        } catch (e) { console.warn(e); }
    };

    const onRegionChange = () => {
        if (viewMode === 'picker') setIsMoving(true);
    };

    const onRegionChangeComplete = async (newRegion: any) => {
        if (viewMode === 'stores') {
            // Logic for 10km zoom
            const isZoomedIn = newRegion.latitudeDelta < 0.1;
            setShowStoreLabels(isZoomedIn);
            return;
        }

        setIsMoving(false);
        setRegion(newRegion);
        // Reverse Geocode center
        try {
            const reverse = await Location.reverseGeocodeAsync({
                latitude: newRegion.latitude,
                longitude: newRegion.longitude
            });
            if (reverse && reverse.length > 0) {
                const r = reverse[0];
                // Use CONSISTENT format with Dashboard/SelectScreen
                const title = r.street || r.name || "Selected Location";
                const parts = [r.street, r.district, r.city, r.region].filter(Boolean);
                const distinct = [...new Set(parts)];

                setAddressTitle(title);
                setAddressDetails(distinct.join(", "));
            }
        } catch (e) {
            setAddressTitle("Location Selected");
            setAddressDetails(`${newRegion.latitude.toFixed(4)}, ${newRegion.longitude.toFixed(4)}`);
        }
    };

    const handleConfirm = async () => {
        const newAddr = {
            id: Math.random().toString(36).substr(2, 9), // Generate temporary ID for session
            type: "Other" as any,
            address: addressDetails,
            lat: region.latitude,
            lng: region.longitude,
            label: addressTitle
        };

        // Standardize: Map selection works like "Current Location"
        // 1. Set as Global Current
        locationService.setCurrentLocation(newAddr);
        // 2. Add to Recent History
        await locationService.addRecentLocation(newAddr);
        // 3. DO NOT auto-save to "Saved Addresses" (Home/Work) to keep that list clean

        // FORCE Update via Event Emitter as backup
        DeviceEventEmitter.emit('location_updated');

        // FORCE NAVIGATION: Go explicitly to Dashboard
        navigation.navigate('AppTabs', { screen: 'home' });
    };

    return (
        <View style={styles.container}>
            <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />

            {/* Map */}
            <MapView
                ref={mapRef}
                style={styles.map}
                initialRegion={region}
                onRegionChange={onRegionChange}
                onRegionChangeComplete={onRegionChangeComplete}
                showsUserLocation
                showsMyLocationButton={false}
                // Use Google Maps on Android if configured, else default (Apple on iOS / Google on Android if key text replaced)
                provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : PROVIDER_DEFAULT}
                customMapStyle={undefined} // SAFE MODE: Custom style disabled
            >
                {/* Store Markers (Only in 'stores' mode) */}
                {viewMode === 'stores' && stores.map(store => (
                    <Marker
                        key={store.id}
                        coordinate={store.location}
                        zIndex={100}
                        tracksViewChanges={true}
                        anchor={{ x: 0.5, y: 1 }}
                        onPress={() => {
                            navigation.navigate("station-profile", { stationId: store.id });
                        }}
                    >
                        {/* Explicit Size to prevent 0 rendering */}
                        <View style={{ alignItems: 'center', minWidth: 120, minHeight: 60, justifyContent: 'flex-end' }}>
                            {/* Label with Opacity Toggle for Stability */}
                            <View style={[styles.storeLabelContainer, { opacity: showStoreLabels ? 1 : 0 }]}>
                                <Text style={styles.storeLabel}>{store.name}</Text>
                            </View>

                            <View style={styles.storeMarker}>
                                <FontAwesome5 name="store" size={14} color="white" />
                            </View>
                        </View>
                    </Marker>
                ))}
            </MapView>

            {/* DEBUG OVERLAY */}
            {viewMode === 'stores' && (
                <View style={{ position: 'absolute', top: 120, right: 10, backgroundColor: 'black', padding: 8, borderRadius: 5, zIndex: 999 }}>
                    <Text style={{ color: 'lime', fontWeight: 'bold' }}>DEBUG MODE</Text>
                    <Text style={{ color: 'white' }}>Stores: {stores.length}</Text>
                    <Text style={{ color: 'white' }}>Zoomed: {showStoreLabels ? 'YES' : 'NO'}</Text>
                </View>
            )}

            {/* Top Search Overlay (Only Picker Mode) */}
            {viewMode === 'picker' && (
                <View style={styles.topOverlay}>
                    <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
                        <Feather name="arrow-left" size={24} color="#1E293B" />
                    </TouchableOpacity>
                    <View style={styles.searchBox}>
                        <TextInput
                            placeholder="Search for area, street name..."
                            placeholderTextColor="#94A3B8"
                            style={styles.searchInput}
                            returnKeyType="search"
                            onSubmitEditing={async (e) => {
                                const query = e.nativeEvent.text;
                                if (!query || query.length < 3) return;
                                try {
                                    const geocoded = await Location.geocodeAsync(query);
                                    if (geocoded && geocoded.length > 0) {
                                        const { latitude, longitude } = geocoded[0];
                                        const newRegion = {
                                            latitude,
                                            longitude,
                                            latitudeDelta: DEFAULT_DELTA,
                                            longitudeDelta: DEFAULT_DELTA,
                                        };
                                        mapRef.current?.animateToRegion(newRegion, 1000);
                                        setRegion(newRegion);
                                    }
                                } catch (err) {
                                    console.warn("Search failed", err);
                                }
                            }}
                        />
                        <Feather name="search" size={20} color="#7C3AED" />
                    </View>
                </View>
            )}

            {/* Store Mode Controls: Simple Back + My Location */}
            {viewMode === 'stores' && (
                <>
                    {/* Simple Back Button */}
                    <TouchableOpacity
                        style={styles.simpleBackBtn}
                        onPress={() => navigation.goBack()}
                    >
                        <Feather name="arrow-left" size={24} color="#1E293B" />
                    </TouchableOpacity>

                    {/* Floating Current Location Button */}
                    <TouchableOpacity
                        style={styles.floatingLocBtn}
                        onPress={goToCurrentLocation}
                    >
                        <MaterialCommunityIcons name="crosshairs-gps" size={24} color="white" />
                    </TouchableOpacity>
                </>
            )}


            {/* Center Marker (Fixed) - Only for Picker Mode */}
            {viewMode === 'picker' && (
                <View style={[styles.centerMarker, { transform: [{ translateY: isMoving ? -10 : 0 }] }]}>
                    {/* REMOVED: Moving Tooltip */}
                    <FontAwesome5 name="map-marker-alt" size={38} color="#7C3AED" />
                    {/* Shadow/Base */}
                    <View style={{ width: 10, height: 4, backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: 2, marginTop: 2 }} />
                </View>
            )}


            {/* Bottom Sheet - Only for Picker Mode */}
            {viewMode === 'picker' && (
                <View style={styles.bottomSheet}>
                    {/* Current Location Fab */}
                    <TouchableOpacity style={styles.currentLocBtn} onPress={goToCurrentLocation}>
                        <MaterialCommunityIcons name="crosshairs-gps" size={20} color="#7C3AED" />
                        <Text style={styles.currentLocText}>Use current location</Text>
                    </TouchableOpacity>

                    <Text style={{ fontSize: 11, fontWeight: '700', color: '#64748B', letterSpacing: 0.5, marginBottom: 8 }}>
                        DELIVERING YOUR ORDER TO
                    </Text>

                    <View style={styles.sheetHeader}>
                        <View style={styles.locationInfo}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                <FontAwesome5 name="map-marker-alt" size={18} color="#7C3AED" />
                                <Text style={styles.locationTitle} numberOfLines={1}>{addressTitle}</Text>
                            </View>
                            <Text style={styles.locationSub} numberOfLines={2}>{addressDetails}</Text>
                        </View>
                        {/* REMOVED: Change Button */}
                    </View>

                    <TouchableOpacity style={styles.confirmButton} onPress={handleConfirm}>
                        <Text style={styles.confirmText}>Select this Location</Text>
                    </TouchableOpacity>
                </View>
            )}
        </View>
    );
}
