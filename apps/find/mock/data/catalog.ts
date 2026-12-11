/**
 * Master demo catalog: stores, products, categories, banners.
 *
 * Everything here is invented but shaped exactly like the real backend
 * payloads (see `packages/shared-types`), so the existing screens, mappers
 * and components render it without any special-casing.
 */

import type { ICategory } from "@adipeli/shared-types/src/category";
import { ProductCategory, type IProduct } from "@adipeli/shared-types/src/product";
import { StoreStatus, type IStore } from "@adipeli/shared-types/src/store";

import { MOCK_HOME_COORDS } from "../config";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Deterministic pseudo-random distance so the UI looks natural but stable
 * across re-renders (a jittering list would look broken).
 */
function distanceFor(index: number): number {
  const meters = 320 + index * 410 + (index % 5) * 130;
  return meters;
}

function formatDistance(meters: number): string {
  const miles = meters / 1609.34;
  return miles < 0.1 ? `${Math.round(meters)} m` : `${miles.toFixed(1)} mi`;
}

function durationFor(meters: number): string {
  const minutes = Math.max(2, Math.round((meters / 1609.34 / 18) * 60));
  return `${minutes} min drive`;
}

/** Coordinates spread around the home point so the map screens have pins. */
function coordsFor(index: number): [number, number] {
  const angle = (index * 137.5 * Math.PI) / 180;
  const radiusDegrees = 0.004 + index * 0.0022;
  return [
    Number((MOCK_HOME_COORDS.lng + Math.cos(angle) * radiusDegrees).toFixed(6)),
    Number((MOCK_HOME_COORDS.lat + Math.sin(angle) * radiusDegrees).toFixed(6)),
  ];
}

export const OPENING_HOURS_ALL_DAY = [
  { day: "monday", is24hr: true },
  { day: "tuesday", is24hr: true },
  { day: "wednesday", is24hr: true },
  { day: "thursday", is24hr: true },
  { day: "friday", is24hr: true },
  { day: "saturday", is24hr: true },
  { day: "sunday", is24hr: true },
];

export const OPENING_HOURS_STANDARD = [
  { day: "monday", open: "07:00", close: "22:00" },
  { day: "tuesday", open: "07:00", close: "22:00" },
  { day: "wednesday", open: "07:00", close: "22:00" },
  { day: "thursday", open: "07:00", close: "22:00" },
  { day: "friday", open: "07:00", close: "23:00" },
  { day: "saturday", open: "08:00", close: "23:00" },
  { day: "sunday", open: "09:00", close: "20:00" },
];

// ---------------------------------------------------------------------------
// Stores
// ---------------------------------------------------------------------------

type StoreSeed = {
  name: string;
  storeType: NonNullable<IStore["storeType"]>;
  category: string;
  logo: string;
  promoLabel?: string;
  isStreakPartner?: boolean;
  gasPrices?: Partial<{
    regularCash: number;
    regularCredit: number;
    midgradeCash: number;
    midgradeCredit: number;
    dieselCash: number;
    dieselCredit: number;
  }>;
};

