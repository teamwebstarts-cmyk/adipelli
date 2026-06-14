/**
 * SWR-style query layer — TypeScript types.
 *
 * This is a thin, in-house replacement for `@tanstack/react-query` /
 * `swr` tailored to the Find app's existing service layer.
 *
 * Key concepts (stolen from TanStack Query v5):
 * - `staleTime`: how long cached data is considered fresh. While fresh,
 *   `useQuery` returns it instantly without firing a network request.
 * - `gcTime`: how long cached data persists in memory after the last
 *   observer unmounts. After this, the entry is garbage-collected.
 * - `enabled`: a synchronous gate; when false, no fetch fires.
 * - `refetchOnAppActive`: when true, refetch in the background on
 *   AppState transition inactive/background -> active (only if stale).
 *
 * Cache key conventions:
 * - `queryKey` is a structurally-stable, JSON-serializable array.
 * - Use a small `queryKey(...)` helper to build keys that compare
 *   deeply-equal across renders. See `queryKeys.ts`.
 */

export type QueryKey = readonly unknown[];

export type QueryStatus = "idle" | "loading" | "success" | "error";

export interface CacheEntry<T> {
  data: T | undefined;
  status: QueryStatus;
  error: unknown | undefined;
  /** epoch ms when the data was last successfully fetched. */
  fetchedAt: number;
  /** wall-clock ms — used to detect expiry. */
  staleAt: number;
  /** wall-clock ms — when to garbage-collect. */
  gcAt: number;
  /**
   * The promise of the in-flight refetch, or undefined if no fetch
   * is in flight. Used for dedupe: identical concurrent queries
   * with the same key coalesce into one network call.
   */
  inflight: Promise<T> | undefined;
  /** Number of mounted subscribers. */
  refCount: number;
}

export interface UseQueryOptions<T> {
  queryKey: QueryKey;
  queryFn: () => Promise<T> | T;
  /**
   * Milliseconds a fresh value stays fresh. While fresh, no
   * network call is made and the cached value is returned
   * synchronously.
   *
   * @default 60_000 (60 s)
   */
  staleTime?: number;
  /**
   * Milliseconds the cache entry stays in memory after the last
   * observer unmounts. After expiry the entry is dropped on
   * the next refcount-zero check.
   *
   * @default 5 * 60_000 (5 min)
   */
  gcTime?: number;
  /** When false, do not fetch and skip the cache (returns `undefined`). */
  enabled?: boolean;
  /**
   * When true, fire a background refetch when the cache entry
   * becomes stale and the host app comes back to the foreground
   * (AppState transition: background/inactive -> active).
   *
   * @default false
   */
  refetchOnAppActive?: boolean;
  /**
   * When true, a successful refetch will reset the entry's
   * `staleAt` and `gcAt` timers, extending its lifetime.
   *
   * @default true
   */
  keepaliveData?: boolean;
}

export interface UseQueryResult<T> {
  data: T | undefined;
  status: QueryStatus;
  isLoading: boolean;
  isFetching: boolean;
  isStale: boolean;
  isError: boolean;
  error: unknown | undefined;
  refetch: () => Promise<void>;
}

// ---------------------------------------------------------------------------
// Mutations
// ---------------------------------------------------------------------------

export interface UseMutationOptions<TData, TVariables, TContext> {
  mutationFn: (variables: TVariables) => Promise<TData> | TData;
  /**
   * Called *before* the mutationFn. Use this to:
   *  1. cancelQueries for related read keys,
   *  2. snapshot the current cache for rollback,
   *  3. apply the optimistic update to the cache.
   * The returned context is passed to onError and onSettled.
   */
  onMutate?: (variables: TVariables) => Promise<TContext> | TContext;
  /** Called when the mutation fails. Use to roll back to the snapshot. */
  onError?: (
    error: unknown,
    variables: TVariables,
    context: TContext | undefined,
  ) => void | Promise<void>;
  /**
   * Called when the mutation succeeds.
   * Note: prefer onSettled for cache invalidation so the cache
   * converges to ground truth on both success and error.
   */
  onSuccess?: (
    data: TData,
    variables: TVariables,
    context: TContext | undefined,
  ) => void | Promise<void>;
  /**
   * Called after the mutation settles (success OR error).
   * Use to invalidate read queries so the next read fetches fresh.
   */
  onSettled?: (
    data: TData | undefined,
    error: unknown | undefined,
    variables: TVariables,
    context: TContext | undefined,
  ) => void | Promise<void>;
}

export interface UseMutationResult<TData, TVariables> {
  mutate: (variables: TVariables) => Promise<TData | undefined>;
  isLoading: boolean;
  isError: boolean;
  isSuccess: boolean;
  error: unknown | undefined;
  data: TData | undefined;
  reset: () => void;
}
