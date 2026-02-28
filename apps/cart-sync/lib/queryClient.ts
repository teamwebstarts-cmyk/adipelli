import { QueryClient } from '@tanstack/react-query';

const STALE_TIME_MS = 1000 * 60 * 5; // 5 min - cache stays fresh, no refetch on tab switch

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: STALE_TIME_MS,
      gcTime: 1000 * 60 * 10, // 10 min (formerly cacheTime)
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});
