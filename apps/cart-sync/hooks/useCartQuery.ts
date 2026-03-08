import { useQuery } from '@tanstack/react-query';
import { cartService, productService } from '../services';

export const cartQueryKeys = {
  all: ['cart'] as const,
  byStoreAndUser: (storeId: string, userId: string) => ['cart', storeId, userId] as const,
  products: (storeId: string, userId: string) => ['cart-products', storeId, userId] as const,
};

export function useCartQuery(storeId: string | undefined, userId: string | undefined) {
  const enabled = Boolean(storeId && userId);

  return useQuery({
    queryKey: cartQueryKeys.byStoreAndUser(storeId!, userId!),
    queryFn: () => cartService.getByStoreAndOwner(storeId!, userId!),
    enabled,
    staleTime: 1000 * 60 * 5, // 5 min
  });
}

export function useCartProductsQuery(storeId: string | undefined, userId: string | undefined, skip = 0, limit = 500) {
  const enabled = Boolean(storeId && userId);

  return useQuery({
    queryKey: [...cartQueryKeys.products(storeId!, userId!), skip, limit],
    queryFn: () => productService.find({ limit, skip }),
    enabled,
    staleTime: 1000 * 60 * 5,
  });
}
