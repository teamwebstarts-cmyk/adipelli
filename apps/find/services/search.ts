import { apiWithoutAuth, apiWithAuth } from "./utils";
import { memoizeFind } from "./cache";
import { IProduct } from "@adipeli/shared-types/src/product";
import { IStore } from "@adipeli/shared-types/src/store";
// NEW IMPORT: Required to fetch location automatically
import * as Location from 'expo-location';

export type SuggestionTypes = "product" | "station" | "both";

export type SuggestRequest = {
  q: string;
  limit?: number;
  types?: SuggestionTypes;
  lat?: number;
  lng?: number;
  radius?: number;
  [key: string]: any;
};

// ... (Keep ProductSuggestion, StationSuggestion types as they are) ...
export type ProductSuggestion = {
  id: string;
  productId?: string;
  name: string;
  category?: string;
  image?: string | null;
  brand?: string;
  variant?: string;
};

export type StationSuggestion = {
  id: string;
  name: string;
  address?: any;
  location?: any;
  distance?: string;
  _distanceMeters?: number;
  time?: string;
  openNow?: boolean;
  rating?: number;
  reviews?: number;
  color?: string;
  category?: string;
  description?: string;
  verified?: boolean;
  status?: string;
  categories?: string[];
  image?: string;
  isStreakPartner?: boolean;
  storeType?: string;
  /** Gas station fuel price (e.g. per liter or per gallon). When set, shown on store cards instead of distance. */
  gasStationPrice?: number;
  /** Unit for gas price: LTR (liter) or GALLON. When set, display price with this unit in Find app. */
  gasStationPriceUnit?: "LTR" | "GALLON";
  /** Effective gas station prices by grade (Regular/Midgrade/Diesel, Cash/Credit) for list view. */
  effectiveGasStationPrices?: { regularCash?: number; regularCredit?: number; midgradeCash?: number; midgradeCredit?: number; dieselCash?: number; dieselCredit?: number };
};

export type SuggestResponse = {
  products: ProductSuggestion[] | IProduct[];
  stations: StationSuggestion[] | IStore[];
  historyFirst?: any[];
};

export type InventoryByProductResponse = {
  product: {
    _id: string;
    productId?: string;
    name?: string;
    images?: string[];
    category?: string | null;
    [k: string]: any;
  } | null;
  availability: InventoryAvailabilityItem[];
};

export type InventoryAvailabilityItem = {
  inventoryId: string;
  stationId: string | null;
  stationName?: string | null;
  address?: any | null;
  location?: any | null;
  quantity?: number;
  sku?: string;
  status?: string | null;
  lastUpdatedAt?: string | Date | null;
  inStock?: boolean;
  price?: number | null;
  currency?: string;
  distance?: string | null;
  time?: string | null;
  _distanceMeters?: number;
  _durationSeconds?: number;
  color?: string;
  rating?: { avg: number; count: number } | number;
  reviews?: number;
  discount?: string | null;
  popular?: string[];
};


export class Search {
  private readonly mountPath: string;
  private readonly mfind: ReturnType<typeof memoizeFind<SuggestResponse>>;

  constructor(mountPath = "/suggestions") {
    this.mountPath = mountPath;
    this.mfind = memoizeFind<SuggestResponse>(this.mountPath);
  }

  /**
    * Suggest products / stations / history
    * MUST use apiWithAuth because history is user-based
    */
  async suggest(req: SuggestRequest): Promise<any> {
    // IMPORTANT: allow empty q (for history)
    const params = new URLSearchParams();

    if (req.q !== undefined) params.append("q", req.q);
    if (req.limit) params.append("limit", String(req.limit));
    if (req.types) params.append("types", req.types);
    if (req.lat) params.append("lat", String(req.lat));
    if (req.lng) params.append("lng", String(req.lng));
    if (req.radius) params.append("radius", String(req.radius));

    const url =
      `${this.mountPath}` +
      (params.toString() ? `?${params.toString()}` : "");

    const res = await apiWithAuth.get(url);
    return res?.data ?? res;
  }

  async reindex(force = false): Promise<{ ok: boolean; reindexed: boolean }> {
    this.clearCache();
    const res = await apiWithAuth.post(`${this.mountPath}/reindex`, { force });
    return res.data as { ok: boolean; reindexed: boolean };
  }

