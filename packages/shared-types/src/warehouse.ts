// ---- Interfaces ----
export interface IGeoLocation {
  type: "Point";
  coordinates: [number, number]; // [longitude, latitude]
}

export interface IWarehouse<_Id = string> {
  _id: _Id;
  name: string;
  location?: {
    address?: string;
    geo?: IGeoLocation;
  };
  contact?: {
    phone?: string;
    email?: string;
  };
  stockSyncAt?: Date;
  metadata?: Record<string, any>;
}