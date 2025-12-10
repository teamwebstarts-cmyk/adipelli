import { apiWithoutAuth } from "./utils";
import { memoizeFind, memoizeGet } from "./cache";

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
    private readonly mfind!: ReturnType<typeof memoizeFind<LocationSuggestion[]>>;
    private readonly mget!: ReturnType<typeof memoizeGet<PlaceDetails>>;

    constructor(private readonly mountPath: string = "/maps") {
        this.mfind = memoizeFind<LocationSuggestion[]>(`${this.mountPath}/autocomplete`);
        this.mget = memoizeGet<PlaceDetails>(`${this.mountPath}/place-details`);
    }

    async find(queryParams?: { query?: string } & { [key: string]: any }): Promise<LocationSuggestion[]> {
        return await this.mfind(queryParams);
    }

    async get(placeId: string): Promise<PlaceDetails | undefined> {
        return await this.mget(placeId);
    }

    async searchOnce(query: string): Promise<LocationSuggestion[]> {
        try {
          const resp = await apiWithoutAuth.get(`${this.mountPath}/autocomplete`, {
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
            const resp = await apiWithoutAuth.get(`${this.mountPath}/place-details`, { params: { placeId } });
            return resp as unknown as PlaceDetails;
        } catch (err) {
            console.error("LocationService.fetchPlaceDetailsOnce error:", err);
            return undefined;
        }
    }

    private clearCache() {
        const c1 = this.mfind.cache;
        c1 && typeof c1.clear === "function" && c1.clear();

        const c2 = this.mget.cache;
        c2 && typeof c2.clear === "function" && c2.clear();
    }
}

export const locationService = new LocationService("/maps");
