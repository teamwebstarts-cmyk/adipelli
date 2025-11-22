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
  productId: _Id;
  sku?: string;
  quantity: number;
  thresholdLow: number;
  lastUpdatedAt: Date;
  status: InventoryStatus;
}