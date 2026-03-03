import { apiWithAuth } from './utils';
import { memoizeFind, memoizeGet } from './cache';
import {IProduct} from "@adipeli/shared-types/src/product"

export class Product {
  private readonly mfind!: ReturnType<typeof memoizeFind<IProduct[]>>;
  private readonly mget!: ReturnType<typeof memoizeGet<IProduct>>;


  constructor(private readonly mountPath: string) {
    this.mfind = memoizeFind<IProduct[]>(this.mountPath);
    this.mget = memoizeGet<IProduct>(this.mountPath);
  }

  async find(queryParams?: { categoryId?: string; limit?: number; skip?: number } & { [key: string]: any }): Promise<IProduct[]> {
    // Use apiWithoutAuth directly instead of memoized function (which uses apiWithAuth)
    return await apiWithAuth.get(this.mountPath, { params: queryParams }) as IProduct[];
  }

  async count(queryParams?: { categoryId?: string } & { [key: string]: any }): Promise<{ count: number }> {
    return await apiWithAuth.get(`${this.mountPath}/count`, { params: queryParams }) as { count: number };
  }

  /** Product count per category (Quick Add). Optional search filters categories by product name/category/brand. */
  async getCategoryCounts(queryParams?: { search?: string }): Promise<Record<string, number>> {
    return await apiWithAuth.get(`${this.mountPath}/category-counts`, { params: queryParams }) as Record<string, number>;
  }

  async add(properties: { [key: string]: any }): Promise<IProduct> {
    this.clearCache();
    return await apiWithAuth.post(this.mountPath, properties) as IProduct;
  } 

  async get(entityId: string): Promise<IProduct | undefined> {
    // Use apiWithoutAuth directly instead of memoized function (which uses apiWithAuth)
    return await apiWithAuth.get(`${this.mountPath}/${entityId}`) as IProduct | undefined;
  }

  async delete(entityId: string): Promise<IProduct> {
    this.clearCache();
    return await apiWithAuth.delete(`${this.mountPath}/${entityId}`) as IProduct;
  }

  async modify(entityId: string, properties: { [key: string]: any }): Promise<IProduct> {
    this.clearCache();
    return await apiWithAuth.put(`${this.mountPath}/${entityId}`, properties) as IProduct;
  }

  private clearCache() {
    const c1 = this.mfind.cache;
    c1 && typeof c1.clear === "function" && c1.clear();

    const c2 = this.mget.cache;
    c2 && typeof c2.clear === "function" && c2.clear();
  }

}

