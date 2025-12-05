export interface Slide {
  id: number;
  title: string;
  description: string;
  icon: 'package' | 'refresh' | 'trending';
  color: string;
  bgColor: string;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  image?: string;
  description?: string;
  sku?: string;
}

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

// Category type definition
export interface Category {
  _id: string;
  name: string;
  icon: string;
  bgGradient: string;
}


export type StoreVerificationStatus = 'pending' | 'approved' | 'rejected';