const STORE_SEEDS: StoreSeed[] = [
  {
    name: "Victoria Convenience Store",
    storeType: "convenience_store",
    category: "Convenience Store",
    logo: "https://images.unsplash.com/photo-1604719312566-8912e9227c6a?w=800&q=80",
    promoLabel: "Free Coffee",
    isStreakPartner: true,
  },
  {
    name: "Hockley Express Mart",
    storeType: "convenience_store",
    category: "Convenience Store",
    logo: "https://images.unsplash.com/photo-1578916171728-46686eac8d58?w=800&q=80",
    promoLabel: "10% Off",
  },
  {
    name: "Shell Lady Bay Service Station",
    storeType: "gas_station",
    category: "Gas Station",
    logo: "https://images.unsplash.com/photo-1545262810-77515befe149?w=800&q=80",
    gasPrices: {
      regularCash: 1.42,
      regularCredit: 1.47,
      midgradeCash: 1.55,
      midgradeCredit: 1.61,
      dieselCash: 1.63,
      dieselCredit: 1.69,
    },
  },
  {
    name: "BP Nottingham Road",
    storeType: "gas_station",
    category: "Gas Station",
    logo: "https://images.unsplash.com/photo-1527018601619-a508a2be00cd?w=800&q=80",
    gasPrices: {
      regularCash: 1.39,
      regularCredit: 1.45,
      midgradeCash: 1.51,
      midgradeCredit: 1.58,
      dieselCash: 1.6,
      dieselCredit: 1.66,
    },
  },
  {
    name: "The Beeston Grocery Co.",
    storeType: "grocery",
    category: "Grocery",
    logo: "https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&q=80",
    promoLabel: "Fresh Deals",
    isStreakPartner: true,
  },
  {
    name: "Greenfields Pharmacy",
    storeType: "pharmacy",
    category: "Pharmacy",
    logo: "https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=800&q=80",
  },
  {
    name: "Daily Grind Coffee House",
    storeType: "restaurant",
    category: "Coffee",
    logo: "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=800&q=80",
    promoLabel: "Free Coffee",
    isStreakPartner: true,
  },
  {
    name: "Meadow Lane Snacks & More",
    storeType: "convenience_store",
    category: "Convenience Store",
    logo: "https://images.unsplash.com/photo-1567449303078-57ad995bd329?w=800&q=80",
  },
  {
    name: "Wollaton Park Market",
    storeType: "grocery",
    category: "Grocery",
    logo: "https://images.unsplash.com/photo-1607349913338-fca6f7fc42d0?w=800&q=80",
    promoLabel: "2 for 1",
  },
  {
    name: "City Centre Pharmacy Plus",
    storeType: "pharmacy",
    category: "Pharmacy",
    logo: "https://images.unsplash.com/photo-1631549916768-4119b2e5f926?w=800&q=80",
  },
  {
    name: "Trent Bridge Retail Store",
    storeType: "retail",
    category: "Retail",
    logo: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=800&q=80",
  },
];

export type MockStore = IStore & {
  _distanceMeters: number;
  _distanceText: string;
  _durationSeconds: number;
  _durationText: string;
  effectiveGasStationPrices?: {
    regularCash?: number;
    regularCredit?: number;
    midgradeCash?: number;
    midgradeCredit?: number;
    dieselCash?: number;
    dieselCredit?: number;
  };
  effectiveGasStationPrice?: number;
};

export const MOCK_STORES: MockStore[] = STORE_SEEDS.map((seed, index): MockStore => {
  const distance = distanceFor(index);
  const [lng, lat] = coordsFor(index);
  const isGas = seed.storeType === "gas_station";
  const gasPrices = seed.gasPrices;

  return {
    _id: `mock-store-${String(index + 1).padStart(3, "0")}`,
    ownerId: `mock-owner-${String(index + 1).padStart(3, "0")}`,
    name: seed.name,
    category: seed.category,
    categories: [seed.category],
    storeType: seed.storeType,
    description: `${seed.name} — your local ${seed.category.toLowerCase()} with everyday essentials, snacks, drinks and household items.`,
    location: {
      address: `${12 + index * 3} ${["Victoria Rd", "Hockley St", "Lady Bay Rd", "Nottingham Rd", "Beeston Ave"][index % 5]}, Nottingham, NG${1 + index} 2EW`,
      addressLine1: `${12 + index * 3} ${["Victoria Rd", "Hockley St", "Lady Bay Rd", "Nottingham Rd", "Beeston Ave"][index % 5]}`,
      city: "Nottingham",
      state: "NG",
      zip: `NG${1 + index} 2EW`,
      geo: { type: "Point", coordinates: [lng, lat] },
    },
    photos: [seed.logo],
    verified: true,
    status: StoreStatus.ACTIVE,
    rating: {
      avg: Number((4.1 + (index % 8) * 0.1).toFixed(1)),
      count: 120 + index * 37,
    },
    openingHours: index % 3 === 0 ? OPENING_HOURS_ALL_DAY : OPENING_HOURS_STANDARD,
    isStreakPartner: !!seed.isStreakPartner,
    promoLabel: seed.promoLabel,
    streakConfig: seed.isStreakPartner
      ? { aliases: ["coffee", "latte", "americano"], maxRedemptionValue: 5 }
      : undefined,
    gasStationPrice: isGas ? gasPrices?.regularCash : undefined,
    gasStationPriceUnit: isGas ? "LTR" : undefined,
    gasStationPriceRegularCash: gasPrices?.regularCash,
    gasStationPriceRegularCredit: gasPrices?.regularCredit,
    gasStationPriceMidgradeCash: gasPrices?.midgradeCash,
    gasStationPriceMidgradeCredit: gasPrices?.midgradeCredit,
    gasStationPriceDieselCash: gasPrices?.dieselCash,
    gasStationPriceDieselCredit: gasPrices?.dieselCredit,
    effectiveGasStationPrices: gasPrices,
    effectiveGasStationPrice: gasPrices?.regularCash,
    createdAt: new Date("2025-01-12T09:00:00.000Z"),
    updatedAt: new Date("2026-11-30T18:20:00.000Z"),
    _distanceMeters: distance,
    _distanceText: formatDistance(distance),
    _durationSeconds: Math.round(distance / 1.4),
    _durationText: durationFor(distance),
  };
});

