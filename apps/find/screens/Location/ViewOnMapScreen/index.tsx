import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    Platform,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import * as Location from 'expo-location';
import MapView, {
    Marker,
    PROVIDER_GOOGLE,
    type MapStyleElement,
    type Region,
} from 'react-native-maps';
import { ChevronLeft, Navigation } from 'lucide-react-native';

import {
    VIEW_ON_MAP_COPY,
    VIEW_ON_MAP_LAYOUT,
    VIEW_ON_MAP_LIGHT_STYLE,
    type ViewOnMapStore,
} from '../figma/viewOnMapScreenAssets';
import { SelectOnMapMarker } from '../figma/selectOnMapFigmaUi';
import { useFigmaScale } from '@/hooks/useFigmaScale';

type RouteParams = {
    initialStores?: ViewOnMapStore[];
    latitude?: number;
    longitude?: number;
};

const FALLBACK_REGION: Region = {
    latitude: 22.9802424,
    longitude: 76.0340977,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
};

const TRACKS_VIEW_CHANGE_WINDOW_MS = 500;

const ViewOnMapUserLocationMarker = React.memo(function ViewOnMapUserLocationMarker({
    coordinate,
    u,
}: {
    coordinate: { latitude: number; longitude: number };
    u: (n: number) => number;
}) {
    // ponytail: the previous design stacked a 336-pt opaque orange disc
    // plus an 89-pt orange glow on top of the user's location. That
    // covered nearby store pins and read as a bug. We use the same
    // brand-ornament marker (dot + transparent rings) the picker mode
    // of MapLocationScreen already uses — same component, consistent UX.
    const [tracks, setTracks] = useState(true);
    useEffect(() => {
        const t = setTimeout(() => setTracks(false), TRACKS_VIEW_CHANGE_WINDOW_MS);
        return () => clearTimeout(t);
    }, []);
    return (
        <Marker coordinate={coordinate} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={tracks}>
            <SelectOnMapMarker u={u} />
        </Marker>
    );
});

const ViewOnMapStorePin = React.memo(function ViewOnMapStorePin({ store }: { store: ViewOnMapStore }) {
    return (
        <Marker
            coordinate={{ latitude: store.latitude, longitude: store.longitude }}
            anchor={{ x: 0.5, y: 0.5 }}
            title={store.name}
            description={store.distance ? `${store.distance} away` : undefined}
        >
            <View style={styles.pin} />
        </Marker>
    );
});

function ViewOnMapScreen() {
    const navigation = useNavigation();
    const route = useRoute();
    const params = (route.params as RouteParams | undefined) ?? {};
    const { u } = useFigmaScale(VIEW_ON_MAP_LAYOUT.frameWidth);
    const mapRef = useRef<MapView>(null);

    const initialStores = (params.initialStores ?? []) as ViewOnMapStore[];
    const stores = useMemo(
        () => initialStores.filter(s => s.latitude != null && s.longitude != null),
        [initialStores]
    );

    const [center, setCenter] = useState<{ latitude: number; longitude: number } | null>(null);
    const [region, setRegion] = useState<Region>(FALLBACK_REGION);

    useEffect(() => {
        let mounted = true;
        (async () => {
            let c: { latitude: number; longitude: number } | null = null;
            if (params.latitude != null && params.longitude != null) {
                c = { latitude: params.latitude, longitude: params.longitude };
            } else if (stores[0]) {
                c = { latitude: stores[0].latitude, longitude: stores[0].longitude };
            } else {
                try {
                    const { status } = await Location.requestForegroundPermissionsAsync();
                    if (status === 'granted') {
                        const pos = await Location.getLastKnownPositionAsync({}) ??
                            await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
                        if (pos) c = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
                    }
                } catch {
                    /* ignore */
                }
            }
            if (!mounted || !c) return;
            setCenter(c);
            const nextRegion: Region = { ...c, latitudeDelta: 0.05, longitudeDelta: 0.05 };
            setRegion(nextRegion);
            mapRef.current?.animateToRegion(nextRegion, 400);
        })();
        return () => { mounted = false; };
        // ponytail: empty deps intentional — resolve initial center once on mount
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleRecenter = () => {
        if (!center) return;
        mapRef.current?.animateToRegion(
            { ...center, latitudeDelta: 0.015, longitudeDelta: 0.0121 },
            400
        );
    };

    return (
        <View style={styles.container}>
            <SafeAreaView style={styles.headerWrap} edges={['top']}>
                <View style={styles.header}>
                    <TouchableOpacity
                        style={styles.headerBtn}
                        onPress={() => navigation.goBack()}
                        accessibilityRole="button"
                        accessibilityLabel={VIEW_ON_MAP_COPY.backAria}
                    >
                        <ChevronLeft size={22} color="#101010" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle} numberOfLines={1}>
                        {VIEW_ON_MAP_COPY.title}
                    </Text>
                    <TouchableOpacity
                        style={styles.headerBtn}
                        onPress={handleRecenter}
                        accessibilityRole="button"
                        accessibilityLabel={VIEW_ON_MAP_COPY.recenterAria}
                    >
                        <Navigation size={16} color="#101010" />
                    </TouchableOpacity>
                </View>
            </SafeAreaView>

            <MapView
                ref={mapRef}
                style={styles.map}
                provider={PROVIDER_GOOGLE}
                initialRegion={region}
                showsUserLocation={true}
                showsMyLocationButton={false}
                rotateEnabled={false}
                customMapStyle={VIEW_ON_MAP_LIGHT_STYLE as unknown as MapStyleElement[]}
            >
                {center ? <ViewOnMapUserLocationMarker coordinate={center} u={u} /> : null}
                {stores.map(store => (
                    <ViewOnMapStorePin key={store.id} store={store} />
                ))}
            </MapView>

            {stores.length === 0 ? (
                <View style={styles.emptyOverlay} pointerEvents="none">
                    <Text style={styles.emptyText}>{VIEW_ON_MAP_COPY.noStores}</Text>
                </View>
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f1f5f9' },
    map: { ...StyleSheet.absoluteFillObject },
    headerWrap: {
        position: 'absolute',
        top: 0, left: 0, right: 0,
        zIndex: 50,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 10,
        backgroundColor: 'rgba(255,255,255,0.95)',
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: '#eeeeee',
    },
    headerBtn: {
        width: 40, height: 40, borderRadius: 12,
        backgroundColor: '#ffffff',
        alignItems: 'center', justifyContent: 'center',
        ...Platform.select({
            android: { elevation: 2 },
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.08,
                shadowRadius: 4,
            },
        }),
    },
    headerTitle: {
        flex: 1,
        marginHorizontal: 12,
        fontSize: 17,
        fontWeight: '700',
        color: '#101010',
    },
    pin: {
        width: 18, height: 18, borderRadius: 9,
        backgroundColor: '#166534',
        borderWidth: 3, borderColor: '#ffffff',
    },
    emptyOverlay: {
        position: 'absolute',
        bottom: 40, left: 24, right: 24,
        alignItems: 'center',
        paddingVertical: 12, paddingHorizontal: 16,
        backgroundColor: 'rgba(255,255,255,0.95)',
        borderRadius: 12,
    },
    emptyText: { color: '#666', fontSize: 13 },
});

export default ViewOnMapScreen;
