import React, { useState, useEffect, useRef, memo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Dimensions,
    Platform,
    ActivityIndicator,
    Animated
} from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE, Region, MapPressEvent } from 'react-native-maps';
import {
    Ionicons,
    MaterialCommunityIcons,
    Feather
} from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoute } from '@react-navigation/native';
import { storeService } from '../../../services';

const { width, height } = Dimensions.get('window');

// Types
interface StoreData {
    id: string;
    name: string;
    latitude: number;
    longitude: number;
    address?: string;
    distance?: string;
}

interface MapLocationScreenProps {
    navigation?: any; // Replace with proper navigation type if available
}

/**
 * REFINED CUSTOM STORE MARKER
 */
const StoreMarker = memo(({ store, onPress }: { store: StoreData, onPress: (store: StoreData) => void }) => {
    return (
        <Marker
            coordinate={{
                latitude: store.latitude,
                longitude: store.longitude,
            }}
            onPress={(e) => {
                e.stopPropagation();
                onPress(store);
            }}
        // tracksViewChanges={false} // Optimization
        >
            <View style={styles.markerContainer}>
                {/* LABEL */}
                <View style={styles.markerLabelContainer}>
                    <Text style={styles.markerLabelText}>
                        {store.name}
                    </Text>
                </View>

                {/* PIN */}
                <View style={styles.pinContainer}>
                    <View style={styles.pinCircle}>
                        <MaterialCommunityIcons name="store" size={20} color="#FFFFFF" />
                    </View>
                    <View style={styles.pinTriangle} />
                </View>
            </View>
        </Marker>
    );
});

