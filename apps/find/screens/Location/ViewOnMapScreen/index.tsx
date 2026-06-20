import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  ImageBackground,
  Platform,
  StatusBar,
  StyleSheet,
  View,
  type ListRenderItem,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE, type MapStyleElement, type Region } from 'react-native-maps';
import * as Location from 'expo-location';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFigmaScale } from '@/hooks/useFigmaScale';
import { HomeStoreCard } from '@/screens/Dashboard/figma/homeFigmaUi';
import { HOME_STORE_CARD_LAYOUT } from '@/screens/Dashboard/figma/homeStoreCardAssets';
import { locationService, session, storeService } from '@/services';
import { filterStationsForUser } from '@/services/ageRestriction';
import type { StationSuggestion } from '@/services/search';

import {
  ViewOnMapActionButtons,
  ViewOnMapCenterGlow,
  ViewOnMapLocationPill,
  ViewOnMapRadiusBoundary,
  ViewOnMapSideActions,
  ViewOnMapStoreCallout,
  ViewOnMapStoreMarker,
} from '../figma/viewOnMapFigmaUi';
import {
  VIEW_ON_MAP_ASSETS,
  VIEW_ON_MAP_DEFAULT_ADDRESS,
  VIEW_ON_MAP_DEFAULT_REGION,
  VIEW_ON_MAP_LAYOUT,
  VIEW_ON_MAP_MAP_STYLE,
  type ViewOnMapStore,
} from '../figma/viewOnMapScreenAssets';
import { mapApiStoreToViewOnMapStore, mapStationToViewOnMapStore } from '../viewOnMapMappers';

type ViewOnMapRouteParams = {
  latitude?: number;
  longitude?: number;
  address?: string;
  name?: string;
  initialStores?: StationSuggestion[];
};

function regionFromCenter(latitude: number, longitude: number): Region {
  return {
    latitude,
    longitude,
    latitudeDelta: VIEW_ON_MAP_DEFAULT_REGION.latitudeDelta,
    longitudeDelta: VIEW_ON_MAP_DEFAULT_REGION.longitudeDelta,
  };
}

function formatAddressLine(address?: string): string {
  if (!address?.trim()) return VIEW_ON_MAP_DEFAULT_ADDRESS;
  const parts = address.split(',').map((p) => p.trim()).filter(Boolean);
  if (parts.length > 2) return parts.slice(0, 2).join(', ');
  return address.trim();
}

/**
 * Single marker that layers the dashed boundary ring behind the user-location
 * dot — exactly matching the Figma design. Both SVGs share the same centre
 * point so they must live inside one Marker with anchor={0.5, 0.5}.
 *
 * @param isExact - true when coordinates came from device GPS (shows precise
 *   orange dot). false/undefined when the location is a city-centre estimate
 *   (shows boundary ring only, signalling an approximate area).
 */
