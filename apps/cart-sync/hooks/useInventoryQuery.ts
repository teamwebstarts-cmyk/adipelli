import { useQuery } from '@tanstack/react-query';
import { inventoryService } from '../services';

export const inventoryQueryKeys = {
  all: ['inventory'] as const,
  byStore: (storeId: string) => ['inventory', storeId] as const,
};

export function useInventoryQuery(storeId: string | undefined) {
  const enabled = Boolean(storeId);

  return useQuery({
    queryKey: inventoryQueryKeys.byStore(storeId!),
    queryFn: () => inventoryService.getByStore(storeId!),
    enabled,
    staleTime: 1000 * 60 * 5, // 5 min
  });
}
