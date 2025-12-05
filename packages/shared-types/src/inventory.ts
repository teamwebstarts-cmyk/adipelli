// ---- Enums ----
export enum InventoryStatus {
  IN_STOCK = "in_stock",
  LOW_STOCK = "low_stock",
  OUT_OF_STOCK = "out_of_stock",
}

// ---- Product in Inventory ----
export interface IInventoryProduct<_Id = string> {
  productId: _Id;
  quantity: number;
  thresholdLow: number;
  status: InventoryStatus;
}

// ---- Interface ----
export interface IInventory<_Id = string> {
  _id?: _Id;
  storeId: _Id;
  products: IInventoryProduct<_Id>[]; // Array of products with their inventory details
  lastUpdatedAt: Date;
}