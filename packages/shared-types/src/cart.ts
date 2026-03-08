// ---- Enums ----
export enum CartItemStatus {
  PENDING = "pending",
  TAKEN = "taken",
  NOT_AVAILABLE = "not_available",
  FORGOTTEN = "forgotten",
}

// ---- Interfaces ----
export interface ICartItem<_Id = string> {
  productId: _Id;
  productSnapshot?: {
    name?: string;
    price?: number;
    sku?: string;
    brand?: string;
    images?: _Id[];
  };
  qty: number;
  status: CartItemStatus;
  addedAt?: Date;
  updatedAt?: Date;
}

export interface ICart<_Id = string> {
  _id: _Id;
  ownerId?: _Id;
  storeId?: _Id;
  name?: string;
  items?: ICartItem<_Id>[];
  metadata?: {
    lastSyncedAt?: Date;
    deviceIds?: string[];
    completed?: boolean;
    purchaseId?: _Id;
  };
  createdAt?: Date;
  updatedAt?: Date;
}