const MapLocationScreen = ({ navigation }: MapLocationScreenProps) => {
    const route: any = useRoute();
    const mapRef = useRef<MapView>(null);
    const rotateAnim = useRef(new Animated.Value(0)).current;
    const rotateAnimationRef = useRef<Animated.CompositeAnimation | null>(null);
    const [mode, setMode] = useState<'stores' | 'picker'>('stores');
    const { latitude, longitude, name } = route.params || {};

    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [isMoving, setIsMoving] = useState(false);
    const [showSearchAreaBtn, setShowSearchAreaBtn] = useState(false);
    const [stores, setStores] = useState<StoreData[]>([]);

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
        if (route.params?.latitude && route.params?.longitude) {
            // If navigating with specific coordinates, center there
            // (Logic handled in region state init, but can sync here if needed)
        } else {
            // Load initial stores if no params
            fetchStores();
        }
    }, []);

    useEffect(() => {
        if (latitude && longitude) {
            setRegion(prev => ({
                ...prev,
                latitude,
                longitude
            }));
            // If explicit location provided, fetch for that location immediately
            fetchStores();
        }
    }, [latitude, longitude]);

    const handleModeToggle = () => {
        setMode(prev => prev === 'picker' ? 'stores' : 'picker');
        setShowSearchAreaBtn(false);
        // If switching to stores, maybe fetch if empty?
        if (mode === 'picker' && stores.length === 0) {
            fetchStores();
        }
    };

    const fetchStores = async () => {
        setLoading(true);
        setShowSearchAreaBtn(false);
        try {
            console.log(`[Map] Fetching all stores (db scan)`);
            // getNearestStores has a 50km limit and depends on Google Maps (causes 500 if radius too big)
            // find({}) returns ALL stores from DB directly.
            const results = await storeService.find({ status: 'active' });
            console.log(`[Map] API returned ${results?.length || 0} stores`);

            if (results.length > 0) {
                console.log(`[Map] Sample store location:`, {
                    name: results[0].name,
                    location: results[0].location,
                    geo: results[0].location?.geo,
                    geoType: typeof results[0].location?.geo,
                    geoIsArray: Array.isArray(results[0].location?.geo),
                    geoCoordinates: results[0].location?.geo?.coordinates,
                });
            }

            const mappedStores: StoreData[] = results.map((s: any) => {
                let lat = 0, lng = 0;
                
                // Try multiple ways to get coordinates
                // GeoJSON format: { type: "Point", coordinates: [longitude, latitude] }
                if (s.location?.geo?.coordinates && Array.isArray(s.location.geo.coordinates) && s.location.geo.coordinates.length >= 2) {
                    // Standard GeoJSON: [longitude, latitude]
                    lng = Number(s.location.geo.coordinates[0]);
                    lat = Number(s.location.geo.coordinates[1]);
                } else if (s.location?.geo && Array.isArray(s.location.geo) && s.location.geo.length >= 2) {
                    // Sometimes geo is directly an array [lng, lat]
                    lng = Number(s.location.geo[0]);
                    lat = Number(s.location.geo[1]);
                } else if (s.location?.coordinates && Array.isArray(s.location.coordinates) && s.location.coordinates.length >= 2) {
                    // Try coordinates array
                    const coord0 = Number(s.location.coordinates[0]);
                    const coord1 = Number(s.location.coordinates[1]);
                    // If first value is > 90 or < -90, it's likely longitude (GeoJSON format)
                    if (Math.abs(coord0) > 90) {
                        lng = coord0;
                        lat = coord1;
                    } else {
                        lat = coord0;
                        lng = coord1;
                    }
                }

                const storeData = {
                    id: s._id,
                    name: s.name,
                    latitude: lat,
                    longitude: lng,
                    address: s.location?.address,
                };

                if (lat === 0 || lng === 0 || isNaN(lat) || isNaN(lng)) {
                    console.warn(`[Map] Invalid coordinates for store ${s.name}: lat=${lat}, lng=${lng}`, {
                        location: s.location,
                        geo: s.location?.geo,
                    });
                }

                return storeData;
            }).filter(s => {
                const isValid = s.latitude !== 0 && s.longitude !== 0 && !isNaN(s.latitude) && !isNaN(s.longitude);
                if (!isValid) {
                    console.warn(`[Map] Filtered out store ${s.name} due to invalid coordinates`);
                }
                return isValid;
            });

            console.log(`[Map] Successfully mapped ${mappedStores.length} stores from ${results.length} results`);
            if (mappedStores.length > 0) {
                console.log(`[Map] First store: ${mappedStores[0].name} at (${mappedStores[0].latitude}, ${mappedStores[0].longitude})`);
            } else {
                console.error(`[Map] No valid stores found! All stores filtered out due to invalid coordinates.`);
            }
            
            setStores(mappedStores);

            // Auto-zoom to show stores if we found any (and user didn't manually search area nearby)
            if (mappedStores.length > 0) {
                const coords = mappedStores.map(s => ({ latitude: s.latitude, longitude: s.longitude }));
                // Optional: only fit if initial load? For now, let's do it to show the user the icons.
                if (!showSearchAreaBtn) { // Simple heuristic
                    setTimeout(() => {
                        mapRef.current?.fitToCoordinates(coords, {
                            edgePadding: { top: 100, right: 50, bottom: 200, left: 50 },
                            animated: true,
                        });
                    }, 500);
                }
            }

        } catch (error) {
            console.error("Failed to fetch stores", error);
        } finally {
            setLoading(false);
        }
    };

    // Called when "Search this area" is clicked - actually just refreshes all stores now
    const handleSearchArea = () => {
        fetchStores();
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

    const onRegionChangeComplete = (newRegion: Region) => {
        setRegion(newRegion);
        if (mode === 'picker') {
            setIsMoving(false);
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
            {/* MAP VIEW */}
            <MapView
                ref={mapRef}
                style={styles.map}
                provider={PROVIDER_GOOGLE}
                initialRegion={region}
                onRegionChange={onRegionChange}
                onRegionChangeComplete={onRegionChangeComplete}
                showsUserLocation={true}
                showsMyLocationButton={false} // Custom button used
                rotateEnabled={false}
            >
                {mode === 'stores' && stores.map((store) => (
                    <StoreMarker
                        key={store.id}
                        store={store}
                        onPress={(s) => console.log('Store selected:', s.name)}
                    />
                ))}
            </MapView>

            {/* FLOATING HEADER UI */}
            <SafeAreaView style={styles.headerContainer} pointerEvents="box-none">

                {/* Back Button */}
                <TouchableOpacity
                    style={styles.iconButton}
                    onPress={() => navigation?.goBack()}
                >
                    <Feather name="arrow-left" size={24} color="#1e293b" />
                </TouchableOpacity>

                {/* Title & Mode Switcher */}
                <View style={styles.titleContainer}>
                    <Text style={styles.titleText}>
                        {mode === 'picker' ? 'SELECT LOCATION' : 'STATIONS NEARBY'}
                    </Text>
                    <TouchableOpacity
                        onPress={handleModeToggle}
                        style={styles.modeButton}
                    >
                        <Text style={styles.modeButtonText}>{mode}</Text>
                    </TouchableOpacity>
                </View>

                {/* Refresh Button */}
                <TouchableOpacity
                    style={styles.iconButton}
                    onPress={onRefresh}
                    disabled={refreshing || loading}
                    activeOpacity={0.7}
                >
                    <Animated.View style={{ transform: [{ rotate: rotateInterpolate }] }}>
                        <Feather 
                            name="refresh-cw" 
                            size={20} 
                            color={refreshing || loading ? "#94A3B8" : "#7c3aed"} 
                        />
                    </Animated.View>
                </TouchableOpacity>

                {/* Locate Me */}
                <TouchableOpacity
                    style={styles.iconButton}
                    onPress={() => {
                        // Logic to center on user location would go here
                        console.log('Locate me');
                    }}
                >
                    <Feather name="navigation" size={22} color="#7c3aed" />
                </TouchableOpacity>
            </SafeAreaView>

            {/* SEARCH AREA BUTTON */}
            {(showSearchAreaBtn || (mode === 'stores' && loading)) && (
                <View style={styles.searchButtonWrapper} pointerEvents="box-none">
                    <TouchableOpacity
                        style={styles.searchButton}
                        onPress={handleSearchArea}
                        disabled={loading}
                        activeOpacity={0.8}
                    >
                        {loading ? (
                            <ActivityIndicator size="small" color="#a78bfa" style={{ marginRight: 8 }} />
                        ) : (
                            <Feather name="refresh-cw" size={16} color="#a78bfa" style={{ marginRight: 8 }} />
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

            {/* BOTTOM ACTION BAR */}
            <View style={[styles.bottomContainer, mode !== 'picker' && styles.bottomContainerHidden]}>
                <TouchableOpacity
                    style={styles.confirmButton}
                    activeOpacity={0.9}
                    onPress={() => console.log('Confirmed Location:', region)}
                >
                    <Text style={styles.confirmButtonText}>Confirm Location</Text>
                    <View style={styles.checkIconCircle}>
                        <Feather name="check" size={16} color="#FFFFFF" />
                    </View>
                </TouchableOpacity>
            </View>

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

    // Header
    headerContainer: {
        position: 'absolute',
        top: Platform.OS === 'android' ? 10 : 0,
        left: 20,
        right: 20,
        flexDirection: 'row',
        alignItems: 'center',
        zIndex: 50,
        justifyContent: 'space-between',
    },
    iconButton: {
        width: 48,
        height: 48,
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 5,
        borderWidth: 1,
        borderColor: '#f1f5f9',
    },
    titleContainer: {
        flex: 1,
        height: 48,
        backgroundColor: '#FFFFFF',
        marginHorizontal: 12,
        borderRadius: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 5,
        borderWidth: 1,
        borderColor: '#f1f5f9',
    },
    titleText: {
        fontSize: 11,
        fontWeight: '900', // Black
        color: '#0f172a',
        letterSpacing: 0.5,
        textTransform: 'uppercase',
    },
    modeButton: {
        backgroundColor: '#f1f5f9',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#e2e8f0',
    },
    modeButtonText: {
        fontSize: 10,
        fontWeight: '900',
        color: '#475569',
        textTransform: 'uppercase',
    },

    // Search Area Button
    searchButtonWrapper: {
        position: 'absolute',
        top: Platform.OS === 'android' ? 110 : 120, // Adjust based on header height
        left: 0,
        right: 0,
        alignItems: 'center',
        zIndex: 40,
    },
    searchButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#0f172a',
        paddingHorizontal: 24,
        paddingVertical: 12,
        borderRadius: 9999,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.2,
        shadowRadius: 10,
        elevation: 8,
    },
    searchButtonText: {
        color: '#FFFFFF',
        fontSize: 10,
        fontWeight: '900',
        textTransform: 'uppercase',
        letterSpacing: 1,
    },

    // Store Marker
    markerContainer: {
        alignItems: 'center',
    },
    markerLabelContainer: {
        backgroundColor: '#FFFFFF',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 8, // Changed to 8 for better multiline look (or keep pill if prefer)
        borderWidth: 2,
        borderColor: '#f1f5f9',
        marginBottom: 6,
        // maxWidth: 160, <--- REMOVED
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 3,
        alignSelf: 'flex-start' // Allow it to fit content
    },
    markerLabelText: {
        fontSize: 11,
        fontWeight: '900',
        color: '#0f172a',
        textTransform: 'uppercase',
        textAlign: 'center',
        // numberOfLines removed (default is wrap)
    },
    pinContainer: {
        alignItems: 'center',
    },
    pinCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#7c3aed',
        borderWidth: 3.5,
        borderColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 6,
        elevation: 5,
    },
    pinTriangle: {
        width: 0,
        height: 0,
        backgroundColor: 'transparent',
        borderStyle: 'solid',
        borderLeftWidth: 8,
        borderRightWidth: 8,
        borderTopWidth: 10,
        borderLeftColor: 'transparent',
        borderRightColor: 'transparent',
        borderTopColor: '#7c3aed',
        marginTop: -2,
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
        backgroundColor: '#7c3aed',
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
        backgroundColor: '#7c3aed',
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
        backgroundColor: '#7c3aed',
        borderRadius: 24,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        borderBottomWidth: 4,
        borderBottomColor: '#5b21b6', // Darker violet
        shadowColor: '#7c3aed',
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
        borderTopColor: '#7C3AED',
    },
    loadingText: {
        fontSize: 15,
        fontWeight: '500',
        color: '#6B7280',
        letterSpacing: 0.3,
    },
});

export default MapLocationScreen;