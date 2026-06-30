import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Dimensions,
    FlatList,
    Keyboard,
    Platform,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
    type NativeScrollEvent,
    type NativeSyntheticEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import * as Location from 'expo-location';
import MapView, {
    Circle,
    Marker,
    PROVIDER_GOOGLE,
    type MapStyleElement,
    type Region,
} from 'react-native-maps';
import BackArrowIcon from '@/assets/icons/auth/sign-in/icon-back-arrow.svg';
import { SEARCH_BAR_BORDER } from '@/components/search/searchBarAssets';

import {
    VIEW_ON_MAP_COPY,
    VIEW_ON_MAP_ICONS,
    VIEW_ON_MAP_LAYOUT,
    VIEW_ON_MAP_LIGHT_STYLE,
    type ViewOnMapStore,
} from '../figma/viewOnMapScreenAssets';

import { mapApiStoreToViewOnMapStore, mapInitialStores } from '../viewOnMapMappers';
import { HomeStoreCard } from '@/screens/Dashboard/figma/homeFigmaUi';
import { HOME_STORE_CARD_LAYOUT } from '@/screens/Dashboard/figma/homeStoreCardAssets';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { locationService, storeService } from '@/services';
import type { LocationSuggestion } from '@/services/location';
import { ensureLocationEnabledAndPermissions } from '@/utils/ensureLocationPermission';

type RouteParams = {
    initialStores?: unknown[];
    latitude?: number;
    longitude?: number;
    address?: string;
};

const FALLBACK_REGION: Region = {
    latitude: 22.9802424,
    longitude: 76.0340977,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
};

/** First segment before comma — avoids TextInput scrolling to the tail of long addresses. */
function locationPrimaryName(description: string): string {
    const trimmed = description.trim();
    if (!trimmed || trimmed === 'Select Location') return 'Current location';
    return trimmed.split(',')[0]?.trim() || trimmed;
}

if (__DEV__) {
    console.assert(
        locationPrimaryName('Bhopal, Madhya Pradesh, India') === 'Bhopal',
        '[ViewOnMap] locationPrimaryName',
    );
}

const TRACKS_VIEW_CHANGE_WINDOW_MS = 2500;

/** Shared left chrome so the search pin and dropdown row pins stay aligned. */
const LOCATION_SEARCH_PAD_X = 12;
const LOCATION_PIN_COL = 18;
const LOCATION_PIN_GAP = 10;

/**
 * User location dot — placed at the app's stored/selected location (center),
 * NOT live GPS. Works whether or not the user has granted location permission.
 *
 * Android fix: tracksViewChanges={false} is set immediately (never true) so
 * react-native-maps never takes a layout snapshot of the child Views. The
 * width/height of the container is pre-declared on the Marker itself via the
 * "image" prop workaround — we skip that and just keep tracksViewChanges off,
 * which causes the native renderer to use the already-laid-out bitmap. Each
 * concentric ring is placed with explicit top/left offsets (not Flexbox
 * centering) so they are correct before any layout pass.
 */
const UserLocationDot = React.memo(function UserLocationDot({
    coordinate,
    u,
}: {
    coordinate: { latitude: number; longitude: number };
    u: (n: number) => number;
}) {
    const dot = u(24); // Increased size from ~14 to 24 pixels

    return (
        <Marker
            coordinate={coordinate}
            anchor={{ x: 0.5, y: 0.5 }}
            tracksViewChanges={false}
            zIndex={5}
        >
            {/* collapsable=false prevents Android from flattening the view tree */}
            <View style={{ width: dot, height: dot }} collapsable={false}>
                {/* Centre dot with white border */}
                <View style={{
                    width: dot, height: dot, borderRadius: dot / 2,
                    backgroundColor: '#FE5200',
                    borderWidth: 2.5, borderColor: '#FFFFFF',
                }} />
            </View>
        </Marker>
    );
});

