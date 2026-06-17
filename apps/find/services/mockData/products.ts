/**
 * Mock products — 30+ items spanning the categories the Find app
 * surfaces. Each product has the fields the Find app actually reads
 * (price, images, brand, stock, discount) plus optional metadata.
 */

import { pickCoffeeImage, pickDrinkImage, pickFoodImage, pickSnackImage, picsum } from "./images";
import { newId, randFloat, randInt } from "./helpers";
import { MOCK_STORES, type MockStore } from "./stores";

export type ProductCategory =
  | "Drinks"
  | "Snacks"
  | "Candy"
  | "BakeryPackaged"
  | "Frozen"
  | "OTCMed"
  | "PersonalCare"
  | "Household"
  | "Automotive"
  | "TobaccoAlternatives"
  | "HotFoods"
  | "AlcoholModerate"
  | "Cigarettes"
  | "Others"
  | "Beverages";

export interface MockProduct {
  _id: string;
  productId: string;
  name: string;
  description?: string;
  ingredients?: string;
  category: ProductCategory;
  sizeOrVariant?: string;
  brand?: string;
  price: number;
  currency: string;
  sku?: string;
  upc: string;
  barcode?: string;
  tags?: string[];
  images?: string[];
  image: string;
  storeId: string;
  stock?: { quantity: number; status: "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK" };
  isCoreCatalog?: boolean;
  isVerified?: boolean;
  isFavorited?: boolean;
  isPromotional?: boolean;
  discount?: { percent: number; badgeText: string; originalPrice: number };
}

function makeUPC(seed: number): string {
  // 12-digit numeric string with stable last digits per seed.
  const base = `${(seed * 1103515245 + 12345) % 1_000_000_000}`.padStart(9, "0");
  return `0${base}7`;
}

function storeFor(filterKey: string): MockStore {
  const found = MOCK_STORES.find((s) => s.storeType === filterKey || s.category === filterKey);
  return found ?? MOCK_STORES[0];
}

