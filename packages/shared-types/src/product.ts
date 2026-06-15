// ---- Enums ----
export enum ProductCategory {
  Drinks = "Drinks",
  Snacks = "Snacks",
  Candy = "Candy",
  BakeryPackaged = "BakeryPackaged",
  Frozen = "Frozen",
  OTCMed = "OTCMed",
  PersonalCare = "PersonalCare",
  Household = "Household",
  Automotive = "Automotive",
  TobaccoAlternatives = "TobaccoAlternatives",
  HotFoods = "HotFoods",
  AlcoholModerate = "AlcoholModerate",
  Cigarettes = "Cigarettes",
  Others = "Others",
  Beverages = "Beverages"
}

// ---- Interfaces ----
export interface IProduct<_Id = string> {
  _id: _Id;
  productId: string;
  name: string;
  description?: string;
  ingredients?: string;
  category: ProductCategory;
  sizeOrVariant?: string;
  brand?: string;
  price?: number;
  currency?: string;
  sku?: string;
  upc: string;
  barcode?: string;
  dimensions?: {
    w?: number;
    h?: number;
    d?: number;
  };
  weight?: number;
  variants?: {
    key: string;
    value: string;
  }[];
  tags?: string[];
  images?: string[];
  seo?: {
    keywords?: string[];
  };
  isCoreCatalog: boolean;
  isVerified?: boolean; // Admin verification flag - default false, true if admin adds product
  /** Present on POST /product response when the row is stored in the pending queue (owner/manager submit). */
  pendingApproval?: boolean;
  tag?: "new" | "old"; // Product tag - "new" for admin-added products, "old" for others, default "old"
  /** True when at least one active PromoProduct references this product. Maintained by PromoProduct post-save hook and admin service. */
  isPromotional?: boolean;
  meta?: {
    createdAt?: Date;
    updatedAt?: Date;
    createdBy?: _Id;
  };
}