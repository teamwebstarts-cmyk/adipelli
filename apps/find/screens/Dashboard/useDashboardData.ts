import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DeviceEventEmitter } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import type { ICategory } from '@adipeli/shared-types/src/category';
import type { IHomeStoreFilter } from '@adipeli/shared-types/src/home';
import type { IStore } from '@adipeli/shared-types/src/store';
import type { ProductCardData } from '@/components/product';

import {
  homeService,
  locationService,
  notificationService,
  promoProductService,
  session,
} from '../../services';
import { hydrateUserLocation } from '../../services/locationHydration';
import { requestPostAuthPermissions } from '../../utils/postAuthPermissions';
import { filterCategoriesForUser, filterStationsForUser, filterStoreFiltersForDisplay } from '../../services/ageRestriction';
import type { StationSuggestion } from '../../services/search';
import { resolveImageUrl } from '../../services/utils';
import { formatDuration } from '../../utils/formatters';
import {
  useStoreSpecialDealsBanner,
  type NearbyStoreCoordinate,
} from '../../hooks/useStoreSpecialDealsBanner';
import { fetchWithCache, invalidateQuery, queryClient, queryKeys, queryTTL, useToggleFavoriteProduct } from '../../hooks/query';
import { invalidateCoinCaches } from '@/hooks/useDisplayCoinBalance';
import { useFavoriteProductIds } from '@/hooks/useFavoriteProductIds';
import { productCardFavoriteKeyMatches } from '../../utils/favoriteProductId';

import { computeOpenNow } from './dashboardHelpers';
import { mapCategoryToHomeChip, mapDealToProductCard, mapPromoDealToProductCard, mapStationToHomeStoreCard, resolveStoreImageUri } from './homeDataMappers';
import {
  STORE_REVIEW_UPDATED_EVENT,
  type StoreReviewUpdatedPayload,
} from '../StoreDetail/storeReviewEvents';
import { filterOrphanDeals } from '../../utils/dealSanity';

/** ponytail: self-check — first paint skips debounce; filter changes keep 150ms coalesce */
export function homeFeedFetchDelayMs(hasLoadedOnce: boolean, locationChanged: boolean): number {
  if (!hasLoadedOnce || locationChanged) return 0;
  return 150;
}

if (__DEV__) {
  console.assert(homeFeedFetchDelayMs(false, false) === 0, '[homeFeedFetchDelayMs] first load');
  console.assert(homeFeedFetchDelayMs(true, false) === 150, '[homeFeedFetchDelayMs] filter debounce');
  console.assert(homeFeedFetchDelayMs(true, true) === 0, '[homeFeedFetchDelayMs] location change');
}

type AdBanner = {
  id: string;
  imageUrl?: string;
  link?: string;
  title?: string;
};

/** Extract lat/lng from an IStore. Returns null when the store has no usable coordinates. */
function extractStoreCoordinates(store: any): NearbyStoreCoordinate | null {
  // Prefer the canonical GeoJSON `location.geo.coordinates` ([lng, lat]).
  const geoCoords = store?.location?.geo?.coordinates;
  if (Array.isArray(geoCoords) && geoCoords.length >= 2) {
    const lng = Number(geoCoords[0]);
    const lat = Number(geoCoords[1]);
    if (Number.isFinite(lat) && Number.isFinite(lng)) return { lat, lng };
  }

  // Fallback: the home feed sometimes exposes a `lat`/`lng` pair directly on the
  // raw store record.
  const lat = Number(store?.lat);
  const lng = Number(store?.lng);
  if (Number.isFinite(lat) && Number.isFinite(lng)) return { lat, lng };

  return null;
}

