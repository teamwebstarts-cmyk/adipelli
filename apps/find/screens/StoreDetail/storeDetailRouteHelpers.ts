import { locationService } from '@/services';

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
