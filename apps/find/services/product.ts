import { apiWithAuth } from './utils';
import { memoizeFind, memoizeGet } from './cache';
import { IProduct } from "@adipeli/shared-types/src/product"

export class Product {
  private readonly mfind!: ReturnType<typeof memoizeFind<IProduct[]>>;
  private readonly mget!: ReturnType<typeof memoizeGet<IProduct>>;


  constructor(private readonly mountPath: string) {
    this.mfind = memoizeFind<IProduct[]>(this.mountPath);
    this.mget = memoizeGet<IProduct>(this.mountPath);
  }

  async find(queryParams?: { categoryId?: string } & { [key: string]: any }): Promise<IProduct[]> {
    const res = await this.mfind(queryParams);
    return res;
  }

  async add(properties: { [key: string]: any }): Promise<IProduct> {
    this.clearCache();
    return await apiWithAuth.post(this.mountPath, properties) as IProduct;
  }

  async get(entityId: string): Promise<IProduct | undefined> {
    return await this.mget(entityId);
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
    const c1 = this.mfind.cache;
    c1 && typeof c1.clear === "function" && c1.clear();

    const c2 = this.mget.cache;
    c2 && typeof c2.clear === "function" && c2.clear();
  }
}

