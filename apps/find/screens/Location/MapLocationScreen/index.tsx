import React, { useState, useEffect, useRef, memo, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Dimensions,
    Platform,
    ActivityIndicator,
    Animated,
    Modal,
    ScrollView,
    Pressable,
    Linking,
    Alert,
    StatusBar
} from 'react-native';
import * as Location from 'expo-location';
import MapView, { Marker, PROVIDER_GOOGLE, Region, MapPressEvent } from 'react-native-maps';
import {
    Ionicons,
    MaterialCommunityIcons,
    Feather
} from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoute, useNavigation } from '@react-navigation/native';
import { storeService, locationService, session } from '../../../services';
import { filterStationsForUser } from '../../../services/ageRestriction';
import { formatDuration } from '../../../utils/formatters';
import { LinearGradient } from 'expo-linear-gradient';
import { Header } from '../../../components/Header';
import { MapPin } from 'lucide-react-native';
import { DeviceEventEmitter } from 'react-native';

const { width, height } = Dimensions.get('window');

// Types
interface StoreData {
    id: string;
    name: string;
    latitude: number;
    longitude: number;
    address?: string;
    distance?: string;
    time?: string;
    rating?: { avg?: number; count?: number };
    category?: string;
}

interface MapLocationScreenProps {
    navigation?: any; // Replace with proper navigation type if available
}

// Helper to format address
const formatAddress = (address?: string) => {
    if (!address) return '';
    // Heuristic: "Landmark, Street, Area, City"
    // We want "Street, Area, City"
    const parts = address.split(',').map(p => p.trim());
    if (parts.length > 2) {
        // Assume first part might be landmark/building name if specific
        // But tough to know for sure. Let's try to show the last 2-3 parts or middle parts?
        // Better: Just show the first 2 parts if it's short, or handle "Street, Area".
        // If user says "Dont show landmark", typically landmark is at the start.
        // Let's try skipping the first part if it's "Ke Pass" or similar, but generic is hard.
        // Option 3: Just show the whole thing but let user see it.
        // User requested: "only show street and area name"

        // Let's try to map the raw string.
        // Example: "Trilok Nagar, Dewas, Madhya Pradesh" -> "Trilok Nagar, Dewas"
        return parts.slice(0, 2).join(', ');
    }
    return address;
};

const mapStyle = [
    {
        "featureType": "poi",
        "stylers": [
            { "visibility": "off" }
        ]
    },
    {
        "featureType": "transit",
        "stylers": [
            { "visibility": "off" }
        ]
    }
];

/**
 * ENHANCED CUSTOM STORE MARKER WITH ANIMATIONS
 */
const StoreMarker = memo(({ store, onPress, isSelected }: { store: StoreData, onPress: (store: StoreData) => void, isSelected?: boolean }) => {
    const scaleAnim = useRef(new Animated.Value(1)).current;
    const pulseAnim = useRef(new Animated.Value(1)).current;
    // tracksViewChanges must be true initially so the custom marker view is captured
    // after layout. Setting false from start results in invisible markers on Android.
    const [tracksViewChanges, setTracksViewChanges] = useState(true);

    useEffect(() => {
        // Stop tracking view changes after the marker has been rendered once
        const t = setTimeout(() => setTracksViewChanges(false), 500);
        return () => clearTimeout(t);
    }, []);

    useEffect(() => {
        // Pulse animation
        const pulse = Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, {
                    toValue: 1.15,
                    duration: 1000,
                    useNativeDriver: true,
                }),
                Animated.timing(pulseAnim, {
                    toValue: 1,
                    duration: 1000,
                    useNativeDriver: true,
                }),
            ])
        );
        pulse.start();
        return () => pulse.stop();
    }, []);

    const handlePress = () => {
        Animated.sequence([
            Animated.spring(scaleAnim, {
                toValue: 0.9,
                useNativeDriver: true,
                tension: 300,
                friction: 10,
            }),
            Animated.spring(scaleAnim, {
                toValue: 1,
                useNativeDriver: true,
                tension: 300,
                friction: 10,
            }),
        ]).start();
        onPress(store);
    };

    return (
        <Marker
            coordinate={{
                latitude: store.latitude,
                longitude: store.longitude,
            }}
            title={store.name}
            description={store.address || `${store.distance || ''} away`}
            onPress={(e) => {
                e.stopPropagation();
                handlePress();
            }}
            tracksViewChanges={tracksViewChanges}
        >
            <Animated.View style={[
                styles.markerContainer,
                { transform: [{ scale: scaleAnim }] }
            ]}>
                {/* PROMINENT STORE NAME LABEL - ALWAYS VISIBLE */}
                <View style={styles.markerLabelContainer}>
                    <LinearGradient
                        colors={isSelected ? ['#166534', '#166534', '#14532d'] : ['#FFFFFF', '#F8FAFC', '#FFFFFF']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.labelGradient}
                    >
                        {/* Store Name - Large and Bold */}
                        <View style={styles.storeNameContainer}>
                            <MaterialCommunityIcons
                                name="store"
                                size={14}
                                color={isSelected ? "#FFFFFF" : "#166534"}
                                style={styles.storeNameIcon}
                            />
                            <Text
                                style={[styles.markerLabelText, isSelected && styles.markerLabelTextSelected]}
                                numberOfLines={2}
                                ellipsizeMode="tail"
                            >
                                {store.name}
                            </Text>
                        </View>

                        {/* Additional Info Row */}
                        <View style={styles.labelInfoRow}>
                            {store.distance && (
                                <View style={[styles.distanceBadge, isSelected && styles.distanceBadgeSelected]}>
                                    <Feather name="navigation" size={9} color={isSelected ? "#FFFFFF" : "#166534"} />
                                    <Text style={[styles.distanceText, isSelected && styles.distanceTextSelected]}>
                                        {store.distance}
                                    </Text>
                                </View>
                            )}
                            {!!store.rating?.avg && (
                                <View style={[styles.ratingBadgeInline, isSelected && styles.ratingBadgeInlineSelected]}>
                                    <Ionicons name="star" size={9} color={isSelected ? "#FFB800" : "#FFB800"} />
                                    <Text style={[styles.ratingTextInline, isSelected && styles.ratingTextInlineSelected]}>
                                        {store.rating.avg.toFixed(1)}
                                    </Text>
                                </View>
                            )}
                        </View>
                    </LinearGradient>
                </View>

                {/* ENHANCED PIN WITH GRADIENT AND PULSE */}
                <View style={styles.pinContainer}>
                    <Animated.View style={[
                        styles.pulseRing,
                        { transform: [{ scale: pulseAnim }] }
                    ]} />
                    <LinearGradient
                        colors={isSelected ? ['#15803d', '#166534', '#166534'] : ['#166534', '#166534', '#14532d']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.pinCircle}
                    >
                        <MaterialCommunityIcons name="store" size={22} color="#FFFFFF" />
                    </LinearGradient>
                    <View style={styles.pinBaseShadow} />
                </View>
            </Animated.View>
        </Marker>
    );
});

