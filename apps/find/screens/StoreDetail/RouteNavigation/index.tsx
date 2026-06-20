import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  ImageBackground,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE, type Region } from 'react-native-maps';
import * as Location from 'expo-location';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFigmaScale } from '@/hooks/useFigmaScale';
import { locationService } from '@/services';
import { ViewOnMapStoreMarker } from '@/screens/Location/figma/viewOnMapFigmaUi';

import {
  NavigationBottomSheet,
  NavigationFallbackBanner,
  NavigationLiveLocationMarker,
  NavigationPrimaryInstructionCard,
  NavigationRecenterButton,
  NavigationSearchRadiusOverlay,
  NavigationSecondaryInstructionCard,
} from '../figma/routeNavigationFigmaUi';
import {
  ROUTE_NAVIGATION_ASSETS,
  ROUTE_NAVIGATION_DEFAULT_REGION,
  ROUTE_NAVIGATION_MAP_STYLE,
} from '../figma/routeNavigationScreenAssets';
import {
  resolveRouteNavigationSession,
  type LatLng,
  type RouteNavigationParams,
  type RouteNavigationSession,
} from '../routeNavigationData';
import {
  decodePolyline,
  fetchRouteQuote,
  haversineMeters,
  type RouteTravelMode,
} from '../storeDetailRouteHelpers';
import { useRealtimeNavigation } from '../useRealtimeNavigation';

type NavProp = NativeStackNavigationProp<Record<string, object | undefined>>;

function regionFromCenter(latitude: number, longitude: number): Region {
  return {
    latitude,
    longitude,
    latitudeDelta: ROUTE_NAVIGATION_DEFAULT_REGION.latitudeDelta,
    longitudeDelta: ROUTE_NAVIGATION_DEFAULT_REGION.longitudeDelta,
  };
}

const POLYLINE_STYLES: Record<RouteTravelMode, { color: string; width: number; dash: number[] | undefined }> = {
  driving: { color: '#FE5200', width: 5, dash: undefined },
  walking: { color: '#3D7BFE', width: 4, dash: [12, 8] },
};

function mapTravelMode(travelMode: RouteNavigationSession['travelMode'] | undefined): RouteTravelMode {
  return travelMode === 'walking' ? 'walking' : 'driving';
}

function formatMeters(meters: number): string {
  if (!Number.isFinite(meters) || meters <= 0) return '0 ft';
  if (meters < 1609.344) {
    const feet = Math.round(meters * 3.28084);
    return `${feet.toLocaleString()} ft`;
  }
  const miles = meters / 1609.344;
  return `${miles.toFixed(miles < 10 ? 1 : 0)} mi`;
}

function formatEta(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '—';
  const minutes = Math.round(seconds / 60);
  if (minutes < 1) return '< 1 min';
  if (minutes >= 60) {
    const hrs = Math.floor(minutes / 60);
    const m = minutes % 60;
    return `${hrs} hr ${m} min`;
  }
  return `${minutes} min`;
}

