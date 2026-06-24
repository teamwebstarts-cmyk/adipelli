import type { StationSuggestion } from '@/services/search';
import { mapStationToHomeStoreCard } from '@/screens/Dashboard/homeDataMappers';
import type { ViewOnMapStore } from './figma/viewOnMapScreenAssets';

export function extractStationCoordinates(
  station: StationSuggestion | Record<string, unknown>,
): { latitude: number; longitude: number } | null {
  const s = station as StationSuggestion & {
    latitude?: number;
    longitude?: number;
  };

  if (
    s.latitude != null &&
    s.longitude != null &&
    !Number.isNaN(Number(s.latitude)) &&
    !Number.isNaN(Number(s.longitude)) &&
    Number(s.latitude) !== 0 &&
    Number(s.longitude) !== 0
  ) {
    return { latitude: Number(s.latitude), longitude: Number(s.longitude) };
  }

  const loc = s.location as
    | {
      lat?: number;
      lng?: number;
      geo?: { coordinates?: number[] };
      coordinates?: number[];
    }
    | undefined;

  const coords = loc?.geo?.coordinates ?? loc?.coordinates;
  if (Array.isArray(coords) && coords.length >= 2) {
    const latitude = Number(coords[1]);
    const longitude = Number(coords[0]);
    if (
      Number.isFinite(latitude) &&
      Number.isFinite(longitude) &&
      latitude !== 0 &&
      longitude !== 0
    ) {
      return { latitude, longitude };
    }
  }

  if (loc?.lat != null && loc?.lng != null) {
    const latitude = Number(loc.lat);
    const longitude = Number(loc.lng);
    if (
      Number.isFinite(latitude) &&
      Number.isFinite(longitude) &&
      latitude !== 0 &&
      longitude !== 0
    ) {
      return { latitude, longitude };
    }
  }

  return null;
}

export function mapStationToViewOnMapStore(station: StationSuggestion): ViewOnMapStore | null {
  const coords = extractStationCoordinates(station);
  if (!coords) return null;

  const card = mapStationToHomeStoreCard(station);
  return {
    ...card,
    latitude: coords.latitude,
    longitude: coords.longitude,
    category: station.category,
    categories: station.categories,
  };
}

/** Normalize Dashboard/API payloads — flat lat/lng or GeoJSON coordinates. */
export function mapInitialStores(input: unknown[] | undefined): ViewOnMapStore[] {
  if (!Array.isArray(input)) return [];
  const out: ViewOnMapStore[] = [];
  for (const item of input) {
    if (!item || typeof item !== 'object') continue;
    const row = item as ViewOnMapStore & StationSuggestion;
    const lat = Number(row.latitude);
    const lng = Number(row.longitude);
    if (Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0) {
      out.push(row as ViewOnMapStore);
      continue;
    }
    const mapped = mapStationToViewOnMapStore(row as StationSuggestion);
    if (mapped) out.push(mapped);
  }
  return out;
}

export function mapApiStoreToViewOnMapStore(raw: Record<string, unknown>): ViewOnMapStore | null {
  const coords =
    (raw.location as { geo?: { coordinates?: number[] } } | undefined)?.geo?.coordinates ??
    (raw.location as { coordinates?: number[] } | undefined)?.coordinates ??
    (raw.geo as { coordinates?: number[] } | undefined)?.coordinates ??
    [];

  const latitude = Number(coords[1] ?? (raw.location as { lat?: number })?.lat ?? raw.lat) || 0;
  const longitude = Number(coords[0] ?? (raw.location as { lng?: number })?.lng ?? raw.lng) || 0;

  if (!latitude || !longitude) return null;

  const station: StationSuggestion = {
    id: String(raw._id ?? raw.id ?? ''),
    name: String(raw.name ?? 'Store'),
    location: raw.location,
    address: (raw.location as { address?: string })?.address ?? (raw.address as string),
    distance: String(raw._distanceText ?? raw.distanceText ?? 'Nearby'),
    time: raw._durationText as string | undefined,
    rating:
      typeof raw.rating === 'object' && raw.rating != null && 'avg' in raw.rating
        ? Number((raw.rating as { avg?: number }).avg)
        : typeof raw.rating === 'number'
          ? raw.rating
          : 0,
    reviews:
      typeof raw.rating === 'object' && raw.rating != null && 'count' in raw.rating
        ? Number((raw.rating as { count?: number }).count)
        : 0,
    openNow: raw.status === 'active',
    category: raw.category as string | undefined,
    categories: (raw.categories as string[]) ?? [],
    image:
      Array.isArray(raw.photos) && raw.photos.length > 0
        ? String(raw.photos[0])
        : (raw.imageUrl as string) ?? (raw.image as string),
    gasStationPrice: (raw.effectiveGasStationPrice ?? raw.gasStationPrice) as number | undefined,
    isStreakPartner: !!raw.isStreakPartner,
    storeType: raw.storeType as string | undefined,
  };

  const mapped = mapStationToViewOnMapStore(station);
  if (!mapped) return null;

  return {
    ...mapped,
    latitude,
    longitude,
    distance: station.distance || mapped.distance,
    eta: mapped.eta,
    category: station.category,
    categories: station.categories,
  };
}

// ponytail: dev-only sanity check — GeoJSON is [lng, lat]
if (__DEV__) {
  const sample = extractStationCoordinates({
    location: { geo: { coordinates: [76.03, 22.98] } },
  } as StationSuggestion);
  console.assert(
    sample?.latitude === 22.98 && sample?.longitude === 76.03,
    'viewOnMapMappers: extractStationCoordinates GeoJSON order',
  );
}
