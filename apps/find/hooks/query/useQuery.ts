/**
 * useQuery — the Find app's SWR-style read hook.
 *
 * Behavior summary:
 *  - On first mount with no cache: starts a fetch, sets isLoading=true.
 *  - On mount with fresh cache: returns cache synchronously,
 *    does NOT fire a network request.
 *  - On mount with stale cache: returns cache synchronously AND
 *    fires a background refetch (isFetching=true while in flight).
 *  - When `enabled` flips false -> true: starts a fetch.
 *  - On unmount: refcount drops; entry stays in memory until `gcTime`.
 *  - On AppState becoming 'active' (opt-in via `refetchOnAppActive`):
 *    fires a background refetch if cache is stale.
 *
 * This hook deliberately mirrors a subset of the TanStack Query v5
 * `useQuery` API so future migration to the real library is trivial.
 */

import { useEffect, useRef, useState, useCallback, useSyncExternalStore } from "react";
import { AppState, type AppStateStatus } from "react-native";

import { queryClient } from "./queryClient";
import type { UseQueryOptions, UseQueryResult } from "./types";

function getEntryStatus<T>(options: {
  data: T | undefined;
  isFirstMount: boolean;
  isFetching: boolean;
  error: unknown | undefined;
}): {
  isLoading: boolean;
  isError: boolean;
  isStale: boolean;
} {
  const { data, isFirstMount, isFetching, error } = options;
  return {
    // Loading = first mount, no cached data, fetch in flight.
    isLoading: isFirstMount && data === undefined && isFetching,
    isError: error !== undefined && data === undefined,
    isStale: false, // computed by hook caller via staleAt
  };
}

export function useQuery<T>(options: UseQueryOptions<T>): UseQueryResult<T> {
  const {
    queryKey,
    queryFn,
    staleTime,
    gcTime,
    enabled = true,
    refetchOnAppActive = false,
    keepaliveData = true,
  } = options;

  // useSyncExternalStore wires our cache to React's concurrent renderer
  // so multiple useQuery calls for the same key stay in sync without
  // us writing our own context.
  const keyString = stableKey(queryKey);

  const subscribe = useCallback(
    (listener: () => void) => queryClient.subscribe(queryKey, listener),
    // queryKey identity matters; React's deps array is shallow, but our
    // keys are JSON-serializable arrays built via `queryKeys.*` helpers,
    // so identity is stable for the same logical key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [keyString],
  );

  const getSnapshot = useCallback(
    () => snapshot(queryKey),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [keyString],
  );

  // The store is the cache entry itself. We re-read it on every notify.
  // We export only what the UI needs: data, status, error, etc.
  const storeValue = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  // Track first mount for isLoading semantics.
  const isFirstMountRef = useRef(true);
  useEffect(() => {
    isFirstMountRef.current = false;
  }, []);

  // Refcount management: bump on mount, drop on unmount.
  useEffect(() => {
    if (!enabled) return;
    queryClient.retain(queryKey);
    return () => {
      queryClient.release(queryKey);
    };
  }, [enabled, keyString]);

  // The actual fetch driver.
  useEffect(() => {
    if (!enabled) return;
    const slot = queryClient.getEntry<T>(queryKey);
    const now = Date.now();
    const isStale = !slot || slot.fetchedAt === 0 || now > slot.staleAt;
    if (isStale && !slot?.inflight) {
      // Fire the fetch. We don't await — we want the hook to return
      // synchronously and re-render via the store.
      void queryClient.runQuery(queryKey, queryFn, { staleTime, keepaliveData });
    }
    // We intentionally re-run on keyString change only — queryFn identity
    // is not tracked, callers are expected to memoize the closure or
    // accept a one-fetch-per-key behavior.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, keyString]);

  // AppState integration (opt-in). When app comes to foreground,
  // refetch any stale entries.
  useEffect(() => {
    if (!refetchOnAppActive) return;
    const handler = (next: AppStateStatus) => {
      if (next !== "active") return;
      const slot = queryClient.getEntry<T>(queryKey);
      const now = Date.now();
      const isStale = !slot || slot.fetchedAt === 0 || now > slot.staleAt;
      if (isStale && !slot?.inflight && enabled) {
        void queryClient.runQuery(queryKey, queryFn, { staleTime, keepaliveData });
      }
    };
    const sub = AppState.addEventListener("change", handler);
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refetchOnAppActive, keyString, enabled]);

  // Refetch is a stable callback that callers can use (e.g., pull-to-refresh).
  const refetch = useCallback(async () => {
    if (!enabled) return;
    queryClient.invalidateKey(queryKey);
    try {
      await queryClient.runQuery(queryKey, queryFn, { staleTime, keepaliveData });
    } catch {
      // Error is already in cache; refetch shouldn't throw to UI.
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyString, enabled]);

  const data = storeValue.data as T | undefined;
  const error = storeValue.error;
  const fetchedAt = storeValue.fetchedAt;
  const now = Date.now();
  const isStale = fetchedAt === 0 || now > (storeValue.staleAt ?? 0);
  const isFetching = !!storeValue.inflight;
  const isFirstMount = isFirstMountRef.current;
  const statusFlags = getEntryStatus({ data, isFirstMount, isFetching, error });

  return {
    data,
    status: storeValue.status,
    isLoading: statusFlags.isLoading,
    isFetching,
    isStale,
    isError: statusFlags.isError,
    error,
    refetch,
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function stableKey(key: readonly unknown[]): string {
  try {
    return JSON.stringify(key);
  } catch {
    return String(Math.random());
  }
}

function snapshot(key: readonly unknown[]) {
  const slot = queryClient.getEntry(key);
  if (!slot) {
    return {
      data: undefined,
      status: "idle" as const,
      error: undefined,
      fetchedAt: 0,
      staleAt: 0,
      gcAt: 0,
      inflight: undefined,
    };
  }
  // Return only the fields the UI cares about. Doing this lets
  // useSyncExternalStore's reference comparison catch actual data
  // changes (we always produce a new object here, which is fine
  // because changes in cache notify us).
  return {
    data: slot.data,
    status: slot.status,
    error: slot.error,
    fetchedAt: slot.fetchedAt,
    staleAt: slot.staleAt,
    gcAt: slot.gcAt,
    inflight: slot.inflight,
  };
}

// ---------------------------------------------------------------------------
// Helper hooks
// ---------------------------------------------------------------------------

/**
 * Use a one-shot prefetch (e.g., on press-in / hover). Fires and forgets.
 */
export function usePrefetch<T>(options: UseQueryOptions<T>): () => void {
  const { queryKey, queryFn, staleTime, enabled = true, keepaliveData = true } = options;
  const keyString = stableKey(queryKey);
  return useCallback(() => {
    if (!enabled) return;
    const slot = queryClient.getEntry<T>(queryKey);
    const now = Date.now();
    const isStale = !slot || slot.fetchedAt === 0 || now > slot.staleAt;
    if (isStale && !slot?.inflight) {
      void queryClient.runQuery(queryKey, queryFn, { staleTime, keepaliveData });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyString, enabled]);
}
