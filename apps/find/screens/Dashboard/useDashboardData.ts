import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DeviceEventEmitter } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import type { ICategory } from '@adipeli/shared-types/src/category';
import type { IHomeStoreFilter } from '@adipeli/shared-types/src/home';
import type { IStore } from '@adipeli/shared-types/src/store';
import type { ProductCardData } from '@/components/product';

import {
  favoriteService,
  homeService,
  locationService,
  notificationService,
  session,
} from '../../services';
import { hydrateUserLocation } from '../../services/locationHydration';
import { filterCategoriesForUser, filterStationsForUser } from '../../services/ageRestriction';
import type { StationSuggestion } from '../../services/search';
import { resolveImageUrl } from '../../services/utils';
import { formatDuration } from '../../utils/formatters';
import {
  useStoreSpecialDealsBanner,
  type NearbyStoreCoordinate,
} from '../../hooks/useStoreSpecialDealsBanner';

import { computeOpenNow } from './dashboardHelpers';
import { mapCategoryToHomeChip, mapDealToProductCard, mapStationToHomeStoreCard, resolveStoreImageUri } from './homeDataMappers';
import {
  STORE_REVIEW_UPDATED_EVENT,
  type StoreReviewUpdatedPayload,
} from '../StoreDetail/storeReviewEvents';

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

export function useDashboardData() {
  const navigation = useNavigation<any>();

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

  const [locationName, setLocationName] = useState('Select Location');
  const [locationLabel, setLocationLabel] = useState('Start Here');
  const [coordinates, setCoordinates] = useState<{ lat: number; lng: number } | null>(null);

  const [activeFilter, setActiveFilter] = useState<string>('all');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [isStationLoading, setIsStationLoading] = useState(true);
  const [locationHydrated, setLocationHydrated] = useState(false);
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

  const displayedCategories = useMemo(() => filterCategoriesForUser(categories, user), [categories, user]);
  const displayedStations = useMemo(
    () => filterStationsForUser(stations, user) as StationSuggestion[],
    [stations, user],
  );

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
    const unsubscribe = locationService.subscribe((addr) => {
      if (addr) {
        setLocationName(addr.address || 'Unknown Address');
        setLocationLabel(addr.label || addr.type || 'Current Location');
        setCoordinates({ lat: addr.lat, lng: addr.lng });
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const updateLocation = () => {
      const current = locationService.getCurrentLocation();
      if (current) {
        setLocationName(current.address || 'Unknown Address');
        setLocationLabel(current.label || current.type || 'Current Location');
        setCoordinates({ lat: current.lat, lng: current.lng });
      }
    };

    const unsubFocus = navigation.addListener('focus', updateLocation);
    const subscription = DeviceEventEmitter.addListener('location_updated', updateLocation);
    return () => {
      unsubFocus();
      subscription.remove();
    };
  }, [navigation]);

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

  const syncLocationState = useCallback(() => {
    const current = locationService.getCurrentLocation();
    if (!current) return;
    setLocationName(current.address || 'Unknown Address');
    setLocationLabel(current.label || current.type || 'Current Location');
    setCoordinates({ lat: current.lat, lng: current.lng });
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

      // Ensure session is ready so recent-locations API can run for returning users.
      await session.getUser().catch(() => null);

      const addr = await hydrateUserLocation({ requestPermission: false });

      if (!cancelled) {
        if (addr) {
          syncLocationState();
          DeviceEventEmitter.emit('location_updated');
        }
        setLocationHydrated(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [syncLocationState]);

  const loadHomeFeed = useCallback(async () => {
    fetchingRef.current = true;
    setIsStationLoading(true);

    const fetchFeed = () =>
      homeService.getFeed({
        ...(coordinates
          ? { lat: coordinates.lat, lng: coordinates.lng }
          : {}),
        radius: 100000,
        storeLimit: 20,
        dealLimit: 6,
        storeFilter: activeFilter !== 'all' ? activeFilter : undefined,
        categoryId: selectedCategoryId || undefined,
      });

    try {
      let feed;
      try {
        feed = await fetchFeed();
      } catch (firstErr: any) {
        const status = firstErr?.response?.status;
        const code = firstErr?.response?.data?.code;
        if (status === 503 || code === 'STARTING_UP' || code === 'DATABASE_UNAVAILABLE') {
          await new Promise((resolve) => setTimeout(resolve, 2000));
          feed = await fetchFeed();
        } else {
          throw firstErr;
        }
      }

      setCategories(feed.categories || []);
      setCoinAmount(String(feed.rewardsSummary?.points ?? 0));
      setUnreadNotificationCount(feed.rewardsSummary?.unreadNotifications ?? 0);
      setStoreFilters(feed.storeFilters?.length ? feed.storeFilters : [{ key: 'all', label: 'All' }]);

      setAdBanners(
        (feed.banners || []).map((b) => ({
          id: b.id,
          imageUrl: b.imageUrl ? resolveImageUrl(b.imageUrl) || b.imageUrl : undefined,
          link: b.link,
          title: b.title,
        })),
      );

      setTopDeals(
        (feed.topDeals || [])
          .map((deal, index) => mapDealToProductCard(deal, index))
          .filter((deal): deal is ProductCardData => deal != null)
          .filter((deal, index, arr) => arr.findIndex((d) => d.id === deal.id) === index),
      );
      setFeedStores(feed.stores || []);
      setStations(
        (feed.stores || [])
          .map(mapStoreToStation)
          .filter((station, index, arr) => arr.findIndex((s) => s.id === station.id) === index),
      );

      if (coordinates) {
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
              lat: coordinates.lat,
              lng: coordinates.lng,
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
      }
    } catch (err: any) {
      const isNetworkError = err?.message === 'Network Error' || err?.code === 'ERR_NETWORK';
      if (!isNetworkError) {
        console.error('Failed to load home feed:', err);
      }
    } finally {
      setIsStationLoading(false);
      fetchingRef.current = false;
    }
  }, [activeFilter, coordinates, selectedCategoryId]);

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

    fetchTimeoutRef.current = setTimeout(async () => {
      if (fetchingRef.current || lastFetchKeyRef.current === fetchKey) return;
      lastFetchKeyRef.current = fetchKey;
      await loadHomeFeed();
    }, 400);

    return () => {
      if (fetchTimeoutRef.current) clearTimeout(fetchTimeoutRef.current);
    };
  }, [
    locationHydrated,
    coordinates?.lat,
    coordinates?.lng,
    activeFilter,
    selectedCategoryId,
    loadHomeFeed,
  ]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    lastFetchKeyRef.current = null;
    await Promise.all([loadHomeFeed(), refreshStoreSpecialBanners()]);
    setRefreshing(false);
  }, [loadHomeFeed, refreshStoreSpecialBanners]);

  const toggleDealFavorite = useCallback(async (productId: string) => {
    try {
      await favoriteService.toggleProduct(productId);
      setTopDeals((prev) =>
        prev.map((deal) => (deal.id === productId ? { ...deal, favorited: !deal.favorited } : deal)),
      );
    } catch (e) {
      console.warn('Failed to toggle product favorite', e);
    }
  }, []);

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
    locationHydrated,
    needsLocation: locationHydrated && coordinates == null,
    refreshing,
    onRefresh,
    fetchStationsRef,
    toggleDealFavorite,
    mapCategoryToHomeChip,
    mapStationToHomeStoreCard,
  };
}
