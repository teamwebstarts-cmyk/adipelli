// services/search.ts
import { apiWithoutAuth,apiWithAuth } from "./utils";
import { memoizeFind } from "./cache";
import { IProduct } from "@adipeli/shared-types/src/product";
import { IStore } from "@adipeli/shared-types/src/store";

export type SuggestionTypes = "product" | "station" | "both";

export type SuggestRequest = {
  q: string;
  limit?: number;
  types?: SuggestionTypes;
  // keep extensible for future params
  [key: string]: any;
};

export type ProductSuggestion = { 
  id: string;
  productId?: string;
  name: string;
  category?: string;
  image?: string | null;
};

export type StationSuggestion = {
  id: string;
  name: string;
  address?: any;
  location?: any;
};

export type SuggestResponse = {
  products: ProductSuggestion[] | IProduct[];
  stations: StationSuggestion[] | IStore[];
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
};


export class Search {
  private readonly mountPath: string;
  private readonly mfind: ReturnType<typeof memoizeFind<SuggestResponse>>;

  constructor(mountPath = "/suggestions") {
    this.mountPath = mountPath;
    // cache suggestions by query params
    this.mfind = memoizeFind<SuggestResponse>(this.mountPath);
  }

  /**
   * Fetch suggestions from server
   * q is required
   */
  async suggest(req: SuggestRequest): Promise<SuggestResponse> {
    if (!req || !req.q || !req.q.toString().trim()) {
      return { products: [], stations: [] };
    }

    // memoized fetch uses the query object as cache key (depends on your memoizeFind implementation)
    return await this.mfind(req);
  }

  /**
   * Admin: reindex suggestion metadata (optional)
   */
  async reindex(force = false): Promise<{ ok: boolean; reindexed: boolean }> {
    // clear cache before reindex so subsequent requests are fresh
    this.clearCache();
    const res = await apiWithAuth.post(`${this.mountPath}/reindex`, { force });
    return res.data as { ok: boolean; reindexed: boolean };
  }

  async getByProductId(productId: string): Promise<InventoryByProductResponse> {
  if (!productId || !productId.toString().trim()) {
    return { product: null, availability: [] };
  }

  const url = `${this.mountPath}/inventory/by-product/${encodeURIComponent(productId)}`;
  const res = await apiWithoutAuth.get(url);

  // DEBUG: inspect the entire response object
  console.log("[getByProductId] url:", url);
  console.log("[getByProductId] res:", res);

  // attempt to locate payload in common locations
  const payload = res?.data?.product ? res.data
                : res?.data?.data ? res.data.data
                : res?.data ? res.data
                : res;

  console.log("[getByProductId] resolved payload:", payload);

  return payload as InventoryByProductResponse;
}

  /**
   * Clear cached suggestion responses
   */
  clearCache() {
    const cache = (this.mfind as any).cache;
    if (cache && typeof cache.clear === "function") cache.clear();
  }
  
}
