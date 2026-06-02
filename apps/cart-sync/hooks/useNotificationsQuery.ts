import { useQuery } from '@tanstack/react-query';
import { notificationService } from '../services';

export const notificationsQueryKeys = {
  all: ['notifications'] as const,
  byUser: (userId: string) => ['notifications', userId] as const,
};

/**
 * Fetches in-app notifications for a user and caches them in React Query.
 * staleTime = 2 min — notifications should feel fairly real-time, but we avoid
 * fetching on every focus event (which created a spinner flash before).
 */
export function useNotificationsQuery(userId: string | undefined) {
  const enabled = Boolean(userId);

  return useQuery({
    queryKey: notificationsQueryKeys.byUser(userId!),
    queryFn: () => notificationService.find({ includeStoreTeam: true, channel: 'inapp' }),
    enabled,
    staleTime: 1000 * 60 * 2,  // 2 min
    gcTime: 1000 * 60 * 10,    // 10 min
  });
}
