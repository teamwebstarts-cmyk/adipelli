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
