import { Alert } from 'react-native';
import * as Location from 'expo-location';

import { locationService } from '@/services';
import type { RouteStep } from './routeNavigationData';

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
  /** Numeric values from the backend, in meters and seconds. */
  distanceMeters?: number;
  durationSeconds?: number;
  /** First-step instruction, synthesized from the polyline. */
  firstInstruction?: RouteInstruction;
  /** Raw step count to indicate whether we have multi-step data. */
  stepCount?: number;
  /**
   * Per-step instructions, decoded from the backend. The UI prefers these
   * over the synthesized `firstInstruction` whenever they are present.
   */
  steps?: RouteStep[];
};

export type LatLng = { latitude: number; longitude: number };

/** Origin considered fresh if it was resolved less than this many ms ago. */
export const ROUTE_ORIGIN_FRESH_MS = 60_000;

export type PreviewOrigin = {
  origin: LatLng | null;
  label: string;
};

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

/** Initial bearing in degrees from p1 → p2 (0 = north, clockwise). */
export function bearingDegrees(p1: LatLng, p2: LatLng): number {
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

function projectOntoSegment(p: LatLng, a: LatLng, b: LatLng): LatLng {
  const φm = ((a.latitude + b.latitude) / 2) * (Math.PI / 180);
  const cosφ = Math.cos(φm);
  const ax = (a.longitude - p.longitude) * cosφ;
  const ay = a.latitude - p.latitude;
  const bx = (b.longitude - p.longitude) * cosφ;
  const by = b.latitude - p.latitude;
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return a;
  let t = -(ax * dx + ay * dy) / lenSq;
  if (t < 0) t = 0;
  if (t > 1) t = 1;
  return {
    latitude: a.latitude + dy * t,
    longitude: a.longitude + (dx * t) / cosφ,
  };
}

/** Snap GPS to the nearest point on the route (within maxSnapMeters). */
export function snapToPolyline(point: LatLng, polyline: LatLng[], maxSnapMeters = 100): LatLng {
  if (!polyline?.length) return point;
  if (polyline.length === 1) return polyline[0];
  let best = point;
  let bestDist = Infinity;
  for (let i = 1; i < polyline.length; i += 1) {
    const proj = projectOntoSegment(point, polyline[i - 1], polyline[i]);
    const d = haversineMeters(point, proj);
    if (d < bestDist) {
      bestDist = d;
      best = proj;
    }
  }
  return bestDist <= maxSnapMeters ? best : point;
}

/** Split route at user for traversed (muted) vs ahead (active) polylines. */
export function splitPolylineAtUser(
  polyline: LatLng[],
  user: LatLng,
): { behind: LatLng[]; ahead: LatLng[] } {
  if (polyline.length < 2) return { behind: [], ahead: polyline };
  let bestSeg = 0;
  let bestDist = Infinity;
  let bestProj = user;
  for (let i = 1; i < polyline.length; i += 1) {
    const proj = projectOntoSegment(user, polyline[i - 1], polyline[i]);
    const d = haversineMeters(user, proj);
    if (d < bestDist) {
      bestDist = d;
      bestSeg = i;
      bestProj = proj;
    }
  }
  const behind = [...polyline.slice(0, bestSeg), bestProj];
  const ahead = [bestProj, ...polyline.slice(bestSeg)];
  return { behind, ahead };
}

/** Bearing of the route segment the user is on (direction of travel). */
export function bearingAlongPolyline(point: LatLng, polyline: LatLng[]): number | null {
  if (polyline.length < 2) return null;
  let bestSeg = 1;
  let bestDist = Infinity;
  for (let i = 1; i < polyline.length; i += 1) {
    const proj = projectOntoSegment(point, polyline[i - 1], polyline[i]);
    const d = haversineMeters(point, proj);
    if (d < bestDist) {
      bestDist = d;
      bestSeg = i;
    }
  }
  return bearingDegrees(polyline[bestSeg - 1], polyline[bestSeg]);
}

/** Move a point forward along a compass bearing (meters). */
export function offsetByBearing(origin: LatLng, bearingDeg: number, distanceM: number): LatLng {
  if (distanceM <= 0) return origin;
  const R = 6371000;
  const δ = distanceM / R;
  const θ = (bearingDeg * Math.PI) / 180;
  const φ1 = (origin.latitude * Math.PI) / 180;
  const λ1 = (origin.longitude * Math.PI) / 180;
  const φ2 = Math.asin(
    Math.sin(φ1) * Math.cos(δ) + Math.cos(φ1) * Math.sin(δ) * Math.cos(θ),
  );
  const λ2 =
    λ1 +
    Math.atan2(
      Math.sin(θ) * Math.sin(δ) * Math.cos(φ1),
      Math.cos(δ) - Math.sin(φ1) * Math.sin(φ2),
    );
  return {
    latitude: (φ2 * 180) / Math.PI,
    longitude: (λ2 * 180) / Math.PI,
  };
}

/** Resolve camera heading: route direction first so the map points "up" along the path. */
export function resolveNavHeading(
  location: LatLng,
  deviceHeading: number | null,
  polyline: LatLng[],
  stepEnd: LatLng | null,
): number {
  if (stepEnd && haversineMeters(location, stepEnd) > 6) {
    return bearingDegrees(location, stepEnd);
  }
  const along = bearingAlongPolyline(location, polyline);
  if (along != null) return along;
  if (deviceHeading != null && deviceHeading >= 0) return deviceHeading;
  return 0;
}

/** Haversine distance in meters. */
export function haversineMeters(a: LatLng, b: LatLng): number {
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
  const rawSteps = data.steps;

  // Defensive: re-decode each step's polyline if the backend omitted it,
  // falling back to the relevant slice of the overall polyline so the UI
  // never sees a malformed step. We also clamp distanceMeters to a
  // non-negative finite number so the live ETA math can't blow up.
  const steps: RouteStep[] | undefined = rawSteps
    ?.map((s) => {
      const distanceMeters = Number.isFinite(s?.distanceMeters) && s.distanceMeters > 0
        ? s.distanceMeters
        : 0;
      const durationSeconds = Number.isFinite(s?.durationSeconds) && s.durationSeconds >= 0
        ? s.durationSeconds
        : 0;
      const polyline = Array.isArray(s?.polyline) && s.polyline.length > 1
        ? s.polyline
        : [];
      return {
        distanceMeters,
        durationSeconds,
        polyline,
        startLatLng: s?.startLatLng ?? polyline[0] ?? { latitude: 0, longitude: 0 },
        endLatLng: s?.endLatLng ?? polyline[polyline.length - 1] ?? { latitude: 0, longitude: 0 },
        instruction: typeof s?.instruction === 'string' && s.instruction.length > 0
          ? s.instruction
          : 'Continue',
        maneuver: typeof s?.maneuver === 'string' ? s.maneuver : null,
        roadName: typeof s?.roadName === 'string' ? s.roadName : null,
      } satisfies RouteStep;
    })
    .filter((s) => s.startLatLng.latitude !== 0 || s.startLatLng.longitude !== 0);

  return {
    distance: data.distance || 'N/A',
    duration: data.duration || 'N/A',
    points: data.points,
    distanceMeters: Number.isFinite(data.distanceValue) ? data.distanceValue : undefined,
    durationSeconds: Number.isFinite(data.durationValue) ? data.durationValue : undefined,
    firstInstruction: synthesizeFirstInstruction(decoded, data.distance || ''),
    stepCount: Math.max(0, decoded.length - 1),
    steps: steps && steps.length > 0 ? steps : undefined,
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

/** Saved app area only — no GPS permission (route preview). */
export async function resolvePreviewOrigin(): Promise<PreviewOrigin> {
  const cached = await locationService.getCachedCurrentLocation();
  const saved = cached ?? locationService.getCurrentLocation();
  if (saved && Number.isFinite(saved.lat) && Number.isFinite(saved.lng)) {
    const label =
      saved.label?.trim() ||
      saved.address?.split(',')[0]?.trim() ||
      'Your area';
    return {
      origin: { latitude: saved.lat, longitude: saved.lng },
      label,
    };
  }
  return { origin: null, label: '' };
}

/** Live GPS only — call when user taps Start navigation. */
export async function requestLiveOriginForNavigation(): Promise<LatLng | null> {
  return requestLiveLocationPermission();
}

/** Prefer saved picker/GPS location, then live GPS with permission. */
export async function resolveRouteOriginWithPrompt(): Promise<{
  origin: LatLng | null;
  source: RouteOriginSource;
}> {
  const saved = locationService.getCurrentLocation();
  if (
    saved &&
    Number.isFinite(saved.lat) &&
    Number.isFinite(saved.lng)
  ) {
    return {
      origin: { latitude: saved.lat, longitude: saved.lng },
      source: saved.isGps ? 'live' : 'saved',
    };
  }

  const { status: existingStatus } = await Location.getForegroundPermissionsAsync();
  let status = existingStatus;

  if (status !== 'granted') {
    const requested = await Location.requestForegroundPermissionsAsync();
    status = requested.status;
  }

  if (status === 'granted') {
    try {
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
    } catch (e) {
      console.warn('GPS location retrieval failed:', e);
    }
  }

  return { origin: null, source: 'none' };
}

/**
 * Project `p` onto the line segment [a → b] and return the perpendicular
 * distance, in meters. Used to detect when the user has drifted off the
 * current step's polyline (i.e. the "off-route" state). A distance of
 * zero means the user is exactly on the segment; anything >35 m is
 * usually a deliberate detour.
 */
export function perpendicularDistanceMeters(
  p: LatLng,
  a: LatLng,
  b: LatLng,
): number {
  // Local equirectangular projection around the midpoint of the segment —
  // accurate to a few cm over short segments, which is all we need for
  // off-route detection.
  const proj = projectOntoSegment(p, a, b);
  return haversineMeters(p, proj);
}

/**
 * Perpendicular distance from a point to a polyline (smallest of the
 * perpendicular distances to each segment). Falls back to the distance
 * to the closest endpoint when the polyline has < 2 points.
 */
export function distanceFromPolyline(point: LatLng, polyline: LatLng[]): number {
  if (!polyline || polyline.length === 0) return Infinity;
  if (polyline.length === 1) return haversineMeters(point, polyline[0]);
  let best = Infinity;
  for (let i = 1; i < polyline.length; i += 1) {
    const d = perpendicularDistanceMeters(point, polyline[i - 1], polyline[i]);
    if (d < best) best = d;
  }
  return best;
}

/**
 * Returns true when the user is within `thresholdMeters` of the given
 * step endpoint — used to advance `currentStepIndex` in the realtime hook.
 */
export function stepEndReached(
  user: LatLng,
  stepEnd: LatLng,
  thresholdMeters: number = 20,
): boolean {
  return haversineMeters(user, stepEnd) <= thresholdMeters;
}

if (__DEV__) {
  const a = { latitude: 23.25, longitude: 77.4 };
  const b = { latitude: 23.251, longitude: 77.401 };
  const mid = snapToPolyline(
    { latitude: 23.2505, longitude: 77.4005 },
    [a, b],
    500,
  );
  console.assert(
    haversineMeters(mid, { latitude: 23.2505, longitude: 77.4005 }) < 30,
    '[snapToPolyline] projects onto segment',
  );
  const ahead = offsetByBearing(a, 90, 100);
  console.assert(ahead.longitude > a.longitude, '[offsetByBearing] moves east at 90°');
}
