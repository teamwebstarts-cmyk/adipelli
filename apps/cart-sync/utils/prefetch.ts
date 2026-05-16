/**
 * Prefetch cart, products, and inventory in background so Cart and Inventory screens
 * can show data instantly when user navigates (no wait for API).
 */
import { cartService, productService, inventoryService } from '../services';
import { prefetchCache } from './prefetchCache';
import { queryClient } from '../lib/queryClient';
import { inventoryQueryKeys } from '../hooks/useInventoryQuery';
import { cartQueryKeys } from '../hooks/useCartQuery';
import { UserRole } from '@adipeli/shared-types/src/user';

function mapCartItems(cart: any): { mappedItems: any[]; cartId: string | null } {
  if (!cart || !cart.items || !Array.isArray(cart.items)) {
    return { mappedItems: [], cartId: cart?._id || null };
  }
  if (cart.metadata?.completed) {
    return { mappedItems: [], cartId: null };
  }
  const mappedItems = cart.items.map((item: any) => {
    const productDetails = typeof item.productId === 'object' && item.productId !== null
      ? item.productId
      : {};
    const productId = typeof item.productId === 'string'
      ? item.productId
      : (item.productId?._id || item.productId);

    return {
      id: item._id || item.id,
      productId: productId,
      quantity: item.qty || item.quantity || 0,
      name: productDetails.name || item.snapshot?.name || 'Unknown Product',
      price: productDetails.price || item.snapshot?.price || 0,
      category: productDetails.category || item.snapshot?.category || '',
      sku: productDetails.sku || item.snapshot?.sku || '',
      brand: productDetails.brand || '',
      sizeOrVariant: productDetails.sizeOrVariant || item.snapshot?.sizeOrVariant || '',
    };
  });
  return { mappedItems, cartId: cart._id || null };
}

function mapProducts(products: any[]): any[] {
  if (!products || !Array.isArray(products)) return [];
  return products.map((product: any, index: number) => {
    let productId: string;
    if (product._id) {
      productId = typeof product._id === 'string' ? product._id : product._id.toString();
    } else if (product.id) {
      productId = typeof product.id === 'string' ? product.id : product.id.toString();
    } else {
      productId = `product-${index}`;
    }
    return {
      id: productId,
      productId: productId,
      name: product.name || 'Unknown Product',
      category: product.category || 'Uncategorized',
      price: product.price || 0,
      sku: product.sku || '',
      brand: product.brand || '',
      sizeOrVariant: product.sizeOrVariant || '',
      images: product.images || [],
      quantity: 0,
      status: 'in_stock',
      thresholdLow: 0,
    };
  });
}

/**
 * Run prefetch for Cart and Inventory in background. Call when user + store are available (e.g. from AppTabs).
 * Does not throw; failures are logged only.
 */
export async function runPrefetch(storeId: string, userId: string, userRole?: string): Promise<void> {
  try {
    const catalogIncludeUnverified =
      userRole === UserRole.ADMIN ||
      userRole === UserRole.OWNER ||
      userRole === UserRole.STORE_MANAGER;
    const catalogParams = catalogIncludeUnverified ? { includeUnverified: true as const } : {};

    const [cartRes, productsRes, countRes, inventoryRes] = await Promise.all([
      cartService.getByStoreAndOwner(storeId, userId).catch(() => undefined),
      productService.find({ limit: 200, skip: 0, ...catalogParams }).catch(() => []),
      productService.count?.({ ...catalogParams }).catch(() => ({ count: 0 })),
      inventoryService.getByStore(storeId, { limit: 100, skip: 0 }).catch(() => undefined),
    ]);

    const cart = cartRes;
    if (cart && !cart.metadata?.completed) {
      const { mappedItems, cartId } = mapCartItems(cart);
      prefetchCache.setCart(storeId, userId, cart, mappedItems, cartId);
      queryClient.setQueryData(cartQueryKeys.byStoreAndUser(storeId, userId), cart);
    }

    const products = Array.isArray(productsRes) ? productsRes : [];
    const mappedProducts = mapProducts(products);
    const totalCount = countRes && typeof countRes === 'object' && 'count' in countRes
      ? (countRes as { count: number }).count
      : null;
    prefetchCache.setCartProducts(storeId, userId, mappedProducts, totalCount);

    if (inventoryRes) {
      prefetchCache.setInventory(storeId, inventoryRes);
      queryClient.setQueryData(inventoryQueryKeys.byStore(storeId), inventoryRes);
    }
  } catch (err) {
    if (__DEV__) {
      console.log('[Prefetch] Error:', err);
    }
  }
}
