import { apiWithAuth } from "./utils";
import type {
  INearbyDealsResponse,
  IPersonalizedDealsResponse,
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
  constructor(private readonly mountPath: string) {}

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
}
