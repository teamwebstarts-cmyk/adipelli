// ---- Enums ----
export enum InventoryStatus {
  IN_STOCK = "in_stock",
  LOW_STOCK = "low_stock",
  OUT_OF_STOCK = "out_of_stock",
}

// ---- Interface ----
export interface IInventory<_Id = string> {
  _id?: _Id;
  storeId: _Id;
  productId: _Id[]; // Array of product IDs - allows one inventory entry for multiple products (e.g., all grocery products)
  sku?: string;
  quantity: number;
  thresholdLow: number;
  lastUpdatedAt: Date;
  status: InventoryStatus;
}