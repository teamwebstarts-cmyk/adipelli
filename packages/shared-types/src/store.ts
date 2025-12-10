// ---- Enums ----
export enum StoreStatus {
  ACTIVE = "active",
  INACTIVE = "inactive",
  SUSPENDED = "suspended",
}

// ---- Interfaces ----
export interface IStore<_Id = string> {
  _id: _Id;
  ownerId: _Id;
  name: string;
  category?: string;
  description?: string;
  location?: {
    address?: string;
    zip?: string;
    geo?: {
      type?: string;
      coordinates?: number[];
    };
  };
  photos?: _Id[];
  gstDocument?: _Id;
  verified: boolean;
  status: StoreStatus;
  rating?: {
    avg?: number;
    count?: number;
  };
  metadata?: Map<string, string>;
    inventory?: {
    inventoryId?: _Id;
  };
  createdAt?: Date;
  updatedAt?: Date;
}