export default function RouteNavigationScreen() {
  const navigation = useNavigation<NavProp>();
  const route = useRoute();
  const params = (route.params ?? {}) as RouteNavigationParams;
  const { u, sx, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView | null>(null);
  const mapReadyRef = useRef(false);
  const fitDoneRef = useRef(false);
  const userPannedRef = useRef(false);
  const [userPannedState, setUserPannedState] = useState(false);
  const [arrived, setArrived] = useState(false);

  const baseSession = useMemo(() => resolveRouteNavigationSession(params), [params]);

  const travelMode = mapTravelMode(params.travelMode);

  const initialOrigin = useMemo<LatLng>(() => {
    if (params.originLat != null && params.originLng != null) {
      return { latitude: params.originLat, longitude: params.originLng };
    }
    const stored = locationService.getCurrentLocation();
    if (stored?.lat != null && stored?.lng != null) {
      return { latitude: stored.lat, longitude: stored.lng };
    }
    return {
      latitude: ROUTE_NAVIGATION_DEFAULT_REGION.latitude,
      longitude: ROUTE_NAVIGATION_DEFAULT_REGION.longitude,
    };
  }, [params.originLat, params.originLng]);

  const destination = useMemo(
    () => ({ latitude: params.latitude, longitude: params.longitude }),
    [params.latitude, params.longitude],
  );

  // Pre-fetch the route if the parent didn't pass `routePoints`. This
  // guarantees we always have a polyline to render and (ideally) step
  // data for the realtime hook. The hook then takes over with GPS
  // updates and re-routes as needed.
  const initialRoutePoints = useMemo(() => {
    if (!params.routePoints) return [];
    const decoded = decodePolyline(params.routePoints);
    if (decoded.length > 1) return decoded;
    return [initialOrigin, destination];
  }, [params.routePoints, initialOrigin, destination]);

  const [routeCoords, setRouteCoords] = useState<LatLng[]>(initialRoutePoints);
  const [isFallbackRoute, setIsFallbackRoute] = useState(
    !params.routePoints || initialRoutePoints.length < 3,
  );
  const [loadingRoute, setLoadingRoute] = useState(!params.routePoints);

  const initialSteps = useMemo(() => params.routeSteps ?? [], [params.routeSteps]);
  const initialDurationSeconds = params.routeDurationSeconds ?? 0;
  const initialDistanceMeters = params.routeDistanceMeters ?? 0;

  const realtime = useRealtimeNavigation({
    origin: initialOrigin,
    destination,
    mode: travelMode,
    initialSteps,
    initialDurationSeconds,
    initialDistanceMeters,
    onArrive: () => setArrived(true),
  });

  const canUseNativeMap = Platform.OS === 'ios' || Platform.OS === 'android';

  // Keep the base session in sync if the user backs out and re-enters with new params.
  const [session, setSession] = useState<RouteNavigationSession>(() => ({
    ...baseSession,
    estimatedTime: params.estimatedTime ?? '—',
    remainingDistance: params.remainingDistance ?? '—',
  }));
  useEffect(() => {
    setSession(baseSession);
  }, [baseSession]);

  // Re-fetch the route if the parent didn't pre-supply it.
  useEffect(() => {
    if (params.routePoints) {
      setLoadingRoute(false);
      return;
    }
    let mounted = true;
    async function loadRoute() {
      setLoadingRoute(true);
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        let origin = initialOrigin;
        if (status === 'granted') {
          const position =
            (await Location.getLastKnownPositionAsync({})) ||
            (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
          if (position && mounted) {
            origin = {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
            };
          }
        }

        const quote = await fetchRouteQuote(origin, destination, travelMode);
        if (!mounted) return;

        if (quote) {
          const points = decodePolyline(quote.points);
          setRouteCoords(points);
          setIsFallbackRoute(false);
        } else {
          setRouteCoords([origin, destination]);
          setIsFallbackRoute(true);
        }
      } catch {
        if (mounted) {
          setRouteCoords([initialOrigin, destination]);
          setIsFallbackRoute(true);
        }
      } finally {
        if (mounted) setLoadingRoute(false);
      }
    }
    loadRoute();
    return () => {
      mounted = false;
    };
  }, [destination.latitude, destination.longitude, initialOrigin, params.routePoints, travelMode]);

  // Fit the map to the route once we have one and the map is ready.
  const fitMapToRoute = useCallback(() => {
    if (!mapReadyRef.current) return false;
    if (routeCoords.length < 2) return false;
    mapRef.current?.fitToCoordinates(routeCoords, {
      edgePadding: { top: 200, right: 48, bottom: 240, left: 48 },
      animated: true,
    });
    fitDoneRef.current = true;
    return true;
  }, [routeCoords]);

  useEffect(() => {
    if (fitMapToRoute()) return;
    // Map may not be ready yet; retry briefly.
    const t = setTimeout(() => {
      fitMapToRoute();
    }, 250);
    const t2 = setTimeout(() => {
      fitMapToRoute();
    }, 700);
    return () => {
      clearTimeout(t);
      clearTimeout(t2);
    };
  }, [fitMapToRoute]);

  // Auto-follow the user as the GPS reports new positions, unless the
  // user has manually panned the map (in which case they want to look
  // around). When `heading` is available we also rotate the map so the
  // road is always "up" — the way a real navigation app behaves.
  useEffect(() => {
    if (!mapReadyRef.current) return;
    if (userPannedRef.current) return;
    if (!realtime.userLocation) return;

    const camera: { center: LatLng; zoom?: number; heading?: number; pitch?: number } = {
      center: realtime.userLocation,
      zoom: travelMode === 'walking' ? 17 : 18,
    };
    if (typeof realtime.heading === 'number' && realtime.heading >= 0) {
      camera.heading = realtime.heading;
      camera.pitch = travelMode === 'walking' ? 45 : 60;
    }
    mapRef.current?.animateCamera(camera, { duration: 600 });
  }, [realtime.userLocation, realtime.heading, travelMode]);

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) navigation.goBack();
  }, [navigation]);

  const handleRecenter = useCallback(() => {
    userPannedRef.current = false;
    setUserPannedState(false);
    if (routeCoords.length > 1) {
      fitMapToRoute();
      return;
    }
    mapRef.current?.animateCamera(
      {
        center: realtime.userLocation,
        zoom: travelMode === 'walking' ? 17 : 18,
      },
      { duration: 600 },
    );
  }, [fitMapToRoute, realtime.userLocation, routeCoords, travelMode]);

  const handlePanDrag = useCallback(() => {
    if (!userPannedRef.current) {
      userPannedRef.current = true;
      setUserPannedState(true);
    }
  }, []);

  // Build the live session from the realtime hook. The cards and bottom
  // sheet are all driven off this object, so any GPS update that changes
  // `currentStep` or `remainingMeters` automatically re-renders the UI.
  useEffect(() => {
    const distanceToManeuver = realtime.currentStep
      ? haversineMeters(realtime.userLocation, realtime.currentStep.endLatLng)
      : realtime.remainingMeters;
    const maneuverDistance = realtime.currentStep
      ? formatMeters(distanceToManeuver)
      : '—';
    setSession((prev) => ({
      ...prev,
      currentStep: realtime.currentStep,
      nextStep: realtime.nextStep,
      currentManeuver: realtime.currentStep?.maneuver ?? null,
      primaryInstruction: realtime.currentStep?.instruction ?? prev.primaryInstruction,
      secondaryAction: realtime.nextStep?.instruction ?? 'Follow the highlighted route',
      primaryDistance: realtime.currentStep
        ? `${maneuverDistance} · ${formatEta(realtime.etaSeconds)}`
        : prev.primaryDistance,
      remainingDistance: formatMeters(realtime.remainingMeters),
      estimatedTime: formatEta(realtime.etaSeconds),
    }));
  }, [
    realtime.currentStep,
    realtime.nextStep,
    realtime.userLocation,
    realtime.remainingMeters,
    realtime.etaSeconds,
  ]);

  // Re-route indicator: when the realtime hook re-pulls a new polyline
  // (off-route re-route), we don't get a callback, so just trust the
  // `isRerouting` flag for the banner state.
  const mapCenter = useMemo(
    () => ({
      latitude: (realtime.userLocation.latitude + destination.latitude) / 2,
      longitude: (realtime.userLocation.longitude + destination.longitude) / 2,
    }),
    [destination.latitude, destination.longitude, realtime.userLocation.latitude, realtime.userLocation.longitude],
  );

  const polylineStyle = POLYLINE_STYLES[travelMode];

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: { flex: 1, backgroundColor: '#f5f5f5' },
        map: { ...StyleSheet.absoluteFillObject },
        loadingOverlay: {
          ...StyleSheet.absoluteFillObject,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'rgba(255,255,255,0.35)',
          zIndex: 2,
        },
        rerouteBanner: {
          position: 'absolute',
          alignSelf: 'center',
          top: undefined,
          backgroundColor: 'rgba(15,23,42,0.85)',
          paddingHorizontal: 14,
          paddingVertical: 8,
          borderRadius: 999,
          left: 16,
          right: 16,
          zIndex: 5,
        },
        rerouteBannerText: {
          color: '#ffffff',
          fontWeight: '700',
          fontSize: 13,
          textAlign: 'center',
        },
        recenterPill: {
          position: 'absolute',
          left: 16,
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: '#FE5200',
          paddingHorizontal: 16,
          paddingVertical: 10,
          borderRadius: 999,
          zIndex: 5,
          elevation: 6,
          shadowColor: '#FE5200',
          shadowOpacity: 0.35,
          shadowRadius: 10,
        },
        recenterPillText: {
          color: '#ffffff',
          fontWeight: '800',
          fontSize: 13,
          letterSpacing: 0.4,
        },
        // Arrival sheet — FYNGO orange / black hero + white stats card.
        arrivalBackdrop: {
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.55)',
          justifyContent: 'flex-end',
        },
        arrivalSheet: {
          backgroundColor: '#ffffff',
          borderTopLeftRadius: 32,
          borderTopRightRadius: 32,
          padding: 24,
          paddingBottom: Platform.OS === 'ios' ? 40 : 24,
          alignItems: 'center',
        },
        arrivalHeader: {
          width: '100%',
          backgroundColor: '#FE5200',
          borderRadius: 24,
          paddingTop: 32,
          paddingBottom: 24,
          alignItems: 'center',
          marginBottom: 24,
        },
        arrivalBadge: {
          width: 88,
          height: 88,
          borderRadius: 44,
          backgroundColor: 'rgba(255,255,255,0.25)',
          alignItems: 'center',
          justifyContent: 'center',
          marginTop: -64,
          marginBottom: 8,
          borderWidth: 4,
          borderColor: '#ffffff',
        },
        arrivalTitle: {
          fontSize: 24,
          fontWeight: '900',
          color: '#ffffff',
        },
        arrivalDestination: {
          fontSize: 14,
          color: '#ffffff',
          opacity: 0.92,
          marginTop: 4,
          fontWeight: '600',
        },
        arrivalStatsRow: {
          width: '100%',
          flexDirection: 'row',
          justifyContent: 'space-around',
          backgroundColor: '#F8FAFC',
          paddingVertical: 18,
          paddingHorizontal: 12,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: '#E2E8F0',
          marginBottom: 24,
        },
        arrivalStat: {
          alignItems: 'center',
          flex: 1,
        },
        arrivalStatValue: {
          fontSize: 22,
          fontWeight: '900',
          color: '#0F172A',
          marginTop: 8,
        },
        arrivalStatLabel: {
          fontSize: 12,
          fontWeight: '600',
          color: '#64748B',
          marginTop: 4,
          textTransform: 'uppercase',
          letterSpacing: 0.5,
        },
        arrivalDoneBtn: {
          width: '100%',
          height: 56,
          borderRadius: 18,
          backgroundColor: '#FE5200',
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          elevation: 4,
          shadowColor: '#FE5200',
          shadowOpacity: 0.35,
          shadowRadius: 8,
        },
        arrivalDoneText: {
          color: '#ffffff',
          fontWeight: '900',
          fontSize: 17,
          letterSpacing: 0.4,
          marginLeft: 8,
        },
      }),
    [],
  );

  const a11yMapLabel = `Navigation map. ${session.primaryTitle}. ${session.estimatedTime} remaining.`;

  const mapLayer = canUseNativeMap ? (
    <MapView
      ref={mapRef}
      style={styles.map}
      provider={PROVIDER_GOOGLE}
      initialRegion={regionFromCenter(mapCenter.latitude, mapCenter.longitude)}
      showsUserLocation={false}
      showsMyLocationButton={false}
      showsCompass={false}
      toolbarEnabled={false}
      rotateEnabled={true}
      pitchEnabled={true}
      customMapStyle={[...ROUTE_NAVIGATION_MAP_STYLE] as unknown as MapView['props']['customMapStyle']}
      onMapReady={() => {
        mapReadyRef.current = true;
        if (!fitDoneRef.current) fitMapToRoute();
      }}
      onPanDrag={handlePanDrag}
      accessibilityLabel={a11yMapLabel}
    >
      {routeCoords.length > 1 ? (
        <Polyline
          coordinates={routeCoords}
          strokeColor={polylineStyle.color}
          strokeWidth={polylineStyle.width}
          lineDashPattern={polylineStyle.dash}
          lineCap="round"
          lineJoin="round"
        />
      ) : null}

      <Marker coordinate={realtime.userLocation} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false}>
        <NavigationSearchRadiusOverlay u={u} sx={sx} />
      </Marker>

      <Marker coordinate={realtime.userLocation} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false}>
        <NavigationLiveLocationMarker u={u} sx={sx} />
      </Marker>

      <Marker coordinate={destination} anchor={{ x: 0.5, y: 1 }} tracksViewChanges={false}>
        <ViewOnMapStoreMarker u={u} variant="retail-time" selected />
      </Marker>
    </MapView>
  ) : (
    <ImageBackground
      source={ROUTE_NAVIGATION_ASSETS.mapFallback}
      style={styles.map}
      resizeMode="cover"
      accessibilityLabel={a11yMapLabel}
    />
  );

  // Where to drop the recenter pill relative to the bottom sheet.
  const recenterBottom = insets.bottom + 16;

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      {mapLayer}

      {loadingRoute ? (
        <View style={styles.loadingOverlay} pointerEvents="none">
          <ActivityIndicator size="large" color="#fe5200" />
        </View>
      ) : null}

      <NavigationPrimaryInstructionCard
        u={u}
        sx={sx}
        screenWidth={screenWidth}
        topInset={insets.top}
        session={session}
        primaryDistanceOverride={
          realtime.currentStep
            ? `${formatMeters(haversineMeters(realtime.userLocation, realtime.currentStep.endLatLng))} · ${session.estimatedTime}`
            : session.primaryDistance
        }
        onBack={handleBack}
      />

      <NavigationSecondaryInstructionCard
        u={u}
        sx={sx}
        screenWidth={screenWidth}
        topInset={insets.top}
        session={session}
      />

      {realtime.isOffRoute || realtime.isRerouting ? (
        <View
          style={[styles.rerouteBanner, { bottom: recenterBottom + 80 }]}
          pointerEvents="none"
          accessibilityLabel="Off route — recalculating"
        >
          <Text style={styles.rerouteBannerText}>
            {realtime.isRerouting ? 'Recalculating route…' : 'You are off the route'}
          </Text>
        </View>
      ) : null}

      {isFallbackRoute ? (
        <NavigationFallbackBanner
          u={u}
          screenWidth={screenWidth}
          bottomInset={insets.bottom}
        />
      ) : null}

      {userPannedState ? (
        <Pressable
          onPress={handleRecenter}
          style={[styles.recenterPill, { bottom: recenterBottom + 56 }]}
          accessibilityRole="button"
          accessibilityLabel="Re-centre map"
        >
          <Text style={styles.recenterPillText}>Re-centre</Text>
        </Pressable>
      ) : null}

      <NavigationRecenterButton
        u={u}
        sx={sx}
        bottomInset={insets.bottom}
        liveTracking={!userPannedState}
        onPress={handleRecenter}
      />

      <NavigationBottomSheet
        u={u}
        sx={sx}
        screenWidth={screenWidth}
        bottomInset={insets.bottom}
        session={session}
      />

      {arrived ? (
        <View style={styles.arrivalBackdrop}>
          <View style={styles.arrivalSheet}>
            <View style={styles.arrivalHeader}>
              <View style={styles.arrivalBadge}>
                <Text style={{ color: '#ffffff', fontSize: 40, fontWeight: '900' }}>✓</Text>
              </View>
              <Text style={styles.arrivalTitle}>You have arrived</Text>
              {session.destinationName ? (
                <Text style={styles.arrivalDestination} numberOfLines={2}>
                  {session.destinationName}
                </Text>
              ) : null}
            </View>

            <View style={styles.arrivalStatsRow}>
              <View style={styles.arrivalStat}>
                <Text style={styles.arrivalStatValue}>{session.remainingDistance}</Text>
                <Text style={styles.arrivalStatLabel}>Distance</Text>
              </View>
              <View style={styles.arrivalStat}>
                <Text style={styles.arrivalStatValue}>{session.estimatedTime}</Text>
                <Text style={styles.arrivalStatLabel}>Time</Text>
              </View>
            </View>

            <Pressable
              onPress={() => {
                setArrived(false);
                handleBack();
              }}
              style={styles.arrivalDoneBtn}
              accessibilityRole="button"
              accessibilityLabel="Done"
            >
              <Text style={{ color: '#ffffff', fontSize: 18, fontWeight: '900' }}>Done</Text>
              <Text style={styles.arrivalDoneText}>Go back</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
}
