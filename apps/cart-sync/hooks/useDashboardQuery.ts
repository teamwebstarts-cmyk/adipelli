import { useQuery } from '@tanstack/react-query';
import { inventoryService, cartService, productService, notificationService } from '../services';

export const dashboardQueryKeys = {
  all: ['dashboard'] as const,
  data: (storeId: string, userId: string) => ['dashboard', storeId, userId] as const,
};

async function fetchDashboardData(storeId: string, userId: string) {
  const [inventory, cart, newProducts, notifCount] = await Promise.all([
    inventoryService.getByStore(storeId).catch(() => null),
    cartService.getByStoreAndOwner(storeId, userId).catch(() => null),
    productService.find({ tag: 'new' }).catch(() => []),
    userId ? notificationService.getUnreadCount(userId, 'inapp', true).then((r) => r?.count ?? 0).catch(() => 0) : 0,
  ]);

  return {
    inventoryItems: inventory ? [inventory] : [],
    carts: cart && !cart.metadata?.completed ? [cart] : [],
    newProducts: Array.isArray(newProducts) ? newProducts : [],
    unreadNotificationCount: typeof notifCount === 'number' ? notifCount : 0,
  };
}

export function useDashboardQuery(storeId: string | undefined, userId: string | undefined) {
  const enabled = Boolean(storeId && userId);

  return useQuery({
    queryKey: dashboardQueryKeys.data(storeId!, userId!),
    queryFn: () => fetchDashboardData(storeId!, userId!),
    enabled,
    staleTime: 1000 * 60 * 5, // 5 min
  });
}
