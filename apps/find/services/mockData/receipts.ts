/**
 * Mock digital receipts — 30+ items the DigitalReceipts screen and
 * the rewards receipt-scan flow can render.
 */

import { MOCK_STORES, withDistance } from "./stores";
import { MOCK_PRODUCTS } from "./products";
import { daysAgo, newId, randFloat, randInt } from "./helpers";

const ITEM_NAMES = [
  "Cold Brew Coffee",
  "Latte",
  "Almond Croissant",
  "Sourdough Bread",
  "Cheese Pizza Slice",
  "Cheeseburger",
  "French Fries",
  "Caesar Salad",
  "Chicken Burrito Bowl",
  "Avocado Toast",
  "Coca-Cola",
  "Diet Coke",
  "Lay's Chips",
  "Doritos",
  "Kit Kat",
  "Red Bull",
  "Smartwater",
  "Tylenol Extra Strength",
  "Colgate Toothpaste",
];

export interface MockReceiptItem {
  name: string;
  qty: number;
  price: number;
}

export interface MockReceipt {
  id: string;
  _id: string;
  storeId: string;
  storeName: string;
  storeLogo?: string;
  total: number;
  items: MockReceiptItem[];
  createdAt: string;
  paymentMethod: "cash" | "card" | "wallet" | "paypal" | "apple_pay" | "google_pay";
  status: "verified" | "pending" | "rejected" | "scanning";
  subtotal: number;
  tax: number;
  tip?: number;
  coinsEarned: number;
  category: string;
}

const PAYMENT_METHODS: MockReceipt["paymentMethod"][] = ["card", "apple_pay", "google_pay", "wallet", "paypal", "cash"];
const CATEGORIES = ["coffee", "groceries", "restaurant", "gas", "pharmacy", "convenience"];

export const MOCK_RECEIPTS: MockReceipt[] = MOCK_STORES.flatMap((store, i) => {
  if (i >= 30) return [];
  const itemCount = randInt(2, 5);
  const items: MockReceiptItem[] = Array.from({ length: itemCount }, (_, k) => {
    const name = ITEM_NAMES[(i + k) % ITEM_NAMES.length];
    return {
      name,
      qty: randInt(1, 3),
      price: +(randFloat(1.99, 12.99)).toFixed(2),
    };
  });
  const subtotal = +items.reduce((acc, it) => acc + it.qty * it.price, 0).toFixed(2);
  const tax = +(subtotal * 0.0875).toFixed(2);
  const total = +(subtotal + tax).toFixed(2);
  return [
    {
      id: newId("rcp_"),
      _id: newId("rcp_"),
      storeId: store._id,
      storeName: store.name,
      storeLogo: store.photos?.[0],
      total,
      items,
      createdAt: daysAgo(i * 0.5 + 0.1),
      paymentMethod: PAYMENT_METHODS[i % PAYMENT_METHODS.length],
      status: i === 0 ? "scanning" : i === 1 ? "pending" : i % 12 === 0 ? "rejected" : "verified",
      subtotal,
      tax,
      tip: 0,
      coinsEarned: Math.floor(total * 2),
      category: CATEGORIES[i % CATEGORIES.length],
    },
  ];
});
