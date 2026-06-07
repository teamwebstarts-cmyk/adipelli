import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ImageBackground,
  Platform,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import MapView, { Marker, type Region } from 'react-native-maps';
import * as Location from 'expo-location';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFigmaScale } from '@/hooks/useFigmaScale';
import type { HomeStackParamList } from '@/navigation/types';

import { ViewOnMapStoreMarker } from '../viewOnMapFigmaUi';
import { normalizeMapStoreId, resolveRouteNavigationSession } from '../routeNavigationData';
import {
  NavigationBottomSheet,
  NavigationLiveLocationMarker,
  NavigationPrimaryInstructionCard,
  NavigationRecenterButton,
  NavigationSearchRadiusOverlay,
  NavigationSecondaryInstructionCard,
} from '../routeNavigationFigmaUi';
import {
  ROUTE_NAVIGATION_ASSETS,
  ROUTE_NAVIGATION_DEFAULT_REGION,
  ROUTE_NAVIGATION_MAP_STYLE,
  ROUTE_NAVIGATION_MARKERS,
} from '../routeNavigationScreenAssets';

type NavProp = NativeStackNavigationProp<HomeStackParamList, 'RouteNavigation'>;
type RouteProps = RouteProp<HomeStackParamList, 'RouteNavigation'>;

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
  const route = useRoute<RouteProps>();
  const { u, sx, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView | null>(null);

  const session = useMemo(
    () => resolveRouteNavigationSession(route.params),
    [route.params],
  );

  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number }>({
    latitude: ROUTE_NAVIGATION_DEFAULT_REGION.latitude,
    longitude: ROUTE_NAVIGATION_DEFAULT_REGION.longitude,
  });

  const destination = useMemo(
    () => ({
      latitude: session.latitude,
      longitude: session.longitude,
    }),
    [session.latitude, session.longitude],
  );

  const mapCenter = useMemo(
    () => ({
      latitude: (userLocation.latitude + destination.latitude) / 2,
      longitude: (userLocation.longitude + destination.longitude) / 2,
    }),
    [destination.latitude, destination.longitude, userLocation.latitude, userLocation.longitude],
  );

  const destinationStore = useMemo(
    () => ROUTE_NAVIGATION_MARKERS.find((store) => store.id === normalizeMapStoreId(session.storeId)),
    [session.storeId],
  );

  const canUseNativeMap = Platform.OS === 'ios' || Platform.OS === 'android';

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: {
          flex: 1,
          backgroundColor: '#f5f5f5',
        },
        map: {
          ...StyleSheet.absoluteFillObject,
        },
      }),
    [],
  );

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  const focusOnUser = useCallback((latitude: number, longitude: number) => {
    setUserLocation({ latitude, longitude });
    mapRef.current?.animateToRegion(regionFromCenter(latitude, longitude), 450);
  }, []);

  const handleRecenter = useCallback(async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        focusOnUser(mapCenter.latitude, mapCenter.longitude);
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      focusOnUser(position.coords.latitude, position.coords.longitude);
    } catch {
      focusOnUser(mapCenter.latitude, mapCenter.longitude);
    }
  }, [focusOnUser, mapCenter.latitude, mapCenter.longitude]);

  const mapLayer = canUseNativeMap ? (
    <MapView
      ref={mapRef}
      style={styles.map}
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
      <Marker coordinate={userLocation} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false}>
        <NavigationSearchRadiusOverlay u={u} sx={sx} />
      </Marker>

      <Marker coordinate={userLocation} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false}>
        <NavigationLiveLocationMarker u={u} sx={sx} />
      </Marker>

      <Marker
        coordinate={destination}
        anchor={{ x: 0.5, y: 1 }}
        tracksViewChanges={false}
      >
        <ViewOnMapStoreMarker
          u={u}
          variant={destinationStore?.variant ?? 'retail-time'}
          selected
        />
      </Marker>

      {ROUTE_NAVIGATION_MARKERS.filter((store) => store.id !== destinationStore?.id).map((store) => (
        <Marker
          key={store.id}
          coordinate={{ latitude: store.latitude, longitude: store.longitude }}
          anchor={{ x: 0.5, y: 1 }}
          tracksViewChanges={false}
        >
          <ViewOnMapStoreMarker u={u} variant={store.variant} />
        </Marker>
      ))}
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

      <NavigationRecenterButton
        u={u}
        sx={sx}
        bottomInset={insets.bottom}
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
