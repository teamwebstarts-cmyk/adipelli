import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  DeviceEventEmitter,
  Keyboard,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import * as Location from 'expo-location';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import BackArrowIcon from '@/assets/icons/auth/sign-in/icon-back-arrow.svg';
import LocationPinOrangeSmall from '@/assets/icons/home scree/location-pin-orange-small.svg';
import MapIconOrange from '@/assets/icons/home scree/map-icon-orange-new.svg';
import ChevronRightBlack from '@/assets/icons/home scree/chevron-right-black.svg';
import TrashIcon from '@/assets/icons/home scree/trash.svg';
import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';
import { FyngoEmptyState } from '@/components/common/FyngoEmptyState';
import { SEARCH_EMPTY_LAYOUT, SELECT_LOCATION_EMPTY_COPY } from '@/components/common/emptyStateAssets';
import { FyngoSearchBar } from '@/components/search';
import { SEARCH_BAR_SHADOW } from '@/components/search/searchBarAssets';
import { FyngoShimmerBone } from '@/components/skeleton';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useKeyboardInset } from '@/hooks/useKeyboardInset';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { AuthCardBackground } from '@/screens/Auth/authFigmaUi';
import { FIGMA_FONT } from '@/theme/fonts';
import { locationService } from '@/services';
import { requestGpsLocation } from '@/services/locationHydration';
import type { Address, LocationSuggestion } from '@/services/location';

type LocationCardItem = {
  id: string;
  title: string;
  address: string;
  source?: Address;
  suggestion?: LocationSuggestion;
};

function LocationCard({
  u,
  styles,
  onPress,
  icon,
  title,
  address,
  rightElement,
  loading,
}: {
  u: (n: number) => number;
  styles: ReturnType<typeof createStyles>;
  onPress?: () => void;
  icon: React.ReactNode;
  title: string;
  address: string;
  rightElement?: React.ReactNode;
  loading?: boolean;
}) {
  const cardContent = (
    <>
      <View style={styles.iconContainer}>
        {loading ? (
          <FyngoShimmerBone width={u(36)} height={u(36)} borderRadius={u(8)} />
        ) : (
          icon
        )}
      </View>
      <View style={styles.cardContent}>
        <Text style={styles.cardTitle}>{title}</Text>
        <Text style={styles.cardAddress} numberOfLines={2}>
          {address}
        </Text>
      </View>
      {rightElement}
    </>
  );

  const shadowLayer = (
    <View
      style={[
        styles.shadowLayer,
        SEARCH_BAR_SHADOW,
        {
          borderRadius: u(15),
          top: u(10),
          left: u(10),
          right: u(10),
          bottom: u(10),
        },
      ]}
    />
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.cardContainer, { opacity: pressed ? 0.9 : 1 }]}
        accessibilityRole="button"
      >
        {shadowLayer}
        <View style={styles.cardBody}>{cardContent}</View>
      </Pressable>
    );
  }

  return (
    <View style={styles.cardContainer}>
      {shadowLayer}
      <View style={styles.cardBody}>{cardContent}</View>
    </View>
  );
}

function createStyles(u: (n: number) => number, insetsTop: number) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: '#ffffff',
    },
    content: {
      flex: 1,
      paddingTop: insetsTop + u(16),
    },
    headerContainer: {
      paddingHorizontal: u(21.64),
      marginBottom: u(16),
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
      fontSize: u(24),
      lineHeight: u(35),
      color: '#101010',
      textTransform: 'capitalize',
      marginBottom: u(12),
    },
    sectionTitle: {
      fontFamily: FIGMA_FONT.medium,
      fontSize: u(20),
      lineHeight: u(35),
      color: '#101010',
      marginBottom: u(12),
      marginTop: u(8),
    },
    sectionTitleBold: {
      fontFamily: FIGMA_FONT.semibold,
    },
    cardContainer: {
      marginBottom: u(16),
      position: 'relative',
    },
    cardBody: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#ffffff',
      borderWidth: 1,
      borderColor: '#ffe6d5',
      borderRadius: u(15),
      padding: u(12),
      width: '100%',
      zIndex: 1,
    },
    shadowLayer: {
      position: 'absolute',
      backgroundColor: '#ffffff',
      zIndex: 0,
    },
    cardContent: {
      flex: 1,
      marginLeft: u(12),
      marginRight: u(8),
    },
    cardTitle: {
      fontFamily: FIGMA_FONT.semibold,
      fontSize: u(16),
      color: '#000000',
      marginBottom: u(4),
    },
    cardAddress: {
      fontFamily: FIGMA_FONT.medium,
      fontSize: u(13),
      color: '#8a8a8a',
    },
    deleteButton: {
      padding: u(8),
    },
    scrollArea: {
      flex: 1,
    },
    scrollContent: {
      paddingHorizontal: u(21.64),
      paddingBottom: u(32),
      paddingTop: u(16),
    },
    iconContainer: {
      width: u(70),
      height: u(70),
      borderRadius: u(15),
      borderWidth: 1,
      borderColor: '#ffe6d5',
      backgroundColor: '#FFF3EE',
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
}