export function getStoreById(storeId?: string | null): MockStore | undefined {
  if (!storeId) return undefined;
  return MOCK_STORES.find((store) => store._id === storeId);
}

// ---------------------------------------------------------------------------
// Product catalog
// ---------------------------------------------------------------------------

type ProductSeed = {
  name: string;
  brand: string;
  category: IProduct["category"];
  price: number;
  image: string;
  sizeOrVariant?: string;
  description?: string;
  isPromotional?: boolean;
  promoBadge?: string;
  coinReward?: number;
};

const PRODUCT_SEEDS: ProductSeed[] = [
  {
    name: "Coca-Cola Classic",
    brand: "Coca-Cola",
    category: ProductCategory.Drinks,
    price: 1.65,
    image: "https://images.unsplash.com/photo-1554866585-cd94860890b7?w=600&q=80",
    sizeOrVariant: "330ml can",
    isPromotional: true,
    promoBadge: "Spend $5",
    coinReward: 50,
  },
  {
    name: "Lay's Classic Salted",
    brand: "Lay's",
    category: ProductCategory.Snacks,
    price: 2.2,
    image: "https://images.unsplash.com/photo-1566478989037-eec170784d0b?w=600&q=80",
    sizeOrVariant: "150g",
    isPromotional: true,
    promoBadge: "Spend $8",
    coinReward: 80,
  },
  {
    name: "Kinder Bueno",
    brand: "Kinder",
    category: ProductCategory.Candy,
    price: 1.1,
    image: "https://images.unsplash.com/photo-1582058091505-f87a2e55a40f?w=600&q=80",
    sizeOrVariant: "43g",
  },
  {
    name: "Starbucks Frappuccino",
    brand: "Starbucks",
    category: ProductCategory.Drinks,
    price: 3.45,
    image: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=600&q=80",
    sizeOrVariant: "250ml",
    isPromotional: true,
    promoBadge: "Spend $12",
    coinReward: 120,
  },
  {
    name: "Hovis Wholemeal Bread",
    brand: "Hovis",
    category: ProductCategory.BakeryPackaged,
    price: 2.55,
    image: "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=600&q=80",
    sizeOrVariant: "800g loaf",
  },
  {
    name: "Cathedral City Cheddar",
    brand: "Cathedral City",
    category: ProductCategory.BakeryPackaged,
    price: 4.2,
    image: "https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?w=600&q=80",
    sizeOrVariant: "350g",
  },
  {
    name: "Ben & Jerry's Cookie Dough",
    brand: "Ben & Jerry's",
    category: ProductCategory.Frozen,
    price: 5.5,
    image: "https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=600&q=80",
    sizeOrVariant: "465ml",
    isPromotional: true,
    promoBadge: "Spend $15",
    coinReward: 150,
  },
  {
    name: "Nurofen Express",
    brand: "Nurofen",
    category: ProductCategory.OTCMed,
    price: 4.99,
    image: "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=600&q=80",
    sizeOrVariant: "16 tablets",
  },
  {
    name: "Colgate Total Advanced",
    brand: "Colgate",
    category: ProductCategory.PersonalCare,
    price: 3.25,
    image: "https://images.unsplash.com/photo-1559591937-abc3a5b0a7c8?w=600&q=80",
    sizeOrVariant: "75ml",
  },
  {
    name: "Fairy Ultra Dish Soap",
    brand: "Fairy",
    category: ProductCategory.Household,
    price: 2.85,
    image: "https://images.unsplash.com/photo-1585421514738-01798e348b17?w=600&q=80",
    sizeOrVariant: "450ml",
  },
  {
    name: "Red Bull Energy Drink",
    brand: "Red Bull",
    category: ProductCategory.Drinks,
    price: 1.95,
    image: "https://images.unsplash.com/photo-1613214150384-4f9c9dcb1e5e?w=600&q=80",
    sizeOrVariant: "250ml",
    isPromotional: true,
    promoBadge: "Spend $10",
    coinReward: 100,
  },
  {
    name: "Cadbury Dairy Milk",
    brand: "Cadbury",
    category: ProductCategory.Candy,
    price: 1.85,
    image: "https://images.unsplash.com/photo-1511381939415-e44015466834?w=600&q=80",
    sizeOrVariant: "180g",
  },
  {
    name: "Sensodyne Repair & Protect",
    brand: "Sensodyne",
    category: ProductCategory.PersonalCare,
    price: 5.49,
    image: "https://images.unsplash.com/photo-1607613009820-a29f7bb81c04?w=600&q=80",
    sizeOrVariant: "75ml",
  },
  {
    name: "Volvic Natural Water",
    brand: "Volvic",
    category: ProductCategory.Drinks,
    price: 1.25,
    image: "https://images.unsplash.com/photo-1523362628745-0c100150b504?w=600&q=80",
    sizeOrVariant: "1.5L",
  },
  {
    name: "Walkers Sensations",
    brand: "Walkers",
    category: ProductCategory.Snacks,
    price: 2.65,
    image: "https://images.unsplash.com/photo-1599490659213-e2b9527bd087?w=600&q=80",
    sizeOrVariant: "150g",
  },
  {
    name: "Müller Corner Yogurt",
    brand: "Müller",
    category: ProductCategory.BakeryPackaged,
    price: 1.45,
    image: "https://images.unsplash.com/photo-1488477181946-6428a0291777?w=600&q=80",
    sizeOrVariant: "150g",
  },
  {
    name: "Heinz Baked Beans",
    brand: "Heinz",
    category: ProductCategory.Household,
    price: 1.15,
    image: "https://images.unsplash.com/photo-1580725168883-a52f6df9e3b3?w=600&q=80",
    sizeOrVariant: "415g",
  },
  {
    name: "Monster Energy Original",
    brand: "Monster",
    category: ProductCategory.Drinks,
    price: 2.35,
    image: "https://images.unsplash.com/photo-1622543925917-763c34d1a86e?w=600&q=80",
    sizeOrVariant: "500ml",
  },
];