const ViewOnMapStorePin = React.memo(function ViewOnMapStorePin({
    store,
    u,
    selected,
    onPress,
}: {
    store: ViewOnMapStore;
    u: (n: number) => number;
    selected: boolean;
    onPress: () => void;
}) {
    const [tracks, setTracks] = useState(true);
    useEffect(() => {
        const t = setTimeout(() => setTracks(false), TRACKS_VIEW_CHANGE_WINDOW_MS);
        return () => clearTimeout(t);
    }, []);
    const isGas = store.variant === 'gas-station';
    const MarkerIcon = isGas ? VIEW_ON_MAP_ICONS.markerGas : VIEW_ON_MAP_ICONS.markerStore;
    const size = u(VIEW_ON_MAP_LAYOUT.storeMarkerSize);

    return (
        <Marker
            coordinate={{ latitude: store.latitude, longitude: store.longitude }}
            anchor={{ x: 0.5, y: 1 }}
            tracksViewChanges={tracks}
            zIndex={selected ? 10 : 3}
            onPress={(e) => {
                e.stopPropagation?.();
                onPress();
            }}
        >
            <View collapsable={false}>
                <MarkerIcon width={size} height={size} />
            </View>
        </Marker>
    );
});

const { width: SCREEN_WIDTH } = Dimensions.get('window');

