/**
 * Shared data layer for the DealsHub screen.
 *
 * Responsibilities:
 *   1. Fetch the same store-special-deal banners that the Home screen uses
 *      (see `useStoreSpecialDealsBanner` in `apps/find/hooks`).
 *   2. Fetch the current user's favorited store IDs from the Favorite service.
 *   3. Expose pre-filtered banner lists:
 *        - `banners`        — every nearby banner (Store Deals tab).
 *        - `forYouBanners`  — only banners from stores the user has liked
 *                             (For You tab). When the user has no favorites
 *                             yet, we still return every nearby banner as a
 *                             sensible fallback so the rail isn't empty.
 *
 * The hook deliberately does NOT touch the banner carousel's click behavior;
 * each tab decides whether taps navigate to the underlying store or open an
 * external link (none of that is wired today — banners are display-only).
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import type { FlashSaleBanner } from "../StoreDetail/storeDetailMappers";
import {
  useStoreSpecialDealsBanner,
  type NearbyStoreCoordinate,
} from "../../hooks/useStoreSpecialDealsBanner";
import { favoriteService } from "../../services";
import { fetchWithCache, queryKeys, queryTTL } from "../../hooks/query";

/** Shape of one row returned by `GET /favorites`. */
type RawFavoriteStation = {
  _id?: string;
  id?: string;
  station?: { _id?: string; id?: string } | string | null;
};

function extractFavoriteStoreId(row: unknown): string | null {
  if (!row || typeof row !== "object") return null;
  const fav = row as RawFavoriteStation;
  if (typeof fav.station === "string") return fav.station;
  if (fav.station && typeof fav.station === "object") {
    return fav.station._id || fav.station.id || null;
  }
  return fav._id || fav.id || null;
}

export function useDealsHubBanners({
  coords,
}: {
  coords?: { lat?: number; lng?: number } | null;
}) {
  const userCoords = useMemo<NearbyStoreCoordinate | null>(() => {
    if (typeof coords?.lat === "number" && typeof coords?.lng === "number") {
      return { lat: coords.lat, lng: coords.lng };
    }
    return null;
  }, [coords?.lat, coords?.lng]);

  // 1) Store-special-deal banners, filtered to the user's 50km radius.
  //    We pass no `storeCoordsById` because the DealsHub doesn't have the
  //    home feed's stores array in scope — `filterBannersByNearbyRadius`
  //    falls back to "keep all banners" when coords are missing, which is
  //    the correct fallback here too.
  const { banners, loading: bannersLoading } = useStoreSpecialDealsBanner({
    userCoords,
    storeCoordsById: undefined,
  });

  // 2) User's favorite store IDs.
  const [favoriteStoreIds, setFavoriteStoreIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [favoritesLoading, setFavoritesLoading] = useState(true);

  const loadFavorites = useCallback(async () => {
    setFavoritesLoading(true);
    try {
      const rows = (await fetchWithCache(
        queryKeys.favoriteStores(),
        () => favoriteService.list(),
        { staleTime: queryTTL.medium },
      )) as unknown[];
      const next = new Set<string>();
      for (const row of rows) {
        const id = extractFavoriteStoreId(row);
        if (id) next.add(String(id));
      }
      setFavoriteStoreIds(next);
    } catch (err) {
      // Auth or network failure — don't block the banner rail. We just
      // show no favorites, which the parent will treat as "no filter".
      if (__DEV__) {
        console.warn("[useDealsHubBanners] favorite list failed:", err);
      }
      setFavoriteStoreIds(new Set());
    } finally {
      setFavoritesLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFavorites();
  }, [loadFavorites]);

  // 3) For-You filter. When the user has zero favorites, fall back to the
  //    full banner list so the rail isn't empty on first run.
  const forYouBanners = useMemo<FlashSaleBanner[]>(() => {
    if (favoriteStoreIds.size === 0) return banners;
    return banners.filter(
      (b) => b.storeId && favoriteStoreIds.has(String(b.storeId)),
    );
  }, [banners, favoriteStoreIds]);

  return {
    /** All nearby banners (Store Deals tab). */
    banners,
    /** Banners filtered to the user's favorite stores (For You tab). */
    forYouBanners,
    /** True until BOTH the banner fetch and favorite fetch have settled. */
    loading: bannersLoading || favoritesLoading,
    refresh: loadFavorites,
  };
}
