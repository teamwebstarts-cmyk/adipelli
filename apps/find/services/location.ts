import AsyncStorage from "@react-native-async-storage/async-storage";

import { apiWithoutAuth } from "./utils";
import { memoizeFind, memoizeGet } from "./cache";

const CURRENT_LOCATION_KEY = "fyngo_current_location";
const RECENT_LOCATIONS_CACHE_KEY = "fyngo_recent_locations_cache";

export type LocationSuggestion = {
  placeId: string;
  description: string;
};

export type PlaceDetails = {
  formattedAddress: string;
  lat: number;
  lng: number;
};

export type AddressType = "Home" | "Work" | "Other";

export type Address = {
  id: string;
  type: AddressType;
  label?: string; // e.g. "Gopal Nagar"
  address: string; // Full address string
  details?: string; // e.g. "House 123, Floor 2"
  lat: number;
  lng: number;
  timestamp?: string;
  /**
   * True only when the coordinates came directly from the device GPS.
   * False/undefined means the location is city-level (place search, recent
   * saved address, or default fallback) — coordinates are the city centre,
   * not the user's exact position.
   */
  isGps?: boolean;
};

function sortRecentLocationsDesc(rows: Address[]): Address[] {
  return [...rows].sort((a, b) => {
    const ta = a.timestamp ? new Date(a.timestamp).getTime() : 0;
    const tb = b.timestamp ? new Date(b.timestamp).getTime() : 0;
    return tb - ta;
  });
}

export class LocationService {
  private readonly mfind!: ReturnType<typeof memoizeFind<LocationSuggestion[]>>;
  private readonly mget!: ReturnType<typeof memoizeGet<PlaceDetails>>;

  // Mock In-Memory Storage for now (replace with AsyncStorage or Backend later)
  // Removed savedAddresses as per user request

  // State Management
  private currentLocation: Address | null = null;
  private listeners: ((addr: Address | null) => void)[] = [];

  // Recent Locations
  private recentLocations: Address[] = [];

  constructor(private readonly mountPath: string = "/location") {
    this.mfind = memoizeFind<LocationSuggestion[]>(`${this.mountPath}/autocomplete`, { useAuth: true });
    this.mget = memoizeGet<PlaceDetails>(`${this.mountPath}/place-details`, { useAuth: true });
  }

