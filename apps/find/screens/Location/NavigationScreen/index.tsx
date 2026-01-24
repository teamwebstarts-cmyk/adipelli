import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, ActivityIndicator, Alert, StatusBar, Platform, Modal } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_DEFAULT, PROVIDER_GOOGLE } from 'react-native-maps';
import { useRoute, useNavigation } from '@react-navigation/native';
import { Ionicons, FontAwesome5, MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';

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
    const [routeInfo, setRouteInfo] = useState<{ [key: string]: { duration: string, distance: string } }>({});

    // Tracking & Arrival
    const [currentLocation, setCurrentLocation] = useState<any>(null);
    const locationSubscription = useRef<Location.LocationSubscription | null>(null);
    const [hasArrived, setHasArrived] = useState(false);
    const [isPreviewOnly, setIsPreviewOnly] = useState(false);

    useEffect(() => {
        if (origin && destination) {
            checkIfPreviewOnly();
            fetchRoute();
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

    const fetchRoute = async (mode = selectedMode) => {
        setLoading(true);
        try {
            // Map modes to OSRM profiles
            let profile = 'driving';
            if (mode === 'walk') profile = 'walking';
            if (mode === 'bike') profile = 'driving'; // Use driving for bike but maybe we can adjust later. 
            // Note: OSRM 'cycling' is often for bicycles (paths), not motorbikes. 'driving' is better for motorbikes.

            const url = `http://router.project-osrm.org/route/v1/${profile}/${origin.lng},${origin.lat};${destination.lng},${destination.lat}?overview=full&geometries=polyline`;

            const response = await fetch(url);
            const data = await response.json();

            if (data.routes && data.routes.length > 0) {
                const routeData = data.routes[0];
                const points = decodePolyline(routeData.geometry);
                setRouteCoords(points);

                const distKm = (routeData.distance / 1000).toFixed(1);
                let durMin = Math.round(routeData.duration / 60);

                // Adjust duration for Bike (heuristic: slightly faster than car in traffic, or just same as driving for now)
                // For Walk, OSRM walking is fine.

                let durationStr = "";
                if (durMin > 60) {
                    const hr = Math.floor(durMin / 60);
                    const min = durMin % 60;
                    durationStr = `${hr} hr ${min} min`;
                } else {
                    durationStr = `${durMin} min`;
                }

                setDistance(`${distKm} km`);
                setDuration(durationStr);

                // Update cache for this mode
                setRouteInfo(prev => ({
                    ...prev,
                    [mode]: { duration: durationStr, distance: `${distKm} km` }
                }));

                setTimeout(() => {
                    fitToRoute(points);
                }, 500);
            } else {
                Alert.alert("Route Fetch Failed", "Could not find a route.");
            }
        } catch (error) {
            console.error("OSRM Fetch Error:", error);
            Alert.alert("Error", "Unable to fetch route.");
        } finally {
            setLoading(false);
        }
    };

    // Effect to refetch when mode changes
    useEffect(() => {
        if (origin && destination) {
            fetchRoute(selectedMode);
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
            <View style={styles.header}>
                <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
                    <Ionicons name="arrow-back" size={24} color="#1E293B" />
                </TouchableOpacity>
                <View style={{ flex: 1 }}>
                    <Text style={styles.headerTitle} numberOfLines={1}>To {destination?.name}</Text>
                    <Text style={styles.headerSubtitle}>{distance} • {duration}</Text>
                </View>
            </View>
        );

        // NAVIGATING MODE TOP BAR
        return (
            <View style={styles.navTopContainer}>
                {/* Primary Green Card -> App Theme Purple */}
                <View style={styles.navPrimaryCard}>
                    <View style={styles.navIconBox}>
                        <MaterialCommunityIcons name="arrow-u-left-top" size={32} color="white" />
                    </View>
                    <View style={styles.navTextBox}>
                        <Text style={styles.navInstruction}>Head northwest</Text>
                    </View>
                </View>

                {/* Secondary "Then" Card */}
                <View style={styles.navThenCard}>
                    <Text style={styles.navThenText}>Then</Text>
                    <MaterialIcons name="turn-right" size={20} color="white" style={{ marginLeft: 8 }} />
                </View>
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
                    {/* Header: Selected Mode (Simple) */}
                    <View style={styles.pbHeader}>
                        <Text style={styles.pbTitle}>
                            {selectedMode === 'car' ? 'Vehicle' : 'Walk'}
                        </Text>
                    </View>

                    {/* Mode Selector */}
                    <View style={styles.modeSelector}>
                        {modes.map((m: any) => {
                            const isSelected = selectedMode === m.key;
                            return (
                                <TouchableOpacity
                                    key={m.key}
                                    style={styles.modeItem}
                                    onPress={() => setSelectedMode(m.key)}
                                >
                                    <View style={styles.modeIconContainer}>
                                        {m.type === 'ion' && <Ionicons name={m.icon} size={24} color={isSelected ? '#7C3AED' : '#94A3B8'} />}
                                        {m.type === 'mat' && <MaterialIcons name={m.icon} size={24} color={isSelected ? '#7C3AED' : '#94A3B8'} />}
                                        {m.type === 'fa5' && <FontAwesome5 name={m.icon} size={20} color={isSelected ? '#7C3AED' : '#94A3B8'} />}
                                    </View>
                                    <Text style={[styles.modeTime, isSelected && styles.modeTimeSelected]}>
                                        {routeInfo[m.key]?.duration || duration || '--'}
                                    </Text>
                                    {isSelected && <View style={styles.modeUnderline} />}
                                </TouchableOpacity>
                            )
                        })}
                    </View>

                    <View style={styles.divider} />

                    {/* Summary Info */}
                    <View style={styles.summaryContainer}>
                        <View style={styles.summaryRow}>
                            <Text style={styles.summaryTime}>{duration}</Text>
                            <Text style={styles.summaryDistance}>({distance})</Text>
                        </View>
                        <Text style={styles.summaryTag}>Fastest route</Text>
                    </View>

                    {/* Action Buttons: Modern Floating Start Button or Preview */}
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
                            colors={isPreviewOnly ? ['#64748B', '#475569'] : ['#7C3AED', '#6D28D9']}
                            style={styles.btnGradient}
                            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                        >
                            <FontAwesome5
                                name={isPreviewOnly ? "map" : "location-arrow"}
                                size={20}
                                color="white"
                                style={{ marginRight: 12 }}
                            />
                            <Text style={styles.startBtnText}>
                                {isPreviewOnly ? "Preview Route" : "Start Navigation"}
                            </Text>
                        </LinearGradient>
                    </TouchableOpacity>
                </View>
            );
        }

        // NAVIGATING BOTTOM BAR (Dark)
        // NAVIGATING BOTTOM BAR (Modern Light Theme)
        return (
            <View style={styles.navBottomBar}>
                <View style={styles.navBottomRow}>
                    {/* Stats Section (Left) */}
                    <View style={styles.navStats}>
                        <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
                            <Text style={styles.navTime}>{duration?.split(' ')[0] + ' ' + (duration?.split(' ')[1] || '')}</Text>
                            <Text style={styles.navEtaLabel}>ETA</Text>
                        </View>
                        <Text style={styles.navDistance}>{distance} • Arrival</Text>
                    </View>

                    {/* Exit Button (Right - Modern Pill) */}
                    <TouchableOpacity style={styles.navExitBtn} onPress={handleStopNav} activeOpacity={0.8}>
                        <View style={styles.exitBtnInner}>
                            <Ionicons name="close" size={20} color="#EF4444" style={{ marginRight: 4 }} />
                            <Text style={styles.exitBtnText}>Exit</Text>
                        </View>
                    </TouchableOpacity>
                </View>
            </View>
        );
    };

    return (
        <View style={styles.container}>
            <StatusBar barStyle={isNavigating ? "light-content" : "dark-content"} backgroundColor={isNavigating ? "#0F5C3E" : "transparent"} translucent />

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
                showsUserLocation={true}
                showsMyLocationButton={false}
                onPanDrag={onRegionChange}
            >
                {/* User Puck - Dynamic or Origin */}
                <Marker
                    coordinate={currentLocation
                        ? { latitude: currentLocation.latitude, longitude: currentLocation.longitude }
                        : { latitude: origin?.lat || 0, longitude: origin?.lng || 0 }
                    }
                    title="You"
                    anchor={{ x: 0.5, y: 0.5 }}
                    flat // Flat against map
                >
                    <View style={styles.puckOuter}>
                        <View style={styles.puckInner} />
                    </View>
                </Marker>

                {destination && <Marker coordinate={{ latitude: destination.lat, longitude: destination.lng }} title={destination.name || "Destination"}>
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
                    <FontAwesome5 name="compass" size={20} color="#7C3AED" />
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

            {loading && (
                <View style={styles.loadingOverlay}>
                    <ActivityIndicator size="large" color="#7C3AED" />
                </View>
            )}
            {/* Arrival Modal */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={hasArrived}
                onRequestClose={() => setHasArrived(false)}
            >
                <View style={styles.arrivalOverlay}>
                    <View style={styles.arrivalCard}>
                        <View style={styles.arrivalIconContainer}>
                            <MaterialCommunityIcons name="flag-checkered" size={40} color="white" />
                        </View>
                        <Text style={styles.arrivalTitle}>You have arrived!</Text>
                        <Text style={styles.arrivalSub}>You've reached your destination.</Text>

                        <View style={styles.arrivalStatsRow}>
                            <View style={styles.arrivalStat}>
                                <Text style={styles.arrivalStatValue}>{duration}</Text>
                                <Text style={styles.arrivalStatLabel}>Time</Text>
                            </View>
                            <View style={styles.verticalDivider} />
                            <View style={styles.arrivalStat}>
                                <Text style={styles.arrivalStatValue}>{distance}</Text>
                                <Text style={styles.arrivalStatLabel}>Distance</Text>
                            </View>
                        </View>

                        <TouchableOpacity
                            style={styles.doneBtn}
                            onPress={() => {
                                setHasArrived(false);
                                navigation.goBack();
                            }}
                        >
                            <Text style={styles.doneBtnText}>Done</Text>
                        </TouchableOpacity>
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

    // Header
    header: {
        position: 'absolute',
        top: 50,
        left: 16,
        right: 16,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'white',
        borderRadius: 12,
        padding: 12,
        shadowColor: '#000',
        elevation: 4,
    },
    headerTitle: { fontSize: 16, fontWeight: '700', color: '#1E293B', marginBottom: 2 },
    headerSubtitle: { fontSize: 13, color: '#64748B', fontWeight: '500' },
    backButton: { marginRight: 12, padding: 4 },

    // Nav Top Cards
    navTopContainer: {
        position: 'absolute',
        top: 40,
        left: 16,
        right: 16,
    },
    navPrimaryCard: {
        backgroundColor: '#7C3AED', // App Theme Purple
        borderRadius: 12,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 80,
        shadowColor: '#000',
        elevation: 6,
    },
    navIconBox: { marginRight: 16 },
    navTextBox: { flex: 1 },
    navInstruction: { fontSize: 24, fontWeight: 'bold', color: 'white' },

    navThenCard: {
        backgroundColor: '#5B21B6', // Darker Purple
        borderBottomLeftRadius: 12,
        borderBottomRightRadius: 12,
        marginHorizontal: 12,
        marginTop: -4,
        padding: 12,
        paddingTop: 16,
        flexDirection: 'row',
        alignItems: 'center',
        zIndex: -1,
    },
    navThenText: { color: 'white', fontWeight: '600', fontSize: 14 },

    // Bottom Preview
    // Bottom Preview (Redesigned)
    // Bottom Preview (Redesigned - Light Theme)
    previewBottomCard: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: 'white',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 20,
        paddingBottom: 40,
        elevation: 10,
        shadowColor: '#000',
        shadowOpacity: 0.1,
        shadowRadius: 10,
    },
    pbHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    pbTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#1E293B',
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

    // Mode Selector
    modeSelector: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 8,
        marginBottom: 16,
    },
    modeItem: {
        alignItems: 'center',
        flex: 1,
    },
    modeIconContainer: {
        height: 32,
        justifyContent: 'center',
        marginBottom: 4,
    },
    modeTime: {
        fontSize: 12,
        color: '#94A3B8',
        fontWeight: '500',
    },
    modeTimeSelected: {
        color: '#7C3AED', // Primary Purple
        fontWeight: '700',
    },
    modeUnderline: {
        position: 'absolute',
        bottom: -16,
        height: 3,
        width: '60%',
        backgroundColor: '#7C3AED',
        borderTopLeftRadius: 3,
        borderTopRightRadius: 3,
    },
    divider: {
        height: 1,
        backgroundColor: '#E2E8F0',
        marginHorizontal: -20,
        marginBottom: 20,
        marginTop: 4,
    },

    // Summary
    summaryContainer: {
        marginBottom: 24,
    },
    summaryRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
        marginBottom: 4,
    },
    summaryTime: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#16A34A', // Green
        marginRight: 10,
    },
    summaryDistance: {
        fontSize: 18,
        color: '#64748B',
    },
    summaryTag: {
        fontSize: 14,
        color: '#64748B',
    },

    // Actions
    startBtn: {
        height: 56,
        borderRadius: 28,
        overflow: 'hidden',
        marginTop: 10,
        elevation: 8,
        shadowColor: '#7C3AED',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
    },
    previewBtn: {
        shadowColor: '#64748B',
    },
    btnGradient: { flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
    startBtnText: { color: 'white', fontWeight: 'bold', fontSize: 18, letterSpacing: 0.5 },

    // Nav Bottom Bar
    // Nav Bottom Bar (Light Theme)
    navBottomBar: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: 'white',
        padding: 16,
        paddingBottom: 30,
        borderTopLeftRadius: 16,
        borderTopRightRadius: 16,
        shadowColor: '#000',
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 10,
    },
    navBottomRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    navExitBtn: {
        height: 44,
        paddingHorizontal: 20,
        borderRadius: 22,
        backgroundColor: '#FEE2E2', // Light Red
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#FECaca',
    },
    exitBtnInner: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    exitBtnText: {
        color: '#EF4444',
        fontWeight: '700',
        fontSize: 15,
    },
    navStats: { alignItems: 'flex-start', flex: 1 },
    navTime: { fontSize: 26, color: '#16A34A', fontWeight: '800', marginRight: 6 },
    navEtaLabel: { fontSize: 13, color: '#64748B', fontWeight: '600' },
    navDistance: { fontSize: 15, color: '#64748B', marginTop: 2, fontWeight: '500' },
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
        bottom: 150, left: 16,
        backgroundColor: '#7C3AED', // App Theme Purple
        paddingVertical: 10,
        paddingHorizontal: 16,
        borderRadius: 25,
        flexDirection: 'row',
        alignItems: 'center',
        elevation: 6,
        shadowColor: '#000',
        shadowOpacity: 0.3, // Slightly stronger shadow for contrast
        shadowRadius: 5,
    },
    recenterText: { color: 'white', fontWeight: '700', fontSize: 14 },

    // Puck
    puckOuter: { width: 22, height: 22, borderRadius: 11, backgroundColor: 'white', borderWidth: 2, borderColor: '#7C3AED', justifyContent: 'center', alignItems: 'center', elevation: 2 },
    puckInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#7C3AED' },

    loadingOverlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.7)' },

    // Arrival Modal
    arrivalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    arrivalCard: {
        backgroundColor: 'white',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 24,
        paddingBottom: 40,
        alignItems: 'center',
    },
    arrivalIconContainer: {
        width: 80, height: 80,
        borderRadius: 40,
        backgroundColor: '#16A34A', // Success Green
        justifyContent: 'center', alignItems: 'center',
        marginBottom: 16,
        marginTop: -64,
        borderWidth: 6,
        borderColor: 'white',
    },
    arrivalTitle: { fontSize: 24, fontWeight: 'bold', color: '#1E293B', marginBottom: 8 },
    arrivalSub: { fontSize: 16, color: '#64748B', marginBottom: 24, textAlign: 'center' },
    arrivalStatsRow: {
        flexDirection: 'row',
        width: '100%',
        justifyContent: 'space-evenly',
        marginBottom: 32,
        backgroundColor: '#F8FAFC',
        padding: 16,
        borderRadius: 12,
    },
    arrivalStat: { alignItems: 'center' },
    arrivalStatValue: { fontSize: 20, fontWeight: 'bold', color: '#1E293B' },
    arrivalStatLabel: { fontSize: 12, color: '#94A3B8', marginTop: 4 },
    verticalDivider: { width: 1, backgroundColor: '#E2E8F0' },
    doneBtn: {
        width: '100%',
        height: 56,
        backgroundColor: '#7C3AED',
        borderRadius: 28,
        justifyContent: 'center', alignItems: 'center',
    },
    doneBtnText: { color: 'white', fontWeight: 'bold', fontSize: 18 },
});

export default NavigationScreen;
