/**
 * Mock categories — mirrors the wire shape consumed by the home screen
 * and category-driven filters. 15+ categories spanning the categories
 * the Find app actually surfaces (coffee, gas, groceries, etc.).
 */

import { CATEGORY_EMOJI } from "./images";
import { newId } from "./helpers";

export interface MockCategory {
  _id: string;
  name: string;
  type: "store" | "products";
  icon: string;
  bgGradient: string;
  heroImageUrl?: string;
  illustrationKey?: string;
  filterKey?: string;
  sortOrder?: number;
}

const CATEGORY_DEFS: Array<{
  name: string;
  type: "store" | "products";
  illustrationKey: string;
  filterKey: string;
  icon: string;
  bgGradient: string;
}> = [
  { name: "Coffee", type: "store", illustrationKey: "coffee", filterKey: "cafe", icon: CATEGORY_EMOJI.coffee, bgGradient: "linear-gradient(180deg, #FFE0B2 0%, #FFB74D 100%)" },
  { name: "Gas", type: "store", illustrationKey: "other", filterKey: "gas_station", icon: CATEGORY_EMOJI.gas, bgGradient: "linear-gradient(180deg, #FFCDD2 0%, #EF9A9A 100%)" },
  { name: "Groceries", type: "store", illustrationKey: "grocery", filterKey: "grocery", icon: CATEGORY_EMOJI.groceries, bgGradient: "linear-gradient(180deg, #DCEDC8 0%, #A5D6A7 100%)" },
  { name: "Pharmacy", type: "store", illustrationKey: "other", filterKey: "pharmacy", icon: CATEGORY_EMOJI.pharmacy, bgGradient: "linear-gradient(180deg, #E1BEE7 0%, #BA68C8 100%)" },
  { name: "Restaurants", type: "store", illustrationKey: "other", filterKey: "restaurant", icon: CATEGORY_EMOJI.restaurants, bgGradient: "linear-gradient(180deg, #FFCCBC 0%, #FF8A65 100%)" },
  { name: "Snacks", type: "products", illustrationKey: "snacks", filterKey: "snacks", icon: CATEGORY_EMOJI.snacks, bgGradient: "linear-gradient(180deg, #FFF9C4 0%, #FFF176 100%)" },
  { name: "Drinks", type: "products", illustrationKey: "drinks", filterKey: "drinks", icon: CATEGORY_EMOJI.drinks, bgGradient: "linear-gradient(180deg, #B3E5FC 0%, #4FC3F7 100%)" },
  { name: "Bakery", type: "store", illustrationKey: "bakery", filterKey: "bakery", icon: CATEGORY_EMOJI.bakery, bgGradient: "linear-gradient(180deg, #FFE0B2 0%, #FFB74D 100%)" },
  { name: "Pizza", type: "store", illustrationKey: "other", filterKey: "pizza", icon: CATEGORY_EMOJI.pizza, bgGradient: "linear-gradient(180deg, #FFCDD2 0%, #EF9A9A 100%)" },
  { name: "Burgers", type: "store", illustrationKey: "other", filterKey: "burgers", icon: CATEGORY_EMOJI.burgers, bgGradient: "linear-gradient(180deg, #FFE0B2 0%, #FFB74D 100%)" },
  { name: "Salads", type: "store", illustrationKey: "other", filterKey: "salads", icon: CATEGORY_EMOJI.salads, bgGradient: "linear-gradient(180deg, #DCEDC8 0%, #A5D6A7 100%)" },
  { name: "Desserts", type: "store", illustrationKey: "sweets", filterKey: "desserts", icon: CATEGORY_EMOJI.desserts, bgGradient: "linear-gradient(180deg, #F8BBD0 0%, #F06292 100%)" },
  { name: "Alcohol", type: "store", illustrationKey: "other", filterKey: "liquor_store", icon: CATEGORY_EMOJI.alcohol, bgGradient: "linear-gradient(180deg, #D1C4E9 0%, #9575CD 100%)" },
  { name: "Electronics", type: "store", illustrationKey: "other", filterKey: "retail", icon: CATEGORY_EMOJI.electronics, bgGradient: "linear-gradient(180deg, #CFD8DC 0%, #90A4AE 100%)" },
  { name: "Clothing", type: "store", illustrationKey: "other", filterKey: "retail", icon: CATEGORY_EMOJI.clothing, bgGradient: "linear-gradient(180deg, #F8BBD0 0%, #F06292 100%)" },
  { name: "Candy", type: "products", illustrationKey: "sweets", filterKey: "candy", icon: CATEGORY_EMOJI.candy, bgGradient: "linear-gradient(180deg, #FFF9C4 0%, #FFF176 100%)" },
  { name: "Frozen", type: "products", illustrationKey: "frozen", filterKey: "frozen", icon: CATEGORY_EMOJI.frozen, bgGradient: "linear-gradient(180deg, #B3E5FC 0%, #4FC3F7 100%)" },
  { name: "Personal Care", type: "store", illustrationKey: "other", filterKey: "pharmacy", icon: CATEGORY_EMOJI.personal_care, bgGradient: "linear-gradient(180deg, #F8BBD0 0%, #F48FB1 100%)" },
];

export const MOCK_CATEGORIES: MockCategory[] = CATEGORY_DEFS.map((def, idx) => ({
  _id: newId("cat_"),
  name: def.name,
  type: def.type,
  icon: def.icon,
  bgGradient: def.bgGradient,
  illustrationKey: def.illustrationKey,
  filterKey: def.filterKey,
  sortOrder: idx,
}));

export function getCategoryById(id: string): MockCategory | undefined {
  return MOCK_CATEGORIES.find((c) => c._id === id);
}

export function getCategoryByFilterKey(key: string): MockCategory | undefined {
  return MOCK_CATEGORIES.find((c) => c.filterKey === key);
}
