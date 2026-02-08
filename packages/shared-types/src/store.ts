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
  /** Multiple store categories. When present, `category` may still be set (e.g. first item) for backward compatibility. */
  categories?: string[];
  description?: string;
  location?: {
    address?: string;
    city?: string;
    zip?: string;
    geo?: {
      type?: string;
      coordinates?: number[];
    };
  };
  photos?: string[]; // Array of photo URLs
  gstDocument?: string; // GST document URL
  licenseDocument?: string; // Business license document URL
  verified: boolean;
  status: StoreStatus;
  rating?: {
    avg?: number;
    count?: number;
  };
  storeManagers?: _Id[]; // Array of user IDs with STORE_MANAGER role
  metadata?: Map<string, string>;
  inventory?: {
    inventoryId?: _Id;
  };
  createdAt?: Date;
  updatedAt?: Date;
}