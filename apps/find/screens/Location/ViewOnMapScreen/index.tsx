import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Dimensions,
    FlatList,
    Platform,
    StyleSheet,
    Text,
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
import { locationService, storeService } from '@/services';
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

const TRACKS_VIEW_CHANGE_WINDOW_MS = 2500;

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

    const [stores, setStores] = useState<ViewOnMapStore[]>(() =>
        mapInitialStores(params.initialStores),
    );
    const [loading, setLoading] = useState(true);
    const [center, setCenter] = useState<{ latitude: number; longitude: number } | null>(null);
    const [region, setRegion] = useState<Region>(FALLBACK_REGION);
    const [selectedId, setSelectedId] = useState<string | null>(null);

    const cardWidth = u(HOME_STORE_CARD_LAYOUT.width);
    const cardGap = u(12);
    const carouselItemWidth = cardWidth + cardGap;

    const addressLabel = useMemo(() => {
        const raw = params.address?.trim();
        if (raw && raw !== 'Select Location') return raw;
        return 'Current location';
    }, [params.address]);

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

    const carouselSidePad = Math.max(0, (SCREEN_WIDTH - cardWidth) / 2);

    const scrollCarouselToIndex = useCallback(
        (index: number) => {
            if (index < 0) return;
            requestAnimationFrame(() => {
                try {
                    carouselRef.current?.scrollToIndex({ index, animated: true, viewPosition: 0.5 });
                } catch {
                    carouselRef.current?.scrollToOffset({
                        offset: index * carouselItemWidth,
                        animated: true,
                    });
                }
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
                const results = await storeService.getNearestStores({
                    lat: c.latitude,
                    lng: c.longitude,
                    radius: VIEW_ON_MAP_LAYOUT.searchRadiusMeters,
                    limit: 50,
                });
                if (!mounted) return;
                const fetched = results
                    .map((row) => mapApiStoreToViewOnMapStore(row as unknown as Record<string, unknown>))
                    .filter((s): s is ViewOnMapStore => s != null);
                if (fetched.length > 0) {
                    setStores(fetched);
                    setSelectedId(fetched[0]?.id ?? null);
                    focusOnUser(c);
                    scrollCarouselToIndex(0);
                } else if (seeded.length === 0) {
                    setStores([]);
                }
            } catch {
                /* ponytail: keep seeded stores on API failure */
            } finally {
                if (mounted) setLoading(false);
            }
        })();
        return () => {
            mounted = false;
        };
    }, [params.initialStores, params.latitude, params.longitude, resolveCenter, focusOnUser, scrollCarouselToIndex]);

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
                    <View style={[styles.searchPill, { height: searchBarHeight, borderRadius: searchBarHeight / 2 }]}>
                        <LocationPin width={u(18)} height={u(18)} />
                        <Text style={styles.searchText} numberOfLines={1}>
                            {addressLabel}
                        </Text>
                    </View>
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
                            paddingHorizontal: carouselSidePad,
                            paddingTop: chromeInset,
                            paddingBottom: chromeInset,
                        }}
                        renderItem={({ item, index }) => (
                            <View style={{ width: carouselItemWidth, alignItems: 'flex-start' }}>
                                <HomeStoreCard
                                    sx={sx}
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
        alignItems: 'center',
        paddingHorizontal: 12,
        gap: 8,
    },
    backBtn: {
        backgroundColor: '#ffffff',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: '#ffe6d5',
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
    searchPill: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#ffffff',
        paddingHorizontal: 14,
        gap: 8,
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
    searchText: {
        flex: 1,
        fontSize: 15,
        color: '#484C52',
        fontWeight: '500',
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
