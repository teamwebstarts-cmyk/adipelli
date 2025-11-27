import { apiWithAuth } from './utils';
import { memoizeFind, memoizeGet } from './cache';
import {ICart} from "@adipeli/shared-types/src/cart"

export class Cart {
  private readonly mfind!: ReturnType<typeof memoizeFind<ICart[]>>;
  private readonly mget!: ReturnType<typeof memoizeGet<ICart>>;


  constructor(private readonly mountPath: string) {
    this.mfind = memoizeFind<ICart[]>(this.mountPath);
    this.mget = memoizeGet<ICart>(this.mountPath);
  }

  async find(queryParams?: { categoryId?: string } & { [key: string]: any }): Promise<ICart[]> {
    return await this.mfind(queryParams);
  }

  async add(properties: { [key: string]: any }): Promise<ICart> {
    this.clearCache();
    return await apiWithAuth.post(this.mountPath, properties) as ICart;
  }

  async get(entityId: string): Promise<ICart | undefined> {
    return await this.mget(entityId);
  }

  async delete(entityId: string): Promise<ICart> {
    this.clearCache();
    return await apiWithAuth.delete(`${this.mountPath}/${entityId}`);
  }

  async modify(entityId: string, properties: { [key: string]: any }): Promise<ICart> {
    this.clearCache();
    return await apiWithAuth.patch(`${this.mountPath}/${entityId}`, properties) as ICart;
  }

  private clearCache() {
    const c1 = this.mfind.cache;
    c1 && typeof c1.clear === "function" && c1.clear();

    const c2 = this.mget.cache;
    c2 && typeof c2.clear === "function" && c2.clear();
  }

}

