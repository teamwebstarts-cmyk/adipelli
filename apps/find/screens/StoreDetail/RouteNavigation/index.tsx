import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  ImageBackground,
  Platform,
  StatusBar,
  StyleSheet,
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
  decodePolyline,
  fetchRouteQuote,
  type LatLng,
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

export default function RouteNavigationScreen() {
  const navigation = useNavigation<NavProp>();
  const route = useRoute();
  const params = (route.params ?? {}) as RouteNavigationParams;
  const { u, sx, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView | null>(null);

  const baseSession = useMemo(() => resolveRouteNavigationSession(params), [params]);

  const [userLocation, setUserLocation] = useState<LatLng>(() => {
    const stored = locationService.getCurrentLocation();
    if (stored) return { latitude: stored.lat, longitude: stored.lng };
    if (params.originLat != null && params.originLng != null) {
      return { latitude: params.originLat, longitude: params.originLng };
    }
    return {
      latitude: ROUTE_NAVIGATION_DEFAULT_REGION.latitude,
      longitude: ROUTE_NAVIGATION_DEFAULT_REGION.longitude,
    };
  });

  const destination = useMemo(
    () => ({ latitude: params.latitude, longitude: params.longitude }),
    [params.latitude, params.longitude],
  );

  const [routeCoords, setRouteCoords] = useState<LatLng[]>([]);
  const [loadingRoute, setLoadingRoute] = useState(true);
  const [session, setSession] = useState<RouteNavigationSession>(baseSession);

  const travelMode = params.travelMode ?? 'vehicle';
  const googleMode = travelMode === 'walking' ? 'walking' : 'driving';

  const canUseNativeMap = Platform.OS === 'ios' || Platform.OS === 'android';

  useEffect(() => {
    setSession(baseSession);
  }, [baseSession]);

  useEffect(() => {
    let mounted = true;

    async function loadRoute() {
      setLoadingRoute(true);
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        let origin = userLocation;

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

        const quote = await fetchRouteQuote(origin, destination, googleMode);
        if (!mounted) return;

        if (quote) {
          const points = decodePolyline(quote.points);
          setRouteCoords(points);
          setSession((prev) => ({
            ...prev,
            primaryTitle: params.destinationName ?? prev.primaryTitle,
            primaryDistance: `${quote.distance} · ${quote.duration}`,
            estimatedTime: quote.duration,
            remainingDistance: quote.distance,
          }));

          if (points.length > 1) {
            setTimeout(() => {
              mapRef.current?.fitToCoordinates(points, {
                edgePadding: { top: 200, right: 48, bottom: 240, left: 48 },
                animated: true,
              });
            }, 350);
          }
        } else {
          setRouteCoords([origin, destination]);
        }
      } catch {
        if (mounted) setRouteCoords([userLocation, destination]);
      } finally {
        if (mounted) setLoadingRoute(false);
      }
    }

    loadRoute();
    return () => {
      mounted = false;
    };
  }, [destination.latitude, destination.longitude, googleMode, params.destinationName]);

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) navigation.goBack();
  }, [navigation]);

  const focusOnUser = useCallback((latitude: number, longitude: number) => {
    setUserLocation({ latitude, longitude });
    mapRef.current?.animateToRegion(regionFromCenter(latitude, longitude), 450);
  }, []);

  const handleRecenter = useCallback(async () => {
    if (routeCoords.length > 1) {
      mapRef.current?.fitToCoordinates(routeCoords, {
        edgePadding: { top: 200, right: 48, bottom: 240, left: 48 },
        animated: true,
      });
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
  }, [focusOnUser, routeCoords]);

  const mapCenter = useMemo(
    () => ({
      latitude: (userLocation.latitude + destination.latitude) / 2,
      longitude: (userLocation.longitude + destination.longitude) / 2,
    }),
    [destination.latitude, destination.longitude, userLocation.latitude, userLocation.longitude],
  );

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
      customMapStyle={ROUTE_NAVIGATION_MAP_STYLE}
      accessibilityLabel="Navigation map"
    >
      {routeCoords.length > 1 ? (
        <Polyline
          coordinates={routeCoords}
          strokeColor="#FE5200"
          strokeWidth={5}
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
      accessibilityLabel="Navigation map"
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

      <NavigationRecenterButton u={u} sx={sx} bottomInset={insets.bottom} onPress={handleRecenter} />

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
