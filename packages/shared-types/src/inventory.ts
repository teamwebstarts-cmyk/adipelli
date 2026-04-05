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

/** Server-computed margin / valuation for a store inventory (GET .../margin-summary). */
export interface IInventoryMarginSummary {
  /** Retail extension: sum(qty × unit selling price). Same as totalValueSellingPrice when using list price. */
  totalInventoryValue: number;
  totalValueCostPrice: number;
  totalValueSellingPrice: number;
  potentialGrossProfit: number;
  totalSku: number;
  totalUnits: number;
  /** Portfolio gross margin %: (selling − cost) / selling × 100 when selling > 0. */
  averageMarginPercent: number;
}