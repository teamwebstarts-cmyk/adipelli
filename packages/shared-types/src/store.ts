// ---- Enums ----
export enum StoreStatus {
  ACTIVE = "active",
  INACTIVE = "inactive",
  SUSPENDED = "suspended",
}

/** Normalized store type for home filter chips. */
export type StoreType =
  | "convenience_store"
  | "dispenser"
  | "gas_station"
  | "liquor_store"
  | "smoke_store"
  | "grocery"
  | "pharmacy"
  | "restaurant"
  | "retail"
  | "other";

// ---- Interfaces ----
export interface IStore<_Id = string> {
  _id: _Id;
  ownerId: _Id;
  name: string;
  category?: string;
  /** Multiple store categories. When present, `category` may still be set (e.g. first item) for backward compatibility. */
  categories?: string[];
  /** Fuel/gas price (e.g. per liter). Only used when store category includes gas station. */
  gasStationPrice?: number;
  /** Unit for gas price: LTR (liter) or GALLON. Only used when gasStationPrice is set. */
  gasStationPriceUnit?: "LTR" | "GALLON";
  /** Regular fuel price (cash). Fallback when gasStationPrice is used for backward compatibility. */
  gasStationPriceRegularCash?: number;
  /** Regular fuel price (credit). */
  gasStationPriceRegularCredit?: number;
  /** Midgrade fuel price (cash). */
  gasStationPriceMidgradeCash?: number;
  /** Midgrade fuel price (credit). */
  gasStationPriceMidgradeCredit?: number;
  /** Diesel fuel price (cash). */
  gasStationPriceDieselCash?: number;
  /** Diesel fuel price (credit). */
  gasStationPriceDieselCredit?: number;
  description?: string;
  location?: {
    address?: string;
    addressLine1?: string;
    addressLine2?: string;
    city?: string;
    state?: string;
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
  /** Store opening hours per day (e.g. Google-style). Each day: closed, 24hr, or open/close times in "HH:mm" 24h format. */
  openingHours?: Array<{
    day: string; // "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday"
    isClosed?: boolean;
    is24hr?: boolean;
    open?: string;  // "10:30" 24h
    close?: string; // "22:00" 24h
  }>;
  storeManagers?: _Id[]; // Array of user IDs with STORE_MANAGER role
  /** Company ID this store belongs to. */
  companyId?: _Id;
  metadata?: Map<string, string>;
  inventory?: {
    inventoryId?: _Id;
  };
  /** Primary store type for home filter chips (derived or stored). */
  storeType?: StoreType;
  /** Short promo badge on home store cards (e.g. "Free Coffee", "10% Off"). */
  promoLabel?: string;
  /** Whether this store participates in the Coffee Streak program */
  isStreakPartner?: boolean;
  /** Coffee Streak configuration */
  streakConfig?: {
    aliases?: string[];
    maxRedemptionValue?: number;
  };
  createdAt?: Date;
  updatedAt?: Date;
}