import { apiWithAuth } from "./utils";
import type { IStoreProductConfig } from "@adipeli/shared-types/src/storeProductConfig";

export class StoreProductConfigService {
  constructor(private readonly mountPath: string) {}

  async get(storeId: string, productId: string): Promise<IStoreProductConfig | null> {
    const data = (await apiWithAuth.get(this.mountPath, {
      params: { storeId, productId },
    })) as unknown;
    return (data as IStoreProductConfig | null) ?? null;
  }

  async upsert(body: {
    storeId: string;
    productId: string;
    productPrice: number | null;
    costPrice: number | null;
    dealPrice: number | null;
    dealDescription: string;
    productDescription: string;
  }): Promise<IStoreProductConfig> {
    const data = (await apiWithAuth.put(this.mountPath, body)) as unknown;
    return data as IStoreProductConfig;
  }
}
