import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  ImageBackground,
  Platform,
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
  type RouteNavigationParams,
  type RouteNavigationSession,
} from '../routeNavigationData';
import {
  ROUTE_ORIGIN_FRESH_MS,
  decodePolyline,
  fetchRouteQuote,
  synthesizeFirstInstruction,
  type LatLng,
  type RouteTravelMode,
} from '../storeDetailRouteHelpers';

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

export default function RouteNavigationScreen() {
  const navigation = useNavigation<NavProp>();
  const route = useRoute();
  const params = (route.params ?? {}) as RouteNavigationParams;
  const { u, sx, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView | null>(null);
  const mapReadyRef = useRef(false);
  const fitDoneRef = useRef(false);
  const liveSubRef = useRef<Location.LocationSubscription | null>(null);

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

  const [userLocation, setUserLocation] = useState<LatLng>(initialOrigin);
  const [liveTracking, setLiveTracking] = useState(false);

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
  const [session, setSession] = useState<RouteNavigationSession>(() => {
    const seeded: RouteNavigationSession = {
      ...baseSession,
      estimatedTime: params.estimatedTime ?? '—',
      remainingDistance: params.remainingDistance ?? '—',
    };
    if (params.routePoints) {
      const decoded = decodePolyline(params.routePoints);
      const instruction = synthesizeFirstInstruction(
        decoded,
        params.routeDistance ?? baseSession.remainingDistance,
      );
      if (instruction) {
        seeded.primaryInstruction = `Head ${instruction.heading}`;
        seeded.primaryInstructionDistance = instruction.distance;
        seeded.primaryHeading = instruction.heading;
        seeded.primaryDistance = `${instruction.distance} · ${params.routeDuration ?? ''}`.trim().replace(/·\s*$/, '');
      }
    }
    return seeded;
  });

  const canUseNativeMap = Platform.OS === 'ios' || Platform.OS === 'android';

  // Keep the base session in sync if the user backs out and re-enters with new params.
  useEffect(() => {
    setSession(baseSession);
  }, [baseSession]);

  // Only fetch if the overview did not pass us a polyline.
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
            setUserLocation(origin);
          }
        }

        const quote = await fetchRouteQuote(origin, destination, travelMode);
        if (!mounted) return;

        if (quote) {
          const points = decodePolyline(quote.points);
          setRouteCoords(points);
          setIsFallbackRoute(false);
          setSession((prev) => ({
            ...prev,
            primaryInstruction: quote.firstInstruction
              ? `Head ${quote.firstInstruction.heading}`
              : prev.primaryInstruction,
            primaryInstructionDistance:
              quote.firstInstruction?.distance ?? prev.primaryInstructionDistance,
            primaryHeading: quote.firstInstruction?.heading ?? prev.primaryHeading,
            primaryDistance: `${quote.distance} · ${quote.duration}`.replace(/·\s*$/, ''),
            estimatedTime: quote.duration,
            remainingDistance: quote.distance,
          }));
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

  // Subscribe to live GPS updates when the origin was just resolved
  // (i.e. the overview asked for permission) or when we have a fresh fix
  // and the screen is in the foreground. Cheap to skip if permission denied.
  useEffect(() => {
    let cancelled = false;
    async function startWatching() {
      try {
        const { status } = await Location.getForegroundPermissionsAsync();
        if (status !== 'granted') return;
        // Throttle updates to a balanced accuracy and at least 5s apart.
        const sub = await Location.watchPositionAsync(
          { accuracy: Location.Accuracy.Balanced, timeInterval: 5000, distanceInterval: 5 },
          (position) => {
            if (cancelled) return;
            setUserLocation({
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
            });
          },
        );
        liveSubRef.current = sub;
        if (!cancelled) setLiveTracking(true);
      } catch {
        /* live tracking is a best-effort enhancement */
      }
    }
    startWatching();
    return () => {
      cancelled = true;
      liveSubRef.current?.remove();
      liveSubRef.current = null;
    };
  }, []);

  // If the origin on the params side is older than the freshness window
  // and we have permission, try a last-known fix on focus.
  useEffect(() => {
    const resolvedAt = params.originResolvedAt ?? 0;
    if (resolvedAt && Date.now() - resolvedAt < ROUTE_ORIGIN_FRESH_MS) return;
    let cancelled = false;
    (async () => {
      try {
        const { status } = await Location.getForegroundPermissionsAsync();
        if (status !== 'granted') return;
        const pos =
          (await Location.getLastKnownPositionAsync({})) ||
          (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
        if (!cancelled && pos) {
          setUserLocation({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
        }
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [params.originResolvedAt]);

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) navigation.goBack();
  }, [navigation]);

  const focusOnUser = useCallback((latitude: number, longitude: number) => {
    setUserLocation({ latitude, longitude });
    mapRef.current?.animateToRegion(regionFromCenter(latitude, longitude), 450);
  }, []);

  const handleRecenter = useCallback(async () => {
    if (routeCoords.length > 1) {
      fitMapToRoute();
      return;
    }
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      focusOnUser(position.coords.latitude, position.coords.longitude);
    } catch {
      /* ignore */
    }
  }, [fitMapToRoute, focusOnUser, routeCoords]);

  const mapCenter = useMemo(
    () => ({
      latitude: (userLocation.latitude + destination.latitude) / 2,
      longitude: (userLocation.longitude + destination.longitude) / 2,
    }),
    [destination.latitude, destination.longitude, userLocation.latitude, userLocation.longitude],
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
      rotateEnabled={false}
      pitchEnabled={false}
      customMapStyle={[...ROUTE_NAVIGATION_MAP_STYLE] as unknown as MapView['props']['customMapStyle']}
      onMapReady={() => {
        mapReadyRef.current = true;
        if (!fitDoneRef.current) fitMapToRoute();
      }}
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

      <Marker coordinate={userLocation} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false}>
        <NavigationSearchRadiusOverlay u={u} sx={sx} />
      </Marker>

      <Marker coordinate={userLocation} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false}>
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
        onBack={handleBack}
      />

      <NavigationSecondaryInstructionCard
        u={u}
        sx={sx}
        screenWidth={screenWidth}
        topInset={insets.top}
        session={session}
      />

      {isFallbackRoute ? (
        <NavigationFallbackBanner
          u={u}
          screenWidth={screenWidth}
          bottomInset={insets.bottom}
        />
      ) : null}

      <NavigationRecenterButton
        u={u}
        sx={sx}
        bottomInset={insets.bottom}
        liveTracking={liveTracking}
        onPress={handleRecenter}
      />

      <NavigationBottomSheet
        u={u}
        sx={sx}
        screenWidth={screenWidth}
        bottomInset={insets.bottom}
        session={session}
      />
    </View>
  );
}