function LocationCardSkeleton({ u, styles }: { u: (n: number) => number; styles: ReturnType<typeof createStyles> }) {
  return (
    <View style={styles.cardContainer}>
      <View
        style={[
          styles.shadowLayer,
          SEARCH_BAR_SHADOW,
          {
            borderRadius: u(15),
            top: u(10),
            left: u(10),
            right: u(10),
            bottom: u(10),
          },
        ]}
      />
      <View style={[styles.cardBody, { alignItems: 'center' }]}>
        <FyngoShimmerBone width={u(70)} height={u(70)} borderRadius={u(15)} />
        <View style={{ flex: 1, marginLeft: u(12), marginRight: u(8) }}>
          <FyngoShimmerBone width="55%" height={u(16)} borderRadius={u(4)} style={{ marginBottom: u(8) }} />
          <FyngoShimmerBone width="85%" height={u(13)} borderRadius={u(4)} />
        </View>
        <FyngoShimmerBone width={u(9)} height={u(15)} borderRadius={u(4)} />
      </View>
    </View>
  );
}

export default function LocationSelectScreen() {
  const navigation = useNavigation<any>();
  const { sx, u, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const keyboardInset = useKeyboardInset();

  const [searchQuery, setSearchQuery] = useState('');
  const debouncedQuery = useDebouncedValue(searchQuery);
  const [recentLocations, setRecentLocations] = useState<LocationCardItem[]>([]);
  const [searchResults, setSearchResults] = useState<LocationCardItem[]>([]);
  const [loadingRecent, setLoadingRecent] = useState(true);
  const [locating, setLocating] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [currentLocationText, setCurrentLocationText] = useState('Fetching location...');

  const styles = useMemo(() => createStyles(u, insets.top), [u, insets.top]);
  const scrollContentStyle = useMemo(
    () => [
      styles.scrollContent,
      keyboardInset > 0 && { paddingBottom: keyboardInset + u(24) },
    ],
    [styles.scrollContent, keyboardInset, u],
  );
  const trimmedQuery = searchQuery.trim();
  const trimmedDebounced = debouncedQuery.trim();
  const isTypingSearch = trimmedQuery.length > 2 && trimmedQuery !== trimmedDebounced;
  const showSearchLoading = isSearching || isTypingSearch;
  const showSearchMatches = trimmedDebounced.length > 2 && searchResults.length > 0 && !showSearchLoading;

  const loadRecent = useCallback(async () => {
    setLoadingRecent(true);
    try {
      const recent = await locationService.getRecentLocations();
      setRecentLocations(
        (recent || []).map((addr) => ({
          id: addr.id,
          title: addr.label || 'Recent Location',
          address: addr.address,
          source: addr,
        })),
      );
    } catch {
      setRecentLocations([]);
    } finally {
      setLoadingRecent(false);
    }
  }, []);

  const refreshCurrentLocationLabel = useCallback(async () => {
    try {
      const cur = await Location.getForegroundPermissionsAsync();
      if (cur.status !== 'granted') {
        setCurrentLocationText('Tap "Use current location" to share your area');
        return;
      }

      let loc = await Location.getLastKnownPositionAsync({});
      if (!loc) {
        setCurrentLocationText('Tap "Use current location" to detect your area');
        return;
      }

      const reverse = await Location.reverseGeocodeAsync({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
      });

      if (reverse?.length) {
        const r = reverse[0];
        const name = [r.street, r.district, r.city, r.region].filter(Boolean).join(', ');
        setCurrentLocationText(name || 'Current Location');
      } else {
        setCurrentLocationText('Current Location');
      }
    } catch {
      setCurrentLocationText('Location unavailable');
    }
  }, []);

  useEffect(() => {
    loadRecent();
    refreshCurrentLocationLabel();
  }, [loadRecent, refreshCurrentLocationLabel]);

  useEffect(() => {
    const query = trimmedDebounced;
    if (query.length <= 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    let cancelled = false;
    setIsSearching(true);

    (async () => {
      try {
        const results = await locationService.searchOnce(query);
        if (cancelled) return;
        setSearchResults(
          (results || []).map((item) => ({
            id: item.placeId,
            title: item.description?.split(',')[0] || 'Location',
            address: item.description,
            suggestion: item,
          })),
        );
      } catch {
        if (!cancelled) setSearchResults([]);
      } finally {
        if (!cancelled) setIsSearching(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [trimmedDebounced]);

  const applyLocation = useCallback(
    async (addr: Address) => {
      locationService.setCurrentLocation(addr);
      await locationService.addRecentLocation(addr);
      DeviceEventEmitter.emit('location_updated');
      navigation.navigate('AppTabs', { screen: 'home' });
    },
    [navigation],
  );

  const handleUseCurrentLocation = useCallback(async () => {
    setLocating(true);
    try {
      const addr = await requestGpsLocation();
      if (!addr) {
        setCurrentLocationText('Location permission denied');
        Alert.alert(
          'Location permission needed',
          'Allow location access to use your current position, or pick a place on the map.',
          [
            { text: 'Not now', style: 'cancel' },
            {
              text: 'Open settings',
              onPress: () => {
                Linking.openSettings().catch(() => { });
              },
            },
          ],
        );
        return;
      }

      applyLocation(addr);
    } catch {
      setCurrentLocationText('Failed to get location');
    } finally {
      setLocating(false);
    }
  }, [applyLocation]);

  const handleSelectOnMap = useCallback(() => {
    navigation.navigate('map-location', { mode: 'new' });
  }, [navigation]);

  const handleSelectRecent = useCallback(
    (item: LocationCardItem) => {
      Keyboard.dismiss();
      if (item.source) {
        applyLocation(item.source);
      }
    },
    [applyLocation],
  );

  const handleSelectSuggestion = useCallback(
    async (item: LocationCardItem) => {
      if (!item.suggestion) return;
      Keyboard.dismiss();
      try {
        const details = await locationService.fetchPlaceDetailsOnce(item.suggestion.placeId);
        if (!details) return;

        applyLocation({
          id: Math.random().toString(36).slice(2, 11),
          type: 'Other',
          label: item.title,
          address: details.formattedAddress || item.address,
          lat: details.lat,
          lng: details.lng,
        });
      } catch {
        // ignore
      }
    },
    [applyLocation],
  );

  const handleDeleteRecent = useCallback(
    async (id: string) => {
      await locationService.removeRecentLocation(id);
      loadRecent();
    },
    [loadRecent],
  );

  const filteredRecent = useMemo(() => {
    if (!trimmedQuery) return recentLocations;
    const q = trimmedQuery.toLowerCase();
    return recentLocations.filter(
      (loc) => loc.address.toLowerCase().includes(q) || loc.title.toLowerCase().includes(q),
    );
  }, [recentLocations, trimmedQuery]);

  const renderLocationCard = (item: LocationCardItem, options?: { deletable?: boolean }) => {
    const onPress = item.suggestion
      ? () => handleSelectSuggestion(item)
      : item.source
        ? () => handleSelectRecent(item)
        : undefined;

    const rightElement = options?.deletable ? (
      <Pressable
        onPress={() => handleDeleteRecent(item.id)}
        accessibilityRole="button"
        accessibilityLabel={`Delete ${item.address}`}
        style={styles.deleteButton}
        hitSlop={8}
      >
        <TrashIcon width={u(17)} height={u(18)} />
      </Pressable>
    ) : (
      <ChevronRightBlack width={u(9)} height={u(15)} />
    );

    return (
      <LocationCard
        key={item.id}
        u={u}
        styles={styles}
        onPress={onPress}
        icon={<LocationPinOrangeSmall width={u(36.19)} height={u(36)} />}
        title={item.title}
        address={item.address}
        rightElement={rightElement}
      />
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <View style={[StyleSheet.absoluteFillObject, { backgroundColor: '#ffffff' }]}>
        <TopToMiddleBg
          width={screenWidth}
          height={u(SEARCH_EMPTY_LAYOUT.headerGradientHeight)}
          preserveAspectRatio="none"
          style={{ position: 'absolute', top: 0, left: 0 }}
        />
        <AuthCardBackground screenW={screenWidth} sx={sx} />
      </View>

      <View style={styles.content}>
          <View style={styles.headerContainer}>
            <Pressable
              onPress={() => navigation.goBack()}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              style={styles.backButton}
            >
              <BackArrowIcon width={u(8)} height={u(13)} />
            </Pressable>

            <Text style={styles.title}>Select Location</Text>

            <View style={{ zIndex: 10, elevation: 10 }}>
              <FyngoSearchBar
                u={u}
                value={searchQuery}
                pinTextToStart
                onChangeText={setSearchQuery}
                placeholder="search for area, street name..."
                marginBottom={0}
              />
            </View>
          </View>

          <ScrollView
            style={styles.scrollArea}
            contentContainerStyle={scrollContentStyle}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="always"
            keyboardDismissMode="on-drag"
            onScrollBeginDrag={Keyboard.dismiss}
            automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
          >
            <LocationCard
              u={u}
              styles={styles}
              onPress={handleUseCurrentLocation}
              loading={locating}
              icon={<LocationPinOrangeSmall width={u(36.19)} height={u(36)} />}
              title="Use Current Location"
              address={currentLocationText}
              rightElement={<ChevronRightBlack width={u(9)} height={u(15)} />}
            />

            <LocationCard
              u={u}
              styles={styles}
              onPress={handleSelectOnMap}
              icon={<MapIconOrange width={u(35.38)} height={u(36)} />}
              title="Select On Map"
              address="Choose location manually"
              rightElement={<ChevronRightBlack width={u(9)} height={u(15)} />}
            />

            {showSearchLoading ? (
              <>
                <Text style={styles.sectionTitle}>
                  Search <Text style={styles.sectionTitleBold}>Results</Text>
                </Text>
                <LocationCardSkeleton u={u} styles={styles} />
                <LocationCardSkeleton u={u} styles={styles} />
              </>
            ) : showSearchMatches ? (
              <>
                <Text style={styles.sectionTitle}>
                  Search <Text style={styles.sectionTitleBold}>Results</Text>
                </Text>
                {searchResults.map((item) => renderLocationCard(item))}
              </>
            ) : trimmedDebounced.length > 2 && !showSearchLoading && searchResults.length === 0 ? (
              <View style={{ paddingTop: u(32), paddingBottom: u(32) }}>
                <FyngoEmptyState
                  u={u}
                  query={searchQuery}
                  title={SELECT_LOCATION_EMPTY_COPY.searchEmptyTitle}
                />
              </View>
            ) : null}

            {loadingRecent && trimmedQuery.length === 0 ? (
              <>
                <Text style={styles.sectionTitle}>
                  Recent <Text style={styles.sectionTitleBold}>Locations</Text>
                </Text>
                <LocationCardSkeleton u={u} styles={styles} />
                <LocationCardSkeleton u={u} styles={styles} />
              </>
            ) : filteredRecent.length > 0 ? (
              <>
                <Text style={styles.sectionTitle}>
                  Recent <Text style={styles.sectionTitleBold}>Locations</Text>
                </Text>
                {filteredRecent.map((item) => renderLocationCard(item, { deletable: true }))}
              </>
            ) : !loadingRecent && trimmedQuery.length === 0 ? (
              <View style={{ paddingTop: u(24) }}>
                <FyngoEmptyState
                  u={u}
                  title={SELECT_LOCATION_EMPTY_COPY.title}
                  description={SELECT_LOCATION_EMPTY_COPY.description}
                />
              </View>
            ) : null}
          </ScrollView>
      </View>
    </View>
  );
}
