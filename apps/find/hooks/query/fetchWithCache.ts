/**
 * Query cache adapter — a thin compatibility layer for the existing
 * data hooks (`useDashboardData`, `useSearchScreenData`, etc.) that
 * still manage their own state.
 *
 * The idea: most of our screens already have mature data hooks with
 * `useState` / `useEffect` / `useCallback` / `useRef` plumbing. We
 * don't want to rewrite them. We just want their NETWORK CALLS to
 * benefit from the SWR cache.
 *
 * Usage:
 *   import { fetchWithCache } from "@/hooks/query";
 *
 *   const feed = await fetchWithCache(
 *     queryKeys.homeFeed({ lat, lng }),
 *     () => homeService.getFeed({ lat, lng, ... }),
 *     { staleTime: queryTTL.short },
 *   );
 *
 * The first call fetches and caches. Subsequent calls within
 * `staleTime` return the cached data instantly (no network). After
 * expiry, a single background refetch fires.
 *
 * Note: this is intentionally synchronous-from-the-caller's-perspective.
 * The promise resolves with the cached data immediately if available.
 */

import { queryClient } from "./queryClient";

export interface FetchWithCacheOptions {
  staleTime?: number;
  gcTime?: number;
  /**
   * Force a fresh fetch even if the cache is fresh. Used by pull-to-refresh.
   */
  force?: boolean;
  /**
   * Don't fire a refetch if cache is empty. Used to short-circuit pre-fetches
   * when there is no underlying data to return.
   */
  enabled?: boolean;
}

/**
 * Read or write a single value in the SWR cache.
 *
 * The returned promise always resolves to the data (fresh or cached).
 * If the cache is fresh, the promise resolves synchronously on the
 * next microtask. If stale, the function fires a background refetch
 * and resolves with the cached value while the refetch is in flight
 * (callers can read `queryClient.getEntry(key).inflight` to know).
 */
export async function fetchWithCache<T>(
  key: readonly unknown[],
  fetcher: () => Promise<T> | T,
  options: FetchWithCacheOptions = {},
): Promise<T> {
  const { staleTime, gcTime, force = false, enabled = true } = options;
  if (!enabled) {
    const existing = queryClient.getEntry<T>(key);
    if (existing && existing.data !== undefined) return existing.data;
    return undefined as T;
  }

  const existing = queryClient.getEntry<T>(key);
  const now = Date.now();
  const isFresh = existing && existing.fetchedAt > 0 && now <= existing.staleAt;

  if (existing?.inflight && !force) {
    return existing.inflight;
  }

  if (isFresh && !force && existing?.data !== undefined) {
    return existing.data;
  }

  if (force) {
    queryClient.invalidateKey(key);
  }

  // Stale or empty: run (or coalesce with) a fetch.
  return queryClient.runQuery<T>(key, fetcher, { staleTime, gcTime, force });
}

/**
 * Manual invalidation helper — used by `onRefresh` and pull-to-refresh.
 */
export function invalidateQuery(key: readonly unknown[]): void {
  queryClient.invalidateKey(key);
}

/**
 * Invalidate every key with a given prefix.
 */
export function invalidateQueryPrefix(prefix: readonly unknown[]): void {
  queryClient.invalidatePrefix(prefix);
}
