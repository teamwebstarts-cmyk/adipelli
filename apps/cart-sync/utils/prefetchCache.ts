/**
 * In-memory prefetch cache so screens can show data instantly when navigating.
 * Prefetch runs in background when user lands on app; Cart/Inventory read from cache on mount.
 */

const cartCache = new Map<string, { cart: any; mappedItems: any[]; cartId: string | null; timestamp: number }>();
const cartProductsCache = new Map<string, { products: any[]; totalCount: number | null; timestamp: number }>();
const inventoryCache = new Map<string, { inventory: any; timestamp: number }>();

const CACHE_TTL_MS = 60 * 1000; // 1 minute - treat prefetch as fresh for 1 min

function cartKey(storeId: string, userId: string): string {
  return `cart:${storeId}:${userId}`;
}

function cartProductsKey(storeId: string, userId: string): string {
  return `cartProducts:${storeId}:${userId}`;
}

function isStale(timestamp: number): boolean {
  return Date.now() - timestamp > CACHE_TTL_MS;
}

export const prefetchCache = {
  setCart(storeId: string, userId: string, cart: any, mappedItems: any[], cartId: string | null) {
    cartCache.set(cartKey(storeId, userId), {
      cart,
      mappedItems,
      cartId,
      timestamp: Date.now(),
    });
  },

  getCart(storeId: string, userId: string): { mappedItems: any[]; cartId: string | null } | null {
    const entry = cartCache.get(cartKey(storeId, userId));
    if (!entry || isStale(entry.timestamp)) return null;
    return { mappedItems: entry.mappedItems, cartId: entry.cartId };
  },

  setCartProducts(storeId: string, userId: string, products: any[], totalCount: number | null) {
    cartProductsCache.set(cartProductsKey(storeId, userId), {
      products,
      totalCount,
      timestamp: Date.now(),
    });
  },

  getCartProducts(storeId: string, userId: string): { products: any[]; totalCount: number | null } | null {
    const entry = cartProductsCache.get(cartProductsKey(storeId, userId));
    if (!entry || isStale(entry.timestamp)) return null;
    return { products: entry.products, totalCount: entry.totalCount };
  },

  setInventory(storeId: string, inventory: any) {
    inventoryCache.set(storeId, { inventory, timestamp: Date.now() });
  },

  getInventory(storeId: string): any | null {
    const entry = inventoryCache.get(storeId);
    if (!entry || isStale(entry.timestamp)) return null;
    return entry.inventory;
  },

  clear() {
    cartCache.clear();
    cartProductsCache.clear();
    inventoryCache.clear();
  },
};
