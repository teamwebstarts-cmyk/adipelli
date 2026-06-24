// services/inventory.ts  (or wherever your Inventory class is defined)
import { apiWithAuth, apiWithoutAuth } from './utils';
import { memoizeFind, memoizeGet } from './cache';
import { IInventory } from "@adipeli/shared-types/src/inventory";

export class Inventory {
  private readonly mfind!: ReturnType<typeof memoizeFind<IInventory[]>>;
  private readonly mget!: ReturnType<typeof memoizeGet<IInventory>>;

  constructor(private readonly mountPath: string) {
    this.mfind = memoizeFind<IInventory[]>(this.mountPath);
    this.mget = memoizeGet<IInventory>(this.mountPath);
  }

  async find(queryParams?: { categoryId?: string } & { [key: string]: any }): Promise<IInventory[]> {
    return await this.mfind(queryParams);
  }

  async add(properties: { [key: string]: any }): Promise<IInventory> {
    this.clearCache();
    return await apiWithAuth.post(this.mountPath, properties) as IInventory;
  }

  async get(entityId: string): Promise<IInventory | undefined> {
    return await this.mget(entityId);
  }

  async delete(entityId: string): Promise<IInventory> {
    this.clearCache();
    return await apiWithAuth.delete(`${this.mountPath}/${entityId}`) as IInventory;
  }

  async modify(entityId: string, properties: { [key: string]: any }): Promise<IInventory> {
    this.clearCache();
    return await apiWithAuth.patch(`${this.mountPath}/${entityId}`, properties) as IInventory;
  }

  /**
   * Convenience: get inventory for a store by storeId
   * Matches backend route: GET /<mountPath>/store/:storeId
   * Pass limit+skip for paginated slices; search filters server-side.
   */
  async getByStore(
    storeId: string,
    query?: { limit?: number; skip?: number; search?: string },
  ): Promise<IInventory | { storeId: string; products: any[]; totalProducts?: number } | undefined> {
    if (!storeId) return undefined;
    try {
      const params = new URLSearchParams();
      if (query?.search?.trim()) params.set('search', query.search.trim());
      if (query?.limit != null) params.set('limit', String(query.limit));
      if (query?.skip != null) params.set('skip', String(query.skip));
      const qs = params.toString();
      const url = `${this.mountPath}/store/${encodeURIComponent(storeId)}${qs ? `?${qs}` : ''}`;
      const res = await apiWithAuth.get(url);
      // attempt to return res.data if present
      return res?.data ?? res;
    } catch (err) {
      console.error("Inventory.getByStore error:", err);
      throw err;
    }
  }

  /**
   * Convenience: get inventory availability by product id if you need it later
   * Matches backend route pattern if present (adjust if your backend uses a different path)
   */
  async getByProduct(productId: string): Promise<any> {
    if (!productId) return { product: null, availability: [] };
    try {
      const url = `${this.mountPath}/by-product/${encodeURIComponent(productId)}`;
      const res = await apiWithAuth.get(url);
      return res?.data ?? res;
    } catch (err: any) {
      if (err?.response?.status === 404) {
        return { product: null, availability: [] };
      }
      console.warn("Inventory.getByProduct error:", err);
      throw err;
    }
  }

  private clearCache() {
    const c1 = this.mfind.cache;
    c1 && typeof c1.clear === "function" && c1.clear();

    const c2 = this.mget.cache;
    c2 && typeof c2.clear === "function" && c2.clear();
  }
}