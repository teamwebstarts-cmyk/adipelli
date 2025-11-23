// ---- Interfaces ----
export interface IProduct<_Id = string> {
  _id: _Id;
  productId: string;
  name: string;
  description?: string;
  category?: string;
  brand?: string;
  price: number;
  currency: string;
  sku?: string;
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
  images?: _Id[];
  seo?: {
    keywords?: string[];
  };
  isCoreCatalog: boolean;
  meta?: {
    createdAt?: Date;
    updatedAt?: Date;
    createdBy?: _Id;
  };
}