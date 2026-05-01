import { apiWithAuth } from './utils';
import { memoizeFind, memoizeGet } from './cache';
import { IPurchase, IPurchaseItem, PaymentType, PurchaseStatus } from "@adipeli/shared-types/src/purchase";

export class Purchase {
  private readonly mfind!: ReturnType<typeof memoizeFind<IPurchase[]>>;
  private readonly mget!: ReturnType<typeof memoizeGet<IPurchase>>;

  constructor(private readonly mountPath: string) {
    this.mfind = memoizeFind<IPurchase[]>(this.mountPath);
    this.mget = memoizeGet<IPurchase>(this.mountPath);
  }

  async find(queryParams?: { 
    ownerId?: string; 
    storeId?: string; 
    warehouseId?: string; 
    payment?: PaymentType; 
    status?: PurchaseStatus;
    startDate?: string;
    endDate?: string;
  }): Promise<IPurchase[]> {
    return await apiWithAuth.get(this.mountPath, { params: queryParams }) as IPurchase[];
  }

  async add(properties: { 
    ownerId?: string; 
    storeId?: string; 
    warehouseId?: string; 
    items: IPurchaseItem[]; 
    payment?: PaymentType; 
    status?: PurchaseStatus;
    notes?: string;
    taxRate?: number;
  }): Promise<IPurchase> {
    this.clearCache();
    return await apiWithAuth.post(this.mountPath, properties) as IPurchase;
  }

  /** Server-side receipt OCR (OpenRouter). Updates inventory when items match catalog. */
  async fromReceipt(properties: {
    storeId: string;
    imageBase64: string;
    mimeType?: string;
  }): Promise<{
    purchase: IPurchase;
    summary: {
      linesParsed: number;
      matchedCatalog: number;
      inventoryAdded: number;
      inventoryUpdated: number;
      manualOnly: number;
      /** Server: merged into existing supplier row, replaced identical slip, or new purchase */
      receiptOutcome?: 'created' | 'replaced' | 'merged';
      purchaseId?: string;
      receiptFingerprint?: string;
    };
  }> {
    this.clearCache();
    return await apiWithAuth.post(`${this.mountPath}/from-receipt`, properties, {
      timeout: 180000,
    }) as {
      purchase: IPurchase;
      summary: {
        linesParsed: number;
        matchedCatalog: number;
        inventoryAdded: number;
        inventoryUpdated: number;
        manualOnly: number;
        receiptOutcome?: 'created' | 'replaced' | 'merged';
        purchaseId?: string;
        receiptFingerprint?: string;
      };
    };
  }

  async get(entityId: string): Promise<IPurchase | undefined> {
    return await apiWithAuth.get(`${this.mountPath}/${entityId}`) as IPurchase | undefined;
  }

  async update(entityId: string, properties: { notes?: string; payment?: PaymentType }): Promise<IPurchase> {
    this.clearCache();
    return await apiWithAuth.put(`${this.mountPath}/${entityId}`, properties) as IPurchase;
  }

  async updateStatus(entityId: string, status: PurchaseStatus): Promise<IPurchase> {
    this.clearCache();
    return await apiWithAuth.put(`${this.mountPath}/${entityId}/status`, { status }) as IPurchase;
  }

  async updateItems(entityId: string, items: IPurchaseItem[], taxRate?: number): Promise<IPurchase> {
    this.clearCache();
    return await apiWithAuth.put(`${this.mountPath}/${entityId}/items`, { items, taxRate }) as IPurchase;
  }

  async delete(entityId: string): Promise<IPurchase> {
    this.clearCache();
    return await apiWithAuth.delete(`${this.mountPath}/${entityId}`) as IPurchase;
  }

  private clearCache() {
    const c1 = this.mfind.cache;
    c1 && typeof c1.clear === "function" && c1.clear();

    const c2 = this.mget.cache;
    c2 && typeof c2.clear === "function" && c2.clear();
  }
}