export type MockProduct = IProduct & {
  storeIds: string[];
  avgRating: number;
  reviewCount: number;
};

export const MOCK_PRODUCTS: MockProduct[] = PRODUCT_SEEDS.map((seed, index) => {
  const id = `mock-product-${String(index + 1).padStart(3, "0")}`;
  // Give each product a stable set of 3–5 stores so "availability" looks real.
  const storeOffset = index % MOCK_STORES.length;
  const storeIds = [0, 1, 2, 3, 4]
    .map((step) => MOCK_STORES[(storeOffset + step) % MOCK_STORES.length]._id)
    .slice(0, 3 + (index % 3));

  return {
    _id: id,
    productId: `FYN${String(100000 + index * 37)}`,
    name: seed.name,
    description:
      seed.description ??
      `${seed.name} ${seed.sizeOrVariant ?? ""} — one of the most popular picks at nearby stores. Great value, always in stock.`.trim(),
    ingredients: "See packaging for full ingredient list.",
    category: seed.category,
    sizeOrVariant: seed.sizeOrVariant,
    brand: seed.brand,
    price: seed.price,
    currency: "USD",
    sku: `SKU-${String(500000 + index * 11)}`,
    upc: String(5012345000000 + index * 137),
    barcode: String(5012345000000 + index * 137),
    dimensions: { w: 8, h: 20, d: 8 },
    weight: 350 + index * 25,
    variants: [{ key: "Pack", value: "Single" }],
    tags: [seed.brand, seed.category, "popular"],
    images: [seed.image],
    seo: { keywords: [seed.name, seed.brand, seed.category] },
    isCoreCatalog: true,
    isVerified: true,
    tag: index % 6 === 0 ? "new" : "old",
    isPromotional: !!seed.isPromotional,
    meta: {
      createdAt: new Date("2025-02-01T10:00:00.000Z"),
      updatedAt: new Date("2026-11-20T10:00:00.000Z"),
    },
    storeIds,
    avgRating: Number((4.0 + (index % 9) * 0.1).toFixed(1)),
    reviewCount: 40 + index * 23,
  };
});

export interface ProductPromoMeta {
  promoProductId: string;
  badgeLabel: string;
  coinReward: number;
  spendThreshold: number;
}

