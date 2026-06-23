import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, DeviceEventEmitter } from 'react-native';
import { useRoute } from '@react-navigation/native';
import * as Location from 'expo-location';

import type { ShopProductCardData } from '@/components/product/shopProductCardAssets';

import {
  adCampaignService,
  favoriteService,
  inventoryService,
  locationService,
  reviewService,
  session,
  storeProductConfigService,
  storeService,
} from '../../services';
import {
  fetchWithCache,
  invalidateQuery,
  queryKeys,
  queryTTL,
} from '../../hooks/query';
import { filterProductsForUser } from '../../services/ageRestriction';

import type { OpeningHoursDay } from './storeDetailHours';
import {
  buildProductFilters,
  mapAdCampaignsToFlashSaleBanners,
  mapInventoryItemToShopProduct,
  mapInventoryResponseToItems,
  mapReviewResponse,
  mapStoreResponseToShopDetailStore,
  mergeStoreProductConfig,
  type FlashSaleBanner,
  type ShopDetailStore,
  type StoreDetailReviewsSummary,
  type StoreInventoryItem,
} from './storeDetailMappers';
import { mapOpeningHoursToModalSchedule, type OpeningHoursEntry } from './storeDetailHours';
import {
  STORE_REVIEW_UPDATED_EVENT,
  type StoreReviewUpdatedPayload,
} from './storeReviewEvents';

type StoreDetailRouteParams = {
  stationId?: string;
  userLat?: number;
  userLng?: number;
};

export type UseStoreDetailDataResult = {
  loading: boolean;
  loadingProducts: boolean;
  error: string | null;
  stationId: string | undefined;
  store: ShopDetailStore | null;
  products: ShopProductCardData[];
  filters: string[];
  flashSaleBanners: FlashSaleBanner[];
  reviewsSummary: StoreDetailReviewsSummary;
  isFavorite: boolean;
  openingHoursSchedule: OpeningHoursDay[];
  coordinates: { lat: number; lng: number } | null;
  rawStation: Record<string, unknown> | null;
  /** True only when the backend says this store is in the Coffee Streak program. */
  isStreakPartner: boolean;
  toggleFavorite: () => Promise<void>;
  refresh: () => Promise<void>;
};

async function resolveUserCoordinates(
  passedLat?: number,
  passedLng?: number,
): Promise<{ lat?: number; lng?: number }> {
  if (passedLat !== undefined && passedLng !== undefined) {
    return { lat: passedLat, lng: passedLng };
  }

  const stored = locationService.getCurrentLocation();
  if (stored) {
    return { lat: stored.lat, lng: stored.lng };
  }

  try {
    const { status } = await Location.getForegroundPermissionsAsync();
    if (status === 'granted') {
      const loc =
        (await Location.getLastKnownPositionAsync({})) ||
        (await Location.getCurrentPositionAsync({}));
      if (loc) {
        return { lat: loc.coords.latitude, lng: loc.coords.longitude };
      }
    }
  } catch {
    /* ignore location errors */
  }

  return {};
}

