/**
 * Mock stores — 30+ hand-picked real-world store brands that the
 * Find app already supports, each with realistic photos, addresses
 * around San Francisco, opening hours, ratings, and (for gas
 * stations) fuel prices. Plus a deterministic distance / duration
 * pair per store so the home "nearby" rail looks populated.
 */

import {
  pickCafeImage,
  pickRestaurantImage,
  pickGroceryImage,
  pickPharmacyImage,
  pickGasImage,
  pickConvenienceImage,
  picsum,
} from "./images";
import { formatDistance, formatDurationMinutes, newId, randFloat, randInt, sfCoords } from "./helpers";
import { MOCK_CATEGORIES, type MockCategory } from "./categories";

export type MockStoreType =
  | "convenience_store"
  | "dispenser"
  | "gas_station"
  | "liquor_store"
  | "smoke_store"
  | "grocery"
  | "pharmacy"
  | "restaurant"
  | "retail"
  | "other"
  | "cafe";

export interface OpeningHour {
  day: string;
  isClosed?: boolean;
  is24hr?: boolean;
  open?: string;
  close?: string;
}

export interface MockStore {
  _id: string;
  ownerId: string;
  name: string;
  category?: string;
  categories?: string[];
  storeType?: MockStoreType;
  gasStationPrice?: number;
  gasStationPriceUnit?: "LTR" | "GALLON";
  gasStationPriceRegularCash?: number;
  gasStationPriceRegularCredit?: number;
  gasStationPriceMidgradeCash?: number;
  gasStationPriceMidgradeCredit?: number;
  gasStationPriceDieselCash?: number;
  gasStationPriceDieselCredit?: number;
  effectiveGasStationPrice?: number;
  effectiveGasStationPrices?: {
    regularCash?: number;
    regularCredit?: number;
    midgradeCash?: number;
    midgradeCredit?: number;
    dieselCash?: number;
    dieselCredit?: number;
  };
  description?: string;
  location: {
    address?: string;
    addressLine1?: string;
    city?: string;
    state?: string;
    zip?: string;
    geo?: { type?: string; coordinates?: number[] };
  };
  photos?: string[];
  verified: boolean;
  status: "active" | "inactive" | "suspended";
  rating?: { avg: number; count: number };
  openingHours?: OpeningHour[];
  isStreakPartner?: boolean;
  promoLabel?: string;
  /** Filled in by getNearestStores / nearby mocks. */
  __distanceMeters?: number;
  __distanceText?: string;
  __durationSeconds?: number;
  __durationText?: string;
}

const DEFAULT_HOURS: OpeningHour[] = [
  { day: "monday", open: "07:00", close: "22:00" },
  { day: "tuesday", open: "07:00", close: "22:00" },
  { day: "wednesday", open: "07:00", close: "22:00" },
  { day: "thursday", open: "07:00", close: "22:00" },
  { day: "friday", open: "07:00", close: "23:00" },
  { day: "saturday", open: "08:00", close: "23:00" },
  { day: "sunday", open: "08:00", close: "21:00" },
];

const HOURS_24_7: OpeningHour[] = Array.from({ length: 7 }, (_, i) => ({
  day: ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"][i],
  is24hr: true,
}));

function categoryByFilter(key: string): MockCategory | undefined {
  return MOCK_CATEGORIES.find((c) => c.filterKey === key);
}

function buildStore(input: {
  name: string;
  storeType: MockStoreType;
  filterKey: string;
  image: string;
  extraImages?: string[];
  address?: string;
  rating?: number;
  reviewCount?: number;
  isStreakPartner?: boolean;
  promoLabel?: string;
  open247?: boolean;
  description?: string;
}): MockStore {
  const [lng, lat] = sfCoords(input.name.length + input.name.charCodeAt(0));
  const cat = categoryByFilter(input.filterKey);
  const categories = [input.filterKey, ...(cat ? [cat.name.toLowerCase()] : [])];
  const rating = input.rating ?? randFloat(4.0, 4.9, 1);
  const reviewCount = input.reviewCount ?? randInt(60, 1200);

  const store: MockStore = {
    _id: newId("store_"),
    ownerId: newId("user_"),
    name: input.name,
    category: input.filterKey,
    categories,
    storeType: input.storeType,
    description: input.description,
    location: {
      address: input.address ?? "Market St, San Francisco, CA",
      addressLine1: input.address ?? "100 Market St",
      city: "San Francisco",
      state: "CA",
      zip: "94103",
      geo: { type: "Point", coordinates: [lng, lat] },
    },
    photos: [input.image, ...(input.extraImages ?? [])],
    verified: true,
    status: "active",
    rating: { avg: rating, count: reviewCount },
    openingHours: input.open247 ? HOURS_24_7 : DEFAULT_HOURS,
    isStreakPartner: !!input.isStreakPartner,
    promoLabel: input.promoLabel,
  };

  if (input.storeType === "gas_station") {
    const regular = randFloat(3.45, 5.2, 2);
    const midgrade = +(regular + randFloat(0.2, 0.4, 2)).toFixed(2);
    const diesel = +(regular + randFloat(0.1, 0.3, 2)).toFixed(2);
    const effective = +(regular - randFloat(0.05, 0.25, 2)).toFixed(2);
    store.gasStationPrice = effective;
    store.gasStationPriceUnit = "GALLON";
    store.gasStationPriceRegularCash = regular;
    store.gasStationPriceRegularCredit = +(regular + 0.1).toFixed(2);
    store.gasStationPriceMidgradeCash = midgrade;
    store.gasStationPriceMidgradeCredit = +(midgrade + 0.1).toFixed(2);
    store.gasStationPriceDieselCash = diesel;
    store.gasStationPriceDieselCredit = +(diesel + 0.1).toFixed(2);
    store.effectiveGasStationPrice = effective;
    store.effectiveGasStationPrices = {
      regularCash: regular,
      regularCredit: +(regular + 0.1).toFixed(2),
      midgradeCash: midgrade,
      midgradeCredit: +(midgrade + 0.1).toFixed(2),
      dieselCash: diesel,
      dieselCredit: +(diesel + 0.1).toFixed(2),
    };
  }

  return store;
}