function ViewOnMapScreen() {
    const navigation = useNavigation<any>();
    const route = useRoute();
    const params = (route.params as RouteParams | undefined) ?? {};
    const { u, sx } = useFigmaScale(VIEW_ON_MAP_LAYOUT.frameWidth);
    const mapRef = useRef<MapView>(null);
    const carouselRef = useRef<FlatList<ViewOnMapStore>>(null);
    const locationInputRef = useRef<TextInput>(null);

    const [stores, setStores] = useState<ViewOnMapStore[]>(() =>
        mapInitialStores(params.initialStores),
    );
    const [loading, setLoading] = useState(true);
    const [center, setCenter] = useState<{ latitude: number; longitude: number } | null>(null);
    const [region, setRegion] = useState<Region>(FALLBACK_REGION);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [locationCommitted, setLocationCommitted] = useState('Current location');
    const [locationDraft, setLocationDraft] = useState('');
    const [locationSuggestions, setLocationSuggestions] = useState<LocationSuggestion[]>([]);
    const [searchingLocation, setSearchingLocation] = useState(false);
    const [locationInputFocused, setLocationInputFocused] = useState(false);

    const debouncedLocationQuery = useDebouncedValue(locationInputFocused ? locationDraft : '');
    const trimmedLocationDraft = locationDraft.trim();
    const trimmedDebouncedLocation = debouncedLocationQuery.trim();

    const figmaCardWidth = u(HOME_STORE_CARD_LAYOUT.width);
    const carouselPeek = u(VIEW_ON_MAP_LAYOUT.carouselPeek);
    const carouselCardWidth = SCREEN_WIDTH - carouselPeek * 2;
    const carouselSx = sx * (carouselCardWidth / figmaCardWidth);
    const cardGap = u(12);
    const carouselItemWidth = carouselCardWidth + cardGap;

    const initialAddressLabel = useMemo(() => {
        const raw = params.address?.trim();
        if (raw && raw !== 'Select Location') return raw;
        return 'Current location';
    }, [params.address]);

    useEffect(() => {
        setLocationCommitted(locationPrimaryName(initialAddressLabel));
    }, [initialAddressLabel]);

    useEffect(() => {
        const closeSearchChrome = () => {
            setLocationInputFocused(false);
            setLocationDraft('');
            setLocationSuggestions([]);
            locationInputRef.current?.blur();
        };
        const subs = [
            Keyboard.addListener('keyboardDidHide', closeSearchChrome),
            Keyboard.addListener('keyboardWillHide', closeSearchChrome),
        ];
        return () => subs.forEach((sub) => sub.remove());
    }, []);

    const resolveCenter = useCallback(async (): Promise<{ latitude: number; longitude: number } | null> => {
        if (params.latitude != null && params.longitude != null) {
            return { latitude: params.latitude, longitude: params.longitude };
        }
        const saved = locationService.getCurrentLocation();
        if (saved && Number.isFinite(saved.lat) && Number.isFinite(saved.lng)) {
            return { latitude: saved.lat, longitude: saved.lng };
        }
        const seeded = mapInitialStores(params.initialStores);
        if (seeded[0]) {
            return { latitude: seeded[0].latitude, longitude: seeded[0].longitude };
        }
        try {
            const granted = await ensureLocationEnabledAndPermissions({ showAlerts: false });
            if (!granted) return null;
            const pos =
                (await Location.getLastKnownPositionAsync({})) ??
                (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
            if (!pos) return null;
            return { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
        } catch {
            return null;
        }
    }, [params.initialStores, params.latitude, params.longitude]);

    const focusOnUser = useCallback((origin: { latitude: number; longitude: number }) => {
        mapRef.current?.animateToRegion(
            { ...origin, latitudeDelta: 0.035, longitudeDelta: 0.035 },
            400,
        );
    }, []);

    const fetchStoresAtCenter = useCallback(
        async (origin: { latitude: number; longitude: number }, seeded: ViewOnMapStore[]) => {
            try {
                const results = await storeService.getNearestStores({
                    lat: origin.latitude,
                    lng: origin.longitude,
                    radius: VIEW_ON_MAP_LAYOUT.searchRadiusMeters,
                    limit: 50,
                });
                const fetched = results
                    .map((row) => mapApiStoreToViewOnMapStore(row as unknown as Record<string, unknown>))
                    .filter((s): s is ViewOnMapStore => s != null);
                if (fetched.length > 0) {
                    setStores(fetched);
                    setSelectedId(fetched[0]?.id ?? null);
                    focusOnUser(origin);
                    return fetched;
                }
                if (seeded.length > 0) {
                    setStores(seeded);
                    return seeded;
                }
                setStores([]);
                setSelectedId(null);
                return [] as ViewOnMapStore[];
            } catch {
                if (seeded.length > 0) {
                    setStores(seeded);
                    return seeded;
                }
                setStores([]);
                setSelectedId(null);
                return [] as ViewOnMapStore[];
            }
        },
        [focusOnUser],
    );

    const applyMapCenter = useCallback(
        async (lat: number, lng: number, label: string) => {
            const next = { latitude: lat, longitude: lng };
            setCenter(next);
            setRegion({ ...next, latitudeDelta: 0.05, longitudeDelta: 0.05 });
            setLocationCommitted(locationPrimaryName(label));
            setLocationDraft('');
            setLocationInputFocused(false);
            Keyboard.dismiss();
            focusOnUser(next);
            setLoading(true);
            const seeded = mapInitialStores(params.initialStores);
            const fetched = await fetchStoresAtCenter(next, seeded);
            setLoading(false);
            if (fetched.length > 0) {
                requestAnimationFrame(() => {
                    carouselRef.current?.scrollToOffset({ offset: 0, animated: false });
                });
            }
            locationService.setCurrentLocation({
                id: Math.random().toString(36).slice(2, 11),
                type: 'Other',
                label: label.split(',')[0]?.trim() || 'Selected area',
                address: label,
                lat,
                lng,
            });
        },
        [fetchStoresAtCenter, focusOnUser, params.initialStores],
    );

    const scrollCarouselToIndex = useCallback(
        (index: number) => {
            if (index < 0) return;
            requestAnimationFrame(() => {
                carouselRef.current?.scrollToOffset({
                    offset: index * carouselItemWidth,
                    animated: true,
                });
            });
        },
        [carouselItemWidth],
    );

    const selectStore = useCallback(
        (store: ViewOnMapStore, index: number) => {
            setSelectedId(store.id);
            mapRef.current?.animateToRegion(
                {
                    latitude: store.latitude,
                    longitude: store.longitude,
                    latitudeDelta: 0.012,
                    longitudeDelta: 0.012,
                },
                350,
            );
            scrollCarouselToIndex(index);
        },
        [scrollCarouselToIndex],
    );

    const handleCarouselScrollEnd = useCallback(
        (event: NativeSyntheticEvent<NativeScrollEvent>) => {
            const x = event.nativeEvent.contentOffset.x;
            const index = Math.max(0, Math.round(x / carouselItemWidth));
            const store = stores[index];
            if (!store || store.id === selectedId) return;
            setSelectedId(store.id);
            mapRef.current?.animateToRegion(
                {
                    latitude: store.latitude,
                    longitude: store.longitude,
                    latitudeDelta: 0.012,
                    longitudeDelta: 0.012,
                },
                300,
            );
        },
        [carouselItemWidth, stores, selectedId],
    );

    useEffect(() => {
        const query = trimmedDebouncedLocation;
        if (query.length <= 2) {
            setLocationSuggestions([]);
            setSearchingLocation(false);
            return;
        }

        let cancelled = false;
        setSearchingLocation(true);

        (async () => {
            try {
                const results = await locationService.searchOnce(query);
                if (cancelled) return;
                setLocationSuggestions(
                    (results || []).slice(0, VIEW_ON_MAP_LAYOUT.locationSuggestionsMax),
                );
            } catch {
                if (!cancelled) setLocationSuggestions([]);
            } finally {
                if (!cancelled) setSearchingLocation(false);
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [trimmedDebouncedLocation]);

    const handleSelectLocationSuggestion = useCallback(
        async (item: LocationSuggestion) => {
            try {
                const details = await locationService.fetchPlaceDetailsOnce(item.placeId);
                if (!details) return;
                const label = details.formattedAddress || item.description;
                await applyMapCenter(details.lat, details.lng, label);
            } catch {
                /* ponytail: keep current map center on place-details failure */
            }
        },
        [applyMapCenter],
    );

    const locationDropdownVisible =
        locationInputFocused &&
        trimmedLocationDraft.length > 2 &&
        (searchingLocation || locationSuggestions.length > 0);

    useEffect(() => {
        let mounted = true;
        (async () => {
            const c = await resolveCenter();
            if (!mounted) return;
            if (c) {
                setCenter(c);
                const nextRegion: Region = { ...c, latitudeDelta: 0.05, longitudeDelta: 0.05 };
                setRegion(nextRegion);
                mapRef.current?.animateToRegion(nextRegion, 400);
            }

            const seeded = mapInitialStores(params.initialStores);
            if (seeded.length > 0) {
                setStores(seeded);
                if (c) focusOnUser(c);
            }

            if (!c) {
                setLoading(false);
                return;
            }

            try {
                const fetched = await fetchStoresAtCenter(c, seeded);
                if (!mounted) return;
                if (fetched.length > 0) {
                    scrollCarouselToIndex(0);
                } else if (seeded.length === 0) {
                    setStores([]);
                }
            } finally {
                if (mounted) setLoading(false);
            }
        })();
        return () => {
            mounted = false;
        };
    }, [params.initialStores, params.latitude, params.longitude, resolveCenter, focusOnUser, fetchStoresAtCenter, scrollCarouselToIndex]);

    const handleRecenter = () => {
        if (!center) return;
        mapRef.current?.animateToRegion(
            { ...center, latitudeDelta: 0.035, longitudeDelta: 0.035 },
            400,
        );
    };

    const chromeInset = u(VIEW_ON_MAP_LAYOUT.chromeInset);
    const backBtnSize = u(VIEW_ON_MAP_LAYOUT.backBtnSize);
    const actionBtnSize = u(VIEW_ON_MAP_LAYOUT.actionBtnSize);
    const searchBarHeight = u(VIEW_ON_MAP_LAYOUT.searchBarHeight);

    const LocationPin = VIEW_ON_MAP_ICONS.locationPin;
    const LocateIcon = VIEW_ON_MAP_ICONS.locate;
    const FilterIcon = VIEW_ON_MAP_ICONS.filter;

    return (
        <View style={styles.container}>
            <MapView
                ref={mapRef}
                style={styles.map}
                provider={PROVIDER_GOOGLE}
                initialRegion={region}
                showsUserLocation={false}
                showsMyLocationButton={false}
                rotateEnabled={false}
                customMapStyle={VIEW_ON_MAP_LIGHT_STYLE as unknown as MapStyleElement[]}
                mapPadding={{ top: 0, right: 0, bottom: u(150), left: 0 }}
            >
                {center ? (
                    <>
                        <Circle
                            center={center}
                            radius={VIEW_ON_MAP_LAYOUT.visualRadiusMeters}
                            fillColor="rgba(254, 82, 0, 0.08)"
                            strokeColor="rgba(254, 82, 0, 0.45)"
                            strokeWidth={2}
                            zIndex={1}
                        />
                        <UserLocationDot coordinate={center} u={u} />
                    </>
                ) : null}
                {stores.map((store, index) => (
                    <ViewOnMapStorePin
                        key={store.id}
                        store={store}
                        u={u}
                        selected={selectedId === store.id}
                        onPress={() => selectStore(store, index)}
                    />
                ))}
            </MapView>

            <SafeAreaView style={styles.topBarWrap} edges={['top']} pointerEvents="box-none">
                <View style={[styles.topBar, { paddingTop: chromeInset, paddingBottom: chromeInset }]}>
                    <View style={[styles.topChromeRail, { height: searchBarHeight }]}>
                        <TouchableOpacity
                            style={[
                                styles.backBtn,
                                {
                                    width: backBtnSize,
                                    height: backBtnSize,
                                    borderRadius: u(VIEW_ON_MAP_LAYOUT.backBtnRadius),
                                },
                            ]}
                            onPress={() => navigation.goBack()}
                            accessibilityRole="button"
                            accessibilityLabel={VIEW_ON_MAP_COPY.backAria}
                        >
                            <BackArrowIcon width={u(8)} height={u(13)} />
                        </TouchableOpacity>
                    </View>
                    <View style={styles.searchColumn}>
                        <View
                            style={[
                                styles.searchCard,
                                {
                                    borderRadius: locationDropdownVisible
                                        ? u(12)
                                        : searchBarHeight / 2,
                                },
                            ]}
                        >
                            <View style={[styles.searchRow, { height: searchBarHeight }]}>
                                <View style={styles.pinCol}>
                                    <LocationPin width={u(18)} height={u(18)} />
                                </View>
                                <TextInput
                                    ref={locationInputRef}
                                    style={styles.searchInput}
                                    value={locationInputFocused ? locationDraft : locationCommitted}
                                    onChangeText={(text) => {
                                        setLocationDraft(text);
                                        setLocationInputFocused(true);
                                    }}
                                    onFocus={() => {
                                        setLocationInputFocused(true);
                                        setLocationDraft((prev) => {
                                            if (prev.trim()) return prev;
                                            return locationCommitted === 'Current location'
                                                ? ''
                                                : locationCommitted;
                                        });
                                    }}
                                    onBlur={() => {
                                        setLocationInputFocused(false);
                                        setLocationDraft('');
                                    }}
                                    placeholder={VIEW_ON_MAP_COPY.locationPlaceholder}
                                    placeholderTextColor="#9ca3af"
                                    returnKeyType="search"
                                    autoCorrect={false}
                                    textAlign="left"
                                    scrollEnabled={locationInputFocused}
                                    accessibilityLabel="Search location"
                                />
                                {searchingLocation ? (
                                    <ActivityIndicator size="small" color="#FE5200" style={styles.searchSpinner} />
                                ) : null}
                            </View>
                            {locationDropdownVisible ? (
                                <View style={styles.dropdownSection}>
                                    {searchingLocation && locationSuggestions.length === 0 ? (
                                        <Text style={styles.locationDropdownHint}>
                                            {VIEW_ON_MAP_COPY.locationSearching}
                                        </Text>
                                    ) : null}
                                    {locationSuggestions.map((item) => (
                                        <Pressable
                                            key={item.placeId}
                                            style={({ pressed }) => [
                                                styles.locationDropdownRow,
                                                pressed && styles.locationDropdownRowPressed,
                                            ]}
                                            onPressIn={() => {
                                                void handleSelectLocationSuggestion(item);
                                            }}
                                        >
                                            <View style={styles.pinCol}>
                                                <LocationPin width={u(18)} height={u(18)} />
                                            </View>
                                            <Text
                                                style={styles.locationDropdownText}
                                                numberOfLines={1}
                                                ellipsizeMode="tail"
                                            >
                                                {item.description}
                                            </Text>
                                        </Pressable>
                                    ))}
                                </View>
                            ) : null}
                        </View>
                    </View>
                    <View style={[styles.topChromeRail, { height: searchBarHeight }]}>
                        <TouchableOpacity
                            onPress={handleRecenter}
                            accessibilityRole="button"
                            accessibilityLabel={VIEW_ON_MAP_COPY.recenterAria}
                            hitSlop={4}
                        >
                            <LocateIcon width={actionBtnSize} height={actionBtnSize} />
                        </TouchableOpacity>
                        <TouchableOpacity
                            accessibilityRole="button"
                            accessibilityLabel="Map filters"
                            hitSlop={4}
                        >
                            <FilterIcon width={actionBtnSize} height={actionBtnSize} />
                        </TouchableOpacity>
                    </View>
                </View>
            </SafeAreaView>

            {loading ? (
                <View style={styles.loadingOverlay} pointerEvents="none">
                    <ActivityIndicator color="#FE5200" />
                </View>
            ) : null}

            {stores.length === 0 && !loading ? (
                <View style={styles.emptyOverlay} pointerEvents="none">
                    <Text style={styles.emptyText}>{VIEW_ON_MAP_COPY.noStores}</Text>
                </View>
            ) : null}

            {stores.length > 0 ? (
                <SafeAreaView style={styles.carouselWrap} edges={['bottom']} pointerEvents="box-none">
                    <FlatList
                        ref={carouselRef}
                        data={stores}
                        horizontal
                        keyExtractor={(item) => item.id}
                        showsHorizontalScrollIndicator={false}
                        decelerationRate="fast"
                        snapToInterval={carouselItemWidth}
                        snapToAlignment="start"
                        disableIntervalMomentum
                        onMomentumScrollEnd={handleCarouselScrollEnd}
                        onScrollEndDrag={handleCarouselScrollEnd}
                        getItemLayout={(_, index) => ({
                            length: carouselItemWidth,
                            offset: index * carouselItemWidth,
                            index,
                        })}
                        contentContainerStyle={{
                            paddingHorizontal: carouselPeek,
                            paddingTop: chromeInset,
                            paddingBottom: chromeInset,
                        }}
                        renderItem={({ item, index }) => (
                            <View style={{ width: carouselItemWidth, alignItems: 'flex-start' }}>
                                <HomeStoreCard
                                    sx={carouselSx}
                                    marginBottom={0}
                                    {...item}
                                    onPress={() =>
                                        navigation.navigate('station-profile', { stationId: item.id })
                                    }
                                    onRatingPress={() =>
                                        navigation.navigate('ratings-reviews', {
                                            stationId: item.id,
                                            storeName: item.name,
                                            category: item.category,
                                        })
                                    }
                                />
                            </View>
                        )}
                    />
                </SafeAreaView>
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f1f5f9' },
    map: { ...StyleSheet.absoluteFillObject },
    topBarWrap: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 50,
    },
    topBar: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        paddingHorizontal: 12,
        gap: 8,
    },
    topChromeRail: {
        flexDirection: 'row',
        alignItems: 'center',
        flexShrink: 0,
        gap: 8,
    },
    backBtn: {
        backgroundColor: '#ffffff',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: SEARCH_BAR_BORDER,
        ...Platform.select({
            android: { elevation: 3 },
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 6,
            },
        }),
    },
    searchCard: {
        backgroundColor: '#ffffff',
        borderWidth: 1,
        borderColor: SEARCH_BAR_BORDER,
        overflow: 'hidden',
        ...Platform.select({
            android: { elevation: 3 },
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 6,
            },
        }),
    },
    searchRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingLeft: LOCATION_SEARCH_PAD_X,
        paddingRight: 10,
    },
    pinCol: {
        width: LOCATION_PIN_COL,
        marginRight: LOCATION_PIN_GAP,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
    },
    searchColumn: {
        flex: 1,
        zIndex: 60,
        minWidth: 0,
        alignSelf: 'flex-start',
    },
    searchInput: {
        flex: 1,
        minWidth: 0,
        fontSize: 15,
        color: '#484C52',
        fontWeight: '500',
        paddingVertical: 0,
        textAlign: 'left',
        ...Platform.select({ android: { includeFontPadding: false } }),
    },
    searchSpinner: {
        marginLeft: 6,
        flexShrink: 0,
    },
    dropdownSection: {
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: '#f0f0f0',
    },
    locationDropdownRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingLeft: LOCATION_SEARCH_PAD_X,
        paddingRight: 10,
        paddingVertical: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: '#f0f0f0',
    },
    locationDropdownRowPressed: {
        backgroundColor: '#fff7f2',
    },
    locationDropdownText: {
        flex: 1,
        minWidth: 0,
        fontSize: 14,
        lineHeight: 20,
        color: '#484C52',
    },
    locationDropdownHint: {
        paddingHorizontal: LOCATION_SEARCH_PAD_X,
        paddingVertical: 12,
        fontSize: 14,
        color: '#8a8a8a',
    },
    loadingOverlay: {
        ...StyleSheet.absoluteFillObject,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(255,255,255,0.25)',
    },
    emptyOverlay: {
        position: 'absolute',
        bottom: 40,
        left: 24,
        right: 24,
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 16,
        backgroundColor: 'rgba(255,255,255,0.95)',
        borderRadius: 12,
    },
    emptyText: { color: '#666', fontSize: 13 },
    carouselWrap: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 40,
    },
});

export default ViewOnMapScreen;
