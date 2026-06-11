import { Alert } from 'react-native';
import * as Location from 'expo-location';

import { locationService } from '@/services';

export type RouteOriginSource = 'live' | 'saved' | 'none';

export type RouteQuote = {
  distance: string;
  duration: string;
  points: string;
};

export type LatLng = { latitude: number; longitude: number };

/** Decode Google encoded polyline into map coordinates. */
export function decodePolyline(encoded: string): LatLng[] {
  if (!encoded) return [];
  const poly: LatLng[] = [];
  let index = 0;
  const len = encoded.length;
  let lat = 0;
  let lng = 0;

  while (index < len) {
    let shift = 0;
    let result = 0;
    let b: number;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlat = (result & 1) !== 0 ? ~(result >> 1) : result >> 1;
    lat += dlat;

    shift = 0;
    result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlng = (result & 1) !== 0 ? ~(result >> 1) : result >> 1;
    lng += dlng;

    poly.push({ latitude: lat / 1e5, longitude: lng / 1e5 });
  }

  return poly;
}

export async function fetchRouteQuote(
  origin: LatLng,
  destination: LatLng,
  mode: 'driving' | 'walking',
): Promise<RouteQuote | null> {
  const originStr = `${origin.latitude},${origin.longitude}`;
  const destStr = `${destination.latitude},${destination.longitude}`;

  const data = await locationService.getDirections(originStr, destStr, mode);
  if (!data?.points) return null;

  return {
    distance: data.distance || 'N/A',
    duration: data.duration || 'N/A',
    points: data.points,
  };
}

export async function fetchRouteQuotes(
  origin: LatLng,
  destination: LatLng,
): Promise<{ driving: RouteQuote | null; walking: RouteQuote | null }> {
  const [driving, walking] = await Promise.all([
    fetchRouteQuote(origin, destination, 'driving'),
    fetchRouteQuote(origin, destination, 'walking'),
  ]);
  return { driving, walking };
}

/** Prefer live GPS, then saved app location. */
export async function resolveRouteOrigin(): Promise<{
  origin: LatLng | null;
  source: RouteOriginSource;
}> {
  try {
    const { status } = await Location.getForegroundPermissionsAsync();
    if (status === 'granted') {
      const position =
        (await Location.getLastKnownPositionAsync({ maxAge: 120_000 })) ??
        (await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        }));
      if (position) {
        return {
          origin: {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          },
          source: 'live',
        };
      }
    }
  } catch {
    /* ignore GPS errors */
  }

  const stored = locationService.getCurrentLocation();
  if (stored?.lat != null && stored?.lng != null) {
    return {
      origin: { latitude: stored.lat, longitude: stored.lng },
      source: 'saved',
    };
  }

  return { origin: null, source: 'none' };
}

export async function requestLiveLocationPermission(): Promise<LatLng | null> {
  try {
    const { status: existing } = await Location.getForegroundPermissionsAsync();
    let status = existing;
    if (existing !== 'granted') {
      const requested = await Location.requestForegroundPermissionsAsync();
      status = requested.status;
    }
    if (status !== 'granted') return null;

    const position =
      (await Location.getLastKnownPositionAsync({})) ??
      (await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      }));
    if (!position) return null;

    return {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
    };
  } catch {
    return null;
  }
}

export function promptShareLiveLocation(): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(
      'Share your location',
      'Allow location access so we can calculate accurate driving and walking times to this store.',
      [
        { text: 'Not now', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Share Location', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

/** Live GPS → saved location → prompt for live location. */
export async function resolveRouteOriginWithPrompt(): Promise<{
  origin: LatLng | null;
  source: RouteOriginSource;
}> {
  const first = await resolveRouteOrigin();
  if (first.origin) return first;

  const shouldRequest = await promptShareLiveLocation();
  if (!shouldRequest) return { origin: null, source: 'none' };

  const live = await requestLiveLocationPermission();
  if (live) {
    return { origin: live, source: 'live' };
  }

  return { origin: null, source: 'none' };
}
