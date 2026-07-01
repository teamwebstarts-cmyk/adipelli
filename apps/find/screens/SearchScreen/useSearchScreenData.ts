import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DeviceEventEmitter } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { IProduct } from '@adipeli/shared-types/src/product';

import {
  locationService,
  productService,
  searchService,
  session,
  storeService,
} from '../../services';
import { fetchWithCache, queryKeys, queryTTL, useQuery, useToggleFavoriteProduct } from '../../hooks/query';
import { useFavoriteProductIds } from '../../hooks/useFavoriteProductIds';
import { filterProductsForUser, filterStationsForUser } from '../../services/ageRestriction';
import type { ProductSuggestion, StationSuggestion } from '../../services/search';

import { useDebouncedValue, SEARCH_DEBOUNCE_MS } from '../../hooks/useDebouncedValue';
import {
  mapPopularProductToTrending,
  mapProductSuggestionToTrending,
  mapStationSuggestions,
} from './searchDataMappers';
import type { TrendingProductCardData } from '@/components/trending-product';
import { resolveFavoriteProductId } from '../../utils/favoriteProductId';
import { navigateFromTrendingProduct } from '../../utils/trendingProductNav';
import type { HomeStoreCardData } from '../Dashboard/figma/homeStoreCardAssets';
import {
  STORE_REVIEW_UPDATED_EVENT,
  type StoreReviewUpdatedPayload,
} from '../StoreDetail/storeReviewEvents';