const STORE_BLUEPRINTS: Array<Parameters<typeof buildStore>[0]> = [
  // Cafes (streak partners)
  { name: "Blue Bottle Coffee", storeType: "cafe", filterKey: "cafe", image: pickCafeImage(0), isStreakPartner: true, promoLabel: "Free Coffee", description: "Single-origin pour-over coffee, freshly roasted beans." },
  { name: "Peet's Coffee", storeType: "cafe", filterKey: "cafe", image: pickCafeImage(1), isStreakPartner: true, promoLabel: "Free Coffee", description: "Handcrafted espresso drinks and pastries." },
  { name: "Starbucks Reserve", storeType: "cafe", filterKey: "cafe", image: pickCafeImage(2), promoLabel: "10% Off", description: "Reserve roastery and tasting room." },
  { name: "Philz Coffee", storeType: "cafe", filterKey: "cafe", image: pickCafeImage(3), isStreakPartner: true, description: "Custom-blended mint mojito coffee, Mission-style." },
  { name: "Sightglass Coffee", storeType: "cafe", filterKey: "cafe", image: pickCafeImage(4), isStreakPartner: true, description: "Two-story roastery and cafe in SoMa." },
  { name: "Verve Coffee Roasters", storeType: "cafe", filterKey: "cafe", image: pickCafeImage(5), description: "Farm-to-cup specialty coffee." },
  { name: "Réveille Coffee Co.", storeType: "cafe", filterKey: "cafe", image: pickCafeImage(6), isStreakPartner: true, description: "Castro neighborhood staple." },
  { name: "Saint Frank Coffee", storeType: "cafe", filterKey: "cafe", image: pickCafeImage(7), isStreakPartner: true, description: "Russian Hill coffee bar." },

  // Gas stations
  { name: "Shell Gas", storeType: "gas_station", filterKey: "gas_station", image: pickGasImage(0), open247: true, description: "Shell V-Power NiTRO+ premium gas." },
  { name: "Chevron", storeType: "gas_station", filterKey: "gas_station", image: pickGasImage(1), open247: true, description: "Chevron with Techron fuel." },
  { name: "76 Gas Station", storeType: "gas_station", filterKey: "gas_station", image: pickGasImage(2), open247: true, description: "76 quality fuel, conveniently located." },
  { name: "Valero", storeType: "gas_station", filterKey: "gas_station", image: pickGasImage(3), open247: true, description: "Valero quality fuel station." },
  { name: "ARCO", storeType: "gas_station", filterKey: "gas_station", image: pickGasImage(0), open247: true, description: "ARCO low-cost gas." },
  { name: "Mobil", storeType: "gas_station", filterKey: "gas_station", image: pickGasImage(1), open247: true, description: "Mobil Synergy fuel." },

  // Grocery
  { name: "Whole Foods Market", storeType: "grocery", filterKey: "grocery", image: pickGroceryImage(0), promoLabel: "10% Off", description: "Organic and natural grocery." },
  { name: "Trader Joe's", storeType: "grocery", filterKey: "grocery", image: pickGroceryImage(1), description: "Unique grocery items at great prices." },
  { name: "Safeway", storeType: "grocery", filterKey: "grocery", image: pickGroceryImage(2), description: "Full-service supermarket." },
  { name: "Costco Wholesale", storeType: "grocery", filterKey: "grocery", image: pickGroceryImage(3), description: "Bulk wholesale shopping." },

  // Pharmacy
  { name: "CVS Pharmacy", storeType: "pharmacy", filterKey: "pharmacy", image: pickPharmacyImage(0), open247: true, description: "Pharmacy, health and beauty." },
  { name: "Walgreens", storeType: "pharmacy", filterKey: "pharmacy", image: pickPharmacyImage(1), open247: true, description: "Pharmacy, prescriptions, photo." },
  { name: "Rite Aid", storeType: "pharmacy", filterKey: "pharmacy", image: pickPharmacyImage(2), description: "Pharmacy and wellness products." },

  // Restaurant
  { name: "Sweetgreen", storeType: "restaurant", filterKey: "restaurant", image: pickRestaurantImage(0), description: "Healthy salads and bowls." },
  { name: "Chipotle Mexican Grill", storeType: "restaurant", filterKey: "restaurant", image: pickRestaurantImage(1), description: "Fresh mexican-inspired food." },
  { name: "Shake Shack", storeType: "restaurant", filterKey: "burgers", image: pickRestaurantImage(2), promoLabel: "20% Off", description: "Modern day roadside burger joint." },
  { name: "Tartine Bakery", storeType: "restaurant", filterKey: "bakery", image: pickRestaurantImage(3), description: "Iconic SF bakery and cafe." },
  { name: "Mr. Holmes Bakehouse", storeType: "restaurant", filterKey: "bakery", image: pickRestaurantImage(4), description: "Famous for cruffins and donuts." },
  { name: "Souvla", storeType: "restaurant", filterKey: "restaurant", image: pickRestaurantImage(5), description: "Greek-inspired rotisserie." },
  { name: "Nopa", storeType: "restaurant", filterKey: "restaurant", image: pickRestaurantImage(6), description: "Wood-fired California cuisine." },
  { name: "Burma Superstar", storeType: "restaurant", filterKey: "restaurant", image: pickRestaurantImage(7), description: "Burmese cuisine in the Richmond." },

  // Convenience
  { name: "7-Eleven", storeType: "convenience_store", filterKey: "convenience_store", image: pickConvenienceImage(0), open247: true, description: "Open 24/7 convenience store." },
  { name: "Walgreens Express", storeType: "convenience_store", filterKey: "convenience_store", image: pickConvenienceImage(1), open247: true, description: "Quick-stop convenience." },
  { name: "Corner Market", storeType: "convenience_store", filterKey: "convenience_store", image: pickConvenienceImage(2), description: "Local corner store." },
];

