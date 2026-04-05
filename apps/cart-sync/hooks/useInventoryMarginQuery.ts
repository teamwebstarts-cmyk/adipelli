import { useQuery } from '@tanstack/react-query';
import { inventoryService } from '../services';

export const inventoryMarginQueryKeys = {
  all: ['inventory', 'margin'] as const,
  summary: (storeId: string) => ['inventory', 'margin', storeId] as const,
};

export function useInventoryMarginQuery(storeId: string | undefined, userId: string | undefined) {
  const enabled = Boolean(storeId && userId);

  return useQuery({
    queryKey: inventoryMarginQueryKeys.summary(storeId!),
    queryFn: () => inventoryService.getMarginSummaryByStore(storeId!),
    enabled,
    staleTime: 30 * 1000,
  });
}
