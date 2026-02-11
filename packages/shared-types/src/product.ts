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
  category: ProductCategory;
  sizeOrVariant?: string;
  brand?: string;
  price?: number;
  currency?: string;
  sku?: string;
  upc?: string;
  skuOrUPC?: string;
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
  tag?: "new" | "old"; // Product tag - "new" for admin-added products, "old" for others, default "old"
  meta?: {
    createdAt?: Date;
    updatedAt?: Date;
    createdBy?: _Id;
  };
}