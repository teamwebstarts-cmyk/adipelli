import { useCallback, useMemo } from 'react';

import {
  invalidateQuery,
  invalidateQueryPrefix,
  queryKeys,
  queryTTL,
  useQuery,
} from '@/hooks/query';
import { homeService, locationService } from '@/services';
import type { IRewardsSummary } from '@adipeli/shared-types/src/home';

function feedCoords() {
  const current = locationService.getCurrentLocation();
  return { lat: current?.lat, lng: current?.lng };
}

/** Invalidate caches that affect header coin badges after an earn event. */
export function invalidateCoinCaches(): void {
  const { lat, lng } = feedCoords();
  invalidateQuery(queryKeys.rewardsSummary());
  invalidateQuery(queryKeys.walletBalance());
  invalidateQuery(queryKeys.homeFeed({ lat, lng }));
  invalidateQuery(queryKeys.tasksWallet());
  invalidateQueryPrefix(['promo-products']);
}

export function useDisplayCoinBalance(options?: { enabled?: boolean }) {
  const enabled = options?.enabled !== false;

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: queryKeys.rewardsSummary(),
    queryFn: () => homeService.getRewardsSummary(),
    staleTime: queryTTL.nearRealtime,
    enabled,
  });

  const rewardsSummary: IRewardsSummary | undefined = data?.rewardsSummary;

  const coinAmount = useMemo(
    () => String(rewardsSummary?.coins ?? rewardsSummary?.points ?? 0),
    [rewardsSummary],
  );

  const refreshCoins = useCallback(async () => {
    invalidateCoinCaches();
    await refetch();
  }, [refetch]);

  return {
    coinAmount,
    rewardsSummary,
    isLoading,
    isFetching,
    refetch,
    refreshCoins,
  };
}
