import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, ActivityIndicator, Alert, StatusBar, Platform, Modal, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MapView, { Marker, Polyline, PROVIDER_DEFAULT, PROVIDER_GOOGLE } from 'react-native-maps';
import { useRoute, useNavigation } from '@react-navigation/native';
import { Ionicons, FontAwesome5, MaterialCommunityIcons, MaterialIcons, Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import { locationService } from '../../../services';
import { Header } from '../../../components/Header';
import { Navigation } from 'lucide-react-native';
import { UserLocationPulseMapCircles } from '../figma/userLocationPulseMapCircles';
import { VIEW_ON_MAP_LAYOUT } from '../figma/viewOnMapScreenAssets';

const { width, height } = Dimensions.get('window');

// Decode OSRM polyline
const decodePolyline = (encoded: string) => {
    if (!encoded) return [];
    const poly = [];
    let index = 0, len = encoded.length;
    let lat = 0, lng = 0;

    while (index < len) {
        let b, shift = 0, result = 0;
        do {
            b = encoded.charCodeAt(index++) - 63;
            result |= (b & 0x1f) << shift;
            shift += 5;
        } while (b >= 0x20);
        const dlat = ((result & 1) !== 0 ? ~(result >> 1) : (result >> 1));
        lat += dlat;

        shift = 0;
        result = 0;
        do {
            b = encoded.charCodeAt(index++) - 63;
            result |= (b & 0x1f) << shift;
            shift += 5;
        } while (b >= 0x20);
        const dlng = ((result & 1) !== 0 ? ~(result >> 1) : (result >> 1));
        lng += dlng;

        poly.push({
            latitude: lat / 1e5,
            longitude: lng / 1e5,
        });
    }
    return poly;
};

const NavigationScreen = () => {
    const route: any = useRoute();
    const navigation = useNavigation();
    const mapRef = useRef<MapView>(null);

    const { origin, destination } = route.params || {};

    const [routeCoords, setRouteCoords] = useState<any[]>([]);
    const [distance, setDistance] = useState<string | null>(null);
    const [duration, setDuration] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [isNavigating, setIsNavigating] = useState(false);
    const [showRecenter, setShowRecenter] = useState(false);

    const [selectedMode, setSelectedMode] = useState<'car' | 'bike' | 'transit' | 'walk'>('car');
    const [routeInfo, setRouteInfo] = useState<{ [key: string]: { duration: string, distance: string, coords?: any[] } }>({});

    // Tracking & Arrival
    const [currentLocation, setCurrentLocation] = useState<any>(null);
    const locationSubscription = useRef<Location.LocationSubscription | null>(null);
    const [hasArrived, setHasArrived] = useState(false);
    const [isPreviewOnly, setIsPreviewOnly] = useState(false);
    const [mapZoomDelta, setMapZoomDelta] = useState(VIEW_ON_MAP_LAYOUT.defaultMapLatitudeDelta);

    useEffect(() => {
        if (origin && destination) {
            checkIfPreviewOnly();
            fetchAllRoutes();
        } else {
            Alert.alert("Error", "Invalid navigation parameters");
            navigation.goBack();
        }
    }, [origin, destination]);

    const checkIfPreviewOnly = async () => {
        // If origin has a specific flag, use that first
        if (origin.isCurrentLocation) {
            setIsPreviewOnly(false);
            return;
        }

        // Otherwise check distance
        try {
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status === 'granted') {
                const loc = await Location.getCurrentPositionAsync({});
                const dist = getDistanceFromLatLonInKm(
                    loc.coords.latitude, loc.coords.longitude,
                    origin.lat, origin.lng
                );
                // If distance > 0.2km (200m), assume custom start point -> Preview Mode
                if (dist > 0.2) {
                    setIsPreviewOnly(true);
                } else {
                    setIsPreviewOnly(false);
                }
            }
        } catch (e) {
            console.log("Error checking location for preview mode:", e);
            // Default to preview if cant verify? or allow start? 
            // Better to allow start if uncertain to not block user.
        }
    };

    const fetchRouteData = async (mode: 'car' | 'walk' | 'bike' | 'transit', isSelected: boolean) => {
        try {
            // Google Mode Mapping
            let googleMode: 'driving' | 'walking' | 'bicycling' | 'transit' = 'driving';
            if (mode === 'walk') googleMode = 'walking';
            if (mode === 'bike') googleMode = 'bicycling';
            if (mode === 'transit') googleMode = 'transit';

            const originStr = `${origin.lat},${origin.lng}`;
            const destStr = `${destination.lat},${destination.lng}`;

            const data = await locationService.getDirections(originStr, destStr, googleMode);

            if (data && data.points) {
                const points = decodePolyline(data.points);

                const distStr = data.distance;
                const durStr = data.duration;

                // Update cache
                setRouteInfo(prev => ({
                    ...prev,
                    [mode]: { duration: durStr, distance: distStr, coords: points }
                }));

                // If this is the currently selected mode, update main display state
                if (isSelected) {
                    setRouteCoords(points);
                    setDistance(distStr);
                    setDuration(durStr);
                    setTimeout(() => {
                        fitToRoute(points);
                    }, 500);
                }
            } else {
                if (isSelected) {
                    console.log("Navigation Error: Could not fetch route. Check API key/permissions.");
                    setLoading(false);
                }
            }
        } catch (error) {
            console.error(`Error fetching ${mode} route:`, error);
        }
    };

    const fetchAllRoutes = async () => {
        setLoading(true);
        // Fetch both primary modes in parallel
        await Promise.all([
            fetchRouteData('car', selectedMode === 'car'),
            fetchRouteData('walk', selectedMode === 'walk')
        ]);
        setLoading(false);
    };

    // Initial load
    useEffect(() => {
        if (origin && destination) {
            fetchAllRoutes();
        }
    }, [origin, destination]);

    // Handle mode switch without re-fetching if cached
    useEffect(() => {
        const info = routeInfo[selectedMode];
        if (info) {
            setRouteCoords(info.coords as any);
            setDistance(info.distance);
            setDuration(info.duration);
            fitToRoute(info.coords as any);
        } else if (origin && destination && !loading) {
            // Fallback if not cached yet (rare if fetchAll works)
            fetchRouteData(selectedMode, true);
        }
    }, [selectedMode]);

    const fitToRoute = (points = routeCoords) => {
        mapRef.current?.fitToCoordinates(points, {
            edgePadding: { top: 180, right: 50, bottom: 180, left: 50 },
            animated: true,
        });
        setShowRecenter(false);
    };

    // --- Real-time Location Tracking ---
    useEffect(() => {
        if (isNavigating) {
            startTracking();
        } else {
            stopTracking();
        }
        return () => stopTracking();
    }, [isNavigating]);

    const startTracking = async () => {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert('Permission Denied', 'Location permission is required for navigation.');
            return;
        }

        locationSubscription.current = await Location.watchPositionAsync(
            {
                accuracy: Location.Accuracy.High,
                timeInterval: 2000,
                distanceInterval: 10,
            },
            (loc) => {
                const { latitude, longitude } = loc.coords;
                setCurrentLocation({ latitude, longitude });

                // Animate camera to follow user
                if (!showRecenter && mapRef.current) {
                    mapRef.current.animateCamera({
                        center: { latitude, longitude },
                        zoom: 18,
                        heading: loc.coords.heading || 0,
                        pitch: 60,
                    }, { duration: 1000 });
                }

                // Check Arrival (Simple Euclidean for short distances is fine)
                if (destination) {
                    const distMeters = getDistanceFromLatLonInKm(latitude, longitude, destination.lat, destination.lng) * 1000;
                    if (distMeters < 50 && !hasArrived) { // 50m threshold
                        setHasArrived(true);
                        setIsNavigating(false); // Stop nav logic (but keep map view maybe?)
                        stopTracking();
                    }
                }
            }
        );
    };

    const stopTracking = () => {
        if (locationSubscription.current) {
            locationSubscription.current.remove();
            locationSubscription.current = null;
        }
    };

    // Helper: Haversine Formula
    const getDistanceFromLatLonInKm = (lat1: number, lon1: number, lat2: number, lon2: number) => {
        var R = 6371; // Radius of the earth in km
        var dLat = deg2rad(lat2 - lat1);
        var dLon = deg2rad(lon2 - lon1);
        var a =
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
        var c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        var d = R * c; // Distance in km
        return d;
    };

    const deg2rad = (deg: number) => {
        return deg * (Math.PI / 180);
    };

    const handleStartNav = () => {
        setIsNavigating(true);
        setHasArrived(false);
        // recenterCamera(); // tracking will handle initial center
    };

    const handleStopNav = () => {
        setIsNavigating(false);
        mapRef.current?.fitToCoordinates(routeCoords, {
            edgePadding: { top: 120, right: 50, bottom: 200, left: 50 },
            animated: true,
        });
    };

    const recenterCamera = () => {
        setShowRecenter(false);
        mapRef.current?.animateCamera({
            center: { latitude: origin.lat, longitude: origin.lng },
            zoom: 18,
            pitch: 60,
            heading: 0,
            altitude: 100
        }, { duration: 1000 });
    };

    const onRegionChange = () => {
        if (isNavigating && !showRecenter) {
            setShowRecenter(true);
        }
    };

    const renderTopBar = () => {
        if (!isNavigating) return (
            <Header
                title={destination?.name || 'Navigation'}
                icon={Navigation}
            />
        );

        // NAVIGATING MODE TOP BAR - Enhanced Design
        return (
            <View style={styles.navTopContainer}>
                <SafeAreaView edges={['top']} style={styles.safeAreaNav}>
                    <LinearGradient
                        colors={["#166534", "#166534", "#14532d"]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.navPrimaryCard}
                    >
                        <View style={styles.navCardContent}>
                            <View style={styles.navIconBox}>
                                <MaterialCommunityIcons name="arrow-u-left-top" size={28} color="#FFFFFF" />
                            </View>
                            <View style={styles.navTextBox}>
                                <Text style={styles.navInstruction}>Head northwest</Text>
                                <Text style={styles.navDistanceText}>In 200 m</Text>
                            </View>
                            <TouchableOpacity
                                style={styles.navCloseBtn}
                                onPress={handleStopNav}
                                activeOpacity={0.7}
                            >
                                <Feather name="x" size={20} color="#FFFFFF" />
                            </TouchableOpacity>
                        </View>
                    </LinearGradient>

                    {/* Secondary "Then" Card */}
                    <LinearGradient
                        colors={["#166534", "#14532d", "#14532d"]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.navThenCard}
                    >
                        <View style={styles.navThenContent}>
                            <Text style={styles.navThenText}>Then</Text>
                            <MaterialIcons name="turn-right" size={18} color="#FFFFFF" style={{ marginLeft: 8 }} />
                            <Text style={styles.navThenDistance}>Turn right in 500 m</Text>
                        </View>
                    </LinearGradient>
                </SafeAreaView>
            </View>
        );
    };

    const renderBottomBar = () => {
        if (!isNavigating) {
            if (loading && routeCoords.length === 0) return null;

            const modes = [
                { key: 'car', icon: 'car-sport', label: 'Vehicle', type: 'ion' },
                { key: 'walk', icon: 'walking', label: 'Walk', type: 'fa5' },
            ];

            return (
                <View style={styles.previewBottomCard}>
                    {/* Header: Selected Mode */}
                    <View style={styles.pbHeader}>
                        <View>
                            <Text style={styles.pbTitle}>Route Overview</Text>
                            <Text style={styles.pbSubtitle}>Choose your travel mode</Text>
                        </View>
                    </View>

                    {/* Mode Selector - Compact */}
                    <View style={styles.modeSelector}>
                        {modes.map((m: any) => {
                            const isSelected = selectedMode === m.key;
                            return (
                                <TouchableOpacity
                                    key={m.key}
                                    style={[styles.modeItem, isSelected && styles.modeItemSelected]}
                                    onPress={() => setSelectedMode(m.key)}
                                    activeOpacity={0.7}
                                >
                                    <LinearGradient
                                        colors={isSelected ? ['#166534', '#166534'] : ['#F1F5F9', '#FFFFFF']}
                                        start={{ x: 0, y: 0 }}
                                        end={{ x: 1, y: 1 }}
                                        style={styles.modeCard}
                                    >
                                        <View style={styles.modeIconContainer}>
                                            {m.type === 'ion' && <Ionicons name={m.icon} size={22} color={isSelected ? '#FFFFFF' : '#64748B'} />}
                                            {m.type === 'mat' && <MaterialIcons name={m.icon} size={22} color={isSelected ? '#FFFFFF' : '#64748B'} />}
                                            {m.type === 'fa5' && <FontAwesome5 name={m.icon} size={20} color={isSelected ? '#FFFFFF' : '#64748B'} />}
                                        </View>
                                        <Text style={[styles.modeLabel, isSelected && styles.modeLabelSelected]}>
                                            {m.label}
                                        </Text>
                                        <Text style={[styles.modeTime, isSelected && styles.modeTimeSelected]}>
                                            {routeInfo[m.key]?.duration || (isSelected ? duration : '--')}
                                        </Text>
                                    </LinearGradient>
                                </TouchableOpacity>
                            )
                        })}
                    </View>

                    <View style={styles.divider} />

                    {/* Summary Info - Compact */}
                    <View style={styles.summaryContainer}>
                        <View style={styles.summaryCard}>
                            <View style={styles.summaryIconContainer}>
                                <MaterialCommunityIcons name="clock-outline" size={20} color="#166534" />
                            </View>
                            <View style={styles.summaryInfo}>
                                <Text style={styles.summaryTime}>{duration}</Text>
                                <Text style={styles.summaryTag}>Time</Text>
                            </View>
                            <View style={styles.summaryDivider} />
                            <View style={styles.summaryInfo}>
                                <Text style={styles.summaryDistance}>{distance}</Text>
                                <Text style={styles.summaryTag}>Distance</Text>
                            </View>
                        </View>
                    </View>

                    {/* Action Button - Compact */}
                    <TouchableOpacity
                        style={[styles.startBtn, isPreviewOnly && styles.previewBtn]}
                        onPress={() => {
                            if (isPreviewOnly) {
                                Alert.alert("Preview Mode", "You are viewing a route from a different starting point. Navigation is only available from your current location.");
                            } else {
                                handleStartNav();
                            }
                        }}
                        activeOpacity={0.8}
                    >
                        <LinearGradient
                            colors={isPreviewOnly ? ['#64748B', '#475569'] : ['#166534', '#166534', '#14532d']}
                            style={styles.btnGradient}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                        >
                            <MaterialCommunityIcons
                                name={isPreviewOnly ? "map-outline" : "navigation"}
                                size={18}
                                color="#FFFFFF"
                                style={{ marginRight: 10 }}
                            />
                            <Text style={styles.startBtnText}>
                                {isPreviewOnly ? "Preview Route" : "Start Navigation"}
                            </Text>
                            <Feather name="arrow-right" size={18} color="#FFFFFF" style={{ marginLeft: 6 }} />
                        </LinearGradient>
                    </TouchableOpacity>
                </View>
            );
        }

        // NAVIGATING BOTTOM BAR - Enhanced Design
        return (
            <View style={styles.navBottomBar}>
                <LinearGradient
                    colors={['#FFFFFF', '#F8FAFC']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 0, y: 1 }}
                    style={styles.navBottomGradient}
                >
                    <View style={styles.navBottomRow}>
                        {/* Stats Section - Centered */}
                        <View style={styles.navStats}>
                            <View style={styles.navStatsCard}>
                                <View style={styles.navStatsIconContainer}>
                                    <MaterialCommunityIcons name="clock-outline" size={22} color="#166534" />
                                </View>
                                <View style={styles.navStatsText}>
                                    <Text style={styles.navTime}>{duration || '--'}</Text>
                                    <Text style={styles.navEtaLabel}>Estimated Time</Text>
                                </View>
                                <View style={styles.navStatsDivider} />
                                <View style={styles.navStatsDistanceContainer}>
                                    <MaterialCommunityIcons name="map-marker-distance" size={18} color="#166534" style={{ marginRight: 6 }} />
                                    <View>
                                        <Text style={styles.navDistanceValue}>{distance || '--'}</Text>
                                        <Text style={styles.navDistanceLabel}>Remaining</Text>
                                    </View>
                                </View>
                            </View>
                        </View>
                    </View>
                </LinearGradient>
            </View>
        );
    };

    const userCoord = currentLocation
        ? { latitude: currentLocation.latitude, longitude: currentLocation.longitude }
        : origin?.lat != null && origin?.lng != null
          ? { latitude: origin.lat, longitude: origin.lng }
          : null;

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor="#166534" />

            <MapView
                ref={mapRef}
                style={StyleSheet.absoluteFill}
                initialRegion={{
                    latitude: origin?.lat || 0,
                    longitude: origin?.lng || 0,
                    latitudeDelta: 0.05,
                    longitudeDelta: 0.05,
                }}
                provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : PROVIDER_DEFAULT}
                showsUserLocation={false}
                showsMyLocationButton={false}
                onPanDrag={onRegionChange}
                onRegionChange={(r) => setMapZoomDelta(r.latitudeDelta)}
                onRegionChangeComplete={(r) => setMapZoomDelta(r.latitudeDelta)}
            >
                {userCoord ? (
                    <UserLocationPulseMapCircles
                        center={userCoord}
                        latitudeDelta={mapZoomDelta}
                        zIndex={10}
                    />
                ) : null}

                {destination && <Marker
                    coordinate={{ latitude: destination.lat, longitude: destination.lng }}
                    title={destination.name || "Destination"}
                    tracksViewChanges={false} // Optimization: Prevent unnecessary redraws
                >
                    <Ionicons name="location" size={36} color="#EF4444" />
                </Marker>}

                {routeCoords.length > 0 && (
                    <Polyline
                        coordinates={routeCoords}
                        strokeColor="#4F46E5"
                        strokeWidth={5}
                    />
                )}
            </MapView>

            {/* TOP HEADER */}
            {renderTopBar()}

            {/* RIGHT SIDE CONTROLS - COMPASS ONLY */}
            <View style={[styles.rightControls, { bottom: isNavigating ? 140 : 250 }]}>
                <TouchableOpacity
                    style={styles.controlBtn}
                    onPress={() => {
                        mapRef.current?.animateCamera({ heading: 0 }, { duration: 500 });
                    }}
                >
                    <FontAwesome5 name="compass" size={20} color="#166534" />
                </TouchableOpacity>
            </View>

            {/* RE-CENTER BUTTON - CAPSULE STYLE */}
            {showRecenter && (
                <TouchableOpacity style={styles.recenterBtn} onPress={isNavigating ? recenterCamera : () => fitToRoute()}>
                    <Text style={styles.recenterText}>Re-centre</Text>
                    <MaterialCommunityIcons name="navigation-variant" size={18} color="white" style={{ marginLeft: 6 }} />
                </TouchableOpacity>
            )}

            {/* BOTTOM BAR */}
            {renderBottomBar()}

            {/* Loading Indicator - Non-blocking (e.g. over map or integrated) */}
            {loading && routeCoords.length === 0 && (
                <View style={styles.loadingOverlay}>
                    <ActivityIndicator size="large" color="#166534" />
                </View>
            )}
            {/* Arrival Modal – previous style with proper formatting and no cut-off */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={hasArrived}
                onRequestClose={() => setHasArrived(false)}
            >
                <View style={styles.arrivalOverlay}>
                    <View style={styles.arrivalCard}>
                        <LinearGradient
                            colors={["#166534", "#166534", "#14532d"]}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={styles.arrivalHeader}
                        >
                            <View style={styles.arrivalIconContainer}>
                                <MaterialCommunityIcons name="flag-checkered" size={48} color="#FFFFFF" />
                            </View>
                        </LinearGradient>

                        <ScrollView
                            style={styles.arrivalScroll}
                            contentContainerStyle={styles.arrivalScrollContent}
                            showsVerticalScrollIndicator={false}
                        >
                            <Text style={styles.arrivalTitle}>You have arrived!</Text>
                            {destination?.name ? (
                                <Text style={styles.arrivalDestinationName} numberOfLines={2}>{destination.name}</Text>
                            ) : (
                                <Text style={styles.arrivalSub}>You've reached your destination.</Text>
                            )}

                            <View style={styles.arrivalStatsRow}>
                                <View style={styles.arrivalStat}>
                                    <View style={styles.arrivalStatIcon}>
                                        <MaterialCommunityIcons name="clock-outline" size={24} color="#166534" />
                                    </View>
                                    <Text style={styles.arrivalStatValue} numberOfLines={1}>{duration}</Text>
                                    <Text style={styles.arrivalStatLabel}>Time</Text>
                                </View>
                                <View style={styles.verticalDivider} />
                                <View style={styles.arrivalStat}>
                                    <View style={styles.arrivalStatIcon}>
                                        <MaterialCommunityIcons name="map-marker-distance" size={24} color="#166534" />
                                    </View>
                                    <Text style={styles.arrivalStatValue} numberOfLines={1}>{distance}</Text>
                                    <Text style={styles.arrivalStatLabel}>Distance</Text>
                                </View>
                            </View>

                            <TouchableOpacity
                                style={styles.doneBtn}
                                onPress={() => {
                                    setHasArrived(false);
                                    navigation.goBack();
                                }}
                                activeOpacity={0.8}
                            >
                                <LinearGradient
                                    colors={["#166534", "#166534", "#14532d"]}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 0 }}
                                    style={styles.doneBtnGradient}
                                >
                                    <Text style={styles.doneBtnText}>Done</Text>
                                    <Feather name="check" size={20} color="#FFFFFF" style={{ marginLeft: 8 }} />
                                </LinearGradient>
                            </TouchableOpacity>
                        </ScrollView>
                    </View>
                </View>
            </Modal>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8FAFC',
    },


    // Nav Top Cards - Compact
    navTopContainer: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        marginTop: Platform.OS === 'ios' ? 8 : 12,
    },
    safeAreaNav: {
        paddingHorizontal: 16,
        paddingTop: Platform.OS === 'ios' ? 8 : 12,
    },
    navPrimaryCard: {
        borderRadius: 20,
        padding: 0,
        minHeight: 88,
        shadowColor: '#166534',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4,
        shadowRadius: 20,
        elevation: 12,
        overflow: 'hidden',
        marginBottom: 8,
    },
    navCardContent: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 18,
    },
    navIconBox: {
        width: 52,
        height: 52,
        borderRadius: 16,
        backgroundColor: 'rgba(255,255,255,0.25)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 14,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.3)',
    },
    navTextBox: {
        flex: 1,
    },
    navInstruction: {
        fontSize: 20,
        fontWeight: '900',
        color: '#FFFFFF',
        marginBottom: 4,
        letterSpacing: -0.3,
    },
    navDistanceText: {
        fontSize: 13,
        fontWeight: '700',
        color: 'rgba(255,255,255,0.95)',
        letterSpacing: 0.2,
    },
    navCloseBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginLeft: 8,
    },

    navThenCard: {
        borderRadius: 16,
        padding: 0,
        overflow: 'hidden',
        shadowColor: '#14532d',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: 8,
    },
    navThenContent: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 14,
        paddingHorizontal: 16,
    },
    navThenText: {
        color: '#FFFFFF',
        fontWeight: '800',
        fontSize: 13,
        letterSpacing: 0.2,
    },
    navThenDistance: {
        color: 'rgba(255,255,255,0.95)',
        fontWeight: '600',
        fontSize: 12,
        marginLeft: 'auto',
    },

    // Bottom Preview
    // Bottom Preview (Redesigned)
    // Bottom Preview - Compact Design
    previewBottomCard: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: '#FFFFFF',
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        padding: 24,
        paddingBottom: Platform.OS === 'ios' ? 34 : 24,
        elevation: 20,
        shadowColor: '#166534',
        shadowOffset: { width: 0, height: -8 },
        shadowOpacity: 0.2,
        shadowRadius: 24,
    },
    pbHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 16,
    },
    pbTitle: {
        fontSize: 22,
        fontWeight: '900',
        color: '#0F172A',
        marginBottom: 4,
        letterSpacing: -0.5,
    },
    pbSubtitle: {
        fontSize: 13,
        fontWeight: '600',
        color: '#64748B',
        letterSpacing: 0.1,
    },
    pbHeaderActions: {
        flexDirection: 'row',
        gap: 8,
    },
    pbHeaderBtn: {
        width: 36, height: 36,
        borderRadius: 18,
        backgroundColor: '#F1F5F9',
        alignItems: 'center', justifyContent: 'center',
    },

    // Mode Selector - Compact
    modeSelector: {
        flexDirection: 'row',
        gap: 10,
        marginBottom: 16,
    },
    modeItem: {
        flex: 1,
    },
    modeItemSelected: {
        transform: [{ scale: 1.01 }],
    },
    modeCard: {
        borderRadius: 16,
        padding: 16,
        alignItems: 'center',
        borderWidth: 2,
        borderColor: 'transparent',
        shadowColor: '#166534',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 4,
    },
    modeIconContainer: {
        height: 36,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 6,
    },
    modeLabel: {
        fontSize: 12,
        fontWeight: '700',
        color: '#64748B',
        marginBottom: 4,
    },
    modeLabelSelected: {
        color: '#FFFFFF',
    },
    modeTime: {
        fontSize: 14,
        color: '#94A3B8',
        fontWeight: '600',
    },
    modeTimeSelected: {
        color: '#FFFFFF',
        fontWeight: '800',
    },
    divider: {
        height: 1,
        backgroundColor: '#E2E8F0',
        marginHorizontal: -20,
        marginBottom: 16,
        marginTop: 4,
    },

    // Summary - Compact
    summaryContainer: {
        marginBottom: 16,
    },
    summaryCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F8FAFC',
        borderRadius: 16,
        padding: 16,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        shadowColor: '#166534',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
        elevation: 2,
    },
    summaryIconContainer: {
        width: 40,
        height: 40,
        borderRadius: 10,
        backgroundColor: '#dcfce7',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    summaryInfo: {
        flex: 1,
    },
    summaryTime: {
        fontSize: 20,
        fontWeight: '900',
        color: '#166534',
        marginBottom: 2,
    },
    summaryDistance: {
        fontSize: 18,
        fontWeight: '800',
        color: '#166534',
        marginBottom: 2,
    },
    summaryTag: {
        fontSize: 11,
        fontWeight: '600',
        color: '#64748B',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    summaryDivider: {
        width: 1,
        height: 36,
        backgroundColor: '#E2E8F0',
        marginHorizontal: 12,
    },

    // Actions - Compact
    startBtn: {
        height: 56,
        borderRadius: 18,
        overflow: 'hidden',
        marginTop: 12,
        elevation: 8,
        shadowColor: '#166534',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.35,
        shadowRadius: 12,
    },
    previewBtn: {
        shadowColor: '#64748B',
    },
    btnGradient: {
        flex: 1,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 4,
    },
    startBtnText: {
        color: 'white',
        fontWeight: '900',
        fontSize: 17,
        letterSpacing: 0.5,
    },

    // Nav Bottom Bar
    // Nav Bottom Bar - Enhanced
    navBottomBar: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        overflow: 'hidden',
        shadowColor: '#166534',
        shadowOffset: { width: 0, height: -8 },
        shadowOpacity: 0.2,
        shadowRadius: 24,
        elevation: 20,
    },
    navBottomGradient: {
        padding: 20,
        paddingBottom: Platform.OS === 'ios' ? 34 : 28,
    },
    navBottomRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    navStats: {
        width: '100%',
        alignItems: 'center',
    },
    navStatsCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 16,
        borderWidth: 2,
        borderColor: '#E9D5FF',
        shadowColor: '#166534',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 4,
        width: '100%',
    },
    navStatsIconContainer: {
        width: 44,
        height: 44,
        borderRadius: 12,
        backgroundColor: '#dcfce7',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    navStatsText: {
        flex: 1,
    },
    navTime: {
        fontSize: 24,
        color: '#166534',
        fontWeight: '900',
        marginBottom: 2,
        letterSpacing: -0.5,
    },
    navEtaLabel: {
        fontSize: 11,
        color: '#64748B',
        fontWeight: '700',
        textTransform: 'uppercase',
        letterSpacing: 0.8,
    },
    navStatsDivider: {
        width: 1,
        height: 40,
        backgroundColor: '#E2E8F0',
        marginHorizontal: 16,
    },
    navStatsDistanceContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingLeft: 4,
    },
    navDistanceValue: {
        fontSize: 20,
        color: '#166534',
        fontWeight: '900',
        marginBottom: 2,
        letterSpacing: -0.3,
    },
    navDistanceLabel: {
        fontSize: 11,
        color: '#64748B',
        fontWeight: '700',
        textTransform: 'uppercase',
        letterSpacing: 0.8,
    },
    navOptionsBtn: { display: 'none' },

    // Controls - Right
    rightControls: {
        position: 'absolute',
        right: 16,
        alignItems: 'center',
        gap: 12,
    },
    controlBtn: {
        width: 44, height: 44,
        borderRadius: 22,
        backgroundColor: 'white',
        justifyContent: 'center', alignItems: 'center',
        elevation: 4,
        shadowColor: '#000',
        shadowOpacity: 0.1,
    },

    // Recenter - IMPROVED STYLE
    recenterBtn: {
        position: 'absolute',
        bottom: 150,
        left: 16,
        backgroundColor: '#166534',
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderRadius: 28,
        flexDirection: 'row',
        alignItems: 'center',
        elevation: 8,
        shadowColor: '#166534',
        shadowOpacity: 0.4,
        shadowRadius: 12,
        borderWidth: 2,
        borderColor: '#FFFFFF',
    },
    recenterText: {
        color: 'white',
        fontWeight: '800',
        fontSize: 15,
        letterSpacing: 0.3,
    },

    // Puck
    puckOuter: { width: 22, height: 22, borderRadius: 11, backgroundColor: 'white', borderWidth: 2, borderColor: '#166534', justifyContent: 'center', alignItems: 'center', elevation: 2 },
    puckInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#166534' },

    loadingOverlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.7)' },

    // Arrival Modal – previous style, proper formatting, no cut-off
    arrivalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'flex-end',
    },
    arrivalCard: {
        backgroundColor: '#FFFFFF',
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        overflow: 'hidden',
        shadowColor: '#166534',
        shadowOffset: { width: 0, height: -8 },
        shadowOpacity: 0.3,
        shadowRadius: 20,
        elevation: 20,
        maxHeight: '90%',
    },
    arrivalHeader: {
        paddingTop: 60,
        paddingBottom: 24,
        alignItems: 'center',
        paddingHorizontal: 24,
    },
    arrivalIconContainer: {
        width: 96,
        height: 96,
        borderRadius: 48,
        backgroundColor: 'rgba(255,255,255,0.25)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 4,
        borderColor: '#FFFFFF',
        marginTop: -48,
    },
    arrivalScroll: {
        flexGrow: 0,
    },
    arrivalScrollContent: {
        padding: 24,
        paddingTop: 32,
        paddingBottom: Platform.OS === 'ios' ? 40 : 24,
        alignItems: 'center',
    },
    arrivalTitle: {
        fontSize: 28,
        fontWeight: '900',
        color: '#0F172A',
        marginBottom: 8,
        textAlign: 'center',
    },
    arrivalDestinationName: {
        fontSize: 16,
        color: '#166534',
        fontWeight: '600',
        marginBottom: 32,
        textAlign: 'center',
        paddingHorizontal: 16,
    },
    arrivalSub: {
        fontSize: 16,
        color: '#64748B',
        marginBottom: 32,
        textAlign: 'center',
        fontWeight: '500',
        paddingHorizontal: 16,
    },
    arrivalStatsRow: {
        flexDirection: 'row',
        width: '100%',
        justifyContent: 'space-around',
        marginBottom: 32,
        backgroundColor: '#F8FAFC',
        padding: 20,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    arrivalStat: {
        alignItems: 'center',
        flex: 1,
        minWidth: 0,
    },
    arrivalStatIcon: {
        width: 48,
        height: 48,
        borderRadius: 12,
        backgroundColor: '#dcfce7',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
    },
    arrivalStatValue: {
        fontSize: 22,
        fontWeight: '900',
        color: '#0F172A',
        marginBottom: 4,
        textAlign: 'center',
    },
    arrivalStatLabel: {
        fontSize: 12,
        color: '#64748B',
        fontWeight: '600',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    verticalDivider: {
        width: 1,
        backgroundColor: '#E2E8F0',
        marginHorizontal: 16,
    },
    doneBtn: {
        width: '100%',
        height: 56,
        borderRadius: 16,
        overflow: 'hidden',
        shadowColor: '#166534',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
    doneBtnGradient: {
        flex: 1,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
    },
    doneBtnText: {
        color: '#FFFFFF',
        fontWeight: '900',
        fontSize: 18,
        letterSpacing: 0.5,
    },
});

export default NavigationScreen;
