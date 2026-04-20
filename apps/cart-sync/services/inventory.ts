import { apiWithAuth } from './utils';
import { memoizeFind, memoizeGet } from './cache';
import { IInventory, InventoryStatus, IInventoryMarginSummary } from "@adipeli/shared-types/src/inventory"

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

  // Get inventory by storeId (convenience method). Optional params: search, limit, skip (for batch loading).
  // Uses longer timeout (60s) for large inventories with many product images.
  /** Server-side margin and inventory valuation (store staff only). */
  async getMarginSummaryByStore(storeId: string): Promise<IInventoryMarginSummary> {
    return await apiWithAuth.get(`${this.mountPath}/store/${storeId}/margin-summary`) as IInventoryMarginSummary;
  }

  async getByStore(storeId: string, params?: { search?: string; limit?: number; skip?: number }): Promise<(IInventory & { totalProducts?: number }) | undefined> {
    try {
      return await apiWithAuth.get(`${this.mountPath}/store/${storeId}`, {
        params,
        timeout: 60000, // 60s for heavy payload (product images, signed URLs)
      }) as (IInventory & { totalProducts?: number });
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

  /** Add or update many lines in one HTTP request. See backend POST /inventories/bulk. */
  async bulkAdd(body: {
    storeId: string;
    items: Array<{
      productId: string;
      quantity: number;
      thresholdLow?: number;
      mergeQuantity?: boolean;
    }>;
  }): Promise<{ inventory: IInventory; appliedCount: number; errors?: { productId: string; message: string }[] }> {
    this.clearCache();
    return (await apiWithAuth.post(`${this.mountPath}/bulk`, body, {
      timeout: 120000,
    })) as { inventory: IInventory; appliedCount: number; errors?: { productId: string; message: string }[] };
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

  /** Get product stock history for charts. period: 'week' | 'month' | 'year'; for month/year pass month (1-12) and year. Pass timezone so updates "today" show under today. */
  async getProductHistory(
    inventoryId: string,
    productId: string,
    params: { period: 'week' | 'month' | 'year'; month?: number; year?: number }
  ): Promise<{ date: string; label: string; quantity: number; status: string }[]> {
    const query: Record<string, string | number> = { period: params.period };
    if (params.month != null) query.month = params.month;
    if (params.year != null) query.year = params.year;
    // So "today" in user's timezone groups correctly (updates now → today's bucket)
    query.timezoneOffsetMinutes = -new Date().getTimezoneOffset();
    return await apiWithAuth.get(
      `${this.mountPath}/${inventoryId}/products/${productId}/history`,
      { params: query }
    ) as { date: string; label: string; quantity: number; status: string }[];
  }

  private clearCache() {
    const c1 = this.mfind.cache;
    c1 && typeof c1.clear === "function" && c1.clear();

    const c2 = this.mget.cache;
    c2 && typeof c2.clear === "function" && c2.clear();
  }

}
