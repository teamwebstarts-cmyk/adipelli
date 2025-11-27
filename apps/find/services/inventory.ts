import { apiWithAuth } from './utils';
import { memoizeFind, memoizeGet } from './cache';
import {IInventory} from "@adipeli/shared-types/src/inventory"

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
    return await apiWithAuth.delete(`${this.mountPath}/${entityId}`);
  }

  async modify(entityId: string, properties: { [key: string]: any }): Promise<IInventory> {
    this.clearCache();
    return await apiWithAuth.patch(`${this.mountPath}/${entityId}`, properties) as IInventory;
  }

  private clearCache() {
    const c1 = this.mfind.cache;
    c1 && typeof c1.clear === "function" && c1.clear();

    const c2 = this.mget.cache;
    c2 && typeof c2.clear === "function" && c2.clear();
  }

}

