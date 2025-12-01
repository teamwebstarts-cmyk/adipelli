import { apiWithoutAuth } from './utils';
import { memoizeFind, memoizeGet } from './cache';
import {IInventory, InventoryStatus} from "@adipeli/shared-types/src/inventory"

export class Inventory {
  private readonly mfind!: ReturnType<typeof memoizeFind<IInventory[]>>;
  private readonly mget!: ReturnType<typeof memoizeGet<IInventory>>;


  constructor(private readonly mountPath: string) {
    this.mfind = memoizeFind<IInventory[]>(this.mountPath);
    this.mget = memoizeGet<IInventory>(this.mountPath);
  }

  async find(queryParams?: { storeId?: string; productId?: string; status?: InventoryStatus; minQuantity?: number; maxQuantity?: number } & { [key: string]: any }): Promise<IInventory[]> {
    // Use apiWithoutAuth directly instead of memoized function (which uses apiWithAuth)
    return await apiWithoutAuth.get(this.mountPath, { params: queryParams }) as IInventory[];
  }

  async add(properties: { storeId: string; productId: string | string[]; sku?: string; quantity: number; thresholdLow?: number }): Promise<IInventory> {
    this.clearCache();
    // Ensure productId is always an array
    const productIds = Array.isArray(properties.productId) ? properties.productId : [properties.productId];
    return await apiWithoutAuth.post(this.mountPath, { ...properties, productId: productIds }) as IInventory;
  }

  async get(entityId: string): Promise<IInventory | undefined> {
    // Use apiWithoutAuth directly instead of memoized function (which uses apiWithAuth)
    return await apiWithoutAuth.get(`${this.mountPath}/${entityId}`) as IInventory | undefined;
  }

  async delete(entityId: string): Promise<IInventory> {
    this.clearCache();
    return await apiWithoutAuth.delete(`${this.mountPath}/${entityId}`) as IInventory;
  }

  async update(entityId: string, properties: { sku?: string; quantity?: number; thresholdLow?: number; productId?: string | string[] }): Promise<IInventory> {
    this.clearCache();
    // Ensure productId is always an array if provided
    const updateProps = { ...properties };
    if (updateProps.productId !== undefined) {
      updateProps.productId = Array.isArray(updateProps.productId) ? updateProps.productId : [updateProps.productId];
    }
    return await apiWithoutAuth.put(`${this.mountPath}/${entityId}`, updateProps) as IInventory;
  }

  async updateQuantity(entityId: string, quantity: number, operation?: 'set' | 'add' | 'subtract'): Promise<IInventory> {
    this.clearCache();
    return await apiWithoutAuth.put(`${this.mountPath}/${entityId}/quantity`, { quantity, operation }) as IInventory;
  }

  async updateStatus(entityId: string, status: InventoryStatus): Promise<IInventory> {
    this.clearCache();
    return await apiWithoutAuth.put(`${this.mountPath}/${entityId}/status`, { status }) as IInventory;
  }

  private clearCache() {
    const c1 = this.mfind.cache;
    c1 && typeof c1.clear === "function" && c1.clear();

    const c2 = this.mget.cache;
    c2 && typeof c2.clear === "function" && c2.clear();
  }

}

