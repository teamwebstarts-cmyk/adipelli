import React, { useCallback, useEffect, useMemo, useRef } from "react";
import { ActivityIndicator, Platform, StyleSheet, View } from "react-native";
import MapView, { Marker, PROVIDER_DEFAULT, PROVIDER_GOOGLE, type Region } from "react-native-maps";
import { FIGMA_COLORS as C } from "./storeSetupFigmaTheme";

const DEFAULT_LAT = 39.8283;
const DEFAULT_LNG = -98.5795;
const DELTA = { latitudeDelta: 0.012, longitudeDelta: 0.012 };

export function parseMapCoordinate(value: string | undefined, fallback: number): number {
  const n = parseFloat(String(value ?? "").trim());
  return Number.isFinite(n) ? n : fallback;
}

type Props = {
  latitude: string;
  longitude: string;
  /** Fixed height (step 2 preview). Omit to fill parent (`flex: 1`). */
  height?: number;
  style?: object;
  /** Pan, zoom, tap map, drag marker */
  interactive?: boolean;
  showsUserLocation?: boolean;
  loading?: boolean;
  onCoordinateChange?: (latitude: number, longitude: number) => void;
};

export default function StoreSetupInteractiveMap({
  latitude,
  longitude,
  height,
  style,
  interactive = true,
  showsUserLocation = true,
  loading = false,
  onCoordinateChange,
}: Props) {
  const mapRef = useRef<MapView | null>(null);

  const lat = useMemo(() => parseMapCoordinate(latitude, DEFAULT_LAT), [latitude]);
  const lng = useMemo(() => parseMapCoordinate(longitude, DEFAULT_LNG), [longitude]);

  const region = useMemo<Region>(
    () => ({
      latitude: lat,
      longitude: lng,
      ...DELTA,
    }),
    [lat, lng],
  );

  const animateTo = useCallback((nextLat: number, nextLng: number) => {
    mapRef.current?.animateToRegion(
      {
        latitude: nextLat,
        longitude: nextLng,
        ...DELTA,
      },
      400,
    );
  }, []);

  useEffect(() => {
    animateTo(lat, lng);
  }, [lat, lng, animateTo]);

  const emitCoordinate = useCallback(
    (nextLat: number, nextLng: number) => {
      onCoordinateChange?.(nextLat, nextLng);
    },
    [onCoordinateChange],
  );

  const handleMapPress = useCallback(
    (e: { nativeEvent: { coordinate: { latitude: number; longitude: number } } }) => {
      if (!interactive || !onCoordinateChange) return;
      const { latitude: nextLat, longitude: nextLng } = e.nativeEvent.coordinate;
      emitCoordinate(nextLat, nextLng);
      animateTo(nextLat, nextLng);
    },
    [interactive, onCoordinateChange, emitCoordinate, animateTo],
  );

  const handleMarkerDragEnd = useCallback(
    (e: { nativeEvent: { coordinate: { latitude: number; longitude: number } } }) => {
      if (!interactive || !onCoordinateChange) return;
      const { latitude: nextLat, longitude: nextLng } = e.nativeEvent.coordinate;
      emitCoordinate(nextLat, nextLng);
      animateTo(nextLat, nextLng);
    },
    [interactive, onCoordinateChange, emitCoordinate, animateTo],
  );

  const hasValidSelection =
    latitude.trim() !== "" &&
    longitude.trim() !== "" &&
    Number.isFinite(parseFloat(latitude)) &&
    Number.isFinite(parseFloat(longitude));

  return (
    <View style={[styles.wrap, height != null ? { height } : styles.fill, style]}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFillObject}
        provider={Platform.OS === "android" ? PROVIDER_GOOGLE : PROVIDER_DEFAULT}
        initialRegion={region}
        onPress={interactive ? handleMapPress : undefined}
        onLongPress={interactive ? handleMapPress : undefined}
        onPoiClick={interactive ? handleMapPress : undefined}
        scrollEnabled={interactive}
        zoomEnabled={interactive}
        rotateEnabled={false}
        pitchEnabled={false}
        showsUserLocation={showsUserLocation && interactive}
        showsMyLocationButton={false}
        toolbarEnabled={false}
        moveOnMarkerPress={false}
      >
        {hasValidSelection ? (
          <Marker
            coordinate={{ latitude: lat, longitude: lng }}
            draggable={interactive && !!onCoordinateChange}
            onDragEnd={handleMarkerDragEnd}
            pinColor={C.headerGreen}
          />
        ) : null}
      </MapView>
      {loading ? (
        <View style={styles.loadingOverlay} pointerEvents="none">
          <ActivityIndicator size="large" color={C.headerGreen} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: "100%",
    overflow: "hidden",
    backgroundColor: "#e8e8e8",
  },
  fill: {
    flex: 1,
    minHeight: 120,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(255,255,255,0.55)",
    alignItems: "center",
    justifyContent: "center",
  },
});
