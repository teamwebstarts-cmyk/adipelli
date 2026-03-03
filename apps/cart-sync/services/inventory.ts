import { apiWithAuth } from './utils';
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
    return await apiWithAuth.get(this.mountPath, { params: queryParams }) as IInventory[];
  }

  // Get inventory by storeId. Optional params: search, category, status (server-side filters).
  async getByStore(storeId: string, params?: { search?: string; category?: string; status?: string }): Promise<IInventory | undefined> {
    try {
      return await apiWithAuth.get(`${this.mountPath}/store/${storeId}`, { params }) as IInventory;
    } catch (err: any) {
      // If inventory doesn't exist, return undefined
      if (err?.response?.status === 404) {
        return undefined;
      }
      throw err;
    }
  }

  // Add or update a product in inventory
  async add(properties: { storeId: string; productId: string; quantity: number; thresholdLow?: number }): Promise<IInventory> {
    this.clearCache();
    return await apiWithAuth.post(this.mountPath, properties) as IInventory;
  }

  async get(entityId: string): Promise<IInventory | undefined> {
    return await apiWithAuth.get(`${this.mountPath}/${entityId}`) as IInventory | undefined;
  }

  async delete(entityId: string): Promise<IInventory> {
    this.clearCache();
    return await apiWithAuth.delete(`${this.mountPath}/${entityId}`) as IInventory;
  }

  // Update a specific product in inventory
  async update(inventoryId: string, productId: string, properties: { quantity?: number; thresholdLow?: number }): Promise<IInventory> {
    this.clearCache();
    return await apiWithAuth.put(`${this.mountPath}/${inventoryId}/products/${productId}`, properties) as IInventory;
  }

  // Update quantity for a specific product
  async updateQuantity(inventoryId: string, productId: string, quantity: number, operation?: 'set' | 'add' | 'subtract'): Promise<IInventory> {
    this.clearCache();
    // Suppress global error handling - errors are handled by the component
    return await apiWithAuth.put(`${this.mountPath}/${inventoryId}/products/${productId}/quantity`, 
      { quantity, operation },
      { headers: { 'X-Suppress-Global-Error': 'true' } }
    ) as IInventory;
  }

  // Update status for a specific product
  async updateStatus(inventoryId: string, productId: string, status: InventoryStatus): Promise<IInventory> {
    this.clearCache();
    return await apiWithAuth.put(`${this.mountPath}/${inventoryId}/products/${productId}/status`, { status }) as IInventory;
  }

  // Remove a product from inventory
  async removeProduct(inventoryId: string, productId: string): Promise<IInventory> {
    this.clearCache();
    return await apiWithAuth.delete(`${this.mountPath}/${inventoryId}/products/${productId}`) as IInventory;
  }

  private clearCache() {
    const c1 = this.mfind.cache;
    c1 && typeof c1.clear === "function" && c1.clear();

    const c2 = this.mget.cache;
    c2 && typeof c2.clear === "function" && c2.clear();
  }

}
