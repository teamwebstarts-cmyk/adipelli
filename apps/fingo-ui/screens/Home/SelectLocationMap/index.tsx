import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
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
import MapView, { Circle, Marker, type Region } from 'react-native-maps';
import * as Location from 'expo-location';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { HomeStackParamList } from '@/navigation/types';
import { BOTTOM_NAV_LAYOUT } from '@/components/navigation/bottomNavAssets';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { HomeStoreCard } from '@/screens/Home/homeFigmaUi';
import { HOME_STORE_CARD_LAYOUT } from '@/screens/Home/homeStoreCardAssets';

import {
  ViewOnMapActionButtons,
  ViewOnMapCenterGlow,
  ViewOnMapLocationPill,
  ViewOnMapSideActions,
  ViewOnMapStoreMarker,
} from '../viewOnMapFigmaUi';
import {
  VIEW_ON_MAP_ASSETS,
  VIEW_ON_MAP_DEFAULT_ADDRESS,
  VIEW_ON_MAP_DEFAULT_REGION,
  VIEW_ON_MAP_LAYOUT,
  VIEW_ON_MAP_MAP_STYLE,
  VIEW_ON_MAP_STORES,
  type ViewOnMapStore,
} from '../viewOnMapScreenAssets';

type NavProp = NativeStackNavigationProp<HomeStackParamList, 'SelectLocationMap'>;
type RouteProps = RouteProp<HomeStackParamList, 'SelectLocationMap'>;

function regionFromCenter(latitude: number, longitude: number): Region {
  return {
    latitude,
    longitude,
    latitudeDelta: VIEW_ON_MAP_DEFAULT_REGION.latitudeDelta,
    longitudeDelta: VIEW_ON_MAP_DEFAULT_REGION.longitudeDelta,
  };
}

export default function SelectLocationMapScreen() {
  const navigation = useNavigation<NavProp>();
  const route = useRoute<RouteProps>();
  const { u, sx } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const layout = VIEW_ON_MAP_LAYOUT;

  const mapRef = useRef<MapView | null>(null);
  const carouselRef = useRef<FlatList<ViewOnMapStore> | null>(null);

  const initialCenter = useMemo(
    () => ({
      latitude: route.params?.latitude ?? VIEW_ON_MAP_DEFAULT_REGION.latitude,
      longitude: route.params?.longitude ?? VIEW_ON_MAP_DEFAULT_REGION.longitude,
    }),
    [route.params?.latitude, route.params?.longitude],
  );

  const [address, setAddress] = useState(
    route.params?.address ?? VIEW_ON_MAP_DEFAULT_ADDRESS,
  );
  const [mapCenter, setMapCenter] = useState(initialCenter);
  const [selectedStoreId, setSelectedStoreId] = useState(VIEW_ON_MAP_STORES[0]?.id ?? '');
  const [stores, setStores] = useState<ViewOnMapStore[]>(() => [...VIEW_ON_MAP_STORES]);

  const canUseNativeMap = Platform.OS === 'ios' || Platform.OS === 'android';
  const cardWidth = HOME_STORE_CARD_LAYOUT.width;
  const cardGap = layout.cardGap;
  const snapInterval = u(cardWidth + cardGap);

  useFocusEffect(
    useCallback(() => {
      if (route.params?.address) {
        setAddress(route.params.address);
      }
      if (route.params?.latitude != null && route.params?.longitude != null) {
        const next = {
          latitude: route.params.latitude,
          longitude: route.params.longitude,
        };
        setMapCenter(next);
        mapRef.current?.animateToRegion(regionFromCenter(next.latitude, next.longitude), 400);
      }
    }, [route.params?.address, route.params?.latitude, route.params?.longitude]),
  );

  const topControlsTop = insets.top + u(layout.locationPillTop - 47);
  const tabBarSpace = u(BOTTOM_NAV_LAYOUT.barHeight) + insets.bottom;
  const carouselBottom = tabBarSpace + u(layout.carouselBottomInset);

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
      }),
    [insets.top, layout, u],
  );

  const scrollToStore = useCallback(
    (storeId: string) => {
      const index = stores.findIndex((store) => store.id === storeId);
      if (index < 0) return;
      setSelectedStoreId(storeId);
      carouselRef.current?.scrollToIndex({ index, animated: true, viewPosition: 0 });
    },
    [stores],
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
      setMapCenter(next);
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
    navigation.navigate('SelectFilter');
  }, [navigation]);

  const handleLocationPillPress = useCallback(() => {
    navigation.navigate('SelectOnMap');
  }, [navigation]);

  const handleRefresh = useCallback(() => {
    setStores([...VIEW_ON_MAP_STORES]);
    setSelectedStoreId(VIEW_ON_MAP_STORES[0]?.id ?? '');
    mapRef.current?.animateToRegion(
      regionFromCenter(mapCenter.latitude, mapCenter.longitude),
      300,
    );
    carouselRef.current?.scrollToOffset({ offset: 0, animated: true });
  }, [mapCenter.latitude, mapCenter.longitude]);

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

  const handleCarouselMomentumEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetX = event.nativeEvent.contentOffset.x;
      const index = Math.round(offsetX / snapInterval);
      const store = stores[index];
      if (!store) return;
      setSelectedStoreId(store.id);
      focusStoreOnMap(store);
    },
    [focusStoreOnMap, snapInterval, stores],
  );

  const renderStore: ListRenderItem<ViewOnMapStore> = useCallback(
    ({ item }) => (
      <HomeStoreCard
        sx={sx}
        marginBottom={0}
        onPress={() => navigation.navigate('ShopDetail', { storeId: item.id })}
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
      initialRegion={regionFromCenter(initialCenter.latitude, initialCenter.longitude)}
      onRegionChangeComplete={handleRegionChangeComplete}
      showsUserLocation
      showsMyLocationButton={false}
      showsCompass={false}
      toolbarEnabled={false}
      rotateEnabled={false}
      pitchEnabled={false}
      customMapStyle={VIEW_ON_MAP_MAP_STYLE}
      accessibilityLabel="Interactive store map"
    >
      <Circle
        center={mapCenter}
        radius={layout.searchRadiusMeters}
        strokeColor="rgba(254, 82, 0, 0.55)"
        strokeWidth={2}
        fillColor="rgba(254, 82, 0, 0.06)"
        lineDashPattern={[10, 8]}
      />

      <Marker coordinate={mapCenter} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false}>
        <ViewOnMapCenterGlow u={u} />
      </Marker>

      {stores.map((store) => (
        <Marker
          key={store.id}
          coordinate={{ latitude: store.latitude, longitude: store.longitude }}
          anchor={{ x: 0.5, y: 1 }}
          tracksViewChanges={selectedStoreId === store.id}
          onPress={() => handleMarkerPress(store)}
        >
          <ViewOnMapStoreMarker
            u={u}
            variant={store.variant}
            selected={selectedStoreId === store.id}
          />
        </Marker>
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

      <View style={[styles.carouselWrap, { bottom: carouselBottom }]}>
        <FlatList
          ref={carouselRef}
          data={stores}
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
    </View>
  );
}