export const MOCK_STORES: MockStore[] = STORE_BLUEPRINTS.map((bp) => buildStore(bp));

/** Lazily add deterministic distance/duration fields. */
export function withDistance(store: MockStore, userLat: number, userLng: number): MockStore {
  const [lng, lat] = store.location.geo?.coordinates ?? [-122.4194, 37.7749];
  const dx = (lng - userLng) * 111 * Math.cos((userLat * Math.PI) / 180);
  const dy = (lat - userLat) * 111;
  const meters = Math.max(150, Math.round(Math.sqrt(dx * dx + dy * dy) * 1000));
  return {
    ...store,
    __distanceMeters: meters,
    __distanceText: formatDistance(meters),
    __durationSeconds: Math.max(60, Math.round((meters / 1000) * 120)),
    __durationText: formatDurationMinutes(meters),
  };
}

export function getStoreById(id: string): MockStore | undefined {
  return MOCK_STORES.find((s) => s._id === id);
}

export function getStreakPartnerStores(): MockStore[] {
  return MOCK_STORES.filter((s) => s.isStreakPartner);
}

export function getStoresByCategory(filterKey: string): MockStore[] {
  return MOCK_STORES.filter((s) => s.storeType === filterKey || s.category === filterKey);
}

export function getStoresByFilterKey(filterKey: string): MockStore[] {
  return MOCK_STORES.filter((s) => s.categories?.includes(filterKey) || s.storeType === filterKey);
}

// Add a few more variants that don't fit the "chain brand" model so we cross 30+ easily
const EXTRA_STORES: Array<Parameters<typeof buildStore>[0]> = [
  { name: "La Taqueria", storeType: "restaurant", filterKey: "restaurant", image: pickRestaurantImage(0), description: "Award-winning tacos in the Mission." },
  { name: "House of Prime Rib", storeType: "restaurant", filterKey: "restaurant", image: pickRestaurantImage(1), description: "Classic San Francisco prime rib." },
  { name: "Mission Chinese Food", storeType: "restaurant", filterKey: "restaurant", image: pickRestaurantImage(2), description: "Americanized Chinese cuisine." },
];

MOCK_STORES.push(...EXTRA_STORES.map((bp) => buildStore(bp)));

// Picsum fallback for any store with a broken image URL — used by
// adapters that want to ensure every card has SOME image source.
export const FALLBACK_IMAGE = picsum("fyngo-store", 800, 600);