  /**
   * UPDATED: Automatically fetches current location if params are missing.
   */
  async getByProductId(
    productId: string,
    params?: {
      lat?: number;
      lng?: number;
      radius?: number;
      /**
       * When true, do NOT auto-fetch the user's GPS coordinates. The Finder
       * app passes this on the product-detail screen so navigating into a
       * detail never triggers the Android "Improve location accuracy" or
       * foreground-permission system dialog. Other callers (search, scan)
       * keep the auto-fetch behavior.
       */
      skipLocation?: boolean;
    },
  ): Promise<InventoryByProductResponse> {
    if (!productId || !productId.toString().trim()) {
      return { product: null, availability: [] };
    }

    let lat = params?.lat;
    let lng = params?.lng;
    const radius = params?.radius ?? 50000;
    const skipLocation = params?.skipLocation === true;

    // AUTO-FETCH LOCATION IF MISSING
    if (!skipLocation && (lat === undefined || lng === undefined)) {
      try {
        // Check permissions (fast check). We deliberately do NOT call
        // `requestForegroundPermissionsAsync` here — that would surface
        // the Android system dialog ("improve location accuracy" / "allow
        // only while using the app") the moment a user taps a deal card.
        // The product detail screen opts in to `skipLocation: true` and
        // gets back a coordinate-less result; other callers (search,
        // scan) get the cached location if already granted, otherwise
        // the Indore/Dewas fallback below.
        const { status } = await Location.getForegroundPermissionsAsync();
        if (status === 'granted') {
          // Get last known location (faster than current position)
          let loc = await Location.getLastKnownPositionAsync({});
          if (!loc) {
            // Fallback to current position if last known is null
            loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          }

          if (loc) {
            lat = loc.coords.latitude;
            lng = loc.coords.longitude;
          }
        }
      } catch (err) {
        console.warn("[SearchService] Location fetch failed, using fallback/null:", err);
      }
    }

    // Default Fallback (Indore/Dewas Area) for Development if location fails entirely
    if (!lat || !lng) {
      if (__DEV__) {
        lat = 22.7196;
        lng = 75.8577;
      }
    }

    const query = new URLSearchParams();
    if (lat != null) query.append("lat", String(lat));
    if (lng != null) query.append("lng", String(lng));
    if (radius != null) query.append("radius", String(radius));

    const url =
      `${this.mountPath}/inventory/by-product/` +
      encodeURIComponent(productId) +
      (query.toString() ? `?${query.toString()}` : "");

    const res = await apiWithAuth.get(url);

    return res?.data?.data ?? res?.data ?? res;
  }

  /**
  * Look up product by UPC (or barcode) and return product + availability.
   * Same response shape as getByProductId.
   */
  async getByUpc(
    upc: string,
    params?: { lat?: number; lng?: number; radius?: number }
  ): Promise<InventoryByProductResponse> {
    if (!upc || !String(upc).trim()) {
      return { product: null, availability: [] };
    }

    let lat = params?.lat;
    let lng = params?.lng;
    const radius = params?.radius ?? 50000;

    if (lat === undefined || lng === undefined) {
      try {
        const { status } = await Location.getForegroundPermissionsAsync();
        if (status === "granted") {
          let loc = await Location.getLastKnownPositionAsync({});
          if (!loc) {
            loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          }
          if (loc) {
            lat = loc.coords.latitude;
            lng = loc.coords.longitude;
          }
        } else {
          const req = await Location.requestForegroundPermissionsAsync();
          if (req.status === "granted") {
            const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
            lat = loc.coords.latitude;
            lng = loc.coords.longitude;
          }
        }
      } catch (err) {
        console.warn("[SearchService] Location fetch failed for getByUpc:", err);
      }
    }

    if (!lat || !lng) {
      if (__DEV__) {
        lat = 22.7196;
        lng = 75.8577;
      }
    }

    const query = new URLSearchParams();
    if (lat != null) query.append("lat", String(lat));
    if (lng != null) query.append("lng", String(lng));
    if (radius != null) query.append("radius", String(radius));

    const url =
      `${this.mountPath}/inventory/by-upc/` +
      encodeURIComponent(String(upc).trim()) +
      (query.toString() ? `?${query.toString()}` : "");

    try {
      const res = await apiWithAuth.get(url);
      return res?.data?.data ?? res?.data ?? res;
    } catch {
      return { product: null, availability: [] };
    }
  }

  /**
 * Record a search / click into user history (requires auth)
 * payload: { term: string, type?: 'product'|'station'|'query', targetId?: string }
 */
  async record(payload: { term: string; type?: "product" | "station" | "query"; targetId?: string }) {
    try {
      // use apiWithAuth so user token is included
      const res = await apiWithAuth.post(`${this.mountPath}/history`, payload);
      return res?.data ?? res;
    } catch (err) {
      // non-fatal - just warn
      console.warn("[SearchService] record failed", err);
      return null;
    }
  }

  async getHistory(limit = 20) {
    try {
      const res = await apiWithAuth.get(`${this.mountPath}/history?limit=${limit}`);
      return res?.data ?? res;
    } catch (err) {
      console.warn("[SearchService] getHistory failed", err);
      return { history: [] };
    }
  }

  async removeHistoryItem(id: string) {
    try {
      const res = await apiWithAuth.delete(`${this.mountPath}/history/${id}`);
      return res?.data ?? res;
    } catch (err) {
      console.warn("[SearchService] removeHistoryItem failed", err);
      return null;
    }
  }

  async clearHistory() {
    try {
      const res = await apiWithAuth.delete(`${this.mountPath}/history`);
      return res?.data ?? res;
    } catch (err) {
      console.warn("[SearchService] clearHistory failed", err);
      return null;
    }
  }

  clearCache() {
    const cache = (this.mfind as any).cache;
    if (cache && typeof cache.clear === "function") cache.clear();
  }
}
