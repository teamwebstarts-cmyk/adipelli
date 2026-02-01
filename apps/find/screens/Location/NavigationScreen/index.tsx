import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, ActivityIndicator, Alert, StatusBar, Platform, Modal, SafeAreaView } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_DEFAULT, PROVIDER_GOOGLE } from 'react-native-maps';
import { useRoute, useNavigation } from '@react-navigation/native';
import { Ionicons, FontAwesome5, MaterialCommunityIcons, MaterialIcons, Feather } from '@expo/vector-icons';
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
            <View style={styles.headerWrapper}>
                <LinearGradient
                    colors={["#8B5CF6", "#7C3AED", "#6D28D9"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.headerGradient}
                >
                    <SafeAreaView edges={['top']} style={styles.safeAreaContent}>
                        <View style={styles.navBar}>
                            <TouchableOpacity 
                                style={styles.backButton} 
                                onPress={() => navigation.goBack()}
                                activeOpacity={0.7}
                            >
                                <View style={styles.backButtonCircle}>
                                    <Feather name="arrow-left" size={20} color="#7C3AED" />
                                </View>
                            </TouchableOpacity>
                            <View style={styles.headerTitleContainer}>
                                <View style={styles.headerIconContainer}>
                                    <MaterialCommunityIcons name="map-marker" size={20} color="#FFFFFF" />
                                </View>
                                <View style={styles.headerTextContainer}>
                                    <Text style={styles.headerTitle} numberOfLines={1}>
                                        {destination?.name || 'Destination'}
                                    </Text>
                                    <Text style={styles.headerSubtitle}>
                                        {distance || '0.0 km'} • {duration || '0 min'}
                                    </Text>
                                </View>
                            </View>
                        </View>
                    </SafeAreaView>
                </LinearGradient>
            </View>
        );

        // NAVIGATING MODE TOP BAR - Enhanced Design
        return (
            <SafeAreaView edges={['top']} style={styles.navTopContainer}>
                <LinearGradient
                    colors={["#8B5CF6", "#7C3AED", "#6D28D9"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.navPrimaryCard}
                >
                    <View style={styles.navCardContent}>
                        <View style={styles.navIconBox}>
                            <MaterialCommunityIcons name="arrow-u-left-top" size={24} color="#FFFFFF" />
                        </View>
                        <View style={styles.navTextBox}>
                            <Text style={styles.navInstruction}>Head northwest</Text>
                            <Text style={styles.navDistanceText}>In 200 m</Text>
                        </View>
                    </View>
                </LinearGradient>

                {/* Secondary "Then" Card */}
                <LinearGradient
                    colors={["#7C3AED", "#6D28D9", "#5B21B6"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.navThenCard}
                >
                    <View style={styles.navThenContent}>
                        <Text style={styles.navThenText}>Then</Text>
                        <MaterialIcons name="turn-right" size={16} color="#FFFFFF" style={{ marginLeft: 6 }} />
                        <Text style={styles.navThenDistance}>Turn right in 500 m</Text>
                    </View>
                </LinearGradient>
            </SafeAreaView>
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
                                        colors={isSelected ? ['#8B5CF6', '#7C3AED'] : ['#F1F5F9', '#FFFFFF']}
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
                                            {routeInfo[m.key]?.duration || duration || '--'}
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
                                <MaterialCommunityIcons name="clock-outline" size={20} color="#7C3AED" />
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
                            colors={isPreviewOnly ? ['#64748B', '#475569'] : ['#8B5CF6', '#7C3AED', '#6D28D9']}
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
                        {/* Stats Section (Left) */}
                        <View style={styles.navStats}>
                            <View style={styles.navStatsCard}>
                                <MaterialCommunityIcons name="clock-outline" size={18} color="#7C3AED" />
                                <View style={styles.navStatsText}>
                                    <Text style={styles.navTime}>{duration?.split(' ')[0] + ' ' + (duration?.split(' ')[1] || '')}</Text>
                                    <Text style={styles.navEtaLabel}>ETA</Text>
                                </View>
                            </View>
                            <Text style={styles.navDistance}>{distance} remaining</Text>
                        </View>

                        {/* Exit Button (Right - Compact) */}
                        <TouchableOpacity 
                            style={styles.navExitBtn} 
                            onPress={handleStopNav} 
                            activeOpacity={0.8}
                        >
                            <LinearGradient
                                colors={['#FEE2E2', '#FECACA']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                                style={styles.exitBtnGradient}
                            >
                                <Feather name="x" size={16} color="#EF4444" style={{ marginRight: 4 }} />
                                <Text style={styles.exitBtnText}>Exit</Text>
                            </LinearGradient>
                        </TouchableOpacity>
                    </View>
                </LinearGradient>
            </View>
        );
    };

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor="#8B5CF6" />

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
            {/* Arrival Modal - Enhanced */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={hasArrived}
                onRequestClose={() => setHasArrived(false)}
            >
                <View style={styles.arrivalOverlay}>
                    <View style={styles.arrivalCard}>
                        <LinearGradient
                            colors={["#8B5CF6", "#7C3AED", "#6D28D9"]}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={styles.arrivalHeader}
                        >
                            <View style={styles.arrivalIconContainer}>
                                <MaterialCommunityIcons name="flag-checkered" size={48} color="#FFFFFF" />
                            </View>
                        </LinearGradient>
                        
                        <View style={styles.arrivalContent}>
                            <Text style={styles.arrivalTitle}>You have arrived!</Text>
                            <Text style={styles.arrivalSub}>You've reached your destination.</Text>

                            <View style={styles.arrivalStatsRow}>
                                <View style={styles.arrivalStat}>
                                    <View style={styles.arrivalStatIcon}>
                                        <MaterialCommunityIcons name="clock-outline" size={24} color="#7C3AED" />
                                    </View>
                                    <Text style={styles.arrivalStatValue}>{duration}</Text>
                                    <Text style={styles.arrivalStatLabel}>Time</Text>
                                </View>
                                <View style={styles.verticalDivider} />
                                <View style={styles.arrivalStat}>
                                    <View style={styles.arrivalStatIcon}>
                                        <MaterialCommunityIcons name="map-marker-distance" size={24} color="#7C3AED" />
                                    </View>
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
                                activeOpacity={0.8}
                            >
                                <LinearGradient
                                    colors={["#8B5CF6", "#7C3AED", "#6D28D9"]}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 0 }}
                                    style={styles.doneBtnGradient}
                                >
                                    <Text style={styles.doneBtnText}>Done</Text>
                                    <Feather name="check" size={20} color="#FFFFFF" style={{ marginLeft: 8 }} />
                                </LinearGradient>
                            </TouchableOpacity>
                        </View>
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

    // Header - Gradient Design
    headerWrapper: {
        position: 'absolute',
        top: Platform.OS === 'ios' ? 0 : 0,
        left: 0,
        right: 0,
        zIndex: 100,
    },
    headerGradient: {
        paddingTop: Platform.OS === 'ios' ? 60 : 50,
        paddingBottom: 24,
        paddingHorizontal: 20,
        borderBottomLeftRadius: 24,
        borderBottomRightRadius: 24,
        ...Platform.select({
            ios: {
                shadowColor: '#7C3AED',
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.3,
                shadowRadius: 16,
            },
            android: {
                elevation: 12,
            },
        }),
    },
    navBar: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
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
        width: 40,
        height: 40,
        borderRadius: 12,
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
        fontSize: 18,
        fontWeight: '800',
        color: '#FFFFFF',
        letterSpacing: -0.3,
        marginBottom: 2,
    },
    headerSubtitle: {
        fontSize: 12,
        fontWeight: '500',
        color: 'rgba(255,255,255,0.9)',
    },

    // Nav Top Cards - Compact
    navTopContainer: {
        position: 'absolute',
        top: 0,
        left: 16,
        right: 16,
        zIndex: 100,
    },
    navPrimaryCard: {
        borderRadius: 16,
        padding: 0,
        minHeight: 80,
        shadowColor: '#7C3AED',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4,
        shadowRadius: 16,
        elevation: 10,
        overflow: 'hidden',
    },
    navCardContent: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
    },
    navIconBox: {
        width: 44,
        height: 44,
        borderRadius: 12,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    navTextBox: { flex: 1 },
    navInstruction: {
        fontSize: 18,
        fontWeight: '800',
        color: '#FFFFFF',
        marginBottom: 2,
    },
    navDistanceText: {
        fontSize: 12,
        fontWeight: '600',
        color: 'rgba(255,255,255,0.9)',
    },

    navThenCard: {
        borderBottomLeftRadius: 14,
        borderBottomRightRadius: 14,
        marginHorizontal: 10,
        marginTop: -3,
        padding: 0,
        zIndex: -1,
        overflow: 'hidden',
    },
    navThenContent: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 10,
        paddingTop: 12,
    },
    navThenText: {
        color: '#FFFFFF',
        fontWeight: '700',
        fontSize: 12,
    },
    navThenDistance: {
        color: 'rgba(255,255,255,0.9)',
        fontWeight: '500',
        fontSize: 11,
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
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 20,
        paddingBottom: Platform.OS === 'ios' ? 34 : 24,
        elevation: 16,
        shadowColor: '#7C3AED',
        shadowOffset: { width: 0, height: -6 },
        shadowOpacity: 0.15,
        shadowRadius: 16,
    },
    pbHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 16,
    },
    pbTitle: {
        fontSize: 20,
        fontWeight: '900',
        color: '#0F172A',
        marginBottom: 2,
    },
    pbSubtitle: {
        fontSize: 12,
        fontWeight: '500',
        color: '#64748B',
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
        borderRadius: 14,
        padding: 14,
        alignItems: 'center',
        borderWidth: 2,
        borderColor: 'transparent',
        shadowColor: '#7C3AED',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.1,
        shadowRadius: 6,
        elevation: 3,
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
        borderRadius: 14,
        padding: 12,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    summaryIconContainer: {
        width: 40,
        height: 40,
        borderRadius: 10,
        backgroundColor: '#F3E8FF',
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
        color: '#7C3AED',
        marginBottom: 2,
    },
    summaryDistance: {
        fontSize: 18,
        fontWeight: '800',
        color: '#7C3AED',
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
        height: 50,
        borderRadius: 16,
        overflow: 'hidden',
        marginTop: 8,
        elevation: 6,
        shadowColor: '#7C3AED',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.3,
        shadowRadius: 6,
    },
    previewBtn: {
        shadowColor: '#64748B',
    },
    btnGradient: { flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
    startBtnText: { color: 'white', fontWeight: '800', fontSize: 16, letterSpacing: 0.3 },

    // Nav Bottom Bar
    // Nav Bottom Bar - Enhanced
    navBottomBar: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        overflow: 'hidden',
        shadowColor: '#7C3AED',
        shadowOffset: { width: 0, height: -8 },
        shadowOpacity: 0.15,
        shadowRadius: 20,
        elevation: 16,
    },
    navBottomGradient: {
        padding: 20,
        paddingBottom: Platform.OS === 'ios' ? 30 : 24,
    },
    navBottomRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    navStats: {
        flex: 1,
        marginRight: 12,
    },
    navStatsCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F3E8FF',
        borderRadius: 10,
        padding: 10,
        marginBottom: 6,
    },
    navStatsText: {
        marginLeft: 10,
    },
    navTime: {
        fontSize: 20,
        color: '#7C3AED',
        fontWeight: '900',
        marginRight: 4,
    },
    navEtaLabel: {
        fontSize: 11,
        color: '#64748B',
        fontWeight: '600',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    navDistance: {
        fontSize: 12,
        color: '#64748B',
        fontWeight: '600',
    },
    navExitBtn: {
        borderRadius: 12,
        overflow: 'hidden',
        shadowColor: '#EF4444',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.2,
        shadowRadius: 6,
        elevation: 3,
    },
    exitBtnGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 10,
    },
    exitBtnText: {
        color: '#EF4444',
        fontWeight: '800',
        fontSize: 14,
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

    // Arrival Modal - Enhanced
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
        shadowColor: '#7C3AED',
        shadowOffset: { width: 0, height: -8 },
        shadowOpacity: 0.3,
        shadowRadius: 20,
        elevation: 20,
    },
    arrivalHeader: {
        paddingTop: 40,
        paddingBottom: 20,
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
    arrivalContent: {
        padding: 24,
        paddingTop: 32,
        alignItems: 'center',
    },
    arrivalTitle: {
        fontSize: 28,
        fontWeight: '900',
        color: '#0F172A',
        marginBottom: 8,
    },
    arrivalSub: {
        fontSize: 16,
        color: '#64748B',
        marginBottom: 32,
        textAlign: 'center',
        fontWeight: '500',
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
    },
    arrivalStatIcon: {
        width: 48,
        height: 48,
        borderRadius: 12,
        backgroundColor: '#F3E8FF',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
    },
    arrivalStatValue: {
        fontSize: 22,
        fontWeight: '900',
        color: '#0F172A',
        marginBottom: 4,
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
        shadowColor: '#7C3AED',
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
