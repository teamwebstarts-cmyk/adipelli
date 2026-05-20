import { useSmoothLoader } from './useSmoothLoader';

export type UseInitialSkeletonOptions = {
  /** Delay before showing skeleton (avoids flash when prefetch is instant). Default 150ms. */
  showDelay?: number;
  /** Minimum time skeleton stays visible once shown. Default 300ms. */
  minDisplayDuration?: number;
  /** Set false to pass through raw loading flag. Default true. */
  enabled?: boolean;
};

/**
 * UI-only: show initial skeleton when loading and there is no data yet.
 * Does not affect fetch, cache, or navigation logic.
 */
export function useInitialSkeleton(
  isLoading: boolean,
  hasData: boolean,
  options: UseInitialSkeletonOptions = {},
): boolean {
  const wantsSkeleton = isLoading && !hasData;
  return useSmoothLoader(wantsSkeleton, {
    showDelay: options.showDelay ?? 150,
    minDisplayDuration: options.minDisplayDuration ?? 300,
    enabled: options.enabled ?? true,
  });
}
