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

 * Snapshot stability: `getSnapshot` returns the live cache slot by reference

 * (or EMPTY_SLOT). Writers must mutate slots in place — never replace the

 * slot object — or useSyncExternalStore will loop (HK-H1).

 *

 * This hook deliberately mirrors a subset of the TanStack Query v5

 * `useQuery` API so future migration to the real library is trivial.

 */



import { useEffect, useLayoutEffect, useRef, useCallback, useSyncExternalStore } from "react";

import { AppState, type AppStateStatus } from "react-native";



import { queryClient, stableStringify } from "./queryClient";

import type { UseQueryOptions, UseQueryResult } from "./types";



function getEntryStatus<T>(options: {

  data: T | undefined;

  isFirstMount: boolean;

  isFetching: boolean;

  error: unknown | undefined;

  isStale: boolean;

}): {

  isLoading: boolean;

  isError: boolean;

  isStale: boolean;

} {

  const { data, isFirstMount, isFetching, error, isStale } = options;

  return {

    // Loading = first mount, no cached data, fetch in flight.

    isLoading: isFirstMount && data === undefined && isFetching,

    isError: error !== undefined && data === undefined,

    isStale,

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



  const keyString = stableStringify(queryKey);

  const queryFnRef = useRef(queryFn);

  queryFnRef.current = queryFn;



  const subscribe = useCallback(

    (listener: () => void) => queryClient.subscribe(queryKey, listener),

    // eslint-disable-next-line react-hooks/exhaustive-deps

    [keyString],

  );



  const getSnapshot = useCallback(

    () => snapshot(queryKey),

    // eslint-disable-next-line react-hooks/exhaustive-deps

    [keyString],

  );



  const storeValue = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);



  const isFirstMountRef = useRef(true);

  useEffect(() => {

    isFirstMountRef.current = false;

  }, []);



  // Refcount before paint so GC cannot drop the slot between snapshot and retain (HK-H5).

  useLayoutEffect(() => {

    if (!enabled) return;

    queryClient.retain(queryKey);

    return () => {

      queryClient.release(queryKey);

    };

  }, [enabled, keyString]);



  useEffect(() => {

    if (!enabled) return;

    const slot = queryClient.getEntry<T>(queryKey);

    const now = Date.now();

    const isStale = !slot || slot.fetchedAt === 0 || now > slot.staleAt;

    if (isStale && !slot?.inflight) {

      void queryClient.runQuery(queryKey, () => queryFnRef.current(), { staleTime, keepaliveData });

    }

    // eslint-disable-next-line react-hooks/exhaustive-deps

  }, [enabled, keyString]);



  useEffect(() => {

    if (!refetchOnAppActive) return;

    const handler = (next: AppStateStatus) => {

      if (next !== "active") return;

      const slot = queryClient.getEntry<T>(queryKey);

      const now = Date.now();

      const isStale = !slot || slot.fetchedAt === 0 || now > slot.staleAt;

      if (isStale && !slot?.inflight && enabled) {

        void queryClient.runQuery(queryKey, () => queryFnRef.current(), { staleTime, keepaliveData });

      }

    };

    const sub = AppState.addEventListener("change", handler);

    return () => sub.remove();

    // eslint-disable-next-line react-hooks/exhaustive-deps

  }, [refetchOnAppActive, keyString, enabled]);



  const refetch = useCallback(async () => {

    if (!enabled) return;

    queryClient.invalidateKey(queryKey);

    await queryClient.runQuery(queryKey, () => queryFnRef.current(), {
      staleTime,
      keepaliveData,
      force: true,
    });

    // eslint-disable-next-line react-hooks/exhaustive-deps

  }, [keyString, enabled]);



  const data = storeValue.data as T | undefined;

  const error = storeValue.error;

  const fetchedAt = storeValue.fetchedAt;

  const now = Date.now();

  const isStale = fetchedAt === 0 || now > (storeValue.staleAt ?? 0);

  const isFetching =
    !!storeValue.inflight ||
    (isFirstMountRef.current && enabled && data === undefined && error === undefined);

  const isFirstMount = isFirstMountRef.current;

  const statusFlags = getEntryStatus({ data, isFirstMount, isFetching, error, isStale });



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



/**

 * Stable empty slot returned by `snapshot` when no entry exists for a key.

 *

 * `useSyncExternalStore` compares its `getSnapshot` return value across

 * renders with `Object.is`; if `snapshot` produces a fresh object on

 * every call, React concludes the store changed every render and enters

 * the "Maximum update depth exceeded" loop. Returning a single

 * module-level constant for the empty case (and the live slot by

 * reference for the populated case) breaks that cycle: as long as the

 * underlying cache slot hasn't been replaced, `Object.is` is stable.

 */

const EMPTY_SLOT = {

  data: undefined,

  status: "idle" as const,

  error: undefined,

  fetchedAt: 0,

  staleAt: 0,

  gcAt: 0,

  inflight: undefined,

};



function snapshot(key: readonly unknown[]) {

  const slot = queryClient.getEntry(key);

  return (slot as typeof EMPTY_SLOT | undefined) ?? EMPTY_SLOT;

}



/**

 * Use a one-shot prefetch (e.g., on press-in / hover). Fires and forgets.

 */

export function usePrefetch<T>(options: UseQueryOptions<T>): () => void {

  const { queryKey, queryFn, staleTime, enabled = true, keepaliveData = true } = options;

  const keyString = stableStringify(queryKey);

  const queryFnRef = useRef(queryFn);

  queryFnRef.current = queryFn;

  return useCallback(() => {

    if (!enabled) return;

    const slot = queryClient.getEntry<T>(queryKey);

    const now = Date.now();

    const isStale = !slot || slot.fetchedAt === 0 || now > slot.staleAt;

    if (isStale && !slot?.inflight) {

      void queryClient.runQuery(queryKey, () => queryFnRef.current(), { staleTime, keepaliveData });

    }

    // eslint-disable-next-line react-hooks/exhaustive-deps

  }, [keyString, enabled]);

}