  subscribe(listener: (addr: Address | null) => void) {
    this.listeners.push(listener);
    listener(this.currentLocation); // Emit current immediately
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  getCurrentLocation() {
    return this.currentLocation;
  }

  setCurrentLocation(addr: Address) {
    this.currentLocation = addr;
    this.listeners.forEach(l => l(addr));
    void this.persistCurrentLocation(addr);
  }

  async getCachedCurrentLocation(): Promise<Address | null> {
    if (this.currentLocation) return this.currentLocation;
    try {
      const raw = await AsyncStorage.getItem(CURRENT_LOCATION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Address;
      if (!Number.isFinite(parsed.lat) || !Number.isFinite(parsed.lng)) return null;
      this.currentLocation = parsed;
      return parsed;
    } catch {
      return null;
    }
  }

  private async persistCurrentLocation(addr: Address): Promise<void> {
    try {
      await AsyncStorage.setItem(CURRENT_LOCATION_KEY, JSON.stringify(addr));
    } catch (e) {
      console.warn("Failed to persist current location", e);
    }
  }

  private async persistRecentLocationsCache(rows: Address[]): Promise<void> {
    try {
      await AsyncStorage.setItem(RECENT_LOCATIONS_CACHE_KEY, JSON.stringify(rows));
    } catch (e) {
      console.warn("Failed to persist recent locations cache", e);
    }
  }

  private async loadRecentLocationsCache(): Promise<Address[]> {
    try {
      const raw = await AsyncStorage.getItem(RECENT_LOCATIONS_CACHE_KEY);
      if (!raw) return [];
      const rows = JSON.parse(raw) as Address[];
      return sortRecentLocationsDesc(
        rows.filter((row) => Number.isFinite(row.lat) && Number.isFinite(row.lng))
      );
    } catch {
      return [];
    }
  }

  // ... (Existing methods)

  async getRecentLocations(): Promise<Address[]> {
    if (this.recentLocations.length > 0) {
      return this.recentLocations;
    }

    try {
      const { session } = require("./sessionManager"); // Lazy import to avoid cycle if any
      const user = await session.getUser();
      if (!user?._id) {
        return this.loadRecentLocationsCache();
      }

      const { apiWithAuth } = require("./utils");
      const resp = await apiWithAuth.get(`/users/${user._id}/recent-locations`);

      const rows = (Array.isArray(resp) ? resp : resp.data || []).map((row: Address) => ({
        id: row.id || String((row as { _id?: string })._id || ''),
        type: row.type || 'Other',
        label: row.label,
        address: row.address,
        details: row.details,
        lat: Number(row.lat),
        lng: Number(row.lng),
        timestamp: (row as { timestamp?: string }).timestamp,
      }));
      this.recentLocations = sortRecentLocationsDesc(rows);
      if (this.recentLocations.length > 0) {
        await this.persistRecentLocationsCache(this.recentLocations);
      }
      return this.recentLocations;
    } catch (e) {
      console.warn("Failed to fetch recent locations", e);
      const cached = await this.loadRecentLocationsCache();
      if (cached.length > 0) {
        this.recentLocations = cached;
        return cached;
      }
      return [];
    }
  }

  // Removed getSavedAddresses, saveAddress, removeAddress

  async removeRecentLocation(id: string): Promise<void> {
    try {
      const { session } = require("./sessionManager");
      const user = await session.getUser();
      if (!user?._id) return;

      const { apiWithAuth } = require("./utils");
      await apiWithAuth.delete(`/users/${user._id}/recent-locations/${id}`);

      this.recentLocations = this.recentLocations.filter(a => a.id !== id);
      await this.persistRecentLocationsCache(this.recentLocations);
    } catch (e) {
      console.warn("Failed to remove recent location", e);
    }
  }

  async addRecentLocation(addr: Omit<Address, "id">): Promise<Address | null> {
    try {
      const { session } = require("./sessionManager");
      const user = await session.getUser();

      // If no user logic could fallback to local, but requirement says "store in db with user"
      if (!user?._id) {
        // Fallback for guest (optional, but good for UX)
        const newAddr = { ...addr, id: Math.random().toString(36).substr(2, 9) };
        this.recentLocations.unshift(newAddr);
        if (this.recentLocations.length > 5) this.recentLocations.pop();
        return newAddr;
      }

      const { apiWithAuth } = require("./utils");

      // Address object to send
      const locationData = {
        ...addr,
        id: Math.random().toString(36).substr(2, 9) // ID generated here or backend
      };

      const resp = await apiWithAuth.post(`/users/${user._id}/recent-locations`, {
        location: locationData
      });

      // Interceptor returns response.data, so resp IS the array
      this.recentLocations = sortRecentLocationsDesc(
        Array.isArray(resp) ? resp : (resp.data || [])
      );
      await this.persistRecentLocationsCache(this.recentLocations);
      return locationData as Address; // Return what we added
    } catch (e) {
      console.warn("Failed to add recent location", e);
      return null;
    }
  }

  async find(queryParams?: { query?: string } & { [key: string]: any }): Promise<LocationSuggestion[]> {
    return await this.mfind(queryParams);
  }

  async get(placeId: string): Promise<PlaceDetails | undefined> {
    return await this.mget(placeId);
  }

  async searchOnce(query: string): Promise<LocationSuggestion[]> {
    try {
      const { apiWithAuth } = require("./utils");
      const resp = await apiWithAuth.get(`${this.mountPath}/autocomplete`, {
        params: { query },
      });

      console.log("DEBUG raw resp =", resp);

      // case 1: axios-like
      if (Array.isArray(resp?.data)) {
        return resp.data;
      }

      // case 2: custom wrapper returning `{ data: [...] }`
      if (Array.isArray(resp)) {
        return resp;
      }

      // case 3: custom wrapper returning `{ success: true, data: [...] }`
      if (Array.isArray(resp?.data?.data)) {
        return resp.data.data;
      }

      console.warn("Unexpected autocomplete response format:", resp);
      return [];

    } catch (err) {
      console.error("LocationService.searchOnce error:", err);
      return [];
    }
  }

  async fetchPlaceDetailsOnce(placeId: string): Promise<PlaceDetails | undefined> {
    try {
      const { apiWithAuth } = require("./utils");
      const resp = await apiWithAuth.get(`${this.mountPath}/place-details`, { params: { placeId } });
      return resp as unknown as PlaceDetails;
    } catch (err) {
      console.error("LocationService.fetchPlaceDetailsOnce error:", err);
      return undefined;
    }
  }

  async getDirections(origin: string, destination: string, mode: 'driving' | 'walking' | 'bicycling' | 'transit' = 'driving'): Promise<{ points: string, distance: string, duration: string, distanceValue?: number, durationValue?: number, steps?: Array<{ distanceMeters: number; durationSeconds: number; polyline: Array<{ latitude: number; longitude: number }>; startLatLng: { latitude: number; longitude: number }; endLatLng: { latitude: number; longitude: number }; instruction: string; maneuver: string | null; roadName: string | null }> } | null> {
    try {
      const { apiWithAuth } = require("./utils");
      console.log(`[LocationService] Fetching directions for ${mode} from ${origin} to ${destination}`);
      const resp = await apiWithAuth.get(`${this.mountPath}/directions`, {
        params: { origin, destination, mode }
      });
      return resp as any;
    } catch (err) {
      console.error("LocationService.getDirections error:", err);
      return null;
    }
  }

  private clearCache() {
    const c1 = this.mfind.cache;
    c1 && typeof c1.clear === "function" && c1.clear();

    const c2 = this.mget.cache;
    c2 && typeof c2.clear === "function" && c2.clear();
  }
}

export const locationService = new LocationService("/location");
