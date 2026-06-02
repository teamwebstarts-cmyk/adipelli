import { useQuery } from '@tanstack/react-query';
import { purchaseService } from '../services';

export const purchaseHistoryQueryKeys = {
  all: ['purchase-history'] as const,
  byStore: (storeId: string) => ['purchase-history', storeId] as const,
};

/**
 * Fetches purchases for a store and caches them in React Query.
 * staleTime = 10 min — purchases are user-initiated; they know when they made one.
 * gcTime = 30 min — long enough to survive tab switches and short backgrounding.
 */
export function usePurchaseHistoryQuery(storeId: string | undefined) {
  const enabled = Boolean(storeId);

  return useQuery({
    queryKey: purchaseHistoryQueryKeys.byStore(storeId!),
    queryFn: () => purchaseService.find({ storeId: storeId! }),
    enabled,
    staleTime: 1000 * 60 * 10, // 10 min
    gcTime: 1000 * 60 * 30,    // 30 min
  });
}