const PRODUCT_DEFS: Array<{
  name: string;
  category: ProductCategory;
  brand: string;
  price: number;
  variant: string;
  image: string;
  storeFilter: string;
  description: string;
  tags: string[];
  discountPercent?: number;
}> = [
  // Coffee
  { name: "Cold Brew Coffee", category: "Beverages", brand: "Blue Bottle", price: 4.95, variant: "16oz", image: pickCoffeeImage(0), storeFilter: "cafe", description: "Slow-steeped 12 hours for a smooth, less acidic brew.", tags: ["cold-brew", "ready-to-drink"] },
  { name: "Nitro Cold Brew", category: "Beverages", brand: "Stumptown", price: 5.25, variant: "11oz can", image: pickCoffeeImage(1), storeFilter: "cafe", description: "Nitrogen-infused cold brew in a can.", tags: ["nitro", "cold-brew"] },
  { name: "Espresso", category: "Beverages", brand: "Peet's", price: 3.5, variant: "Double shot", image: pickCoffeeImage(2), storeFilter: "cafe", description: "Bold, full-bodied espresso pulled fresh.", tags: ["espresso", "hot"] },
  { name: "Cappuccino", category: "Beverages", brand: "Philz", price: 4.5, variant: "12oz", image: pickCoffeeImage(3), storeFilter: "cafe", description: "Espresso with steamed milk and thick foam.", tags: ["cappuccino"] },
  { name: "Vanilla Latte", category: "Beverages", brand: "Starbucks", price: 4.95, variant: "Grande 16oz", image: pickCoffeeImage(4), storeFilter: "cafe", description: "Espresso with steamed milk and vanilla syrup.", tags: ["latte"], discountPercent: 15 },
  { name: "Iced Caramel Macchiato", category: "Beverages", brand: "Starbucks", price: 5.45, variant: "Grande 16oz", image: pickCoffeeImage(5), storeFilter: "cafe", description: "Espresso poured over vanilla, milk and caramel.", tags: ["iced", "caramel"] },

  // Drinks / Soda
  { name: "Coca-Cola", category: "Drinks", brand: "Coca-Cola", price: 2.5, variant: "20oz bottle", image: pickDrinkImage(0), storeFilter: "grocery", description: "Classic Coca-Cola, ice cold.", tags: ["soda", "cold"] },
  { name: "Diet Coke", category: "Drinks", brand: "Coca-Cola", price: 2.5, variant: "20oz bottle", image: pickDrinkImage(1), storeFilter: "grocery", description: "No calorie cola.", tags: ["soda", "diet"], discountPercent: 10 },
  { name: "Sprite", category: "Drinks", brand: "Coca-Cola", price: 2.5, variant: "20oz bottle", image: pickDrinkImage(2), storeFilter: "grocery", description: "Lemon-lime soda.", tags: ["soda"] },
  { name: "Pepsi", category: "Drinks", brand: "PepsiCo", price: 2.45, variant: "20oz bottle", image: pickDrinkImage(3), storeFilter: "grocery", description: "The choice of a new generation.", tags: ["soda"] },
  { name: "Mountain Dew", category: "Drinks", brand: "PepsiCo", price: 2.6, variant: "20oz bottle", image: pickDrinkImage(4), storeFilter: "grocery", description: "Citrus-flavored soda.", tags: ["soda", "citrus"] },
  { name: "Tropicana Orange Juice", category: "Drinks", brand: "Tropicana", price: 4.99, variant: "59oz", image: pickDrinkImage(5), storeFilter: "grocery", description: "100% pure orange juice, not from concentrate.", tags: ["juice", "breakfast"] },
  { name: "Smartwater", category: "Drinks", brand: "Smartwater", price: 2.49, variant: "1L", image: pickDrinkImage(6), storeFilter: "grocery", description: "Vapor-distilled water with electrolytes.", tags: ["water"] },
  { name: "Red Bull Energy Drink", category: "Drinks", brand: "Red Bull", price: 3.99, variant: "12oz can", image: pickDrinkImage(7), storeFilter: "grocery", description: "Energy drink with caffeine and taurine.", tags: ["energy"], discountPercent: 20 },

  // Snacks
  { name: "Lay's Classic Potato Chips", category: "Snacks", brand: "Lay's", price: 4.49, variant: "8oz bag", image: pickSnackImage(0), storeFilter: "grocery", description: "Classic salted potato chips.", tags: ["chips", "salty"] },
  { name: "Doritos Nacho Cheese", category: "Snacks", brand: "Doritos", price: 4.99, variant: "9.25oz", image: pickSnackImage(1), storeFilter: "grocery", description: "Bold nacho-cheese flavored tortilla chips.", tags: ["chips", "cheese"] },
  { name: "Cheetos Crunchy", category: "Snacks", brand: "Cheetos", price: 3.99, variant: "8.5oz", image: pickSnackImage(2), storeFilter: "grocery", description: "Baked crunchy cheese snacks.", tags: ["cheese", "kids"] },
  { name: "Pringles Original", category: "Snacks", brand: "Pringles", price: 2.99, variant: "5.5oz can", image: pickSnackImage(3), storeFilter: "grocery", description: "Stackable potato crisps.", tags: ["chips"] },
  { name: "Kit Kat", category: "Candy", brand: "Hershey's", price: 1.99, variant: "1.5oz bar", image: pickSnackImage(4), storeFilter: "convenience_store", description: "Crispy wafer in milk chocolate.", tags: ["chocolate", "candy"] },
  { name: "Snickers Bar", category: "Candy", brand: "Mars", price: 1.99, variant: "1.86oz", image: pickSnackImage(5), storeFilter: "convenience_store", description: "Peanut, nougat, caramel and milk chocolate.", tags: ["chocolate"] },
  { name: "M&M's Peanut", category: "Candy", brand: "Mars", price: 2.49, variant: "1.74oz bag", image: pickSnackImage(0), storeFilter: "convenience_store", description: "Colorful candy-coated chocolate.", tags: ["candy"] },

  // Food / Hot
  { name: "Cheese Pizza Slice", category: "HotFoods", brand: "Slice House", price: 4.5, variant: "Large slice", image: pickFoodImage(0), storeFilter: "restaurant", description: "Hand-tossed cheese pizza by the slice.", tags: ["pizza", "lunch"] },
  { name: "Pepperoni Pizza Slice", category: "HotFoods", brand: "Slice House", price: 4.99, variant: "Large slice", image: pickFoodImage(1), storeFilter: "restaurant", description: "Classic pepperoni pizza slice.", tags: ["pizza"], discountPercent: 25 },
  { name: "Cheeseburger", category: "HotFoods", brand: "Shake Shack", price: 8.95, variant: "Single", image: pickFoodImage(2), storeFilter: "restaurant", description: "American cheese, lettuce, tomato, ShackSauce.", tags: ["burger"] },
  { name: "French Fries", category: "HotFoods", brand: "Shake Shack", price: 4.25, variant: "Regular", image: pickFoodImage(3), storeFilter: "restaurant", description: "Crispy crinkle-cut fries.", tags: ["fries"] },
  { name: "Caesar Salad", category: "HotFoods", brand: "Sweetgreen", price: 11.95, variant: "Regular", image: pickFoodImage(4), storeFilter: "restaurant", description: "Romaine, parmesan, croutons, classic caesar.", tags: ["salad", "healthy"] },
  { name: "Chicken Burrito Bowl", category: "HotFoods", brand: "Chipotle", price: 10.5, variant: "Regular", image: pickFoodImage(5), storeFilter: "restaurant", description: "Grilled chicken, rice, beans, salsa, guac.", tags: ["mexican", "healthy"] },
  { name: "Avocado Toast", category: "HotFoods", brand: "Réveille", price: 12.0, variant: "Single slice", image: pickFoodImage(6), storeFilter: "cafe", description: "Sourdough, smashed avocado, chili flakes.", tags: ["breakfast", "trendy"], discountPercent: 10 },

  // Bakery
  { name: "Almond Croissant", category: "BakeryPackaged", brand: "Tartine", price: 5.5, variant: "Single", image: pickFoodImage(7), storeFilter: "bakery", description: "Flaky croissant filled with almond cream.", tags: ["pastry", "breakfast"] },
  { name: "Sourdough Bread", category: "BakeryPackaged", brand: "Tartine", price: 9.0, variant: "Loaf", image: pickFoodImage(8), storeFilter: "bakery", description: "San Francisco classic country loaf.", tags: ["bread", "fermented"] },

  // Frozen
  { name: "Ben & Jerry's Cherry Garcia", category: "Frozen", brand: "Ben & Jerry's", price: 6.49, variant: "Pint", image: pickFoodImage(9), storeFilter: "grocery", description: "Cherry ice cream with fudge flakes.", tags: ["ice-cream"] },

  // Personal care / OTC
  { name: "Tylenol Extra Strength", category: "OTCMed", brand: "Tylenol", price: 9.99, variant: "100 ct", image: pickFoodImage(10), storeFilter: "pharmacy", description: "Acetaminophen 500mg pain reliever.", tags: ["pain-relief"] },
  { name: "Advil Liqui-Gels", category: "OTCMed", brand: "Advil", price: 11.49, variant: "80 ct", image: pickFoodImage(11), storeFilter: "pharmacy", description: "Ibuprofen 200mg liqui-gels.", tags: ["pain-relief"] },
  { name: "Colgate Toothpaste", category: "PersonalCare", brand: "Colgate", price: 3.99, variant: "6oz", image: pickFoodImage(12), storeFilter: "pharmacy", description: "Cavity protection fluoride toothpaste.", tags: ["dental"] },
];

