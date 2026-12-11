import * as Location from 'expo-location';

import { locationService, type Address } from './location';
import {
  ensureLocationEnabledAndPermissions,
  hasForegroundLocationPermission,
} from '../utils/ensureLocationPermission';
import { MOCK_ENABLED, MOCK_HOME_COORDS } from '../mock/config';

/**
 * Demo location used in mock mode.
 *
 * Geo-gated screens (Deals hub, Home feed, store maps) refuse to fetch
 * anything without coordinates — `StoreDealsTab` sets an empty list and
 * returns early. On a fresh demo install there is no GPS permission and no
 * saved address, so those screens would look broken.
 *
 * Seeding a plausible city centre keeps every screen populated while still
 * letting the tester change location from the picker like a real user.
 */
const MOCK_DEFAULT_ADDRESS: Address = {
  id: 'mock-default-location',
  type: 'Other',
  label: 'Current Location',
  address: '14 Victoria Rd, Nottingham NG1 2EW, UK',
  lat: MOCK_HOME_COORDS.lat,
  lng: MOCK_HOME_COORDS.lng,
  isGps: false,
};

async function reverseGeocodeToAddress(
  latitude: number,
  longitude: number,
): Promise<Address> {
  let addressName = 'Current Location';
  try {
    const reverse = await Location.reverseGeocodeAsync({ latitude, longitude });
    if (reverse?.length) {
      const r = reverse[0];
      const parts = [r.street, r.district, r.city, r.region, r.postalCode].filter(Boolean);
      addressName = parts.join(', ') || 'Current Location';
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

/** Never overwrite a location the user (or a parallel flow) already set. */
function adoptLocation(addr: Address): Address {
  const existing = locationService.getCurrentLocation();
  if (existing) return existing;
  locationService.setCurrentLocation(addr);
  return addr;
}

async function hydrateFromGps(): Promise<Address | null> {
  if (!(await hasForegroundLocationPermission())) {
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
    return adoptLocation(addr);
  } catch (e) {
    console.warn('hydrateFromGps failed', e);
    return null;
  }
}

export type HydrateLocationOptions = {
  /** When true, may show the OS permission prompt once per session. Default false. */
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

/**
 * Restores the user's location without blocking the UI.
 * Order: in-memory → AsyncStorage cache → recent locations (API) → session recents → optional GPS.
 * No hardcoded city fallback — user must pick a location for geo content (US-first).
 */
export async function hydrateUserLocation(
  options: HydrateLocationOptions = {},
): Promise<Address | null> {
  const existing = locationService.getCurrentLocation();
  if (existing) return existing;

  const cached = await locationService.getCachedCurrentLocation();
  if (cached) {
    return adoptLocation(cached);
  }

  try {
    const recents = await locationService.getRecentLocations();
    const best = pickMostRecentAddress(recents);
    if (best && Number.isFinite(best.lat) && Number.isFinite(best.lng)) {
      return adoptLocation(best);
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
      return adoptLocation(best);
    }
  } catch (e) {
    console.warn('hydrateUserLocation: session recent locations failed', e);
  }

  if (options.requestPermission) {
    const granted = await ensureLocationEnabledAndPermissions({ showAlerts: true });
    if (!granted) return null;
    return hydrateFromGps();
  }

  // Already granted at post-auth — silently use GPS when no saved pick exists.
  if (await hasForegroundLocationPermission()) {
    return hydrateFromGps();
  }

  // Mock mode: no GPS permission and no saved address on a fresh demo install,
  // which would leave every geo-gated screen empty. Seed a demo location so
  // Home, Deals and the store maps all render real content.
  if (MOCK_ENABLED) {
    return adoptLocation(MOCK_DEFAULT_ADDRESS);
  }

  return null;
}

/** Explicit user action — e.g. "Use current location" on the picker screen. */
export async function requestGpsLocation(): Promise<Address | null> {
  return hydrateUserLocation({ requestPermission: true });
}

if (__DEV__) {
  console.assert(typeof hydrateUserLocation === 'function', '[locationHydration] export');
}
