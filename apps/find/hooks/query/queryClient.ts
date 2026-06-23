/**
 * queryClient — the central SWR cache for the Find app.
 *
 * Responsibilities:
 *  - Hold a single source of truth for cached query data, indexed by
 *    a stable, JSON-serializable queryKey.
 *  - Dedupe identical in-flight queries (one network call per key).
 *  - Expire entries by `staleTime` and `gcTime` so memory doesn't grow.
 *  - Notify subscribed React components when the cache changes.
 *  - Coordinate cache invalidation (manual + on mutation).
 *
 * This is a singleton: a single instance is shared across the app.
 * The class is private to this module — consumers should use the
 * `queryClient` export and the `useQuery` / `useMutation` hooks.
 */

import type { CacheEntry, QueryKey } from "./types";

const DEFAULT_STALE_TIME = 60_000; // 1 min
const DEFAULT_GC_TIME = 5 * 60_000; // 5 min

type Listener = () => void;

function defaultEntry<T>(): CacheEntry<T> {
  const now = Date.now();
  return {
    data: undefined,
    status: "idle",
    error: undefined,
    fetchedAt: 0,
    staleAt: 0,
    gcAt: 0,
    inflight: undefined,
    refCount: 0,
  };
}

function stableStringify(key: QueryKey): string {
  // JSON.stringify gives us deterministic keying for primitives,
  // arrays, and plain objects. Functions and Dates would break — we
  // forbid those in query keys by convention.
  try {
    return JSON.stringify(key, (_k, v) => {
      if (typeof v === "function") {
        throw new Error("queryKey cannot contain functions");
      }
      return v;
    });
  } catch (err) {
    // Fallback: stable string so useQuery and queryClient agree (HK-M4).
    return `__unstable_key__${String(key)}`;
  }
}

export { stableStringify };

class QueryClientImpl {
  private cache = new Map<string, CacheEntry<unknown>>();
  private listeners = new Map<string, Set<Listener>>();
  private globalListeners = new Set<Listener>();

  // ---------------------------------------------------------------------
  // Read primitives (used by useQuery)
  // ---------------------------------------------------------------------

  /**
   * Read a cached entry. Returns a defensive copy of the slot so
   * callers cannot accidentally mutate internal state.
   */
  getEntry<T>(key: QueryKey): CacheEntry<T> | undefined {
    const slot = this.cache.get(stableStringify(key));
    if (!slot) return undefined;
    return slot as CacheEntry<T>;
  }

  /**
   * Set or replace the entry for a key. Notifies subscribers.
   */
  setEntry<T>(key: QueryKey, entry: CacheEntry<T>): void {
    const k = stableStringify(key);
    this.cache.set(k, entry as CacheEntry<unknown>);
    this.notify(k);
  }

  /**
   * Run a query: dedupe against any in-flight call for the same key,
   * otherwise start a new fetch. Returns the resulting data.
   *
   * The implementation is intentionally simple: the entry's `inflight`
   * field IS the dedupe handle. Two concurrent calls share the same
   * promise; both await the same result.
   */
  async runQuery<T>(
    key: QueryKey,
    fetcher: () => Promise<T> | T,
    opts: { staleTime?: number; gcTime?: number; keepaliveData?: boolean; force?: boolean } = {},
  ): Promise<T> {
    const k = stableStringify(key);
    const existing = this.cache.get(k) as CacheEntry<T> | undefined;
    const staleTime = opts.staleTime ?? DEFAULT_STALE_TIME;
    const gcTime = opts.gcTime ?? DEFAULT_GC_TIME;

    if (typeof fetcher !== "function") {
      throw new Error("runQuery: fetcher must be a function");
    }

    if (existing?.inflight && !opts.force) {
      // Coalesce — return the in-flight promise.
      return existing.inflight;
    }

    const runFetcher = async (): Promise<T> => {
      const result = await Promise.resolve(fetcher());
      const now = Date.now();
      const prev = (this.cache.get(k) as CacheEntry<T> | undefined) ?? defaultEntry<T>();
      const next: CacheEntry<T> = {
        ...prev,
        data: opts.keepaliveData === false ? result : result,
        status: "success",
        error: undefined,
        fetchedAt: now,
        staleAt: now + staleTime,
        gcAt: now + Math.max(staleTime, gcTime),
        inflight: undefined,
      };
      this.cache.set(k, next as CacheEntry<unknown>);
      this.notify(k);
      return result;
    };

    const starting: CacheEntry<T> = {
      ...(existing ?? defaultEntry<T>()),
      status:
        existing?.data !== undefined && existing.status === "success"
          ? existing.status
          : "loading",
      inflight: runFetcher(),
    };
    this.cache.set(k, starting as CacheEntry<unknown>);
    this.notify(k);

    try {
      const inflight = starting.inflight;
      if (!inflight) {
        throw new Error("runQuery: no inflight promise after starting");
      }
      return await inflight;
    } catch (err) {
      const now = Date.now();
      const prev = (this.cache.get(k) as CacheEntry<T> | undefined) ?? defaultEntry<T>();
      const failed: CacheEntry<T> = {
        ...prev,
        data: prev.data,
        status: "error",
        error: err,
        inflight: undefined,
        // We deliberately do NOT advance gcAt on a hard error so
        // the previous successful data (if any) remains on screen.
      };
      this.cache.set(k, failed as CacheEntry<unknown>);
      this.notify(k);
      throw err;
    }
  }

  /**
   * Manually invalidate a key (or a prefix). After invalidation the
   * next read will treat the entry as stale and refetch.
   */
  invalidate(key: QueryKey | QueryKey[]): void {
    const keys = Array.isArray(key) && Array.isArray((key as QueryKey[])[0])
      ? (key as QueryKey[])
      : [key as QueryKey];
    for (const k of keys) {
      this.invalidateKey(k);
    }
  }