/** Promo metadata per product id, used by the promo endpoints. */
export const MOCK_PROMO_BY_PRODUCT_ID: Record<string, ProductPromoMeta> = {};
MOCK_PRODUCTS.forEach((product, index) => {
  const seed = PRODUCT_SEEDS[index];
  if (!seed.isPromotional) return;
  MOCK_PROMO_BY_PRODUCT_ID[product._id] = {
    promoProductId: `mock-promo-${String(index + 1).padStart(3, "0")}`,
    badgeLabel: seed.promoBadge ?? "Spend $10",
    coinReward: seed.coinReward ?? 100,
    spendThreshold: Number((seed.promoBadge ?? "Spend $10").replace(/[^0-9.]/g, "")) || 10,
  };
});

export function getProductById(productId?: string | null): MockProduct | undefined {
  if (!productId) return undefined;
  return (
    MOCK_PRODUCTS.find((product) => product._id === productId) ??
    MOCK_PRODUCTS.find((product) => product.productId === productId) ??
    MOCK_PRODUCTS.find((product) => product.upc === productId)
  );
}

export function getProductByUpc(upc?: string | null): MockProduct | undefined {
  if (!upc) return undefined;
  return MOCK_PRODUCTS.find((product) => product.upc === String(upc).trim());
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

export const MOCK_CATEGORIES: ICategory[] = [
  {
    _id: "mock-cat-grocery",
    name: "Grocery",
    type: "store",
    icon: "basket",
    bgGradient: "#FFE8D6",
    illustrationKey: "grocery",
    filterKey: "grocery",
    sortOrder: 1,
  },
  {
    _id: "mock-cat-snacks",
    name: "Snacks",
    type: "store",
    icon: "cookie",
    bgGradient: "#FFF0D9",
    illustrationKey: "snacks",
    filterKey: "snacks",
    sortOrder: 2,
  },
  {
    _id: "mock-cat-bakery",
    name: "Bakery",
    type: "store",
    icon: "bread",
    bgGradient: "#FDEBD8",
    illustrationKey: "bakery",
    filterKey: "bakery",
    sortOrder: 3,
  },
  {
    _id: "mock-cat-dairy",
    name: "Dairy",
    type: "store",
    icon: "milk",
    bgGradient: "#EAF4FF",
    illustrationKey: "dairy",
    filterKey: "dairy",
    sortOrder: 4,
  },
  {
    _id: "mock-cat-drinks",
    name: "Drinks",
    type: "store",
    icon: "cup",
    bgGradient: "#E8F7F1",
    illustrationKey: "drinks",
    filterKey: "drinks",
    sortOrder: 5,
  },
  {
    _id: "mock-cat-coffee",
    name: "Coffee",
    type: "store",
    icon: "coffee",
    bgGradient: "#F5E9DC",
    illustrationKey: "coffee",
    filterKey: "coffee",
    sortOrder: 6,
  },
  {
    _id: "mock-cat-sweets",
    name: "Sweets",
    type: "store",
    icon: "candy",
    bgGradient: "#FFE9F1",
    illustrationKey: "sweets",
    filterKey: "sweets",
    sortOrder: 7,
  },
  {
    _id: "mock-cat-frozen",
    name: "Frozen",
    type: "store",
    icon: "snow",
    bgGradient: "#EAF0FF",
    illustrationKey: "frozen",
    filterKey: "frozen",
    sortOrder: 8,
  },
];

// ---------------------------------------------------------------------------
// Banners
// ---------------------------------------------------------------------------

export const MOCK_BANNERS = [
  {
    id: "mock-banner-1",
    title: "Flash Sale — up to 40% off",
    imageUrl:
      "https://images.unsplash.com/photo-1607083206968-13611e3d76db?w=1200&q=80",
    link: "top-deals-list",
  },
  {
    id: "mock-banner-2",
    title: "Free coffee with Coffee Streak",
    imageUrl:
      "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=1200&q=80",
    link: "coffee-streak",
  },
  {
    id: "mock-banner-3",
    title: "Earn coins on every receipt",
    imageUrl:
      "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=1200&q=80",
    link: "rewards",
  },
];

/** Home store filter chips. */
export const MOCK_STORE_FILTERS = [
  { key: "all", label: "All" },
  { key: "convenience_store", label: "Convenience Store" },
  { key: "gas_station", label: "Gas Station" },
  { key: "grocery", label: "Grocery" },
  { key: "pharmacy", label: "Pharmacy" },
  { key: "restaurant", label: "Coffee" },
  { key: "retail", label: "Retail" },
];

/** Popular search chips shown before the user types. */
export const MOCK_SEARCH_TRENDING = [
  "Coca-Cola",
  "Lay's",
  "Starbucks",
  "Ben & Jerry's",
  "Coffee",
  "Energy drinks",
  "Bread",
  "Chocolate",
];