export function useSearchScreenData(initialQuery = '') {
  const navigation = useNavigation<any>();

  const [query, setQuery] = useState(initialQuery);
  const debouncedQuery = useDebouncedValue(query, SEARCH_DEBOUNCE_MS);
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);

  const [stations, setStations] = useState<StationSuggestion[]>([]);
  const [products, setProducts] = useState<ProductSuggestion[]>([]);

  const { isFavorited, isFetching: favoritesFetching, refetch: refetchFavorites } = useFavoriteProductIds();
  const toggleFavoriteMutation = useToggleFavoriteProduct();

  // Local overrides for review updates
  const [localStoreUpdates, setLocalStoreUpdates] = useState<Record<string, Partial<StationSuggestion>>>({});

  const trimmedQuery = query.trim();
  const isSearching = trimmedQuery.length > 0;

  const popularStoresQuery = useQuery({
    queryKey: location
      ? queryKeys.nearestStores({ lat: location.lat, lng: location.lng })
      : (['stores', 'nearby', 'pending'] as const),
    queryFn: () => storeService.getNearestStores({ lat: location!.lat, lng: location!.lng, radius: 15000, limit: 10 }),
    staleTime: queryTTL.short,
    enabled: !!location?.lat && !!location?.lng && !isSearching,
  });

  const popularProductsQuery = useQuery({
    queryKey: location
      ? queryKeys.popularProducts({ lat: location.lat, lng: location.lng })
      : (['products', 'nearby-popular', 'pending'] as const),
    queryFn: () => productService.getPopularNearby({ lat: location!.lat, lng: location!.lng, limit: 5, radius: 5000 }),
    staleTime: queryTTL.short,
    enabled: !!location?.lat && !!location?.lng && !isSearching,
  });

  const refetchPopularStores = popularStoresQuery.refetch;
  const refetchPopularProducts = popularProductsQuery.refetch;

  const popularStores = useMemo(() => {
    const stores = popularStoresQuery.data || [];
    return stores.map((s: any) => {
      const station = s as unknown as StationSuggestion;
      const updates = localStoreUpdates[String(station.id)] || {};
      return {
        ...station,
        ...updates,
        distance: station.distance || s._distanceText || 'Nearby',
        _distanceMeters: s._distanceMeters,
      };
    });
  }, [popularStoresQuery.data, localStoreUpdates]);

  const popularProducts = popularProductsQuery.data || [];
  const popularLoading = popularStoresQuery.isLoading || popularProductsQuery.isLoading;

  const refetchAll = useCallback(() => {
    void refetchFavorites();
    if (location?.lat && location?.lng) {
      void refetchPopularStores();
      void refetchPopularProducts();
    }
  }, [location?.lat, location?.lng, refetchFavorites, refetchPopularStores, refetchPopularProducts]);

  const isRefetching =
    favoritesFetching ||
    popularStoresQuery.isFetching ||
    popularProductsQuery.isFetching;

  // Background auto-refresh (every 2 mins)
  useEffect(() => {
    if (!location?.lat || !location?.lng || isSearching) return;
    const interval = setInterval(() => {
      void refetchPopularStores();
      void refetchPopularProducts();
    }, 120000);
    return () => clearInterval(interval);
  }, [location?.lat, location?.lng, isSearching, refetchPopularStores, refetchPopularProducts]);

  useEffect(() => {
    let mounted = true;
    fetchWithCache(
      queryKeys.userSession(),
      () => session.getUser(),
      { staleTime: queryTTL.halfHour },
    ).then((u) => {
      if (mounted) setUser(u);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const subscription = DeviceEventEmitter.addListener(
      STORE_REVIEW_UPDATED_EVENT,
      (payload: StoreReviewUpdatedPayload) => {
        if (!payload.storeId) return;
        const updates: Partial<StationSuggestion> = {};
        if (payload.averageRating != null) updates.rating = payload.averageRating;
        if (payload.totalReviews != null) updates.reviews = payload.totalReviews;

        setLocalStoreUpdates(prev => ({ ...prev, [payload.storeId!]: { ...(prev[payload.storeId!] || {}), ...updates } }));

        setStations((prev) =>
          prev.map((station) =>
            String(station.id) !== payload.storeId
              ? station
              : { ...station, ...updates }
          )
        );
      },
    );
    return () => subscription.remove();
  }, []);

  const syncLocation = useCallback(() => {
    const current = locationService.getCurrentLocation();
    if (current) {
      setLocation({ lat: current.lat, lng: current.lng });
      return;
    }
    void locationService.getCachedCurrentLocation().then((cached) => {
      if (cached) setLocation({ lat: cached.lat, lng: cached.lng });
    });
  }, []);

  useEffect(() => {
    syncLocation();
    const unsub = locationService.subscribe((addr) => {
      if (addr) setLocation({ lat: addr.lat, lng: addr.lng });
    });
    const focusUnsub = navigation.addListener('focus', syncLocation);
    const eventSub = DeviceEventEmitter.addListener('location_updated', syncLocation);
    const favFocusUnsub = navigation.addListener('focus', () => {
      void refetchFavorites();
    });
    return () => {
      unsub();
      focusUnsub();
      eventSub.remove();
      favFocusUnsub();
    };
  }, [navigation, syncLocation, refetchFavorites]);

  useEffect(() => {
    const trimmed = debouncedQuery.trim();
    if (!trimmed) {
      setStations([]);
      setProducts([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    (async () => {
      try {
        const res = await searchService.suggest({
          q: trimmed,
          types: 'both',
          lat: location?.lat,
          lng: location?.lng,
        });
        if (cancelled) return;
        setProducts((res?.products || []) as ProductSuggestion[]);
        setStations((res?.stations || []) as StationSuggestion[]);
      } catch {
        if (!cancelled) {
          setProducts([]);
          setStations([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, location?.lat, location?.lng]);

  const displayedStations = useMemo(() => {
    const filtered = filterStationsForUser(isSearching ? stations : popularStores, user) as StationSuggestion[];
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
  }, [isSearching, stations, popularStores, user]);

  const displayedSearchProducts = useMemo(
    () => filterProductsForUser(products, user) as ProductSuggestion[],
    [products, user],
  );

  const displayedPopularProducts = useMemo(
    () => filterProductsForUser(popularProducts, user) as IProduct[],
    [popularProducts, user],
  );

  const storeCards: HomeStoreCardData[] = useMemo(
    () => mapStationSuggestions(displayedStations as StationSuggestion[]),
    [displayedStations],
  );

  const trendingCards: TrendingProductCardData[] = useMemo(() => {
    if (isSearching) {
      return displayedSearchProducts.map((p, index) => {
        const card = mapProductSuggestionToTrending(p, index);
        return {
          ...card,
          favorited: isFavorited({ productId: card.id, id: card.id }, card.favorited),
        };
      });
    }
    return displayedPopularProducts.map((p, index) => {
      const card = mapPopularProductToTrending(p as IProduct & Record<string, unknown>, index);
      return {
        ...card,
        favorited: isFavorited({ productId: card.id, id: card.id }, card.favorited),
      };
    });
  }, [displayedPopularProducts, displayedSearchProducts, isFavorited, isSearching]);

  const showNoResults =
    isSearching && !loading && storeCards.length === 0 && trendingCards.length === 0;

  const showIdleEmpty =
    !isSearching &&
    !popularLoading &&
    storeCards.length === 0 &&
    trendingCards.length === 0;

  const openStation = useCallback(
    (storeId: string, name: string) => {
      searchService.record({ term: name, type: 'station', targetId: storeId });
      navigation.navigate('station-profile', { stationId: storeId });
    },
    [navigation],
  );

  const parseMoneyParam = (value?: string) => {
    if (!value) return undefined;
    const n = Number(String(value).replace(/[^0-9.]/g, ''));
    return Number.isFinite(n) ? n : undefined;
  };

  const openProduct = useCallback(
    (product: TrendingProductCardData) => {
      navigateFromTrendingProduct(navigation, product, {
        parseMoney: parseMoneyParam,
        recordSearch: (term, targetId) => {
          searchService.record({ term, type: 'product', targetId });
        },
      });
    },
    [navigation],
  );

  const toggleFavorite = useCallback(
    (productId: string) => {
      const id = resolveFavoriteProductId({ productId, id: productId });
      if (!id) return;
      const currently = isFavorited({ productId: id, id }, false);
      toggleFavoriteMutation.mutate({ productId: id, favorited: !currently });
    },
    [isFavorited, toggleFavoriteMutation],
  );

  const openScanner = useCallback(() => {
    navigation.navigate('upc-scanner');
  }, [navigation]);

  return {
    query,
    setQuery,
    loading,
    isSearching,
    showNoResults,
    showIdleEmpty,
    popularLoading,
    storeCards,
    trendingCards,
    openStation,
    openProduct,
    toggleFavorite,
    openScanner,
    refetchAll,
    isRefetching,
  };
}
