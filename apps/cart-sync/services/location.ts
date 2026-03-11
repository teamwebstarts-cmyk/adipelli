import { apiWithAuth } from "./utils";

export type LocationSuggestion = {
  placeId: string;
  description: string;
};

export type PlaceDetails = {
  formattedAddress: string;
  lat: number;
  lng: number;
};

export class LocationService {
  private readonly mountPath: string;

  constructor(mountPath: string = "/location") {
    this.mountPath = mountPath;
  }

  async searchOnce(query: string): Promise<LocationSuggestion[]> {
    if (!query.trim()) return [];
    try {
      const resp = await apiWithAuth.get(`${this.mountPath}/autocomplete`, {
        params: { query },
      });

      if (Array.isArray(resp?.data)) {
        return resp.data;
      }
      if (Array.isArray(resp)) {
        return resp;
      }
      if (Array.isArray(resp?.data?.data)) {
        return resp.data.data;
      }

      console.warn("[CartSync LocationService] Unexpected autocomplete response format:", resp);
      return [];
    } catch (err) {
      console.error("[CartSync LocationService] searchOnce error:", err);
      return [];
    }
  }

  async fetchPlaceDetailsOnce(placeId: string): Promise<PlaceDetails | undefined> {
    if (!placeId) return undefined;
    try {
      const resp = await apiWithAuth.get(`${this.mountPath}/place-details`, {
        params: { placeId },
      });
      return resp as unknown as PlaceDetails;
    } catch (err) {
      console.error("[CartSync LocationService] fetchPlaceDetailsOnce error:", err);
      return undefined;
    }
  }
}

export const locationService = new LocationService("/location");