export const MOCK_PRODUCTS: MockProduct[] = PRODUCT_DEFS.map((def, idx) => {
  const store = storeFor(def.storeFilter);
  const finalPrice = def.discountPercent
    ? +(def.price * (1 - def.discountPercent / 100)).toFixed(2)
    : def.price;
  const stockQuantity = randInt(0, 200);
  const stockStatus: "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK" =
    stockQuantity === 0 ? "OUT_OF_STOCK" : stockQuantity < 5 ? "LOW_STOCK" : "IN_STOCK";
  return {
    _id: newId("prod_"),
    productId: newId("pid_"),
    name: def.name,
    description: def.description,
    category: def.category,
    sizeOrVariant: def.variant,
    brand: def.brand,
    price: finalPrice,
    currency: "USD",
    sku: `SKU-${(idx + 1).toString().padStart(4, "0")}`,
    upc: makeUPC(idx + 1),
    barcode: makeUPC(idx + 1),
    tags: def.tags,
    images: [def.image, picsum(`prod-${idx}`, 600, 600)],
    image: def.image,
    storeId: store._id,
    stock: { quantity: stockQuantity, status: stockStatus },
    isCoreCatalog: true,
    isVerified: true,
    isFavorited: idx % 5 === 0,
    isPromotional: def.discountPercent != null,
    discount: def.discountPercent
      ? { percent: def.discountPercent, badgeText: `${def.discountPercent}% OFF`, originalPrice: def.price }
      : undefined,
  };
});

export function getProductById(id: string): MockProduct | undefined {
  return MOCK_PRODUCTS.find((p) => p._id === id || p.productId === id);
}

export function getProductsByStore(storeId: string): MockProduct[] {
  return MOCK_PRODUCTS.filter((p) => p.storeId === storeId);
}

export function getProductsByCategory(category: ProductCategory): MockProduct[] {
  return MOCK_PRODUCTS.filter((p) => p.category === category);
}

export function searchProducts(query: string): MockProduct[] {
  const q = query.toLowerCase().trim();
  if (!q) return [];
  return MOCK_PRODUCTS.filter(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      p.brand?.toLowerCase().includes(q) ||
      p.tags?.some((t) => t.toLowerCase().includes(q)) ||
      p.description?.toLowerCase().includes(q)
  );
}

// Expose a few derived helpers used by the home / deal mocks
export function getPromotionalProducts(): MockProduct[] {
  return MOCK_PRODUCTS.filter((p) => p.discount);
}
