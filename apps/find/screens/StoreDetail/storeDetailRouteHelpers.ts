import { Alert } from 'react-native';
import * as Location from 'expo-location';

import { locationService } from '@/services';

export type RouteOriginSource = 'live' | 'saved' | 'none';

export type RouteTravelMode = 'driving' | 'walking';

export type RouteInstruction = {
  /** First-segment heading in compass points, e.g. "north-east". */
  heading: string;
  /** Optional street name reverse-resolved later (currently undefined). */
  road?: string;
  /** Polyline endpoint lat/lng for the first segment, used to draw an arrow. */
  endPoint: LatLng;
  /** Distance text for this leg (e.g. "0.3 mi"). */
  distance: string;
};

export type RouteQuote = {
  distance: string;
  duration: string;
  points: string;
  /** First-step instruction, synthesized from the polyline. */
  firstInstruction?: RouteInstruction;
  /** Raw step count to indicate whether we have multi-step data. */
  stepCount?: number;
};

export type LatLng = { latitude: number; longitude: number };

/** Origin considered fresh if it was resolved less than this many ms ago. */
export const ROUTE_ORIGIN_FRESH_MS = 60_000;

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

/** Convert degrees to a 16-point compass label. */
function bearingToCompass(bearing: number): string {
  const normalized = ((bearing % 360) + 360) % 360;
  const points = [
    'north', 'north-east', 'east', 'south-east',
    'south', 'south-west', 'west', 'north-west',
  ];
  const idx = Math.round(normalized / 45) % 8;
  return points[idx];
}

/** Initial bearing in degrees from p1 → p2. */
function bearingDegrees(p1: LatLng, p2: LatLng): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (r: number) => (r * 180) / Math.PI;
  const φ1 = toRad(p1.latitude);
  const φ2 = toRad(p2.latitude);
  const λ1 = toRad(p1.longitude);
  const λ2 = toRad(p2.longitude);
  const y = Math.sin(λ2 - λ1) * Math.cos(φ2);
  const x =
    Math.cos(φ1) * Math.sin(φ2) -
    Math.sin(φ1) * Math.cos(φ2) * Math.cos(λ2 - λ1);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

/** Haversine distance in meters. */
function haversineMeters(a: LatLng, b: LatLng): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const φ1 = toRad(a.latitude);
  const φ2 = toRad(b.latitude);
  const dφ = toRad(b.latitude - a.latitude);
  const dλ = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dφ / 2) ** 2 +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(dλ / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function formatMiles(meters: number): string {
  if (!Number.isFinite(meters) || meters <= 0) return '0 mi';
  const miles = meters / 1609.344;
  if (miles < 0.1) return `${Math.round(meters)} ft`;
  return `${miles.toFixed(miles < 1 ? 2 : 1)} mi`;
}

/**
 * Build a synthesized first instruction from the polyline.
 * Used when the backend doesn't return `steps[]`; with real steps this
 * should be replaced by the first Google step.
 */
export function synthesizeFirstInstruction(
  points: LatLng[],
  fallbackDistance: string,
): RouteInstruction | undefined {
  if (points.length < 2) return undefined;
  const start = points[0];
  // Use a vertex ~120m ahead so headings reflect the road, not a jitter at origin.
  let cursor = start;
  let walked = 0;
  const target = 120;
  for (let i = 1; i < points.length; i += 1) {
    const next = points[i];
    const seg = haversineMeters(cursor, next);
    if (walked + seg >= target) {
      const ratio = seg === 0 ? 0 : (target - walked) / seg;
      cursor = {
        latitude: cursor.latitude + (next.latitude - cursor.latitude) * ratio,
        longitude: cursor.longitude + (next.longitude - cursor.longitude) * ratio,
      };
      walked = target;
      break;
    }
    walked += seg;
    cursor = next;
    if (walked >= target) break;
  }
  const endPoint = cursor;
  const heading = bearingToCompass(bearingDegrees(start, endPoint));
  const totalMeters = haversineMeters(start, points[points.length - 1]);
  return {
    heading,
    endPoint,
    distance:
      totalMeters > 0 ? formatMiles(totalMeters) : fallbackDistance,
  };
}

export async function fetchRouteQuote(
  origin: LatLng,
  destination: LatLng,
  mode: RouteTravelMode,
): Promise<RouteQuote | null> {
  const originStr = `${origin.latitude},${origin.longitude}`;
  const destStr = `${destination.latitude},${destination.longitude}`;

  const data = await locationService.getDirections(originStr, destStr, mode);
  if (!data?.points) return null;

  const decoded = decodePolyline(data.points);
  return {
    distance: data.distance || 'N/A',
    duration: data.duration || 'N/A',
    points: data.points,
    firstInstruction: synthesizeFirstInstruction(decoded, data.distance || ''),
    stepCount: Math.max(0, decoded.length - 1),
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
        (await Location.getLastKnownPositionAsync({})) ??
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