function mapStoreToStation(s: any): StationSuggestion {
  const apiPrices = s.effectiveGasStationPrices;
  const buildPricesFromRaw = () => ({
    regularCash: s.gasStationPriceRegularCash ?? s.gasStationPrice,
    regularCredit: s.gasStationPriceRegularCredit,
    midgradeCash: s.gasStationPriceMidgradeCash,
    midgradeCredit: s.gasStationPriceMidgradeCredit,
    dieselCash: s.gasStationPriceDieselCash,
    dieselCredit: s.gasStationPriceDieselCredit,
  });
  const hasApiPrices =
    apiPrices &&
    (apiPrices.regularCash != null ||
      apiPrices.regularCredit != null ||
      apiPrices.midgradeCash != null ||
      apiPrices.dieselCash != null);
  const effectivePrices = hasApiPrices ? apiPrices : buildPricesFromRaw();
  const gasPrice = s.effectiveGasStationPrice ?? s.gasStationPrice;

  return {
    id: s._id,
    name: s.name,
    location: s.location,
    distance: s._distanceText || 'Nearby',
    _distanceMeters: s._distanceMeters,
    time: formatDuration(s._durationText),
    rating: typeof s.rating === 'object' && s.rating?.avg ? s.rating.avg : typeof s.rating === 'number' ? s.rating : 0,
    reviews: typeof s.rating === 'object' && s.rating?.count ? s.rating.count : 0,
    openNow: computeOpenNow(s.openingHours) ?? s.status === 'active',
    address: s.location?.address || s.address,
    category: s.category,
    categories: s.categories || [],
    image: resolveStoreImageUri(s),
    gasStationPrice: gasPrice,
    effectiveGasStationPrices: effectivePrices,
    isStreakPartner: !!s.isStreakPartner,
    promoLabel: s.promoLabel,
    storeType: s.storeType,
  } as StationSuggestion;
}

type HomeFeedResponse = Awaited<ReturnType<typeof homeService.getFeed>>;

function readSyncedLocation() {
  const current = locationService.getCurrentLocation();
  if (!current) return null;
  return {
    locationName: current.address || 'Unknown Address',
    locationLabel: current.label || current.type || 'Current Location',
    coordinates: { lat: current.lat, lng: current.lng } as { lat: number; lng: number },
  };
}

function mapFeedToDashboardState(feed: HomeFeedResponse) {
  const categories = feed.categories || [];
  const topDeals = (filterOrphanDeals(feed.topDeals || []) as any[])
    .map((deal, index) => {
      const isPromo = (deal as any)?.isPromo === true || (deal as any)?.kind === 'promo';
      return isPromo
        ? mapPromoDealToProductCard(deal as any, index)
        : mapDealToProductCard(deal as any, index);
    })
    .filter((deal): deal is ProductCardData => deal != null)
    .filter((deal, index, arr) => arr.findIndex((d) => d.id === deal.id) === index)
    // Keep both promo and regular deal cards.
    //
    // This used to be `.filter((deal) => !!deal.promoProductId)`, which
    // silently dropped every non-promo card: `mapDealToProductCard` never
    // sets `promoProductId` (only `mapPromoDealToProductCard` does), and the
    // backend only marks promos. So whenever the server returned ordinary
    // deals (the normal case) the home carousel rendered empty.
    //
    // The intended rule is "only cards that have a badge", which both mappers
    // already enforce by returning `null` when there is no offer.
    .filter((deal) => !!deal.badge);

  const feedStores = feed.stores || [];
  const stations = feedStores
    .map(mapStoreToStation)
    .filter((station, index, arr) => arr.findIndex((s) => s.id === station.id) === index);

  const adBanners = (feed.banners || []).map((b) => ({
    id: b.id,
    imageUrl: b.imageUrl ? resolveImageUrl(b.imageUrl) || b.imageUrl : undefined,
    link: b.link,
    title: b.title,
  }));

  const storeFilters = filterStoreFiltersForDisplay(
    feed.storeFilters?.length ? feed.storeFilters : [{ key: 'all', label: 'All' }],
  );

  return {
    categories,
    topDeals,
    feedStores,
    stations,
    adBanners,
    storeFilters,
    unreadNotificationCount: feed.rewardsSummary?.unreadNotifications ?? 0,
    coinAmount: String(feed.rewardsSummary?.coins ?? feed.rewardsSummary?.points ?? 0),
  };
}

