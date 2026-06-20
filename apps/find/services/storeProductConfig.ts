import { apiWithAuth } from "./utils";
import type { IStoreProductConfig } from "@adipeli/shared-types/src/storeProductConfig";

export class StoreProductConfigService {
  constructor(private readonly mountPath: string) {}

  async get(storeId: string, productId: string): Promise<IStoreProductConfig | null> {
    const data = await apiWithAuth.get(this.mountPath, {
      params: { storeId, productId },
    });
    return (data as unknown as IStoreProductConfig | null) ?? null;
  }

  async getBatch(
    storeId: string,
    productIds: string[]
  ): Promise<Record<string, IStoreProductConfig | null>> {
    if (!productIds.length) return {};
    const res = (await apiWithAuth.post(`${this.mountPath}/batch`, {
      storeId,
      productIds,
    })) as { byProductId?: Record<string, IStoreProductConfig | null> };
    return res?.byProductId ?? {};
  }
}
