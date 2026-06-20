import * as Location from 'expo-location';

import { locationService, type Address } from './location';

async function reverseGeocodeToAddress(
  latitude: number,
  longitude: number,
): Promise<Address> {
  let addressName = 'Current Location';
  try {
    const reverse = await Location.reverseGeocodeAsync({ latitude, longitude });
    if (reverse?.length) {
      const r = reverse[0];
      addressName = [r.street, r.district, r.city, r.region].filter(Boolean).join(', ');
    }
  } catch {
    /* keep default label */
  }

  return {
    id: 'curr',
    type: 'Other',
    label: 'Current Location',
    address: addressName,
    lat: latitude,
    lng: longitude,
    isGps: true,
  };
}

async function hydrateFromGps(): Promise<Address | null> {
  const permission = await Location.getForegroundPermissionsAsync();
  if (permission.status !== 'granted') {
    return null;
  }

  try {
    let position = await Location.getLastKnownPositionAsync({});
    if (!position) {
      position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    }
    if (!position) return null;

    const addr = await reverseGeocodeToAddress(
      position.coords.latitude,
      position.coords.longitude,
    );
    locationService.setCurrentLocation(addr);
    return addr;
  } catch (e) {
    console.warn('hydrateFromGps failed', e);
    return null;
  }
}

export type HydrateLocationOptions = {
  /** When true, shows the OS permission prompt if not yet granted. Default false. */
  requestPermission?: boolean;
};

function pickMostRecentAddress(recents: Address[]): Address | null {
  if (!recents.length) return null;
  const sorted = [...recents].sort((a, b) => {
    const ta = a.timestamp ? new Date(a.timestamp).getTime() : 0;
    const tb = b.timestamp ? new Date(b.timestamp).getTime() : 0;
    return tb - ta;
  });
  return sorted[0];
}

/**
 * Restores the user's location without blocking the UI.
 * Order: in-memory → saved recent (API) → GPS (only if permission already granted, or after prompt).
 */
function normalizeRecentRow(row: Record<string, unknown>): Address | null {
  const lat = Number(row.lat);
  const lng = Number(row.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return {
    id: String(row.id || row._id || ''),
    type: (row.type as Address['type']) || 'Other',
    label: typeof row.label === 'string' ? row.label : undefined,
    address: typeof row.address === 'string' ? row.address : 'Saved Location',
    lat,
    lng,
    timestamp: typeof row.timestamp === 'string' ? row.timestamp : undefined,
  };
}

export async function hydrateUserLocation(
  options: HydrateLocationOptions = {},
): Promise<Address | null> {
  const existing = locationService.getCurrentLocation();
  if (existing) return existing;

  const cached = await locationService.getCachedCurrentLocation();
  if (cached) {
    locationService.setCurrentLocation(cached);
    return cached;
  }

  try {
    const recents = await locationService.getRecentLocations();
    const best = pickMostRecentAddress(recents);
    if (best && Number.isFinite(best.lat) && Number.isFinite(best.lng)) {
      locationService.setCurrentLocation(best);
      return best;
    }
  } catch (e) {
    console.warn('hydrateUserLocation: recent locations failed', e);
  }

  try {
    const { session } = require('./sessionManager');
    const user = await session.getUser();
    const rows = Array.isArray(user?.recentLocations) ? user.recentLocations : [];
    const normalized = rows
      .map((row: Record<string, unknown>) => normalizeRecentRow(row))
      .filter(Boolean) as Address[];
    const best = pickMostRecentAddress(normalized);
    if (best) {
      locationService.setCurrentLocation(best);
      return best;
    }
  } catch (e) {
    console.warn('hydrateUserLocation: session recent locations failed', e);
  }

  if (options.requestPermission) {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      // Even without GPS permission, fall back to a default location so the
      // home screen can still load its feed. The user can change it via the
      // location picker.
      const fallback = getDefaultFallbackLocation();
      if (fallback) {
        locationService.setCurrentLocation(fallback);
        return fallback;
      }
      return null;
    }
    return hydrateFromGps();
  }

  // No GPS requested and no cached/known location — fall back to a default
  // (Bhopal) so the dashboard's home feed and skeleton-skip work for
  // brand-new installs. The user can change the location from the location
  // picker at any time.
  const fallback = getDefaultFallbackLocation();
  if (fallback) {
    locationService.setCurrentLocation(fallback);
    return fallback;
  }
  return hydrateFromGps();
}

/**
 * Default fallback location. Used when the user has no cached location, no
 * recent locations, and we haven't been asked to request GPS. Centered on
 * Bhopal, MP, India — the city where the seed data is located — so the
 * dashboard can still load and the user isn't stuck on a "select location"
 * gate after a fresh install.
 */
function getDefaultFallbackLocation(): Address {
  return {
    id: 'default-bhopal',
    type: 'Other',
    label: 'Bhopal, MP',
    address: 'Bhopal, Madhya Pradesh, India',
    lat: DEFAULT_BHOPAL_LAT,
    lng: DEFAULT_BHOPAL_LNG,
  };
}

const DEFAULT_BHOPAL_LAT = 23.2599;
const DEFAULT_BHOPAL_LNG = 77.4126;

/** Call when the user explicitly wants GPS (e.g. "Use current location" on select screen). */
export async function requestGpsLocation(): Promise<Address | null> {
  return hydrateUserLocation({ requestPermission: true });
}
