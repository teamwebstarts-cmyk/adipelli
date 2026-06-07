import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ImageBackground,
  Keyboard,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import MapView, { type Region } from 'react-native-maps';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import BackArrowIcon from '@/assets/icons/auth/sign-in/icon-back-arrow.svg';
import type { HomeStackParamList } from '@/navigation/types';
import { FIGMA_FONT } from '@/theme/fonts';
import { FyngoSearchBar } from '@/components/search';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { PrimaryCta } from '@/screens/Auth/authFigmaUi';

import SelectOnMapTopGradient from '@/assets/images/select-on-map/top-gradient.svg';
import {
  SELECT_ON_MAP_ASSETS,
  SELECT_ON_MAP_COPY,
  SELECT_ON_MAP_DEFAULT_ADDRESS,
  SELECT_ON_MAP_DEFAULT_REGION,
  SELECT_ON_MAP_LAYOUT,
  SELECT_ON_MAP_LIGHT_STYLE,
  SELECT_ON_MAP_PLACES,
  type SelectOnMapPlace,
} from '../selectOnMapScreenAssets';
import {
  SelectOnMapMarker,
  SelectOnMapSearchSuggestions,
} from '../selectOnMapFigmaUi';

type NavProp = NativeStackNavigationProp<HomeStackParamList, 'SelectOnMap'>;

function filterPlaces(query: string): SelectOnMapPlace[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return SELECT_ON_MAP_PLACES.filter(
    (place) =>
      place.title.toLowerCase().includes(q) ||
      place.subtitle.toLowerCase().includes(q),
  );
}

function regionForPlace(place: SelectOnMapPlace): Region {
  return {
    latitude: place.latitude,
    longitude: place.longitude,
    latitudeDelta: SELECT_ON_MAP_DEFAULT_REGION.latitudeDelta,
    longitudeDelta: SELECT_ON_MAP_DEFAULT_REGION.longitudeDelta,
  };
}

export default function SelectOnMapScreen() {
  const navigation = useNavigation<NavProp>();
  const { sx, u, screenWidth, screenHeight } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const layout = SELECT_ON_MAP_LAYOUT;
  const mapRef = useRef<MapView | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [mapCenter, setMapCenter] = useState<{ latitude: number; longitude: number }>({
    latitude: SELECT_ON_MAP_DEFAULT_REGION.latitude,
    longitude: SELECT_ON_MAP_DEFAULT_REGION.longitude,
  });

  const padX = layout.contentPadX;
  const contentWidth = layout.contentWidth;
  const canUseNativeMap = Platform.OS === 'ios' || Platform.OS === 'android';

  const searchResults = useMemo(() => filterPlaces(searchQuery), [searchQuery]);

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
        topGradient: {
          position: 'absolute',
          top: 0,
          left: 0,
          zIndex: 1,
        },
        header: {
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 2,
          paddingTop: insets.top + u(16),
          paddingHorizontal: u(padX),
        },
        backButton: {
          width: u(35),
          height: u(35),
          borderRadius: u(10),
          backgroundColor: '#ffffff',
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 1,
          borderColor: '#ffe6d5',
          marginBottom: u(20),
        },
        title: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(layout.titleSize),
          lineHeight: u(35),
          color: layout.titleColor,
          textTransform: 'capitalize',
          marginBottom: u(12),
        },
        markerLayer: {
          ...StyleSheet.absoluteFillObject,
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1,
          marginTop: u(24),
          marginBottom: u(140),
        },
        footer: {
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 2,
          paddingHorizontal: u(padX),
          paddingBottom: insets.bottom + u(layout.confirmBottom),
        },
      }),
    [
      insets.bottom,
      insets.top,
      layout,
      padX,
      screenHeight,
      screenWidth,
      u,
    ],
  );

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  const handleConfirm = useCallback(() => {
    navigation.navigate('SelectLocationMap', {
      address: searchQuery.trim() || SELECT_ON_MAP_DEFAULT_ADDRESS,
      latitude: mapCenter.latitude,
      longitude: mapCenter.longitude,
    });
  }, [mapCenter.latitude, mapCenter.longitude, navigation, searchQuery]);

  const handleSearchChange = useCallback((text: string) => {
    setSearchQuery(text);
    setShowSuggestions(text.trim().length > 0);
  }, []);

  const handleSearchFocus = useCallback(() => {
    if (searchQuery.trim().length > 0) {
      setShowSuggestions(true);
    }
  }, [searchQuery]);

  const handleSearchBlur = useCallback(() => {
    setTimeout(() => setShowSuggestions(false), 180);
  }, []);

  const handleSelectPlace = useCallback((place: SelectOnMapPlace) => {
    setSearchQuery(`${place.title}, ${place.subtitle}`);
    setMapCenter({ latitude: place.latitude, longitude: place.longitude });
    setShowSuggestions(false);
    Keyboard.dismiss();
    mapRef.current?.animateToRegion(regionForPlace(place), 450);
  }, []);

  const handleRegionChangeComplete = useCallback((region: Region) => {
    setMapCenter({
      latitude: region.latitude,
      longitude: region.longitude,
    });
  }, []);

  const mapLayer = canUseNativeMap ? (
    <MapView
      ref={mapRef}
      style={styles.map}
      initialRegion={SELECT_ON_MAP_DEFAULT_REGION}
      onRegionChangeComplete={handleRegionChangeComplete}
      showsUserLocation={false}
      showsMyLocationButton={false}
      showsCompass={false}
      toolbarEnabled={false}
      rotateEnabled={false}
      pitchEnabled={false}
      customMapStyle={SELECT_ON_MAP_LIGHT_STYLE}
      accessibilityLabel="Interactive map for selecting location"
    />
  ) : (
    <ImageBackground
      source={SELECT_ON_MAP_ASSETS.mapFallback}
      style={styles.map}
      resizeMode="cover"
      accessibilityLabel="Map for selecting location"
    />
  );

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      {mapLayer}

      <SelectOnMapTopGradient
        width={screenWidth}
        height={u(layout.headerGradientHeight)}
        preserveAspectRatio="none"
        style={styles.topGradient}
        pointerEvents="none"
      />

      <View style={styles.markerLayer} pointerEvents="none">
        <View style={{ marginLeft: u(layout.markerCenterOffsetX) }}>
          <SelectOnMapMarker u={u} />
        </View>
      </View>

      <View style={styles.header}>
        <Pressable
          onPress={handleBack}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={styles.backButton}
        >
          <BackArrowIcon width={u(8)} height={u(13)} />
        </Pressable>

        <Text style={styles.title}>{SELECT_ON_MAP_COPY.title}</Text>

        <FyngoSearchBar
          u={u}
          value={searchQuery}
          onChangeText={handleSearchChange}
          onFocus={handleSearchFocus}
          onBlur={handleSearchBlur}
          width={contentWidth}
          placeholder={SELECT_ON_MAP_COPY.searchPlaceholder}
        />

        {showSuggestions ? (
          <SelectOnMapSearchSuggestions
            u={u}
            width={contentWidth}
            results={searchResults}
            onSelect={handleSelectPlace}
          />
        ) : null}
      </View>

      <View style={styles.footer}>
        <PrimaryCta
          sx={sx}
          label={SELECT_ON_MAP_COPY.confirmLabel}
          onPress={handleConfirm}
          marginTop={0}
          showGlow
        />
      </View>
    </View>
  );
}
