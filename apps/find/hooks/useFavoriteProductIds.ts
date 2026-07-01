import { useCallback, useMemo } from 'react';

import type { ProductCardData } from '@/components/product';

import { favoriteService } from '../services';
import {
  collectFavoriteProductIds,
  isProductFavorited,
} from '../utils/favoriteProductId';
import { queryKeys, queryTTL, useQuery } from './query';

type FavoriteItemRef = {
  productId?: string | null;
  id?: string | null;
  _id?: string | null;
};

/**
 * Single shared read of `GET /favorites/products` for the whole app.
 * All screens use the same `queryKeys.favoriteProducts()` slot — concurrent
 * mounts dedupe via queryClient.runQuery inflight coalescing.
 */
export function useFavoriteProductIds(options?: { enabled?: boolean }) {
  const enabled = options?.enabled ?? true;
  const query = useQuery({
    queryKey: queryKeys.favoriteProducts(),
    queryFn: () => favoriteService.listProducts(),
    staleTime: queryTTL.medium,
    enabled,
  });

  const favoriteIdSet = useMemo(
    () => collectFavoriteProductIds(query.data),
    [query.data],
  );

  const isFavorited = useCallback(
    (item: FavoriteItemRef, serverFavorited = false) =>
      isProductFavorited(favoriteIdSet, item, serverFavorited),
    [favoriteIdSet],
  );

  const hydrateProductCards = useCallback(
    (rows: readonly ProductCardData[]) =>
      rows.map((deal) => ({
        ...deal,
        favorited: isProductFavorited(favoriteIdSet, deal, deal.favorited),
      })),
    [favoriteIdSet],
  );

  return {
    favoriteIdSet,
    isFavorited,
    hydrateProductCards,
    data: query.data,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    refetch: query.refetch,
  };
}
