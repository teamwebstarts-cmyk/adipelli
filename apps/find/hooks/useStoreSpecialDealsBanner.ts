import { useEffect, useMemo, useState } from 'react';

import { adCampaignService } from '../services';
import type { FlashSaleBanner } from '../screens/StoreDetail/storeDetailMappers';
import { mapAdCampaignsToFlashSaleBanners } from '../screens/StoreDetail/storeDetailMappers';

/** How long to keep the campaign list cached for, so we don't refetch on every screen focus. */
const CACHE_TTL_MS = 60_000;

/**
 * Default radius (in meters) used to decide whether a store is "nearby" the user.
 * 50 km covers a broad metro area / driveable distance so users in suburban or
 * spread-out regions still see store-owner special-deal banners on the home screen.
 */
export const DEFAULT_NEARBY_RADIUS_METERS = 50_000;

export type NearbyStoreCoordinate = {
  lat: number;
  lng: number;
};

type State = {
  banners: FlashSaleBanner[];
  loading: boolean;
  error: string | null;
  /** Bumped whenever the cache is refreshed so consumers can force re-render. */
  fetchedAt: number;
};

let sharedCache: State = {
  banners: [],
  loading: false,
  error: null,
  fetchedAt: 0,
};
let inflight: Promise<void> | null = null;

/**
 * Region hint was removed from the AdCampaign API — proximity is client-side only (HK-C6).
 * See `filterBannersByNearbyRadius` below.
 */