const MapLocationScreen = ({ navigation: navProp }: MapLocationScreenProps) => {
    const navigation = useNavigation();
    const route: any = useRoute();
    const mapRef = useRef<MapView>(null);
    const rotateAnim = useRef(new Animated.Value(0)).current;
    const rotateAnimationRef = useRef<Animated.CompositeAnimation | null>(null);
    const { latitude, longitude, name, mode: routeMode, initialStores } = route.params || {};
    const [mode, setMode] = useState<'stores' | 'picker'>(routeMode === 'new' || routeMode === 'picker' ? 'picker' : 'stores');

    const [centerAddress, setCenterAddress] = useState('');

    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [isMoving, setIsMoving] = useState(false);
    const [showSearchAreaBtn, setShowSearchAreaBtn] = useState(false);
    const [stores, setStores] = useState<StoreData[]>(() => {
        // Use initialStores from Dashboard for immediate marker display
        const fromNav = initialStores as StoreData[] | undefined;
        if (Array.isArray(fromNav) && fromNav.length > 0) {
            const valid = fromNav.filter((s) =>
                s.latitude != null && s.longitude != null &&
                !isNaN(Number(s.latitude)) && !isNaN(Number(s.longitude)) &&
                Number(s.latitude) !== 0 && Number(s.longitude) !== 0
            ).map(s => ({ ...s, latitude: Number(s.latitude), longitude: Number(s.longitude) }));
            console.log(`[Map] initialStores: ${fromNav.length} passed, ${valid.length} valid`);
            return valid;
        }
        console.log('[Map] No initialStores passed');
        return [];
    });
    const [user, setUser] = useState<any>(null);
    const [selectedStore, setSelectedStore] = useState<StoreData | null>(null);
    const [showStoreModal, setShowStoreModal] = useState(false);
    const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);

    useEffect(() => {
        let mounted = true;
        session.getUser().then((u) => { if (mounted) setUser(u); });
        return () => { mounted = false; };
    }, []);

    const displayedStores: StoreData[] = useMemo(
        () => filterStationsForUser(stores, user) as StoreData[],
        [stores, user]
    );
    const slideAnim = useRef(new Animated.Value(height)).current;
    const hasFetchedWithUserLocation = useRef(false);
    const isFetchingRef = useRef(false); // prevent concurrent fetchStores calls

    // Initial Region
    const [region, setRegion] = useState<Region>({
        latitude: latitude || 22.9802424, // Default to known active area (from user logs) or generic
        longitude: longitude || 76.0340977,
        latitudeDelta: 0.015,
        longitudeDelta: 0.0121,
    });

    // Auto-switch to picker if specific location provided without name (implying selection)
    // OR allow user to default.
    // If name is provided, maybe show it?

    useEffect(() => {
        const initialize = async () => {
            let loc: { lat: number; lng: number } | null = null;

            if (route.params?.latitude != null && route.params?.longitude != null) {
                // Coordinates passed from Dashboard/Favorites "View on Map"
                loc = { lat: route.params.latitude, lng: route.params.longitude };
            } else {
                // Fallback: use app's selected location (same as Dashboard) before trying GPS
                const currentAddr = locationService.getCurrentLocation();
                if (currentAddr?.lat != null && currentAddr?.lng != null) {
                    loc = { lat: currentAddr.lat, lng: currentAddr.lng };
                } else {
                    loc = await getUserLocation();
                }
            }

            if (loc) {
                setUserLocation(loc);
                const userRegion = {
                    latitude: loc.lat,
                    longitude: loc.lng,
                    latitudeDelta: 0.05,
                    longitudeDelta: 0.05,
                };
                setRegion(userRegion);
                mapRef.current?.animateToRegion(userRegion, 400);
                if (mode === 'stores') fetchStores(loc);
            } else if (mode === 'stores') {
                fetchStores();
            }
        };
        initialize();
    }, []);

    useEffect(() => {
        if (showStoreModal) {
            Animated.spring(slideAnim, {
                toValue: 0,
                useNativeDriver: true,
                tension: 65,
                friction: 11,
            }).start();
        } else {
            Animated.timing(slideAnim, {
                toValue: height,
                duration: 250,
                useNativeDriver: true,
            }).start();
        }
    }, [showStoreModal]);

    // Update distances when user location becomes available (initialize already handles fetching)
    useEffect(() => {
        if (!userLocation || mode !== 'stores') return;
        if (stores.length > 0) {
            // Update distances for existing markers relative to user location
            const updatedStores = stores.map(store => ({
                ...store,
                distance: calculateDistance(userLocation.lat, userLocation.lng, store.latitude, store.longitude),
            }));
            setStores(updatedStores);
        }
        // Do NOT call fetchStores() here — initialize() already calls it with the correct
        // overrideLocation. Calling it again causes a race condition that can clear markers.
    }, [userLocation]);

    const getUserLocation = async (): Promise<{ lat: number; lng: number } | null> => {
        try {
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') return null;

            const location = await Location.getLastKnownPositionAsync({}) ||
                await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });

            if (location) {
                const loc = {
                    lat: location.coords.latitude,
                    lng: location.coords.longitude,
                };
                setUserLocation(loc);
                return loc;
            }
            return null;
        } catch (e) {
            console.warn('Failed to get user location', e);
            return null;
        }
    };

    const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): string => {
        const R = 6371e3; // Earth's radius in meters
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLng = (lng2 - lng1) * Math.PI / 180;
        const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLng / 2) * Math.sin(dLng / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        const distMeters = R * c;

        if (distMeters < 1609.34) {
            const feet = Math.round(distMeters * 3.28084);
            return `${feet.toLocaleString()} ft`;
        }
        const miles = distMeters / 1609.34;
        return `${miles.toFixed(1)} mi`;
    };

    // NOTE: The initialize useEffect already handles fetching when latitude/longitude params
    // are provided. A separate useEffect here was redundant and caused a race condition that
    // could clear initialStores markers by firing a second fetchStores() simultaneously.

    const handleModeToggle = () => {
        setMode(prev => prev === 'picker' ? 'stores' : 'picker');
        setShowSearchAreaBtn(false);
        // If switching to stores, maybe fetch if empty?
        if (mode === 'picker' && stores.length === 0) {
            fetchStores();
        }
    };

    const fetchStores = async (overrideLocation?: { lat: number; lng: number }) => {
        if (isFetchingRef.current) {
            console.log('[Map] fetchStores skipped — already fetching');
            return;
        }
        isFetchingRef.current = true;
        setLoading(true);
        setShowSearchAreaBtn(false);
        try {
            // Use override location if provided, otherwise user location, otherwise map center
            let centerLat = overrideLocation?.lat || userLocation?.lat || region.latitude;
            let centerLng = overrideLocation?.lng || userLocation?.lng || region.longitude;

            // Validate coordinates
            if (!centerLat || !centerLng || isNaN(centerLat) || isNaN(centerLng)) {
                console.warn('[Map] Invalid coordinates, skipping fetch', { centerLat, centerLng });
                return;
            }

            // Track if we're using user location
            if (userLocation || overrideLocation) {
                hasFetchedWithUserLocation.current = true;
            }

            console.log(`[Map] fetchStores → lat=${centerLat}, lng=${centerLng}`);

            // If user location is available and we are near it, maybe we want to use that? 
            // NOTE: The user wants "Consistent Distance/Time". 
            // The Home screen uses "getNearestStores" relative to the "Current Location" (or selected location).
            // Here, we are dragging the map. 
            // If we want distance FROM USER, we should probably pass userLocation to getNearestStores?
            // BUT getNearestStores calculates distance from the `lat/lng` passed to it.
            // If we pass map center, we get distance from map center.
            // If we want distance from USER, we need to ask backend to calc from user loc, or use local calc.
            // The Home screen lists stores "Nearby" (sorted by distance from user/selected loc).
            // If the map is just a viewer, `distance` should probably be from the USER'S location, not the map center.
            // However, `getNearestStores` computes distance relative to the query coordinates.

            // Strategy:
            // 1. Fetch stores near the USER LOCATION (or map center if user location not available) to see what's in the view.
            // 2. For the Store Marker Display: Use calculateDistance (Air Distance) from USER LOCATION.
            //    This ensures that even if I pan the map, the distance shown on the marker is "Distance from Me" (approx).
            //    Using `_distanceText` from backend would give "Distance from Map Center", which is confusing (0km).



            const results = await storeService.getNearestStores({
                lat: centerLat,
                lng: centerLng,
                radius: 100000, // 100km - match Dashboard for consistent store visibility
                limit: 50
            });

            console.log(`[Map] API returned ${results.length} stores`);

            const refLoc = overrideLocation || userLocation;
            const mappedStores: StoreData[] = results.map((s: any) => {
                // GeoJSON: [longitude, latitude] — support multiple coordinate formats
                const coords =
                    s.location?.geo?.coordinates ??
                    s.location?.coordinates ??
                    s.geo?.coordinates ?? [];
                // Also support flat lat/lng on location object as fallback
                const lat = Number(coords[1] ?? s.location?.lat ?? s.lat) || 0;
                const lng = Number(coords[0] ?? s.location?.lng ?? s.lng) || 0;

                // Calculate Air Distance from User/selected location for the Marker Label
                let distance = "Nearby";
                if (refLoc && lat !== 0 && lng !== 0) {
                    distance = calculateDistance(refLoc.lat, refLoc.lng, lat, lng);
                }

                return {
                    id: String(s._id ?? s.id ?? Math.random()),
                    name: s.name ?? 'Store',
                    latitude: lat,
                    longitude: lng,
                    address: s.location?.address,
                    distance,
                    time: undefined,
                    rating: s.rating,
                    category: s.category,
                };
            });

            // Filter invalid coordinates
            const validStores = mappedStores.filter(s => s.latitude !== 0 && s.longitude !== 0);

            console.log(`[Map] ${validStores.length} stores with valid coordinates`);

            // Only update stores if the API returned results; keep existing markers otherwise
            if (validStores.length > 0) {
                setStores(validStores);

                // Always use fitToCoordinates so ALL fetched stores are visible on screen.
                // Build coordinate list: stores + user location (if available).
                const fitCoords = validStores.map(s => ({ latitude: s.latitude, longitude: s.longitude }));
                const pinLoc = refLoc || userLocation;
                if (pinLoc) {
                    fitCoords.push({ latitude: pinLoc.lat, longitude: pinLoc.lng });
                }
                setTimeout(() => {
                    mapRef.current?.fitToCoordinates(fitCoords, {
                        edgePadding: { top: 120, right: 60, bottom: 220, left: 60 },
                        animated: true,
                    });
                }, 600);
            } else {
                console.warn('[Map] No valid stores returned from API');
            }

        } catch (error) {
            console.error('[Map] fetchStores error:', error);
        } finally {
            setLoading(false);
            isFetchingRef.current = false;
        }
    };

    const fetchStoreDetails = async (store: StoreData) => {
        if (!userLocation) return;
        try {
            // Fetch precise driving distance/time from backend
            const details = await storeService.get(store.id, userLocation.lat, userLocation.lng) as any;
            if (details) {
                // Update the selected store with precise details
                setSelectedStore(prev => prev && prev.id === store.id ? {
                    ...prev,
                    distance: details._distanceText || details.distanceText || prev.distance,
                    time: formatDuration(details._durationText || details.durationText)
                } : prev);
            }
        } catch (e) {
            console.warn("Failed to fetch precise store details", e);
        }
    };

    // Called when "Search this area" is clicked - actually just refreshes all stores now
    const handleSearchArea = () => {
        fetchStores();
    };

    // Handle location confirmation
    const handleConfirmLocation = async () => {
        if (!region) return;

        try {
            // Get address from centerAddress or reverse geocode
            let addressText = centerAddress;
            if (!addressText) {
                try {
                    const reverse = await Location.reverseGeocodeAsync({
                        latitude: region.latitude,
                        longitude: region.longitude,
                    });
                    if (reverse.length > 0) {
                        const r = reverse[0];
                        const parts = [r.street, r.district || r.city].filter(Boolean);
                        addressText = parts.join(', ') || r.name || 'Selected Location';
                    }
                } catch (e) {
                    addressText = 'Selected Location';
                }
            }

            // Create address object
            const newAddr = {
                id: `map_${Date.now()}`,
                lat: region.latitude,
                lng: region.longitude,
                address: addressText || `Location at ${region.latitude.toFixed(6)}, ${region.longitude.toFixed(6)}`,
                label: addressText || 'Selected Location',
                type: 'Other' as const,
            };

            // Save location
            locationService.setCurrentLocation(newAddr);
            locationService.addRecentLocation(newAddr);

            // Emit event to update other screens
            DeviceEventEmitter.emit('location_updated');

            // Navigate to home (clear stack so we don't return to select location)
            (navigation as any).reset({
                index: 0,
                routes: [{ name: 'AppTabs', params: { screen: 'home' } }],
            });
        } catch (error) {
            console.error('Error confirming location:', error);
            Alert.alert('Error', 'Failed to save location. Please try again.');
        }
    };

    // Pull to refresh handler - refreshes stores on demand
    const onRefresh = async () => {
        setRefreshing(true);
        // Start rotation animation
        rotateAnimationRef.current = Animated.loop(
            Animated.timing(rotateAnim, {
                toValue: 1,
                duration: 1000,
                useNativeDriver: true,
            })
        );
        rotateAnimationRef.current.start();

        await fetchStores();

        setRefreshing(false);
        // Stop rotation animation
        if (rotateAnimationRef.current) {
            rotateAnimationRef.current.stop();
            rotateAnim.setValue(0);
        }
    };

    // Rotation interpolation for refresh icon
    const rotateInterpolate = rotateAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['0deg', '360deg'],
    });

    const onRegionChangeComplete = async (newRegion: Region) => {
        setRegion(newRegion);
        if (mode === 'picker') {
            setIsMoving(false);
            // Reverse Geocode Center
            try {
                const reverse = await Location.reverseGeocodeAsync({
                    latitude: newRegion.latitude,
                    longitude: newRegion.longitude
                });
                if (reverse.length > 0) {
                    const r = reverse[0];
                    // Strict formatting: Street, District/City
                    // Avoid r.name (often landmark)
                    const parts = [r.street, r.district || r.city].filter(Boolean);
                    setCenterAddress(parts.join(', '));
                }
            } catch (e) {
                // ignore
            }
        }
        // Logic to show "Search this area" button if moved significantly in Store mode
        if (mode === 'stores') {
            setShowSearchAreaBtn(true);
        }
    };

    const onRegionChange = () => {
        if (mode === 'picker') {
            setIsMoving(true);
        }
        setShowSearchAreaBtn(false);
    };

    return (
        <View style={styles.container}>
            <Header
                title={mode === 'picker' ? 'Select Location' : 'Stations Nearby'}
                icon={MapPin}
                rightElement={
                    mode === 'picker' ? undefined : (
                        <View style={{ flexDirection: 'row', gap: 8 }}>
                            <TouchableOpacity
                                style={styles.headerActionButton}
                                onPress={async () => {
                                    if (userLocation) {
                                        mapRef.current?.animateToRegion({
                                            latitude: userLocation.lat,
                                            longitude: userLocation.lng,
                                            latitudeDelta: 0.015,
                                            longitudeDelta: 0.0121,
                                        }, 500);
                                    } else {
                                        await getUserLocation();
                                    }
                                }}
                                activeOpacity={0.7}
                            >
                                <Feather name="navigation" size={18} color="#FFFFFF" />
                            </TouchableOpacity>
                        </View>
                    )
                }
            />

            {/* MAP VIEW */}
            <MapView
                ref={mapRef}
                style={styles.map}
                provider={PROVIDER_GOOGLE}
                initialRegion={region}
                onRegionChange={onRegionChange}
                onRegionChangeComplete={onRegionChangeComplete}
                showsUserLocation={true}
                showsMyLocationButton={false}
                rotateEnabled={false}
                customMapStyle={mapStyle} // Hide POIs
            >
                {mode === 'stores' && displayedStores.map((store) => (
                    <StoreMarker
                        key={store.id}
                        store={store}
                        onPress={(s) => {
                            setSelectedStore(s);
                            setShowStoreModal(true);
                            fetchStoreDetails(s);
                        }}
                        isSelected={selectedStore?.id === store.id}
                    />
                ))}
            </MapView>

            {/* SEARCH AREA BUTTON - Only show in stores mode */}
            {mode === 'stores' && (showSearchAreaBtn || loading) && (
                <View style={styles.searchButtonWrapper} pointerEvents="box-none">
                    <TouchableOpacity
                        style={styles.searchButton}
                        onPress={handleSearchArea}
                        disabled={loading}
                        activeOpacity={0.8}
                    >
                        {loading ? (
                            <ActivityIndicator size="small" color="#FFFFFF" style={{ marginRight: 8 }} />
                        ) : (
                            <Feather name="refresh-cw" size={16} color="#FFFFFF" style={{ marginRight: 8 }} />
                        )}
                        <Text style={styles.searchButtonText}>Search this area</Text>
                    </TouchableOpacity>
                </View>
            )}

            {/* PICKER MODE OVERLAY (CENTRAL PIN) */}
            {mode === 'picker' && (
                <View style={styles.centerPinContainer} pointerEvents="none">
                    <View style={[
                        styles.pinWrapper,
                        isMoving && styles.pinWrapperMoving
                    ]}>
                        <View style={styles.centerPinCircle}>
                            <Ionicons name="location" size={24} color="#FFFFFF" />
                        </View>
                        <View style={styles.centerPinStick} />
                    </View>
                    <View style={[
                        styles.pinShadow,
                        isMoving ? styles.pinShadowMoving : styles.pinShadowStatic
                    ]} />
                </View>
            )}

            {/* BOTTOM ACTION BAR - Only show in picker mode */}
            {mode === 'picker' && (
                <View style={styles.bottomContainer}>
                    <TouchableOpacity
                        style={styles.confirmButton}
                        activeOpacity={0.9}
                        onPress={handleConfirmLocation}
                    >
                        <Text style={styles.confirmButtonText}>Confirm Location</Text>
                        <View style={styles.checkIconCircle}>
                            <Feather name="check" size={16} color="#FFFFFF" />
                        </View>
                    </TouchableOpacity>
                </View>
            )}

            {/* STORE DETAILS BOTTOM SHEET */}
            <Modal
                visible={showStoreModal}
                transparent={true}
                animationType="none"
                onRequestClose={() => setShowStoreModal(false)}
            >
                <View style={styles.modalOverlayWrapper}>
                    <Pressable style={styles.modalOverlayBg} onPress={() => setShowStoreModal(false)} />
                    <Pressable
                    style={styles.modalOverlay}
                    onPress={() => setShowStoreModal(false)}
                >
                    <Animated.View
                        style={[
                            styles.bottomSheet,
                            { transform: [{ translateY: slideAnim }] }
                        ]}
                    >
                        <Pressable onPress={(e) => e.stopPropagation()}>
                            {/* Handle */}
                            <View style={styles.bottomSheetHandle} />

                            {selectedStore && (
                                <View style={styles.sheetContent}>
                                    {/* Store Header Card */}
                                    <View style={styles.sheetStoreCard}>
                                        {/* Store Icon with Gradient Ring */}
                                        <View style={styles.sheetIconWrapper}>
                                            <LinearGradient
                                                colors={['#166534', '#15803d', '#22c55e']}
                                                start={{ x: 0, y: 0 }}
                                                end={{ x: 1, y: 1 }}
                                                style={styles.sheetIconRing}
                                            >
                                                <View style={styles.sheetIconInner}>
                                                    <MaterialCommunityIcons name="store" size={28} color="#166534" />
                                                </View>
                                            </LinearGradient>
                                            {/* Rating Badge on Icon */}
                                            {!!selectedStore.rating?.avg && (
                                                <View style={styles.sheetIconRatingBadge}>
                                                    <Ionicons name="star" size={10} color="#FFFFFF" />
                                                    <Text style={styles.sheetIconRatingText}>
                                                        {selectedStore.rating.avg.toFixed(1)}
                                                    </Text>
                                                </View>
                                            )}
                                        </View>

                                        {/* Store Info */}
                                        <View style={styles.sheetStoreInfo}>
                                            <Text style={styles.sheetStoreName} numberOfLines={2}>
                                                {selectedStore.name}
                                            </Text>
                                            {selectedStore.category && (
                                                <View style={styles.sheetCategoryBadge}>
                                                    <View style={styles.sheetCategoryDot} />
                                                    <Text style={styles.sheetCategoryLabel}>
                                                        {selectedStore.category}
                                                    </Text>
                                                </View>
                                            )}
                                        </View>

                                        {/* Close Button */}
                                        <TouchableOpacity
                                            style={styles.sheetCloseBtn}
                                            onPress={() => setShowStoreModal(false)}
                                            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                                        >
                                            <Feather name="x" size={18} color="#64748B" />
                                        </TouchableOpacity>
                                    </View>

                                    {/* Quick Stats Pills */}
                                    <View style={styles.sheetStatsPills}>
                                        {selectedStore.distance && (
                                            <View style={styles.sheetStatPill}>
                                                <View style={[styles.sheetStatPillIcon, { backgroundColor: '#DCFCE7' }]}>
                                                    <Feather name="navigation" size={14} color="#166534" />
                                                </View>
                                                <View>
                                                    <Text style={styles.sheetStatPillValue}>{selectedStore.distance}</Text>
                                                    <Text style={styles.sheetStatPillLabel}>away</Text>
                                                </View>
                                            </View>
                                        )}
                                        {selectedStore.time && (
                                            <View style={styles.sheetStatPill}>
                                                <View style={[styles.sheetStatPillIcon, { backgroundColor: '#FEF3C7' }]}>
                                                    <Feather name="clock" size={14} color="#D97706" />
                                                </View>
                                                <View>
                                                    <Text style={[styles.sheetStatPillValue, { color: '#D97706' }]}>{selectedStore.time}</Text>
                                                    <Text style={styles.sheetStatPillLabel}>drive</Text>
                                                </View>
                                            </View>
                                        )}
                                        {!!selectedStore.rating?.avg && !!selectedStore.rating?.count && (
                                            <View style={styles.sheetStatPill}>
                                                <View style={[styles.sheetStatPillIcon, { backgroundColor: '#FEF9C3' }]}>
                                                    <Ionicons name="star" size={14} color="#CA8A04" />
                                                </View>
                                                <View>
                                                    <Text style={[styles.sheetStatPillValue, { color: '#CA8A04' }]}>{selectedStore.rating.count}</Text>
                                                    <Text style={styles.sheetStatPillLabel}>reviews</Text>
                                                </View>
                                            </View>
                                        )}
                                    </View>

                                    {/* Address Card */}
                                    {selectedStore.address && (
                                        <View style={styles.sheetAddressCard}>
                                            <View style={styles.sheetAddressIconBox}>
                                                <Ionicons name="location" size={16} color="#166534" />
                                            </View>
                                            <Text style={styles.sheetAddressText} numberOfLines={2}>
                                                {selectedStore.address}
                                            </Text>
                                        </View>
                                    )}

                                    {/* Action Buttons */}
                                    <View style={styles.sheetActions}>
                                        <TouchableOpacity
                                            style={styles.sheetPrimaryBtn}
                                            activeOpacity={0.9}
                                            onPress={() => {
                                                setShowStoreModal(false);
                                                (navigation as any)?.navigate('station-profile', { stationId: selectedStore.id });
                                            }}
                                        >
                                            <LinearGradient
                                                colors={['#166534', '#15803d']}
                                                start={{ x: 0, y: 0 }}
                                                end={{ x: 1, y: 0 }}
                                                style={styles.sheetPrimaryBtnGradient}
                                            >
                                                <MaterialCommunityIcons name="store" size={20} color="#FFFFFF" />
                                                <Text style={styles.sheetPrimaryBtnText}>View Store</Text>
                                                <View style={styles.sheetBtnArrow}>
                                                    <Feather name="chevron-right" size={18} color="#FFFFFF" />
                                                </View>
                                            </LinearGradient>
                                        </TouchableOpacity>

                                        <TouchableOpacity
                                            style={styles.sheetSecondaryBtn}
                                            activeOpacity={0.9}
                                            onPress={async () => {
                                                if (!selectedStore) return;

                                                const lat = selectedStore.latitude;
                                                const lng = selectedStore.longitude;

                                                const urls = Platform.select({
                                                    ios: [
                                                        `maps://app?daddr=${lat},${lng}&dirflg=d`,
                                                        `http://maps.apple.com/?daddr=${lat},${lng}&dirflg=d`,
                                                    ],
                                                    android: [
                                                        `google.navigation:q=${lat},${lng}`,
                                                        `geo:${lat},${lng}?q=${lat},${lng}`,
                                                        `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`,
                                                    ],
                                                }) || [];

                                                let opened = false;
                                                for (const url of urls) {
                                                    try {
                                                        const canOpen = await Linking.canOpenURL(url);
                                                        if (canOpen) {
                                                            await Linking.openURL(url);
                                                            opened = true;
                                                            break;
                                                        }
                                                    } catch (err) {
                                                        console.warn('Failed to open URL:', url, err);
                                                    }
                                                }

                                                if (!opened) {
                                                    const webUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
                                                    try {
                                                        await Linking.openURL(webUrl);
                                                    } catch (err) {
                                                        Alert.alert(
                                                            'Unable to open maps',
                                                            'Please install a maps app or check your internet connection.',
                                                            [{ text: 'OK' }]
                                                        );
                                                    }
                                                }
                                            }}
                                        >
                                            <View style={styles.sheetSecondaryBtnIcon}>
                                                <Feather name="navigation" size={16} color="#166534" />
                                            </View>
                                            <Text style={styles.sheetSecondaryBtnText}>Get Directions</Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            )}
                        </Pressable>
                    </Animated.View>
                </Pressable>
                </View>
            </Modal>

        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f1f5f9',
    },
    map: {
        ...StyleSheet.absoluteFillObject,
    },

    // Proper Header with Gradient
    headerGradient: {
        paddingTop: Platform.OS === 'ios' ? 0 : 0,
        paddingBottom: 20,
        paddingHorizontal: 20,
        borderBottomLeftRadius: 24,
        borderBottomRightRadius: 24,
        ...Platform.select({
            ios: {
                shadowColor: '#166534',
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.3,
                shadowRadius: 16,
            },
            android: {
                elevation: 12,
            },
        }),
        zIndex: 100,
    },
    navBar: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginTop: Platform.OS === 'android' ? 8 : 0,
    },
    backButton: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    backButtonCircle: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#FFFFFF',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    headerTitleContainer: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    headerIconContainer: {
        width: 44,
        height: 44,
        borderRadius: 14,
        backgroundColor: 'rgba(255,255,255,0.25)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.3)',
    },
    headerTextContainer: {
        flex: 1,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: '800',
        color: '#FFFFFF',
        letterSpacing: -0.5,
        marginBottom: 2,
    },
    headerSubtitle: {
        fontSize: 12,
        fontWeight: '500',
        color: 'rgba(255,255,255,0.85)',
    },
    headerActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    headerActionButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.3)',
    },
    modeToggleButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.3)',
    },

    // Search Area Button
    searchButtonWrapper: {
        position: 'absolute',
        top: Platform.OS === 'android' ? 140 : 150, // Adjust based on header height
        left: 0,
        right: 0,
        alignItems: 'center',
        zIndex: 40,
    },
    searchButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#166534',
        paddingHorizontal: 24,
        paddingVertical: 12,
        borderRadius: 9999,
        shadowColor: '#166534',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4,
        shadowRadius: 12,
        elevation: 8,
        borderWidth: 2,
        borderColor: '#FFFFFF',
    },
    searchButtonText: {
        color: '#FFFFFF',
        fontSize: 12,
        fontWeight: '800',
        textTransform: 'uppercase',
        letterSpacing: 1,
    },

    // Enhanced Store Marker - Prominent Name Display
    markerContainer: {
        alignItems: 'center',
    },
    markerLabelContainer: {
        marginBottom: 12,
        borderRadius: 16,
        overflow: 'hidden',
        shadowColor: '#166534',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.5,
        shadowRadius: 16,
        elevation: 10,
        borderWidth: 2.5,
        borderColor: '#FFFFFF',
        maxWidth: 200,
        minWidth: 150,
    },
    labelGradient: {
        paddingHorizontal: 14,
        paddingVertical: 12,
        gap: 8,
    },
    storeNameContainer: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 8,
    },
    storeNameIcon: {
        marginTop: 2,
    },
    markerLabelText: {
        fontSize: 14,
        fontWeight: '900',
        color: '#0f172a',
        letterSpacing: 0.2,
        flex: 1,
        lineHeight: 18,
    },
    markerLabelTextSelected: {
        color: '#FFFFFF',
    },
    labelInfoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        flexWrap: 'wrap',
    },
    distanceBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        backgroundColor: 'rgba(22, 101, 52, 0.08)',
        paddingHorizontal: 6,
        paddingVertical: 3,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: 'rgba(22, 101, 52, 0.15)',
    },
    distanceBadgeSelected: {
        backgroundColor: 'rgba(255, 255, 255, 0.25)',
        borderColor: 'rgba(255, 255, 255, 0.3)',
    },
    distanceText: {
        fontSize: 9,
        fontWeight: '800',
        color: '#166534',
    },
    distanceTextSelected: {
        color: '#FFFFFF',
    },
    ratingBadgeInline: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
        backgroundColor: 'rgba(255, 184, 0, 0.15)',
        paddingHorizontal: 6,
        paddingVertical: 3,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: 'rgba(255, 184, 0, 0.3)',
    },
    ratingBadgeInlineSelected: {
        backgroundColor: 'rgba(255, 184, 0, 0.25)',
        borderColor: 'rgba(255, 184, 0, 0.4)',
    },
    ratingTextInline: {
        fontSize: 9,
        fontWeight: '800',
        color: '#0f172a',
    },
    ratingTextInlineSelected: {
        color: '#FFFFFF',
    },
    pinContainer: {
        alignItems: 'center',
        position: 'relative',
    },
    pulseRing: {
        position: 'absolute',
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: 'rgba(22, 101, 52, 0.2)',
        top: -8,
        left: -8,
    },
    pinCircle: {
        width: 48,
        height: 48,
        borderRadius: 24,
        borderWidth: 4,
        borderColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#166534',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.4,
        shadowRadius: 10,
        elevation: 8,
        position: 'relative',
        zIndex: 1,
    },
    ratingBadge: {
        position: 'absolute',
        top: -6,
        right: -6,
        backgroundColor: '#FFFFFF',
        borderRadius: 10,
        paddingHorizontal: 5,
        paddingVertical: 2,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
        borderWidth: 2,
        borderColor: '#FFB800',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 3,
        zIndex: 2,
    },
    ratingText: {
        fontSize: 9,
        fontWeight: '800',
        color: '#0f172a',
    },
    pinBaseShadow: {
        width: 22,
        height: 8,
        borderRadius: 11,
        backgroundColor: 'rgba(15, 23, 42, 0.35)',
        marginTop: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.35,
        shadowRadius: 4,
        elevation: 4,
    },

    // Center Pin (Picker Mode)
    centerPinContainer: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 30,
    },
    pinWrapper: {
        alignItems: 'center',
        marginBottom: 35, // Adjust to make the pin point exactly at center
    },
    pinWrapperMoving: {
        transform: [{ translateY: -12 }],
    },
    centerPinCircle: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#166534',
        borderWidth: 4,
        borderColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.25,
        shadowRadius: 10,
        elevation: 10,
    },
    centerPinStick: {
        width: 6,
        height: 28,
        backgroundColor: '#166534',
        marginTop: -4,
        borderRadius: 3,
    },
    pinShadow: {
        width: 16,
        height: 6,
        backgroundColor: 'rgba(0,0,0,0.2)',
        borderRadius: 100,
        position: 'absolute',
        bottom: '50%',
        marginBottom: -3, // Fine tune exact position
    },
    pinShadowMoving: {
        transform: [{ scale: 0.75 }],
        opacity: 0.4,
    },
    pinShadowStatic: {
        transform: [{ scale: 1.25 }],
        opacity: 1,
    },

    // Bottom Action Bar
    bottomContainer: {
        position: 'absolute',
        bottom: 40,
        left: 32,
        right: 32,
        zIndex: 50,
    },
    bottomContainerHidden: {
        transform: [{ translateY: 200 }], // Move off screen
        opacity: 0,
    },
    confirmButton: {
        height: 64,
        backgroundColor: '#166534',
        borderRadius: 24,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        borderBottomWidth: 4,
        borderBottomColor: '#14532d',
        shadowColor: '#166534',
        shadowOffset: { width: 0, height: 15 },
        shadowOpacity: 0.4,
        shadowRadius: 30,
        elevation: 20,
    },
    confirmButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '900',
        textTransform: 'uppercase',
        letterSpacing: 1.5,
    },
    checkIconCircle: {
        width: 28,
        height: 28,
        backgroundColor: 'rgba(255,255,255,0.2)',
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
    },
    loadingOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0, 0, 0, 0.3)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 200,
    },
    loadingCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 32,
        alignItems: 'center',
        minWidth: 160,
    },
    loaderContainer: {
        width: 48,
        height: 48,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
    },
    loaderCircle: {
        width: 48,
        height: 48,
        borderRadius: 24,
        borderWidth: 3,
        borderColor: '#E5E7EB',
        borderTopColor: '#166534',
    },
    loadingText: {
        fontSize: 15,
        fontWeight: '500',
        color: '#6B7280',
        letterSpacing: 0.3,
    },

    // Bottom Sheet
    modalOverlayWrapper: {
        flex: 1,
        width: '100%',
        justifyContent: 'flex-end',
    },
    modalOverlayBg: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(15, 23, 42, 0.6)',
    },
    modalOverlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    bottomSheet: {
        backgroundColor: '#FFFFFF',
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -8 },
        shadowOpacity: 0.2,
        shadowRadius: 32,
        elevation: 32,
    },
    bottomSheetHandle: {
        width: 40,
        height: 5,
        backgroundColor: '#E2E8F0',
        borderRadius: 3,
        alignSelf: 'center',
        marginTop: 14,
        marginBottom: 8,
    },
    sheetContent: {
        paddingHorizontal: 20,
        paddingBottom: Platform.OS === 'ios' ? 36 : 28,
    },
    // Store Card Header
    sheetStoreCard: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 16,
        gap: 14,
    },
    sheetIconWrapper: {
        position: 'relative',
    },
    sheetIconRing: {
        width: 64,
        height: 64,
        borderRadius: 20,
        padding: 3,
        shadowColor: '#166534',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 8,
        elevation: 6,
    },
    sheetIconInner: {
        flex: 1,
        backgroundColor: '#FFFFFF',
        borderRadius: 17,
        alignItems: 'center',
        justifyContent: 'center',
    },
    sheetIconRatingBadge: {
        position: 'absolute',
        bottom: -4,
        right: -4,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
        backgroundColor: '#166534',
        paddingHorizontal: 6,
        paddingVertical: 3,
        borderRadius: 10,
        borderWidth: 2,
        borderColor: '#FFFFFF',
    },
    sheetIconRatingText: {
        fontSize: 10,
        fontWeight: '800',
        color: '#FFFFFF',
    },
    sheetStoreInfo: {
        flex: 1,
        gap: 6,
    },
    sheetStoreName: {
        fontSize: 18,
        fontWeight: '800',
        color: '#0F172A',
        letterSpacing: -0.3,
        lineHeight: 24,
    },
    sheetCategoryBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    sheetCategoryDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: '#22C55E',
    },
    sheetCategoryLabel: {
        fontSize: 13,
        fontWeight: '600',
        color: '#64748B',
        textTransform: 'capitalize',
    },
    sheetCloseBtn: {
        width: 36,
        height: 36,
        borderRadius: 12,
        backgroundColor: '#F1F5F9',
        alignItems: 'center',
        justifyContent: 'center',
    },
    // Stats Pills
    sheetStatsPills: {
        flexDirection: 'row',
        gap: 10,
        marginBottom: 16,
    },
    sheetStatPill: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: '#F8FAFC',
        borderRadius: 14,
        paddingVertical: 12,
        paddingHorizontal: 14,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    sheetStatPillIcon: {
        width: 36,
        height: 36,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    sheetStatPillValue: {
        fontSize: 15,
        fontWeight: '800',
        color: '#166534',
        letterSpacing: -0.3,
    },
    sheetStatPillLabel: {
        fontSize: 11,
        fontWeight: '600',
        color: '#94A3B8',
        marginTop: 1,
    },
    // Address Card
    sheetAddressCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        backgroundColor: '#F0FDF4',
        borderRadius: 14,
        paddingVertical: 14,
        paddingHorizontal: 14,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: '#BBF7D0',
    },
    sheetAddressIconBox: {
        width: 32,
        height: 32,
        borderRadius: 10,
        backgroundColor: '#DCFCE7',
        alignItems: 'center',
        justifyContent: 'center',
    },
    sheetAddressText: {
        flex: 1,
        fontSize: 13,
        fontWeight: '600',
        color: '#334155',
        lineHeight: 19,
    },
    // Action Buttons
    sheetActions: {
        gap: 12,
    },
    sheetPrimaryBtn: {
        borderRadius: 16,
        overflow: 'hidden',
        shadowColor: '#166534',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.35,
        shadowRadius: 16,
        elevation: 10,
    },
    sheetPrimaryBtnGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 18,
        gap: 10,
    },
    sheetBtnArrow: {
        width: 28,
        height: 28,
        borderRadius: 10,
        backgroundColor: 'rgba(255,255,255,0.2)',
        alignItems: 'center',
        justifyContent: 'center',
        marginLeft: 4,
    },
    sheetPrimaryBtnText: {
        fontSize: 16,
        fontWeight: '800',
        color: '#FFFFFF',
        letterSpacing: 0.3,
    },
    sheetSecondaryBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
        borderRadius: 16,
        backgroundColor: '#FFFFFF',
        borderWidth: 2,
        borderColor: '#E2E8F0',
        gap: 10,
    },
    sheetSecondaryBtnIcon: {
        width: 32,
        height: 32,
        borderRadius: 10,
        backgroundColor: '#DCFCE7',
        alignItems: 'center',
        justifyContent: 'center',
    },
    sheetSecondaryBtnText: {
        fontSize: 15,
        fontWeight: '700',
        color: '#166534',
        letterSpacing: 0.2,
    },
});

export default MapLocationScreen;