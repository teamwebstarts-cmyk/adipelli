/**
 * Mock favorites — favorite stores and favorite products. Each is a
 * list of IDs from the master stores / products lists plus a small
 * set of derived fields the Find app's favorites screen reads.
 */

import { MOCK_STORES } from "./stores";
import { MOCK_PRODUCTS } from "./products";

export const MOCK_FAVORITE_STORE_IDS: string[] = MOCK_STORES.slice(0, 10).map((s) => s._id);

export const MOCK_FAVORITE_PRODUCT_IDS: string[] = MOCK_PRODUCTS.slice(0, 12).map((p) => p._id);

/** Endpoint shape: GET /favorites/ — list of full store records. */
export function getFavoriteStoresList() {
  return MOCK_FAVORITE_STORE_IDS.map((id) => MOCK_STORES.find((s) => s._id === id)).filter(Boolean);
}

/** Endpoint shape: GET /favorites/products — list of full product records. */
export function getFavoriteProductsList() {
  return MOCK_FAVORITE_PRODUCT_IDS.map((id) => MOCK_PRODUCTS.find((p) => p._id === id)).filter(Boolean);
}