/** Haversine distance in meters between two lat/lng points. */
function haversineMeters(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const phi1 = toRad(a.lat);
  const phi2 = toRad(b.lat);
  const dPhi = toRad(b.lat - a.lat);
  const dLambda = toRad(b.lng - a.lng);
  const h =
    Math.sin(dPhi / 2) ** 2 +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(dLambda / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Filter store-scoped banners to only the ones whose store is within `radiusMeters`
 * of the user's current location.
 *
 * - If `userCoords` is null (no user location), no filtering is applied — we don't
 *   know what's "nearby", so we show everything the server returned.
 * - If a banner has no `storeId` (e.g. a global store-owner campaign not tied to a
 *   single store), we keep it; we just can't verify proximity.
 * - If the store is missing from `storeCoordsById`, we keep the banner rather than
 *   dropping it — better to over-show than to silently hide a deal. (This is
 *   important because the home feed only includes `verified: true, status: active`
 *   stores — newly created test stores may not yet be in the feed.)
 */
export function filterBannersByNearbyRadius(
  banners: FlashSaleBanner[],
  userCoords: NearbyStoreCoordinate | null,
  storeCoordsById: Map<string, NearbyStoreCoordinate> | null | undefined,
  radiusMeters: number = DEFAULT_NEARBY_RADIUS_METERS,
): FlashSaleBanner[] {
  if (!userCoords) {
    if (__DEV__) {
      console.log(
        `[storeSpecialBanners] filterBannersByNearbyRadius: no userCoords — keeping all ${banners.length} banners`,
      );
    }
    return banners;
  }
  // ponytail: radiusMeters=0 would drop every store; treat as "no radius filter"
  if (radiusMeters <= 0) return banners;
  let kept = 0;
  let dropped = 0;
  let missingCoord = 0;
  const result = banners.filter((banner) => {
    if (!banner.storeId) {
      kept++;
      return true; // global, no storeId to check
    }
    let storeCoord = storeCoordsById?.get(banner.storeId);
    if (!storeCoord && banner.storeCoords) {
      storeCoord = {
        lat: banner.storeCoords.latitude,
        lng: banner.storeCoords.longitude,
      };
    }
    
    if (!storeCoord) {
      missingCoord++;
      kept++; // we don't have coords, keep rather than drop
      return true;
    }
    const distance = haversineMeters(userCoords, storeCoord);
    if (distance <= radiusMeters) {
      kept++;
      return true;
    }
    dropped++;
    return false;
  });

  if (__DEV__) {
    console.log(
      `[storeSpecialBanners] filterBannersByNearbyRadius: ` +
      `user=(${userCoords.lat.toFixed(4)},${userCoords.lng.toFixed(4)}) ` +
      `storesInMap=${storeCoordsById?.size ?? 0} ` +
      `radiusKm=${(radiusMeters / 1000).toFixed(0)} ` +
      `kept=${kept} dropped(distance)=${dropped} kept(missingCoord)=${missingCoord}`,
    );
  }

  return result;
}

async function refresh(): Promise<void> {
  if (inflight) return inflight;
  inflight = (async () => {
    sharedCache = { ...sharedCache, loading: true, error: null };
    try {
      // Intentionally do NOT pass `region` — server exact-match filter drops valid campaigns.
      const campaigns = await adCampaignService.getActive({
        audience: 'customers',
      });
      const banners = mapAdCampaignsToFlashSaleBanners(campaigns);

      if (__DEV__) {
        const storesWithId = banners.filter((b) => b.storeId).length;
        const withoutId = banners.length - storesWithId;
        console.log(
          `[storeSpecialBanners] raw from /ad-campaigns/active: ${campaigns.length} campaigns → ${banners.length} banners ` +
          `(with storeId: ${storesWithId}, without storeId: ${withoutId})`,
        );
      }

      sharedCache = {
        banners,
        loading: false,
        error: null,
        fetchedAt: Date.now(),
      };
    } catch (e: any) {
      sharedCache = {
        ...sharedCache,
        loading: false,
        error: e?.message ?? 'Failed to load banners',
        fetchedAt: Date.now(),
      };
      throw e;
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

export type UseStoreSpecialDealsBannerOptions = {
  forceRefresh?: boolean;
  /** User's current location; when provided, banners are filtered to nearby stores. */
  userCoords?: NearbyStoreCoordinate | null;
  /**
   * Map of storeId -> {lat,lng} for all stores we have coordinates for. Combined
   * with `userCoords` to perform the radius filter. Typically built from the home
   * feed's `stores` array.
   */
  storeCoordsById?: Map<string, NearbyStoreCoordinate> | null;
  /** Radius in meters for the "nearby" filter. Defaults to 10 km. */
  radiusMeters?: number;
};

/**
 * Hook for "store special deal banners" — campaigns uploaded by store owners via
 * the AdCampaign system.
 *
 * - Caches the result for `CACHE_TTL_MS` to avoid re-hitting the API on every focus.
 * - When `userCoords` and `storeCoordsById` are supplied, filters banners down to
 *   only those whose store is within `radiusMeters` of the user.
 * - Survives the user changing location — the next call refreshes the cache.
 */
export function useStoreSpecialDealsBanner(options: UseStoreSpecialDealsBannerOptions = {}) {
  const { userCoords, storeCoordsById, radiusMeters = DEFAULT_NEARBY_RADIUS_METERS } = options;
  const forceRefresh = options.forceRefresh ?? false;
  const storeCoordsSize = storeCoordsById?.size ?? 0;

  const [state, setState] = useState<State>(() =>
    sharedCache.fetchedAt === 0 ? { ...sharedCache, loading: true } : sharedCache,
  );

  useEffect(() => {
    let unsubInvalidation: (() => void) | undefined;
    let cancelled = false;
    import('../services/sessionManager').then(({ session }) => {
      if (cancelled) return;
      unsubInvalidation = session.onInvalidation(() => {
        __resetStoreSpecialDealsBannerCache();
        setState({ ...sharedCache, loading: true });
      });
    });
    return () => {
      cancelled = true;
      unsubInvalidation?.();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const stale = Date.now() - sharedCache.fetchedAt > CACHE_TTL_MS;
    if (forceRefresh || stale || sharedCache.fetchedAt === 0) {
      refresh()
        .then(() => {
          if (!cancelled) setState(sharedCache);
        })
        .catch(() => {
          if (!cancelled) setState(sharedCache);
        });
    } else {
      setState(sharedCache);
    }
    return () => {
      cancelled = true;
    };
  }, [forceRefresh]);

  const refreshNow = useMemo(
    () => () =>
      refresh()
        .then(() => setState(sharedCache))
        .catch(() => setState(sharedCache)),
    [],
  );

  /**
   * Apply the radius filter on top of the raw fetched banners. We filter at the
   * hook layer (not in `refresh`) so the cache stays region-keyed but the visible
   * set is always proximity-aware.
   */
  const banners = useMemo(
    () => filterBannersByNearbyRadius(state.banners, userCoords ?? null, storeCoordsById, radiusMeters),
    [state.banners, userCoords?.lat, userCoords?.lng, storeCoordsSize, radiusMeters],
  );

  return {
    /** Store-specific banners after the radius filter. */
    banners,
    /** Unfiltered banners (everything the server returned). Useful for debugging. */
    rawBanners: state.banners,
    loading: state.loading,
    error: state.error,
    refresh: refreshNow,
  };
}

/**
 * Test-only utility. Resets the shared cache so the next hook mount refetches.
 */
export function __resetStoreSpecialDealsBannerCache() {
  sharedCache = {
    banners: [],
    loading: true,
    error: null,
    fetchedAt: 0,
  };
  inflight = null;
}
