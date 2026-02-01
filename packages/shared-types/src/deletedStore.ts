// ---- Interfaces ----
export interface IDeletedStore<_Id = string> {
  _id?: _Id;
  storeId: _Id;
  storeName: string;
  ownerId?: _Id;
  category?: string;
  location?: {
    address?: string;
    zip?: string;
  };
  deletedAt: Date;
  deletedBy?: _Id;
  reason?: string;
  metadata?: {
    totalInventoryItems?: number;
    totalPurchases?: number;
    totalCarts?: number;
    totalEvents?: number;
    totalCouponRedemptions?: number;
    verified?: boolean;
    status?: string;
    [key: string]: any;
  };
}

// Populated version with user details
export interface IDeletedStorePopulated<_Id = string> extends Omit<IDeletedStore<_Id>, 'ownerId' | 'deletedBy'> {
  ownerId?: {
    _id: _Id;
    name: string;
    email: string;
  };
  deletedBy?: {
    _id: _Id;
    name: string;
    email: string;
  };
}