export function useDashboardData() {
  const navigation = useNavigation<any>();
  const toggleFavoriteMutation = useToggleFavoriteProduct();
  const { favoriteIdSet, hydrateProductCards, data: favoriteProductsData } = useFavoriteProductIds();

  const [user, setUser] = useState<any>(null);
  const [categories, setCategories] = useState<ICategory[]>([]);
  const [stations, setStations] = useState<StationSuggestion[]>([]);
  /** Raw store records from the home feed; kept for radius filtering of banners. */
  const [feedStores, setFeedStores] = useState<IStore[]>([]);
  const [adBanners, setAdBanners] = useState<AdBanner[]>([]);
  const [topDeals, setTopDeals] = useState<ProductCardData[]>([]);
  const [coinAmount, setCoinAmount] = useState('0');
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);
  const [storeFilters, setStoreFilters] = useState<IHomeStoreFilter[]>([{ key: 'all', label: 'All' }]);

  const initialLocation = readSyncedLocation();
  const [locationName, setLocationName] = useState(initialLocation?.locationName ?? 'Select Location');
  const [locationLabel, setLocationLabel] = useState(initialLocation?.locationLabel ?? 'Start Here');
  const [coordinates, setCoordinates] = useState<{ lat: number; lng: number } | null>(
    initialLocation?.coordinates ?? null,
  );

  const [activeFilter, setActiveFilter] = useState<string>('all');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [isStationLoading, setIsStationLoading] = useState(!initialLocation);
  const [isFeedRefreshing, setIsFeedRefreshing] = useState(false);
  const [locationHydrated, setLocationHydrated] = useState(!!initialLocation);
  const [refreshing, setRefreshing] = useState(false);

  /**
   * Build a `storeId -> {lat,lng}` map from the raw feed stores. Used to filter
   * store-special-deal banners down to the user's nearby radius. Recomputed only
   * when `feedStores` changes (i.e. when the home feed re-fetches).
   */
  const storeCoordsById = useMemo(() => {
    const map = new Map<string, NearbyStoreCoordinate>();
    for (const s of feedStores) {
      if (!s || s._id == null) continue;
      const coord = extractStoreCoordinates(s);
      if (coord) map.set(String(s._id), coord);
    }
    return map;
  }, [feedStores]);

  // Store special-deal banners: campaigns uploaded by store owners, filtered to the user's nearby radius.
  const {
    banners: storeSpecialBanners,
    loading: storeSpecialBannersLoading,
    refresh: refreshStoreSpecialBanners,
  } = useStoreSpecialDealsBanner({
    userCoords: coordinates,
    storeCoordsById,
  });

  const fetchingRef = useRef(false);
  const lastFetchKeyRef = useRef<string | null>(null);
  const fetchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fetchStationsRef = useRef<(() => Promise<void>) | null>(null);
  const hasLoadedFeedOnceRef = useRef(false);
  const lastFeedCoordsKeyRef = useRef<string | null>(null);

  const applyFeedToState = useCallback((feed: HomeFeedResponse) => {
    const mapped = mapFeedToDashboardState(feed);
    // Above-the-fold: banner, categories, header badges — commit first.
    setCategories(mapped.categories);
    setCoinAmount(mapped.coinAmount);
    setUnreadNotificationCount(mapped.unreadNotificationCount);
    setStoreFilters(mapped.storeFilters);
    setAdBanners(mapped.adBanners);
    hasLoadedFeedOnceRef.current = true;
    // ponytail: one rAF defer so shell paints before heavy lists reconcile
    requestAnimationFrame(() => {
      setTopDeals(hydrateProductCards(mapped.topDeals));
      setFeedStores(mapped.feedStores);
      setStations(mapped.stations);
    });
  }, [hydrateProductCards]);

  const displayedCategories = useMemo(() => filterCategoriesForUser(categories, user), [categories, user]);
  const displayedStations = useMemo(() => {
    const filtered = filterStationsForUser(stations, user) as StationSuggestion[];
    return [...filtered].sort((a, b) => {
      const aDist = a._distanceMeters;
      const bDist = b._distanceMeters;

      const aHasDist = typeof aDist === 'number' && !Number.isNaN(aDist) && a.distance !== 'N/A' && a.distance !== '–';
      const bHasDist = typeof bDist === 'number' && !Number.isNaN(bDist) && b.distance !== 'N/A' && b.distance !== '–';

      if (aHasDist && bHasDist) {
        return aDist - bDist;
      }
      if (aHasDist && !bHasDist) {
        return -1;
      }
      if (!aHasDist && bHasDist) {
        return 1;
      }
      return 0;
    });
  }, [stations, user]);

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
    if (!user?._id) return;
    void requestPostAuthPermissions(user._id).catch(() => { });
  }, [user?._id]);

  const syncLocationState = useCallback(() => {
    const current = locationService.getCurrentLocation();
    if (!current) {
      setLocationName('Explore nearby');
      setLocationLabel('Set location for local results');
      setCoordinates(null);
      return;
    }
    const nextCoords = { lat: current.lat, lng: current.lng };
    const coordKey = `${nextCoords.lat.toFixed(6)}_${nextCoords.lng.toFixed(6)}`;
    if (
      lastFeedCoordsKeyRef.current != null &&
      lastFeedCoordsKeyRef.current !== coordKey
    ) {
      lastFetchKeyRef.current = null;
      invalidateQuery(
        queryKeys.homeFeed({ lat: nextCoords.lat, lng: nextCoords.lng }),
      );
    }
    setLocationName(current.address || 'Unknown Address');
    setLocationLabel(current.label || current.type || 'Current Location');
    setCoordinates(nextCoords);
  }, []);

  const onLocationUpdated = useCallback(() => {
    const current = locationService.getCurrentLocation();
    lastFetchKeyRef.current = null;
    if (current) {
      invalidateQuery(queryKeys.homeFeed({ lat: current.lat, lng: current.lng }));
    }
    syncLocationState();
  }, [syncLocationState]);

  useEffect(() => {
    syncLocationState();
    const unsubscribe = locationService.subscribe((addr) => {
      if (addr) onLocationUpdated();
      else syncLocationState();
    });
    const unsubFocus = navigation.addListener('focus', () => {
      syncLocationState();
      if (locationService.getCurrentLocation()) {
        onLocationUpdated();
      }
    });
    const subscription = DeviceEventEmitter.addListener('location_updated', onLocationUpdated);
    return () => {
      unsubscribe();
      unsubFocus();
      subscription.remove();
    };
  }, [navigation, onLocationUpdated, syncLocationState]);

  useEffect(() => {
    const subscription = DeviceEventEmitter.addListener(
      STORE_REVIEW_UPDATED_EVENT,
      (payload: StoreReviewUpdatedPayload) => {
        if (!payload.storeId) return;
        setStations((prev) =>
          prev.map((station) =>
            station.id === payload.storeId
              ? {
                ...station,
                rating:
                  payload.averageRating != null
                    ? payload.averageRating
                    : station.rating,
                reviews:
                  payload.totalReviews != null
                    ? payload.totalReviews
                    : station.reviews,
              }
              : station,
          ),
        );
      },
    );
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      if (locationService.getCurrentLocation()) {
        if (!cancelled) {
          syncLocationState();
          setLocationHydrated(true);
        }
        return;
      }

      const cached = await locationService.getCachedCurrentLocation();
      if (cached && !cancelled) {
        syncLocationState();
        setLocationHydrated(true);
        return;
      }

      await hydrateUserLocation({ requestPermission: false });

      if (!cancelled) {
        syncLocationState();
        if (locationService.getCurrentLocation()) {
          DeviceEventEmitter.emit('location_updated');
        }
        setLocationHydrated(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [syncLocationState]);

  useEffect(() => {
    if (!locationHydrated) return;
    syncLocationState();
  }, [locationHydrated, syncLocationState]);

  const loadHomeFeed = useCallback(async () => {
    fetchingRef.current = true;
    const isInitialLoad = !hasLoadedFeedOnceRef.current;
    if (isInitialLoad) {
      setIsStationLoading(true);
    } else {
      setIsFeedRefreshing(true);
    }

    // Snapshot the coordinates at call time. We intentionally do NOT close
    // over the live `coordinates` object — that would change this callback's
    // identity on every render and re-fire the data-loading effect, which
    // can stampede the backend with parallel `home/feed` calls right when
    // the user picks a new location.
    const coordsSnapshot = coordinates;
    const coordKey = coordsSnapshot
      ? `${coordsSnapshot.lat.toFixed(6)}_${coordsSnapshot.lng.toFixed(6)}`
      : 'no_coords';

    const fetchFeed = () =>
      fetchWithCache(
        queryKeys.homeFeed({
          lat: coordsSnapshot?.lat,
          lng: coordsSnapshot?.lng,
        }),
        () =>
          homeService.getFeed({
            ...(coordsSnapshot
              ? { lat: coordsSnapshot.lat, lng: coordsSnapshot.lng }
              : {}),
            radius: 15000,
            storeLimit: 20,
            dealLimit: 6,
            storeFilter: activeFilter !== 'all' ? activeFilter : undefined,
            categoryId: selectedCategoryId || undefined,
          }),
        {
          staleTime: queryTTL.short,
          force: coordKey !== lastFeedCoordsKeyRef.current || lastFetchKeyRef.current === null,
        },
      );

    try {
      let feed;
      let lastErr: any = null;
      // Up to 3 attempts on `home/feed` (initial + 2 retries). This covers
      // transient ECONNRESETs that the axios-level same-URL retry may not
      // catch, without hammering the backend.
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          feed = await fetchFeed();
          lastErr = null;
          break;
        } catch (err: any) {
          lastErr = err;
          const status = err?.response?.status;
          const code = err?.response?.data?.code;
          const isNetworkErr = err?.message === 'Network Error' || err?.code === 'ERR_NETWORK' || !err?.response;
          if (status === 503 || code === 'STARTING_UP' || code === 'DATABASE_UNAVAILABLE') {
            // Backend is starting up; wait 2s and try once more.
            await new Promise((resolve) => setTimeout(resolve, 2000));
            continue;
          }
          if (isNetworkErr && attempt < 2) {
            // 600ms backoff: 0ms / 600ms / 1200ms. Slightly longer than the
            // axios-level retry so we don't double-stampede the server.
            await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
            continue;
          }
          throw err;
        }
      }
      if (lastErr && !feed) throw lastErr;
      if (!feed) throw new Error("home feed unavailable");

      applyFeedToState(feed);
      lastFeedCoordsKeyRef.current = coordKey;

      if (coordsSnapshot) {
        void (async () => {
          try {
            const currentUser = await session.getUser();
            if (currentUser?._id) {
              let tz: string | undefined = (currentUser as { timezone?: string }).timezone;
              if (!tz) {
                try {
                  tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
                } catch {
                  /* ignore */
                }
              }
              const syncRes = await notificationService.syncSmartNearby({
                lat: coordsSnapshot.lat,
                lng: coordsSnapshot.lng,
                radius: 100000,
                limit: 20,
                timezone: tz,
              });
              if (syncRes?.created) {
                DeviceEventEmitter.emit('notification_updated');
              }
            }
          } catch {
            /* best-effort */
          }
        })();
      }
    } catch (err: any) {
      const isNetworkError = err?.message === 'Network Error' || err?.code === 'ERR_NETWORK';
      if (!isNetworkError) {
        // Surface backend HTTP status + body so a future production failure
        // (e.g. /home/feed returning 500 from a sub-call throwing) is
        // diagnosable from the device logs / a remote crash report rather
        // than silently swallowed here.
        const status = err?.response?.status;
        const data = err?.response?.data;
        console.error('Failed to load home feed:', {
          message: err?.message,
          status,
          data,
          stack: err?.stack,
        });
      }
      lastFetchKeyRef.current = null;
    } finally {
      setIsFeedRefreshing(false);
      fetchingRef.current = false;
      // Align loading gate with deferred store/deal paint (see applyFeedToState).
      if (hasLoadedFeedOnceRef.current) {
        requestAnimationFrame(() => setIsStationLoading(false));
      } else {
        setIsStationLoading(false);
      }
    }
    // We deliberately close over the LATEST `coordinates` via the snapshot
    // inside the function. The dep array below uses individual fields so the
    // callback identity stays stable across unrelated re-renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeFilter, applyFeedToState, coordinates?.lat, coordinates?.lng, selectedCategoryId]);

  useEffect(() => {
    fetchStationsRef.current = loadHomeFeed;
  }, [loadHomeFeed]);

  useEffect(() => {
    if (!locationHydrated) return;

    if (fetchTimeoutRef.current) clearTimeout(fetchTimeoutRef.current);

    const coordKey = coordinates
      ? `${coordinates.lat.toFixed(6)}_${coordinates.lng.toFixed(6)}`
      : 'no_coords';
    const fetchKey = `${coordKey}_${activeFilter}_${selectedCategoryId || 'none'}`;
    if (fetchingRef.current || lastFetchKeyRef.current === fetchKey) return;

    const locationChanged =
      lastFeedCoordsKeyRef.current != null && lastFeedCoordsKeyRef.current !== coordKey;

    // Paint cached feed for the new coordinates immediately so the shell
    // is not blocked waiting on the network after a location change.
    if (coordinates) {
      const cachedFeed = queryClient.getData<HomeFeedResponse>(
        queryKeys.homeFeed({ lat: coordinates.lat, lng: coordinates.lng }),
      );
      if (cachedFeed) {
        applyFeedToState(cachedFeed);
        lastFeedCoordsKeyRef.current = coordKey;
      } else if (locationChanged) {
        setCategories([]);
        setTopDeals([]);
        setFeedStores([]);
        setStations([]);
        setIsFeedRefreshing(true);
      }
    }

    // Reserve the key SYNCHRONOUSLY so that any subsequent effect re-runs
    // (which fire from state changes caused by location subscribers firing
    // multiple times) bail out at the de-dup check above. We only release the
    // reservation if a new key comes in or the fetch fails.
    lastFetchKeyRef.current = fetchKey;

    const fetchDelayMs = homeFeedFetchDelayMs(hasLoadedFeedOnceRef.current, locationChanged);
    fetchTimeoutRef.current = setTimeout(async () => {
      if (fetchingRef.current) return;
      await loadHomeFeed();
    }, fetchDelayMs);

    return () => {
      if (fetchTimeoutRef.current) clearTimeout(fetchTimeoutRef.current);
    };
  }, [
    applyFeedToState,
    locationHydrated,
    coordinates?.lat,
    coordinates?.lng,
    activeFilter,
    selectedCategoryId,
    loadHomeFeed,
  ]);

  /**
   * No-coords Top Deals fallback.
   *
   * The backend's `/home/feed` endpoint returns `topDeals: []` whenever the
   * request omits `lat`/`lng` (see `apps/service-backend/src/controller/src/home.ts`
   * `hasCoords` branch). Without this effect the home screen's "Top Deals"
   * section is hidden for users who haven't shared their location.
   *
   * `/promo-products/top-deals` is geo-optional — it returns active promos
   * sorted by coin reward when no location is supplied (see
   * `apps/service-backend/src/services/src/promoProductService.ts` and the
   * "geo omitted → unsorted fallback" test in
   * `apps/service-backend/src/services/src/__tests__/promo-products.test.ts.md`).
   *
   * We mirror the same call the standalone `useTopDealsListData` hook makes,
   * sharing the `promoTopDeals` cache key so a visit to the Top Deals list
   * page reuses the data we already fetched here.
   */
  useEffect(() => {
    if (!locationHydrated) return;
    if (coordinates) return; // home/feed already supplies geo-filtered topDeals
    let cancelled = false;
    (async () => {
      try {
        const params = { limit: 6 };
        const promos = await fetchWithCache(
          queryKeys.promoTopDeals(params),
          () => promoProductService.getTopDeals(params),
          { staleTime: queryTTL.long },
        );
        if (cancelled) return;
        const mapped = (filterOrphanDeals(promos || []) as any[])
          .map((promo, index) => mapPromoDealToProductCard(promo, index))
          .filter((deal): deal is ProductCardData => deal != null)
          .filter((deal) => !!deal.promoProductId);
        if (mapped.length > 0) {
          setTopDeals(hydrateProductCards(mapped));
        }
      } catch (e) {
        // Never break the home screen because of a promo-engine failure.
        // eslint-disable-next-line no-console
        console.warn('[home] no-coords promo top deals failed', e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [locationHydrated, coordinates?.lat, coordinates?.lng, hydrateProductCards]);

  useEffect(() => {
    if (favoriteProductsData === undefined) return;
    setTopDeals((prev) => {
      if (prev.length === 0) return prev;
      const next = hydrateProductCards(prev);
      const changed = next.some((deal, i) => deal.favorited !== prev[i]?.favorited);
      return changed ? next : prev;
    });
  }, [favoriteProductsData, hydrateProductCards, favoriteIdSet]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    lastFetchKeyRef.current = null;
    // Invalidate the home-feed cache so the next fetch is fresh.
    // We invalidate the *current* coordinates' key; if coordinates have
    // changed since the last fetch, that key is the one that matters.
    const current = locationService.getCurrentLocation();
    invalidateQuery(
      queryKeys.homeFeed({
        lat: current?.lat,
        lng: current?.lng,
      }),
    );
    invalidateCoinCaches();
    await Promise.all([loadHomeFeed(), refreshStoreSpecialBanners()]);
    setRefreshing(false);
  }, [loadHomeFeed, refreshStoreSpecialBanners]);

  const toggleDealFavorite = useCallback(
    (productKey: string, currentlyFavorited?: boolean) => {
      setTopDeals((prev) =>
        prev.map((deal) => {
          if (!productCardFavoriteKeyMatches(productKey, deal)) return deal;
          const wasFavorited = currentlyFavorited ?? deal.favorited;
          const nextFavorited = !wasFavorited;
          toggleFavoriteMutation.mutate({ productId: productKey, favorited: nextFavorited });
          return { ...deal, favorited: nextFavorited };
        }),
      );
    },
    [toggleFavoriteMutation],
  );

  const selectCategory = useCallback((categoryId: string | null) => {
    setSelectedCategoryId((prev) => (prev === categoryId ? null : categoryId));
    lastFetchKeyRef.current = null;
  }, []);

  return {
    user,
    locationName,
    locationLabel,
    coordinates,
    displayedCategories,
    displayedStations,
    adBanners,
    /** Store-scoped special-deal banners (e.g. "7-Eleven 20% off"). */
    storeSpecialBanners,
    /** True while the first batch of store-special banners is being fetched. */
    storeSpecialBannersLoading,
    topDeals,
    coinAmount,
    unreadNotificationCount,
    activeFilter,
    setActiveFilter: (filter: string) => {
      setActiveFilter(filter);
      lastFetchKeyRef.current = null;
    },
    selectedCategoryId,
    selectCategory,
    storeFilters,
    isStationLoading,
    isFeedRefreshing,
    locationHydrated,
    needsLocation: locationHydrated && coordinates == null,
    hasUserLocation: coordinates != null,
    refreshing,
    onRefresh,
    fetchStationsRef,
    toggleDealFavorite,
    mapCategoryToHomeChip,
    mapStationToHomeStoreCard,
  };
}