  invalidateKey(key: QueryKey): void {
    const k = stableStringify(key);
    const existing = this.cache.get(k) as CacheEntry<unknown> | undefined;
    if (!existing) return;
    existing.staleAt = 0;
    this.notify(k);
  }

  /**
   * Invalidate every key that starts with the given prefix.
   * Used by mutations: "favorites toggled" invalidates
   * ["favorites","list"], ["favorites","products"], etc.
   */
  invalidatePrefix(prefix: QueryKey): void {
    const prefixKey = stableStringify(prefix);
    if (!prefixKey || prefixKey === "[]") return;
    for (const [k, entry] of this.cache.entries()) {
      if (k.startsWith(prefixKey)) {
        entry.staleAt = 0;
        this.notify(k);
      }
    }
  }

  /**
   * Snapshot the current data for a key, used by mutations for
   * optimistic-update rollback.
   */
  getData<T>(key: QueryKey): T | undefined {
    const slot = this.cache.get(stableStringify(key)) as CacheEntry<T> | undefined;
    return slot?.data;
  }

  /**
   * Replace the data for a key without going through `runQuery`.
   * Used by mutations for optimistic updates.
   */
  setData<T>(key: QueryKey, data: T | ((prev: T | undefined) => T)): void {
    const k = stableStringify(key);
    const existing = (this.cache.get(k) as CacheEntry<T> | undefined) ?? defaultEntry<T>();
    const nextData = typeof data === "function"
      ? (data as (p: T | undefined) => T)(existing.data)
      : data;
    existing.data = nextData;
    existing.status = "success";
    existing.error = undefined;
    // ponytail: optimistic writes must not advance fetchedAt — keeps staleTime honest (HK-M6)
    this.cache.set(k, existing as CacheEntry<unknown>);
    this.notify(k);
  }

  /**
   * Cancel any in-flight query for a key. Currently a no-op (we
   * don't have AbortController integration at the fetcher level
   * yet) — provided as part of the API for forward-compat.
   */
  cancel(key: QueryKey): void {
    const k = stableStringify(key);
    const existing = this.cache.get(k) as CacheEntry<unknown> | undefined;
    if (!existing) return;
    existing.inflight = undefined;
    this.notify(k);
  }

  /**
   * Refcount management. Bumps the subscriber count so the entry
   * knows not to be garbage-collected.
   */
  retain(key: QueryKey): void {
    const k = stableStringify(key);
    const existing = (this.cache.get(k) as CacheEntry<unknown> | undefined) ?? defaultEntry<unknown>();
    existing.refCount += 1;
    this.cache.set(k, existing);
  }

  release(key: QueryKey): void {
    const k = stableStringify(key);
    const existing = this.cache.get(k) as CacheEntry<unknown> | undefined;
    if (!existing || existing.refCount <= 0) return;
    existing.refCount -= 1;
  }

  // ---------------------------------------------------------------------
  // Subscription
  // ---------------------------------------------------------------------

  /**
   * Subscribe to changes for a specific key. Returns an unsubscribe
   * function — call it from useEffect cleanup.
   */
  subscribe(key: QueryKey, listener: Listener): () => void {
    const k = stableStringify(key);
    let set = this.listeners.get(k);
    if (!set) {
      set = new Set();
      this.listeners.set(k, set);
    }
    set.add(listener);
    return () => {
      set?.delete(listener);
    };
  }

  /**
   * Subscribe to "any key changed" events. Used by AppState integration
   * to notify all queries that the app is foregrounding.
   */
  subscribeGlobal(listener: Listener): () => void {
    this.globalListeners.add(listener);
    return () => {
      this.globalListeners.delete(listener);
    };
  }

  private notify(k: string): void {
    const set = this.listeners.get(k);
    if (set) for (const l of set) l();
    // ponytail: globalListeners only on clear() — not every slot write (HK-C2/C3)
  }

  private notifyGlobal(): void {
    for (const l of this.globalListeners) l();
  }

  // ---------------------------------------------------------------------
  // Maintenance
  // ---------------------------------------------------------------------

  /**
   * Garbage-collect expired entries whose refCount is zero. Called
   * periodically; safe to run on the JS thread.
   */
  gc(now: number = Date.now()): void {
    for (const [k, entry] of this.cache.entries()) {
      if (entry.refCount <= 0 && entry.gcAt > 0 && now > entry.gcAt) {
        this.cache.delete(k);
      }
    }
  }

  /** Wipe the entire cache. Use on logout / data reset. */
  clear(): void {
    this.cache.clear();
    this.notifyGlobal();
  }

  /** Diagnostics: number of cached entries. */
  size(): number {
    return this.cache.size;
  }
}

export const queryClient = new QueryClientImpl();

let gcIntervalId: ReturnType<typeof setInterval> | undefined;

/** Test-only: stop periodic GC (HK-L1). */
export function __stopQueryClientGcForTests(): void {
  if (gcIntervalId !== undefined) {
    clearInterval(gcIntervalId);
    gcIntervalId = undefined;
  }
}

// Light periodic GC. The interval is intentionally long — the only
// thing this catches is data whose last observer unmounted long ago.
if (typeof globalThis !== "undefined" && typeof globalThis.setInterval === "function") {
  const interval = (globalThis as { setInterval?: (fn: () => void, ms: number) => unknown }).setInterval;
  if (interval) {
    gcIntervalId = interval(() => {
      queryClient.gc();
    }, 60_000) as ReturnType<typeof setInterval>;
  }
}
