export interface Product {
  id: string;
  name: string;
  description: string;
  category: string;
  brand: string;
  price: string;
  costPrice?: string;
  stock: string;
  minStock?: string;
  maxStock?: string;
  sku: string;
  barcode: string;
  image: string;
  status: 'In Stock' | 'Low Stock' | 'Out of Stock';
  variants?: string;
  weight?: string;
  dimensions?: string;
  manufacturer?: string;
  supplier?: string;
  warranty?: string;
  tags?: string;
  notes?: string;
}

export interface ProductFormData extends Omit<Product, 'id' | 'status'> {
  id?: string;
}

export const PRE_CREATED_PRODUCTS: Record<string, Array<{
  name: string;
  brand: string;
  price: string;
  image: string;
}>> = {
  Electronics: [
    { name: 'Wireless Headphones', brand: 'SoundMax', price: '149.99', image: '🎧' },
    { name: 'Smart Watch Pro', brand: 'TechWear', price: '299.99', image: '⌚' },
    { name: 'Bluetooth Speaker', brand: 'AudioTech', price: '79.99', image: '🔊' },
    { name: 'Laptop Stand', brand: 'DeskPro', price: '49.99', image: '💻' },
    { name: 'Wireless Mouse', brand: 'ClickMaster', price: '29.99', image: '🖱️' },
  ],
  Fashion: [
    { name: 'Leather Backpack', brand: 'UrbanStyle', price: '89.99', image: '🎒' },
    { name: 'Designer Sunglasses', brand: 'LuxVision', price: '129.99', image: '🕶️' },
    { name: 'Leather Wallet', brand: 'ClassicLeather', price: '45.99', image: '👛' },
    { name: 'Canvas Tote Bag', brand: 'EcoStyle', price: '34.99', image: '👜' },
    { name: 'Baseball Cap', brand: 'StreetWear', price: '24.99', image: '🧢' },
  ],
  Sports: [
    { name: 'Running Shoes', brand: 'RunFast', price: '79.99', image: '👟' },
    { name: 'Yoga Mat', brand: 'FlexFit', price: '39.99', image: '🧘' },
    { name: 'Water Bottle', brand: 'HydroLife', price: '19.99', image: '💧' },
    { name: 'Gym Bag', brand: 'FitGear', price: '54.99', image: '🎽' },
    { name: 'Resistance Bands', brand: 'PowerFlex', price: '29.99', image: '💪' },
  ],
  Home: [
    { name: 'Desk Lamp', brand: 'BrightLight', price: '44.99', image: '💡' },
    { name: 'Coffee Maker', brand: 'BrewMaster', price: '89.99', image: '☕' },
    { name: 'Wall Clock', brand: 'TimeStyle', price: '34.99', image: '🕐' },
    { name: 'Throw Pillow', brand: 'ComfyHome', price: '24.99', image: '🛋️' },
    { name: 'Plant Pot', brand: 'GreenSpace', price: '19.99', image: '🌱' },
  ],
};

export interface PurchaseOrder {
  id: string;
  orderId: string;
  date: string;
  time: string;
  items: number;
  total: string;
  status: 'Completed' | 'Cancelled' | 'Returned';
  products: Array<{
    name: string;
    quantity: number;
    price: string;
  }>;
}

export interface ShoppingItem extends Omit<Product, 'status'> {
  cartQuantity: number;
  takenQuantity: number;
  status: 'available' | 'notAvailable' | 'unmarked';
}

export interface SyncItem {
  id: number;
  name: string;
  status: 'pending' | 'syncing' | 'completed' | 'error';
}

