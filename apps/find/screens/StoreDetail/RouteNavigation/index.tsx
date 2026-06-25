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

import {
  NavigationBottomSheet,
  NavigationDestinationStoreMarker,
  NavigationFallbackBanner,
  NavigationPrimaryInstructionCard,
  NavigationRecenterButton,
  NavigationSecondaryInstructionCard,
  NavigationUserLocationMarker,
} from '../figma/routeNavigationFigmaUi';
import {
  ROUTE_NAVIGATION_ASSETS,
  ROUTE_NAVIGATION_DEFAULT_REGION,
} from '../figma/routeNavigationScreenAssets';
import { displayStepInstruction } from '../navigationInstructionUtils';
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

function regionFromCoords(coords: LatLng[]): Region {
  if (coords.length === 0) {
    return {
      latitude: ROUTE_NAVIGATION_DEFAULT_REGION.latitude,
      longitude: ROUTE_NAVIGATION_DEFAULT_REGION.longitude,
      latitudeDelta: ROUTE_NAVIGATION_DEFAULT_REGION.latitudeDelta,
      longitudeDelta: ROUTE_NAVIGATION_DEFAULT_REGION.longitudeDelta,
    };
  }
  const lats = coords.map((c) => c.latitude);
  const lngs = coords.map((c) => c.longitude);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const latDelta = Math.max(0.012, (maxLat - minLat) * 1.45);
  const lngDelta = Math.max(0.012, (maxLng - minLng) * 1.45);
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: latDelta,
    longitudeDelta: lngDelta,
  };
}

const POLYLINE_STYLES: Record<RouteTravelMode, { color: string; width: number; dash: number[] | undefined }> = {
  driving: { color: '#FE5200', width: 5, dash: undefined },
  walking: { color: '#3D7BFE', width: 4, dash: [12, 8] },
};

const MAP_EDGE_PADDING = { top: 175, right: 48, bottom: 220, left: 48 };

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

