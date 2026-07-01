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

import type { OpeningHoursDay, OpeningHoursEntry } from './storeDetailHours';
import { mapOpeningHoursToModalSchedule } from './storeDetailHours';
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
import { isCoffeeStreakPartnerStore } from '../../utils/coffeeStreakPartner';
import {
  STORE_REVIEW_UPDATED_EVENT,
  type StoreReviewUpdatedPayload,
} from './storeReviewEvents';

/** Initial window — enough to fill the screen without loading the full catalog. */
const INITIAL_PAGE_SIZE = 20;
/** Subsequent pages — triggered when user scrolls near the bottom. */
const LOAD_MORE_PAGE_SIZE = 15;
/** ponytail: 300ms coalesce; upgrade path is useDeferredValue if input lag shows up */
const SEARCH_DEBOUNCE_MS = 300;

type StoreDetailRouteParams = {
  stationId?: string;
  userLat?: number;
  userLng?: number;
};

export type UseStoreDetailDataResult = {
  loading: boolean;
  loadingProducts: boolean;
  loadingMore: boolean;
  hasMore: boolean;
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
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  loadMoreProducts: () => Promise<void>;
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

function readTotalProducts(
  inv: unknown,
  skip: number,
  pageLen: number,
  limit: number,
): number {
  const record = inv as { totalProducts?: unknown } | null | undefined;
  const total = Number(record?.totalProducts);
  if (Number.isFinite(total) && total >= 0) return total;
  // ponytail: backend omitted total — infer "maybe more" when page is full
  if (pageLen >= limit) return skip + pageLen + 1;
  return skip + pageLen;
}

export function useStoreDetailData(): UseStoreDetailDataResult {
  const route = useRoute();
  const params = (route.params ?? {}) as StoreDetailRouteParams;
  const stationId = params.stationId;
  const passedLat = params.userLat;
  const passedLng = params.userLng;

  const [loading, setLoading] = useState(true);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [store, setStore] = useState<ShopDetailStore | null>(null);
  const [coordinates, setCoordinates] = useState<{ lat: number; lng: number } | null>(null);
  const [rawStation, setRawStation] = useState<Record<string, unknown> | null>(null);
  const [inventoryItems, setInventoryItems] = useState<StoreInventoryItem[]>([]);
  /** Raw API offset for the next page (unfiltered row count, not age-filtered length). */
  const [inventorySkip, setInventorySkip] = useState(0);
  const [totalProducts, setTotalProducts] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [inventoryRefreshKey, setInventoryRefreshKey] = useState(0);
  const [reviewsSummary, setReviewsSummary] = useState<StoreDetailReviewsSummary>({
    rating: 0,
    count: 0,
    reviews: [],
  });
  const [isFavorite, setIsFavorite] = useState(false);
  const [flashSaleBanners, setFlashSaleBanners] = useState<FlashSaleBanner[]>([]);
  const [user, setUser] = useState<unknown>(null);

  const mountedRef = useRef(true);
  const configLoadedIdsRef = useRef(new Set<string>());
  const loadingMoreRef = useRef(false);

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

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery.trim()), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchInventoryPage = useCallback(
    async (skip: number, limit: number, search: string) => {
      if (!stationId) return { baseItems: [] as StoreInventoryItem[], totalProducts: 0 };

      const inv = await fetchWithCache(
        queryKeys.storeInventoryPage(stationId, { skip, limit, search }),
        () =>
          inventoryService.getByStore(stationId, {
            skip,
            limit,
            search: search || undefined,
          }),
        { staleTime: queryTTL.short },
      );
      const baseItems = mapInventoryResponseToItems(inv);
      return {
        baseItems,
        totalProducts: readTotalProducts(inv, skip, baseItems.length, limit),
      };
    },
    [stationId],
  );

  const enrichWithConfigs = useCallback(
    async (baseItems: StoreInventoryItem[]) => {
      if (!stationId || baseItems.length === 0) return baseItems;

      const newIds = baseItems
        .map((item) => String(item.id))
        .filter((id) => !configLoadedIdsRef.current.has(id));
      if (newIds.length === 0) return baseItems;

      let byCfg: Record<string, Record<string, unknown>> = {};
      try {
        byCfg = (await storeProductConfigService.getBatch(
          String(stationId),
          newIds,
        )) as unknown as Record<string, Record<string, unknown>>;
      } catch {
        byCfg = {};
      }
      newIds.forEach((id) => configLoadedIdsRef.current.add(id));
      return mergeStoreProductConfig(baseItems, byCfg);
    },
    [stationId],
  );

  const loadInventoryFirstPage = useCallback(
    async (search: string) => {
      if (!stationId) {
        setLoadingProducts(false);
        return;
      }

      setLoadingProducts(true);
      setInventoryItems([]);
      setInventorySkip(0);
      configLoadedIdsRef.current.clear();

      try {
        const { baseItems, totalProducts: total } = await fetchInventoryPage(
          0,
          INITIAL_PAGE_SIZE,
          search,
        );
        const merged = await enrichWithConfigs(baseItems);
        if (!mountedRef.current) return;
        setInventoryItems(merged);
        setInventorySkip(baseItems.length);
        setTotalProducts(total);
      } catch {
        if (mountedRef.current) {
          setInventoryItems([]);
          setInventorySkip(0);
          setTotalProducts(0);
        }
      } finally {
        if (mountedRef.current) setLoadingProducts(false);
      }
    },
    [enrichWithConfigs, fetchInventoryPage, stationId],
  );

  useEffect(() => {
    if (!stationId) return;
    loadInventoryFirstPage(debouncedSearch);
  }, [stationId, debouncedSearch, inventoryRefreshKey, loadInventoryFirstPage]);

  const loadMoreProducts = useCallback(async () => {
    if (!stationId || loadingMoreRef.current || loadingProducts) return;
    if (inventorySkip >= totalProducts) return;

    loadingMoreRef.current = true;
    setLoadingMore(true);

    try {
      const skip = inventorySkip;
      const { baseItems, totalProducts: total } = await fetchInventoryPage(
        skip,
        LOAD_MORE_PAGE_SIZE,
        debouncedSearch,
      );
      if (baseItems.length === 0) {
        if (mountedRef.current) setTotalProducts(total);
        return;
      }

      const merged = await enrichWithConfigs(baseItems);
      if (!mountedRef.current) return;
      setInventoryItems((prev) => [...prev, ...merged]);
      setInventorySkip(skip + baseItems.length);
      setTotalProducts(total);
    } catch (err) {
      console.warn('loadMoreProducts failed', err);
    } finally {
      loadingMoreRef.current = false;
      if (mountedRef.current) setLoadingMore(false);
    }
  }, [
    debouncedSearch,
    enrichWithConfigs,
    fetchInventoryPage,
    inventorySkip,
    loadingProducts,
    stationId,
    totalProducts,
  ]);

  const load = useCallback(async (options?: { freshCoords?: boolean }) => {
    if (!stationId) {
      setError('No station selected');
      setLoading(false);
      setLoadingProducts(false);
      return;
    }

    setLoading(true);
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
      invalidateQuery(queryKeys.favoriteStores());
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

  const hasMore = inventorySkip < totalProducts;

  const openingHoursSchedule = useMemo(
    () =>
      mapOpeningHoursToModalSchedule(
        rawStation?.openingHours as OpeningHoursEntry[] | undefined,
      ),
    [rawStation?.openingHours],
  );

  const isStreakPartner = useMemo(
    () => isCoffeeStreakPartnerStore(rawStation as { isStreakPartner?: unknown; status?: unknown }),
    [rawStation],
  );

  const refresh = useCallback(async () => {
    setInventoryRefreshKey((key) => key + 1);
    await load({ freshCoords: true });
  }, [load]);

  return {
    loading,
    loadingProducts,
    loadingMore,
    hasMore,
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
    searchQuery,
    setSearchQuery,
    loadMoreProducts,
    toggleFavorite,
    refresh,
  };
}