const ViewOnMapUserLocationMarker = React.memo(
  ({
    mapCenter,
    u,
    isExact = false,
  }: {
    mapCenter: { latitude: number; longitude: number };
    u: (val: number) => number;
    isExact?: boolean;
  }) => {
    const [tracksViewChanges, setTracksViewChanges] = useState(true);

    useEffect(() => {
      setTracksViewChanges(true);
      const t = setTimeout(() => setTracksViewChanges(false), 500);
      return () => clearTimeout(t);
    }, [mapCenter, isExact]);

    const boundarySize = u(VIEW_ON_MAP_LAYOUT.radiusBoundarySize);
    const glowSize = u(VIEW_ON_MAP_LAYOUT.centerGlowSize);

    return (
      <Marker
        coordinate={mapCenter}
        anchor={{ x: 0.5, y: 0.5 }}
        tracksViewChanges={tracksViewChanges}
      >
        {/*
         * Outer dashed ring + optional inner dot stacked in the same
         * container. anchor={0.5, 0.5} keeps both perfectly centred on the
         * map coordinate regardless of size.
         */}
        <View
          style={{
            width: boundarySize,
            height: boundarySize,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {/* Dashed boundary ring — always shown */}
          <ViewOnMapRadiusBoundary u={u} />

          {isExact ? (
            /* GPS-exact: precise orange dot centred inside the ring */
            <View
              style={{
                position: 'absolute',
                alignItems: 'center',
                justifyContent: 'center',
                width: glowSize,
                height: glowSize,
              }}
            >
              <ViewOnMapCenterGlow u={u} />
            </View>
          ) : (
            /*
             * City-level / approximate: smaller, dimmer dot to indicate
             * "city centre" rather than exact device position.
             */
            <View
              style={{
                position: 'absolute',
                alignItems: 'center',
                justifyContent: 'center',
                width: glowSize * 0.55,
                height: glowSize * 0.55,
                opacity: 0.55,
              }}
            >
              <ViewOnMapCenterGlow u={(n) => u(n) * 0.55} />
            </View>
          )}
        </View>
      </Marker>
    );
  },
);

const ViewOnMapStoreMarkerComponent = React.memo((
  {
    store,
    selected,
    onPress,
    onGetDirections,
    u,
  }: {
    store: ViewOnMapStore;
    selected: boolean;
    onPress: () => void;
    onGetDirections: () => void;
    u: (val: number) => number;
  },
) => {
  const [tracksViewChanges, setTracksViewChanges] = useState(true);

  useEffect(() => {
    setTracksViewChanges(true);
    const t = setTimeout(() => setTracksViewChanges(false), 500);
    return () => clearTimeout(t);
  }, [selected]);

  return (
    <Marker
      coordinate={{ latitude: store.latitude, longitude: store.longitude }}
      anchor={{ x: 0.5, y: 1 }}
      tracksViewChanges={tracksViewChanges}
      onPress={onPress}
    >
      {/*
       * Stack: callout chip on top, then the store icon below.
       * anchor={x:0.5, y:1} pins the BOTTOM-CENTRE of this whole view
       * to the map coordinate, so the icon tip lands on the pin position
       * regardless of whether the callout is visible.
       */}
      <View style={{ alignItems: 'center' }}>
        {selected ? (
          <ViewOnMapStoreCallout
            u={u}
            name={store.name}
            onGetDirections={onGetDirections}
          />
        ) : null}

        <View style={{ marginTop: selected ? 4 : 0 }}>
          <ViewOnMapStoreMarker
            u={u}
            variant={store.variant}
            selected={selected}
          />
        </View>
      </View>
    </Marker>
  );
});

export default function ViewOnMapScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { u, sx } = useFigmaScale(VIEW_ON_MAP_LAYOUT.frameWidth);
  const insets = useSafeAreaInsets();
  const layout = VIEW_ON_MAP_LAYOUT;

  const params = (route.params ?? {}) as ViewOnMapRouteParams;

  const mapRef = useRef<MapView | null>(null);
  const carouselRef = useRef<FlatList<ViewOnMapStore> | null>(null);
  const isFetchingRef = useRef(false);

  const initialCenter = useMemo(() => {
    const current = locationService.getCurrentLocation();
    const lat = params.latitude ?? current?.lat ?? VIEW_ON_MAP_DEFAULT_REGION.latitude;
    const lng = params.longitude ?? current?.lng ?? VIEW_ON_MAP_DEFAULT_REGION.longitude;
    return { latitude: lat, longitude: lng };
  }, [params.latitude, params.longitude]);

  const [address, setAddress] = useState(
    formatAddressLine(params.address ?? params.name ?? locationService.getCurrentLocation()?.address),
  );
  // Camera centre — updates on every pan/zoom. Used only for store fetching.
  const [mapCenter, setMapCenter] = useState(initialCenter);
  // The user's actual position — pinned at their GPS or city-centre pick.
  // Never drifts when the camera pans.
  const [userLocation, setUserLocation] = useState(initialCenter);
  const [isExactLocation, setIsExactLocation] = useState(
    () => locationService.getCurrentLocation()?.isGps === true,
  );
  const [stores, setStores] = useState<ViewOnMapStore[]>(() => {
    const fromNav = params.initialStores;
    if (!Array.isArray(fromNav)) return [];
    return fromNav
      .map((station) => mapStationToViewOnMapStore(station))
      .filter((s): s is ViewOnMapStore => s != null);
  });
  const [selectedStoreId, setSelectedStoreId] = useState('');
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState<any>(null);

  const canUseNativeMap = Platform.OS === 'ios' || Platform.OS === 'android';
  const cardWidth = HOME_STORE_CARD_LAYOUT.width;
  const cardGap = layout.cardGap;
  const snapInterval = u(cardWidth + cardGap);

  const displayedStores = useMemo(() => {
    const allowedIds = new Set(
      filterStationsForUser(stores, user).map((s) => (s as ViewOnMapStore).id),
    );
    return stores.filter((store) => allowedIds.has(store.id));
  }, [stores, user]);

  useEffect(() => {
    let mounted = true;
    session.getUser().then((u) => {
      if (mounted) setUser(u);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      const current = locationService.getCurrentLocation();
      if (params.address) {
        setAddress(formatAddressLine(params.address));
      } else if (current?.address) {
        setAddress(formatAddressLine(current.address));
      }

      const lat = params.latitude ?? current?.lat;
      const lng = params.longitude ?? current?.lng;
      if (lat != null && lng != null) {
        const next = { latitude: lat, longitude: lng };
        // Update both camera and the user-location pin when the selected
        // location changes (e.g. user came back from location-select screen).
        setMapCenter(next);
        setUserLocation(next);
        setIsExactLocation(current?.isGps === true);
        mapRef.current?.animateToRegion(regionFromCenter(next.latitude, next.longitude), 400);
      }
    }, [params.address, params.latitude, params.longitude]),
  );

  const fetchStores = useCallback(
    async (center?: { latitude: number; longitude: number }, mergeWithInitial = false) => {
      if (isFetchingRef.current) return;
      isFetchingRef.current = true;
      setLoading(true);

      try {
        const lat = center?.latitude ?? mapCenter.latitude;
        const lng = center?.longitude ?? mapCenter.longitude;

        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

        const results = await storeService.getNearestStores({
          lat,
          lng,
          radius: layout.fetchRadiusMeters,
          limit: 50,
        });

        const mapped = (results as unknown as Record<string, unknown>[])
          .map(mapApiStoreToViewOnMapStore)
          .filter((s): s is ViewOnMapStore => s != null);

        if (mapped.length > 0) {
          let nextStores = mapped;
          let nextSelectedId = mergeWithInitial ? '' : mapped[0].id;

          if (mergeWithInitial && stores.length > 0) {
            const merged = [...stores];
            const existingIds = new Set(stores.map((s) => s.id));
            for (const s of mapped) {
              if (!existingIds.has(s.id)) {
                merged.push(s);
              }
            }
            nextStores = merged;
            if (selectedStoreId && merged.some((s) => s.id === selectedStoreId)) {
              nextSelectedId = selectedStoreId;
            }
          }

          setStores(nextStores);
          setSelectedStoreId(nextSelectedId);

          const selectedIndex = nextSelectedId ? nextStores.findIndex((s) => s.id === nextSelectedId) : -1;
          if (selectedIndex >= 0) {
            setTimeout(() => {
              carouselRef.current?.scrollToIndex({ index: selectedIndex, animated: true, viewPosition: 0 });
            }, 100);
          } else {
            carouselRef.current?.scrollToOffset({ offset: 0, animated: true });
          }

          const fitCoords = nextStores.map((s) => ({
            latitude: s.latitude,
            longitude: s.longitude,
          }));
          fitCoords.push({ latitude: lat, longitude: lng });

          setTimeout(() => {
            mapRef.current?.fitToCoordinates(fitCoords, {
              edgePadding: { top: 140, right: 48, bottom: 200, left: 48 },
              animated: true,
            });
          }, 400);
        }
      } catch {
        /* keep existing markers */
      } finally {
        setLoading(false);
        isFetchingRef.current = false;
      }
    },
    [layout.fetchRadiusMeters, mapCenter.latitude, mapCenter.longitude, stores, selectedStoreId],
  );

  useEffect(() => {
    // Always fetch nearby stores on mount to show all stores at once
    fetchStores(initialCenter, true);
  }, []);

  const topControlsTop = insets.top + u(layout.locationPillTop - 47);
  const carouselBottom = insets.bottom + u(layout.carouselBottomInset);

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
        topRow: {
          position: 'absolute',
          left: 0,
          right: 0,
          height: u(layout.actionButtonsHeight),
          zIndex: 2,
        },
        sideActionsWrap: {
          position: 'absolute',
          right: u(layout.sideActionsRight),
          zIndex: 2,
        },
        carouselWrap: {
          position: 'absolute',
          left: 0,
          right: 0,
          zIndex: 2,
        },
        loadingOverlay: {
          position: 'absolute',
          top: topControlsTop + u(60),
          alignSelf: 'center',
          zIndex: 3,
        },
      }),
    [insets.top, layout, topControlsTop, u],
  );

  const scrollToStore = useCallback(
    (storeId: string) => {
      const index = displayedStores.findIndex((store) => store.id === storeId);
      if (index < 0) return;
      setSelectedStoreId(storeId);
      carouselRef.current?.scrollToIndex({ index, animated: true, viewPosition: 0 });
    },
    [displayedStores],
  );

  const focusStoreOnMap = useCallback((store: ViewOnMapStore) => {
    mapRef.current?.animateToRegion(
      regionFromCenter(store.latitude, store.longitude),
      350,
    );
  }, []);

  const handleRegionChangeComplete = useCallback((region: Region) => {
    setMapCenter({
      latitude: region.latitude,
      longitude: region.longitude,
    });
  }, []);

  const handleLocateMe = useCallback(async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Location access',
          'Enable location permission to center the map on your position.',
        );
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const next = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      };
      // Move both the camera and the user-location pin to the GPS fix.
      setMapCenter(next);
      setUserLocation(next);
      setIsExactLocation(true);
      setAddress('Current location');
      mapRef.current?.animateToRegion(regionFromCenter(next.latitude, next.longitude), 450);
    } catch {
      mapRef.current?.animateToRegion(
        regionFromCenter(initialCenter.latitude, initialCenter.longitude),
        450,
      );
    }
  }, [initialCenter.latitude, initialCenter.longitude]);

  const handleFilterPress = useCallback(() => {
    navigation.navigate('search-screen');
  }, [navigation]);

  const handleLocationPillPress = useCallback(() => {
    navigation.navigate('location-select');
  }, [navigation]);

  const handleRefresh = useCallback(() => {
    fetchStores(mapCenter);
  }, [fetchStores, mapCenter]);

  const handleMorePress = useCallback(() => {
    Alert.alert('Map options', undefined, [
      { text: 'Search this area', onPress: handleRefresh },
      { text: 'Change location', onPress: handleLocationPillPress },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }, [handleLocationPillPress, handleRefresh]);

  const handleMarkerPress = useCallback(
    (store: ViewOnMapStore) => {
      scrollToStore(store.id);
      focusStoreOnMap(store);
    },
    [focusStoreOnMap, scrollToStore],
  );

  const handleGetDirections = useCallback(
    (store: ViewOnMapStore) => {
      navigation.navigate('route-navigation', {
        storeId: store.id,
        destinationName: store.name,
        latitude: store.latitude,
        longitude: store.longitude,
      });
    },
    [navigation],
  );

  const handleCarouselMomentumEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetX = event.nativeEvent.contentOffset.x;
      const index = Math.round(offsetX / snapInterval);
      const store = displayedStores[index];
      if (!store) return;
      setSelectedStoreId(store.id);
      focusStoreOnMap(store);
    },
    [displayedStores, focusStoreOnMap, snapInterval],
  );

  const renderStore: ListRenderItem<ViewOnMapStore> = useCallback(
    ({ item }) => (
      <HomeStoreCard
        sx={sx}
        marginBottom={0}
        onPress={() => navigation.navigate('station-profile', { stationId: item.id })}
        onRatingPress={() =>
          navigation.navigate('ratings-reviews', {
            stationId: item.id,
            storeName: item.name,
            category: item.category,
          })
        }
        {...item}
      />
    ),
    [navigation, sx],
  );

  const keyExtractor = useCallback((item: ViewOnMapStore) => item.id, []);

  const mapLayer = canUseNativeMap ? (
    <MapView
      ref={mapRef}
      style={styles.map}
      provider={PROVIDER_GOOGLE}
      initialRegion={regionFromCenter(initialCenter.latitude, initialCenter.longitude)}
      onRegionChangeComplete={handleRegionChangeComplete}
      showsUserLocation={false}
      showsMyLocationButton={false}
      showsCompass={false}
      toolbarEnabled={false}
      rotateEnabled={false}
      pitchEnabled={false}
      customMapStyle={VIEW_ON_MAP_MAP_STYLE as unknown as MapStyleElement[]}
      accessibilityLabel="Interactive store map"
    >
      {/* User location pin — fixed at userLocation, not the camera centre */}
      <ViewOnMapUserLocationMarker mapCenter={userLocation} u={u} isExact={isExactLocation} />

      {displayedStores.map((store) => (
        <ViewOnMapStoreMarkerComponent
          key={store.id}
          store={store}
          selected={selectedStoreId === store.id}
          onPress={() => handleMarkerPress(store)}
          onGetDirections={() => handleGetDirections(store)}
          u={u}
        />
      ))}
    </MapView>
  ) : (
    <ImageBackground
      source={VIEW_ON_MAP_ASSETS.mapFallback}
      style={styles.map}
      resizeMode="cover"
      accessibilityLabel="Map"
    />
  );

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      {mapLayer}

      {loading ? (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="small" color="#FE5200" />
        </View>
      ) : null}

      <View style={[styles.topRow, { top: topControlsTop }]}>
        <View style={{ position: 'absolute', left: u(layout.locationPillLeft), top: 0 }}>
          <ViewOnMapLocationPill u={u} address={address} onPress={handleLocationPillPress} />
        </View>

        <View style={{ position: 'absolute', left: u(layout.actionButtonsLeft), top: 0 }}>
          <ViewOnMapActionButtons
            u={u}
            onLocatePress={handleLocateMe}
            onFilterPress={handleFilterPress}
          />
        </View>
      </View>

      <View
        style={[
          styles.sideActionsWrap,
          { bottom: carouselBottom + u(layout.carouselHeight) + u(16) },
        ]}
      >
        <ViewOnMapSideActions
          u={u}
          onRefreshPress={handleRefresh}
          onMorePress={handleMorePress}
        />
      </View>

      {displayedStores.length > 0 ? (
        <View style={[styles.carouselWrap, { bottom: carouselBottom }]}>
          <FlatList
            ref={carouselRef}
            data={displayedStores}
            renderItem={renderStore}
            keyExtractor={keyExtractor}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{
              paddingLeft: u(layout.cardPaddingLeft),
              paddingRight: u(layout.cardPaddingLeft),
            }}
            ItemSeparatorComponent={() => <View style={{ width: u(cardGap) }} />}
            snapToInterval={snapInterval}
            decelerationRate="fast"
            onMomentumScrollEnd={handleCarouselMomentumEnd}
            getItemLayout={(_, index) => ({
              length: snapInterval,
              offset: snapInterval * index,
              index,
            })}
            onScrollToIndexFailed={(info) => {
              carouselRef.current?.scrollToOffset({
                offset: info.averageItemLength * info.index,
                animated: true,
              });
            }}
          />
        </View>
      ) : null}
    </View>
  );
}
