import { apiWithAuth } from "./utils";
import type {
  INearbyDealsResponse,
  IPersonalizedDealsResponse,
  ISavedSmartBasket,
  ISmartBasketSearchRequest,
  ISmartBasketSearchResponse,
  ISmartBasketResult,
} from "@adipeli/shared-types/src/dealsHub";

type NearbyDealsParams = {
  lat: number;
  lng: number;
  radius?: number;
  limit?: number;
  category?: string;
  sortBy?: "savings" | "distance";
};

type PersonalizedParams = {
  lat: number;
  lng: number;
  radius?: number;
  limit?: number;
};

type SmartBasketParams = PersonalizedParams & {
  excludeProductIds?: string[];
};

export class DealsHubService {
  constructor(private readonly mountPath: string) { }

  async getNearbyDeals(body: NearbyDealsParams): Promise<INearbyDealsResponse> {
    return (await apiWithAuth.post(`${this.mountPath}/nearby-deals`, body)) as INearbyDealsResponse;
  }

  async getPersonalized(body: PersonalizedParams): Promise<IPersonalizedDealsResponse> {
    return (await apiWithAuth.post(
      `${this.mountPath}/personalized`,
      body
    )) as IPersonalizedDealsResponse;
  }

  async getSmartBasket(body: SmartBasketParams): Promise<ISmartBasketResult> {
    return (await apiWithAuth.post(
      `${this.mountPath}/smart-basket`,
      body
    )) as ISmartBasketResult;
  }

  /**
   * Screen C (NearbySmartBasketModal) — best-basket offers within a radius,
   * grouped by store. Returns a list of stores with their best-priced items.
   * Falls back gracefully when the endpoint is not yet implemented on the
   * server (the modal renders an empty state in that case).
   */
  async getNearbySmartBasket(
    body: SmartBasketParams & { radiusKm?: number }
  ): Promise<INearbyDealsResponse | { offers: any[] }> {
    try {
      return (await apiWithAuth.post(
        `${this.mountPath}/smart-basket/nearby`,
        body
      )) as INearbyDealsResponse;
    } catch (err) {
      // Endpoint may not be wired on older backends — return an empty payload
      // so the modal can render the empty state without crashing.
      return { offers: [] } as { offers: any[] };
    }
  }

  async searchSmartBasket(body: ISmartBasketSearchRequest): Promise<ISmartBasketSearchResponse> {
    return (await apiWithAuth.post(`${this.mountPath}/smart-basket/search`, body)) as ISmartBasketSearchResponse;
  }

  async createSavedSmartBasket(body: Partial<ISavedSmartBasket>): Promise<ISavedSmartBasket> {
    return (await apiWithAuth.post(`${this.mountPath}/smart-baskets`, body)) as ISavedSmartBasket;
  }

  async listSavedSmartBaskets(): Promise<ISavedSmartBasket[]> {
    return (await apiWithAuth.get(`${this.mountPath}/smart-baskets`)) as ISavedSmartBasket[];
  }

  async getSavedSmartBasket(id: string): Promise<ISavedSmartBasket> {
    return (await apiWithAuth.get(`${this.mountPath}/smart-baskets/${id}`)) as ISavedSmartBasket;
  }

  async updateSavedSmartBasket(id: string, body: Partial<ISavedSmartBasket>): Promise<ISavedSmartBasket> {
    return (await apiWithAuth.patch(`${this.mountPath}/smart-baskets/${id}`, body)) as ISavedSmartBasket;
  }

  async deleteSavedSmartBasket(id: string): Promise<{ success: boolean }> {
    return (await apiWithAuth.delete(`${this.mountPath}/smart-baskets/${id}`)) as { success: boolean };
  }
}