export function useStoreDetailData(): UseStoreDetailDataResult {
  const route = useRoute();
  const params = (route.params ?? {}) as StoreDetailRouteParams;
  const stationId = params.stationId;
  const passedLat = params.userLat;
  const passedLng = params.userLng;

  const [loading, setLoading] = useState(true);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [store, setStore] = useState<ShopDetailStore | null>(null);
  const [coordinates, setCoordinates] = useState<{ lat: number; lng: number } | null>(null);
  const [rawStation, setRawStation] = useState<Record<string, unknown> | null>(null);
  const [inventoryItems, setInventoryItems] = useState<StoreInventoryItem[]>([]);
  const [reviewsSummary, setReviewsSummary] = useState<StoreDetailReviewsSummary>({
    rating: 0,
    count: 0,
    reviews: [],
  });
  const [isFavorite, setIsFavorite] = useState(false);
  const [flashSaleBanners, setFlashSaleBanners] = useState<FlashSaleBanner[]>([]);
  const [user, setUser] = useState<unknown>(null);

  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    session.getUser().then((u) => {
      if (mounted) setUser(u);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const load = useCallback(async (options?: { freshCoords?: boolean }) => {
    if (!stationId) {
      setError('No station selected');
      setLoading(false);
      setLoadingProducts(false);
      return;
    }

    setLoading(true);
    setLoadingProducts(true);
    setError(null);

    try {
      const { lat, lng } = await resolveUserCoordinates(
        options?.freshCoords ? undefined : passedLat,
        options?.freshCoords ? undefined : passedLng,
      );
      const resp = (await fetchWithCache(
        queryKeys.store(stationId),
        () => storeService.get(stationId, lat, lng),
        { staleTime: queryTTL.short },
      )) as unknown as Record<string, unknown> | null;

      if (!mountedRef.current) return;

      if (!resp) {
        setError('Station not found');
        setStore(null);
        setRawStation(null);
        setCoordinates(null);
        setLoading(false);
        setLoadingProducts(false);
        return;
      }

      const mapped = mapStoreResponseToShopDetailStore(resp, lat, lng);
      setStore(mapped.store);
      setCoordinates(mapped.coordinates);
      setRawStation(resp);

      const ratingValue =
        typeof resp.rating === 'object' && resp.rating != null && 'avg' in resp.rating
          ? Number((resp.rating as { avg?: number }).avg) || 0
          : Number(resp.rating) || 0;
      const ratingCount =
        typeof resp.rating === 'object' && resp.rating != null && 'count' in resp.rating
          ? Number((resp.rating as { count?: number }).count) || 0
          : 0;

      setReviewsSummary((prev) => ({
        ...prev,
        rating: ratingValue,
        count: ratingCount,
      }));

      setLoading(false);

      fetchWithCache(
        queryKeys.storeInventory(stationId),
        () => inventoryService.getByStore(stationId),
        { staleTime: queryTTL.short },
      )
        .then(async (inv) => {
          if (!mountedRef.current) return;
          const baseItems = mapInventoryResponseToItems(inv);
          const ids = baseItems.map((item) => String(item.id));
          let byCfg: Record<string, Record<string, unknown>> = {};
          try {
            byCfg = (await fetchWithCache(
              queryKeys.storeProductConfigs(stationId),
              () => storeProductConfigService.getBatch(String(stationId), ids) as unknown as Promise<Record<string, Record<string, unknown>>>,
              { staleTime: queryTTL.short },
            )) as Record<string, Record<string, unknown>>;
          } catch {
            byCfg = {};
          }
          setInventoryItems(mergeStoreProductConfig(baseItems, byCfg));
        })
        .catch(() => {
          if (mountedRef.current) setInventoryItems([]);
        })
        .finally(() => {
          if (mountedRef.current) setLoadingProducts(false);
        });

      fetchWithCache(
        queryKeys.storeReviews(stationId),
        () => reviewService.getByStore(stationId, { page: 1, limit: 50 }),
        { staleTime: queryTTL.nearRealtime },
      )
        .then((reviewResponse) => {
          if (!mountedRef.current) return;
          setReviewsSummary({
            rating: ratingValue,
            count: reviewResponse.pagination?.total ?? reviewResponse.reviews?.length ?? ratingCount,
            reviews: mapReviewResponse(reviewResponse.reviews ?? []),
          });
        })
        .catch(() => {
          if (mountedRef.current) {
            setReviewsSummary({ rating: ratingValue, count: ratingCount, reviews: [] });
          }
        });

      fetchWithCache(
        queryKeys.storeFavorite(stationId),
        () => favoriteService.check(stationId),
        { staleTime: queryTTL.nearRealtime },
      )
        .then((favCheck) => {
          if (mountedRef.current) setIsFavorite(favCheck.isFavorite);
        })
        .catch(() => {
          /* keep default false */
        });

      fetchWithCache(
        queryKeys.storeBanners(stationId),
        () => adCampaignService.getActive({ audience: 'customers', storeId: stationId }),
        { staleTime: queryTTL.medium },
      )
        .then((campaigns) => {
          if (mountedRef.current) {
            setFlashSaleBanners(mapAdCampaignsToFlashSaleBanners(campaigns));
          }
        })
        .catch(() => {
          if (mountedRef.current) setFlashSaleBanners([]);
        });
    } catch (err) {
      console.error('useStoreDetailData load error:', err);
      if (mountedRef.current) {
        setError('Failed to load station data');
        setLoading(false);
        setLoadingProducts(false);
      }
    }
  }, [passedLat, passedLng, stationId]);

  useEffect(() => {
    load();
  }, [load]);

  const refreshReviewsSummary = useCallback(async () => {
    if (!stationId) return;
    try {
      const [stats, reviewResponse] = await Promise.all([
        fetchWithCache(
          queryKeys.storeReviewStats(stationId),
          () => reviewService.getStats(stationId),
          { staleTime: queryTTL.nearRealtime },
        ),
        fetchWithCache(
          queryKeys.storeReviews(stationId),
          () => reviewService.getByStore(stationId, { page: 1, limit: 50 }),
          { staleTime: queryTTL.nearRealtime },
        ),
      ]);
      if (!mountedRef.current) return;

      const avg = stats.averageRating ?? 0;
      const count =
        stats.totalReviews ??
        reviewResponse.pagination?.total ??
        reviewResponse.reviews?.length ??
        0;
      const ratingStr = avg > 0 ? avg.toFixed(1) : '0.0';
      const ratingLabel =
        count > 0 ? `${count} Review${count === 1 ? '' : 's'}:` : '0 Reviews:';

      setReviewsSummary({
        rating: avg,
        count,
        reviews: mapReviewResponse(reviewResponse.reviews ?? []),
      });
      setStore((prev) =>
        prev ? { ...prev, rating: ratingStr, ratingLabel } : null,
      );
    } catch {
      /* keep existing summary */
    }
  }, [stationId]);

  useEffect(() => {
    const subscription = DeviceEventEmitter.addListener(
      STORE_REVIEW_UPDATED_EVENT,
      (payload: StoreReviewUpdatedPayload) => {
        if (!stationId || String(payload.storeId) !== String(stationId)) return;
        // Drop any cached review / review-stats for this store so the next
        // read picks up the freshest values from the server.
        invalidateQuery(queryKeys.storeReviews(stationId));
        invalidateQuery(queryKeys.storeReviewStats(stationId));
        refreshReviewsSummary();
      },
    );
    return () => subscription.remove();
  }, [stationId, refreshReviewsSummary]);

  const toggleFavorite = useCallback(async () => {
    if (!stationId) return;

    const token = await session.getToken();
    if (!token) {
      Alert.alert(
        'Sign in required',
        'Please sign in to save stores to your favorites.',
      );
      return;
    }

    setIsFavorite((prev) => !prev);
    try {
      await favoriteService.toggle(stationId);
      invalidateQuery(queryKeys.storeFavorite(stationId));
    } catch (toggleErr) {
      console.warn('Toggle favorite failed', toggleErr);
      setIsFavorite((prev) => !prev);
    }
  }, [stationId]);

  const ageFilteredItems = useMemo(
    () => filterProductsForUser(inventoryItems, user as Parameters<typeof filterProductsForUser>[1]),
    [inventoryItems, user],
  );

  const products = useMemo(
    () => ageFilteredItems.map((item) => mapInventoryItemToShopProduct(item, store?.name ?? '')),
    [ageFilteredItems, store?.name],
  );

  const filters = useMemo(
    () => buildProductFilters(ageFilteredItems.map((item) => item.category)),
    [ageFilteredItems],
  );

  const openingHoursSchedule = useMemo(
    () =>
      mapOpeningHoursToModalSchedule(
        rawStation?.openingHours as OpeningHoursEntry[] | undefined,
      ),
    [rawStation?.openingHours],
  );

  const isStreakPartner = useMemo(() => {
    if (!rawStation) return false;
    const flag = (rawStation as { isStreakPartner?: unknown }).isStreakPartner;
    return flag === true;
  }, [rawStation]);

  return {
    loading,
    loadingProducts,
    error,
    stationId,
    store,
    products,
    filters,
    flashSaleBanners,
    reviewsSummary,
    isFavorite,
    openingHoursSchedule,
    coordinates,
    rawStation,
    isStreakPartner,
    toggleFavorite,
    refresh: () => load({ freshCoords: true }),
  };
}
