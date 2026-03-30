import { apiWithAuth } from "./utils";
import type { IStoreProductConfig } from "@adipeli/shared-types/src/storeProductConfig";

export class StoreProductConfigService {
  constructor(private readonly mountPath: string) {}

  async get(storeId: string, productId: string): Promise<IStoreProductConfig | null> {
    const data = await apiWithAuth.get(this.mountPath, {
      params: { storeId, productId },
    });
    return (data as IStoreProductConfig | null) ?? null;
  }
}
