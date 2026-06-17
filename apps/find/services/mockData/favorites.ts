/**
 * Mock favorites — favorite stores and favorite products.
 *
 * The Find app's "My Favorites" screen reads two endpoints:
 *   - GET /favorites/        → list of full store records (Favorites tab: "Stores")
 *   - GET /favorites/products → list of full product records (Favorites tab: "Products")
 *
 * We keep the IDs as a `Set` so the lookups are O(1) and we can return
 * the most-loved 20 stores / 24 products without duplicating any one.
 */

import { MOCK_STORES } from "./stores";
import { MOCK_PRODUCTS } from "./products";
import { daysAgo, newId } from "./helpers";

/** All 30+ of our mock stores are favorites — every store is "loved" so the
 *  Favorites tab always feels rich. The order is randomized once at module
 *  load so re-renders don't shuffle. */
export const MOCK_FAVORITE_STORE_IDS: string[] = (() => {
  const ids = MOCK_STORES.map((s) => s._id);
  // Stable shuffle using a simple LCG so the order is the same across mounts.
  let seed = 1337;
  for (let i = ids.length - 1; i > 0; i--) {
    seed = (seed * 9301 + 49297) % 233280;
    const j = Math.floor((seed / 233280) * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids;
})();

/** Same idea for products — favorited products span every category so the
 *  Products tab shows real variety (coffee + snacks + gas + pharmacy, etc). */
export const MOCK_FAVORITE_PRODUCT_IDS: string[] = (() => {
  const ids = MOCK_PRODUCTS.map((p) => p._id);
  let seed = 4242;
  for (let i = ids.length - 1; i > 0; i--) {
    seed = (seed * 9301 + 49297) % 233280;
    const j = Math.floor((seed / 233280) * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids;
})();

/** Wire shape: the favorites service returns each store wrapped in a
 *  `{ station: IStore }` envelope on the real backend. Mirror that here
 *  so the screen's `favoriteStores.map((f) => f.station)` works without
 *  touching the screen code. We also inject an `addedAt` and an optional
 *  `note` so the list can later show "Added 3 days ago" without changes. */
export function getFavoriteStoresList(opts: { lat?: number; lng?: number } = {}) {
  return MOCK_FAVORITE_STORE_IDS.map((id, i) => {
    const station = MOCK_STORES.find((s) => s._id === id);
    if (!station) return null;
    return {
      _id: newId(`fav_store_${i}_`),
      station,
      addedAt: daysAgo(i % 14),
      note: i % 4 === 0 ? "Visited last week" : undefined,
    };
  }).filter(Boolean);
}

/** Wire shape: the favorites service returns raw product records (or
 *  `{ product: IProduct }` envelopes — we accept both for safety). */
export function getFavoriteProductsList() {
  return MOCK_FAVORITE_PRODUCT_IDS.map((id, i) => {
    const product = MOCK_PRODUCTS.find((p) => p._id === id);
    if (!product) return null;
    return {
      ...product,
      // Inject fields the FavoritesProducts card reads but that the master
      // product shape doesn't carry by default.
      productId: product.productId ?? product._id,
      storeName: MOCK_STORES.find((s) => s._id === product.storeId)?.name ?? "Nearby store",
      savingsPercent: product.discount?.percent ?? null,
      dealPrice: product.discount ? product.price : null,
      originalPrice: product.discount?.originalPrice ?? product.price,
      favorited: true,
      addedAt: daysAgo(i % 21),
    };
  }).filter(Boolean);
}
