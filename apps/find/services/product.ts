import { apiWithAuth } from './utils';
import { IProduct } from "@adipeli/shared-types/src/product"

const SILENT_HEADERS = { 'X-Suppress-Global-Error': 'true' } as const;

export class Product {
  constructor(private readonly mountPath: string) { }

  async find(queryParams?: { categoryId?: string } & { [key: string]: any }): Promise<IProduct[]> {
    return (await apiWithAuth.get(this.mountPath, {
      params: queryParams,
      headers: SILENT_HEADERS,
    })) as IProduct[];
  }

  async add(properties: { [key: string]: any }): Promise<IProduct> {
    this.clearCache();
    return await apiWithAuth.post(this.mountPath, properties) as IProduct;
  }

  async get(entityId: string): Promise<IProduct | undefined> {
    try {
      return await apiWithAuth.get(`${this.mountPath}/${entityId}`, {
        headers: SILENT_HEADERS,
      }) as IProduct;
    } catch {
      return undefined;
    }
  }

  /** Resolve by Mongo _id or business productId (used on product detail). */
  async resolveByIdOrProductId(id: string): Promise<IProduct | undefined> {
    const key = String(id ?? '').trim();
    if (!key) return undefined;

    try {
      const direct = await this.get(key);
      if (direct) return direct;
    } catch {
      /* try productId lookup */
    }

    try {
      const list = await this.find({ productId: key, limit: 1 });
      if (Array.isArray(list) && list.length > 0) return list[0];
    } catch {
      /* not found */
    }

    return undefined;
  }

  async delete(entityId: string): Promise<IProduct> {
    this.clearCache();
    return await apiWithAuth.delete(`${this.mountPath}/${entityId}`);
  }

  async modify(entityId: string, properties: { [key: string]: any }): Promise<IProduct> {
    this.clearCache();
    return await apiWithAuth.patch(`${this.mountPath}/${entityId}`, properties) as IProduct;
  }

  async getPopularNearby(opts: {
    lat: number;
    lng: number;
    radius?: number;
    limit?: number;
  }): Promise<IProduct[]> {
    try {
      const resp = await apiWithAuth.post(`${this.mountPath}/nearby-popular`, {
        lat: opts.lat,
        lng: opts.lng,
        radius: opts.radius ?? 15000,
        limit: opts.limit ?? 10,
      });
      return (resp?.data ?? resp) as IProduct[];
    } catch (err) {
      console.error("ProductService.getPopularNearby error:", err);
      return [];
    }
  }

  private clearCache() {
    /* no memoized reads — product detail uses silent per-request GET */
  }
}