function formatInDistance(meters: number): string {
  return `In ${formatMeters(meters)}`;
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
  const cameraFollowRef = useRef(false);
  const userPannedRef = useRef(false);
  const [userPannedState, setUserPannedState] = useState(false);
  const [cameraFollow, setCameraFollow] = useState(false);
  const [arrived, setArrived] = useState(false);
  const [userMarkerTracks, setUserMarkerTracks] = useState(true);
  const [destMarkerTracks, setDestMarkerTracks] = useState(true);
  const [mapRegion, setMapRegion] = useState<Region>(() =>
    regionFromCoords([
      { latitude: params.latitude, longitude: params.longitude },
      {
        latitude: params.originLat ?? ROUTE_NAVIGATION_DEFAULT_REGION.latitude,
        longitude: params.originLng ?? ROUTE_NAVIGATION_DEFAULT_REGION.longitude,
      },
    ]),
  );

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

  const realtime = useRealtimeNavigation({
    origin: initialOrigin,
    destination,
    mode: travelMode,
    initialSteps,
    initialRoutePoints: params.routePoints,
    initialDurationSeconds: params.routeDurationSeconds ?? 0,
    initialDistanceMeters: params.routeDistanceMeters ?? 0,
    onArrive: () => setArrived(true),
  });

  const canUseNativeMap = Platform.OS === 'ios' || Platform.OS === 'android';

  const [session, setSession] = useState<RouteNavigationSession>(() => ({
    ...baseSession,
    estimatedTime: params.estimatedTime ?? '—',
    remainingDistance: params.remainingDistance ?? '—',
  }));

  useEffect(() => {
    setSession(baseSession);
  }, [baseSession]);

  // ponytail: snapshot custom markers once on mount — never re-enable on GPS ticks
  // (tracksViewChanges + moving coords freezes Android MapView).
  useEffect(() => {
    const t = setTimeout(() => {
      setUserMarkerTracks(false);
      setDestMarkerTracks(false);
    }, 2500);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (realtime.routePolyline.length > 1) {
      setRouteCoords(realtime.routePolyline);
      setIsFallbackRoute(false);
    }
  }, [realtime.routePolyline]);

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
          setRouteCoords(points.length > 1 ? points : [origin, destination]);
          setIsFallbackRoute(points.length < 3);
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

  const fitTargets = useCallback((): LatLng[] => {
    const poly = realtime.routePolyline.length > 1 ? realtime.routePolyline : routeCoords;
    if (poly.length > 1) return poly;
    return [realtime.userLocation, destination];
  }, [realtime.routePolyline, realtime.userLocation, routeCoords, destination]);

  const fitMapToRoute = useCallback(() => {
    if (!mapReadyRef.current) return false;
    const coords = fitTargets();
    if (coords.length < 2) return false;

    setMapRegion(regionFromCoords(coords));
    mapRef.current?.fitToCoordinates(coords, {
      edgePadding: MAP_EDGE_PADDING,
      animated: true,
    });
    fitDoneRef.current = true;

    // ponytail: follow camera only after overview fit — prevents blank first frame
    setTimeout(() => {
      cameraFollowRef.current = true;
      setCameraFollow(true);
    }, 1200);

    return true;
  }, [fitTargets]);

  useEffect(() => {
    if (fitMapToRoute()) return;
    const t = setTimeout(fitMapToRoute, 300);
    const t2 = setTimeout(fitMapToRoute, 900);
    return () => {
      clearTimeout(t);
      clearTimeout(t2);
    };
  }, [fitMapToRoute]);

  useEffect(() => {
    if (!mapReadyRef.current) return;
    if (!cameraFollowRef.current) return;
    if (userPannedRef.current) return;
    if (!realtime.userLocation) return;

    mapRef.current?.animateCamera(
      {
        center: realtime.userLocation,
        zoom: travelMode === 'walking' ? 16 : 17,
        pitch: 0,
        heading: 0,
      },
      { duration: 450 },
    );
  }, [realtime.userLocation, travelMode]);

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) navigation.goBack();
  }, [navigation]);

  const handleRecenter = useCallback(() => {
    userPannedRef.current = false;
    setUserPannedState(false);
    cameraFollowRef.current = false;
    setCameraFollow(false);
    fitMapToRoute();
  }, [fitMapToRoute]);

  const handlePanDrag = useCallback(() => {
    if (!userPannedRef.current) {
      userPannedRef.current = true;
      setUserPannedState(true);
      cameraFollowRef.current = false;
      setCameraFollow(false);
    }
  }, []);

  useEffect(() => {
    const instruction = displayStepInstruction(realtime.currentStep);
    const maneuverMeters = realtime.currentStep
      ? haversineMeters(realtime.userLocation, realtime.currentStep.endLatLng)
      : realtime.remainingMeters;
    const nextMeters = realtime.nextStep?.distanceMeters ?? 0;
    const nextInstruction = realtime.nextStep
      ? `${displayStepInstruction(realtime.nextStep)}${nextMeters > 0 ? ` · ${formatInDistance(nextMeters)}` : ''}`
      : 'Follow the route';

    setSession((prev) => ({
      ...prev,
      currentStep: realtime.currentStep,
      nextStep: realtime.nextStep,
      currentManeuver: realtime.currentStep?.maneuver ?? null,
      primaryInstruction: instruction,
      primaryInstructionDistance: formatInDistance(maneuverMeters),
      secondaryAction: nextInstruction,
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

  const displayPolyline =
    realtime.routePolyline.length > 1 ? realtime.routePolyline : routeCoords;

  useEffect(() => {
    if (userPannedRef.current) return;
    if (displayPolyline.length < 2) return;
    fitMapToRoute();
  }, [displayPolyline.length, fitMapToRoute]);

  const showSecondary = Boolean(
    realtime.nextStep && session.secondaryAction !== 'Follow the route',
  );

  const polylineStyle = POLYLINE_STYLES[travelMode];

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: { flex: 1, backgroundColor: '#e8e8e8' },
        map: { ...StyleSheet.absoluteFillObject },
        loadingOverlay: {
          ...StyleSheet.absoluteFillObject,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'rgba(255,255,255,0.35)',
          zIndex: 2,
        },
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
        arrivalTitle: { fontSize: 24, fontWeight: '900', color: '#ffffff' },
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
        arrivalStat: { alignItems: 'center', flex: 1 },
        arrivalStatValue: { fontSize: 22, fontWeight: '900', color: '#0F172A', marginTop: 8 },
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

  const a11yMapLabel = `Navigation map. ${session.primaryInstruction ?? session.primaryTitle}. ${session.estimatedTime} remaining.`;

  const mapLayer = canUseNativeMap ? (
    <MapView
      ref={mapRef}
      style={styles.map}
      provider={PROVIDER_GOOGLE}
      initialRegion={mapRegion}
      showsUserLocation={false}
      showsMyLocationButton={false}
      showsCompass={false}
      toolbarEnabled={false}
      rotateEnabled={false}
      pitchEnabled={false}
      onMapReady={() => {
        mapReadyRef.current = true;
        if (!fitDoneRef.current) fitMapToRoute();
      }}
      onPanDrag={handlePanDrag}
      accessibilityLabel={a11yMapLabel}
    >
      {displayPolyline.length > 1 ? (
        <Polyline
          coordinates={displayPolyline}
          strokeColor={polylineStyle.color}
          strokeWidth={polylineStyle.width}
          lineDashPattern={polylineStyle.dash}
          lineCap="round"
          lineJoin="round"
        />
      ) : null}

      <Marker
        coordinate={realtime.userLocation}
        anchor={{ x: 0.5, y: 0.5 }}
        tracksViewChanges={userMarkerTracks}
        zIndex={10}
      >
        <NavigationUserLocationMarker u={u} />
      </Marker>

      <Marker
        coordinate={destination}
        anchor={{ x: 0.5, y: 1 }}
        tracksViewChanges={destMarkerTracks}
        zIndex={5}
      >
        <NavigationDestinationStoreMarker u={u} />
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
        primaryDistanceOverride={session.primaryInstructionDistance}
        onBack={handleBack}
      />

      {showSecondary ? (
        <NavigationSecondaryInstructionCard
          u={u}
          sx={sx}
          screenWidth={screenWidth}
          topInset={insets.top}
          session={session}
        />
      ) : null}

      {isFallbackRoute ? (
        <NavigationFallbackBanner u={u} screenWidth={screenWidth} bottomInset={insets.bottom} />
      ) : null}

      <NavigationRecenterButton
        u={u}
        sx={sx}
        bottomInset={insets.bottom}
        liveTracking={!userPannedState && cameraFollow}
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
        <View style={[StyleSheet.absoluteFillObject, styles.arrivalBackdrop]}>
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
