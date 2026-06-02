import { QueryClient } from '@tanstack/react-query';

// Default staleTime — individual query hooks can override this per their data's freshness needs.
// Dashboard/Inventory/Cart: 5 min (override in their hooks)
// Notifications:            2 min (override in useNotificationsQuery)
// Purchase History:         10 min (override in usePurchaseHistoryQuery)
// Ad Campaigns / Products:  30 min (override in useAdCampaignsQuery)
const DEFAULT_STALE_TIME_MS = 1000 * 60 * 5; // 5 min

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: DEFAULT_STALE_TIME_MS,
      gcTime: 1000 * 60 * 30, // 30 min — keeps cache alive across tab switches and short backgrounding
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});
