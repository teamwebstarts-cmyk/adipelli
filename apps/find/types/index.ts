export interface Slide {
  id: number;
  title: string;
  description: string;
  icon: 'package' | 'refresh' | 'trending';
  color: string;
  bgColor: string;
}

export type { Product, ProductFormData, ShoppingItem, PurchaseOrder, SyncItem } from './product';
export { PRE_CREATED_PRODUCTS } from './product';

export interface CartItem {
  id: string;
  productId: string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
}

export interface Notification {
  id: string;
  type: 'order' | 'stock' | 'system' | 'promotion';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
}

export interface StoreSetupFormData {
  storeName: string;
  category: string;
  description: string;
  address: string;
  zipCode: string;
  latitude: string;
  longitude: string;
  storePhotos: Array<{ id: number; name: string }>;
  gstDocument: { name: string; uploaded: boolean } | null;
  licenseDocument: { name: string; uploaded: boolean } | null;
}


export type StoreVerificationStatus = 'pending' | 'approved' | 'rejected';

