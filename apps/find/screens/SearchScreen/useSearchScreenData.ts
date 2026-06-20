import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DeviceEventEmitter } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { IProduct } from '@adipeli/shared-types/src/product';

import {
  favoriteService,
  locationService,
  productService,
  searchService,
  session,
  storeService,
} from '../../services';
import { fetchWithCache, queryKeys, queryTTL } from '../../hooks/query';
import { filterProductsForUser, filterStationsForUser } from '../../services/ageRestriction';
import type { ProductSuggestion, StationSuggestion } from '../../services/search';

import {
  mapPopularProductToTrending,
  mapProductSuggestionToTrending,
  mapStationSuggestions,
} from './searchDataMappers';
import type { TrendingProductCardData } from '@/components/trending-product';
import type { HomeStoreCardData } from '../Dashboard/figma/homeStoreCardAssets';
import {
  STORE_REVIEW_UPDATED_EVENT,
  type StoreReviewUpdatedPayload,
} from '../StoreDetail/storeReviewEvents';

export function useSearchScreenData(initialQuery = '') {
  const navigation = useNavigation<any>();

  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [popularLoading, setPopularLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);

  const [stations, setStations] = useState<StationSuggestion[]>([]);
  const [products, setProducts] = useState<ProductSuggestion[]>([]);
  const [popularStores, setPopularStores] = useState<StationSuggestion[]>([]);
  const [popularProducts, setPopularProducts] = useState<IProduct[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<Record<string, boolean>>({});

  const lastPopularCoordsRef = useRef<string | null>(null);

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
        const applyUpdate = (list: StationSuggestion[]) =>
          list.map((station) =>
            String(station.id) !== payload.storeId
              ? station
              : {
                ...station,
                rating:
                  payload.averageRating != null
                    ? payload.averageRating
                    : station.rating,
                reviews:
                  payload.totalReviews != null
                    ? payload.totalReviews
                    : station.reviews,
              },
          );
        setStations((prev) => applyUpdate(prev));
        setPopularStores((prev) => applyUpdate(prev));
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
    // Fire-and-forget: warm the in-memory location cache from AsyncStorage
    // so `loadPopular` can run on the very next render tick instead of
    // waiting for the subscribe callback. This is a pure read — no network,
    // no permission prompt — so it cannot change global state.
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
    return () => {
      unsub();
      focusUnsub();
      eventSub.remove();
    };
  }, [navigation, syncLocation]);

  const loadPopular = useCallback(async (lat: number, lng: number) => {
    setPopularLoading(true);
    try {
      const [stores, prods] = await Promise.all([
        fetchWithCache(
          queryKeys.nearestStores({ lat, lng }),
          () => storeService.getNearestStores({ lat, lng, radius: 15000, limit: 10 }),
          { staleTime: queryTTL.short },
        ),
        fetchWithCache(
          queryKeys.popularProducts({ lat, lng }),
          () => productService.getPopularNearby({ lat, lng, limit: 5, radius: 5000 }),
          { staleTime: queryTTL.short },
        ),
      ]);
      const normalized = (stores || []).map((s) => {
        const station = s as unknown as StationSuggestion;
        return {
          ...station,
          distance: station.distance || (s as { _distanceText?: string })._distanceText || 'Nearby',
          _distanceMeters: (s as any)._distanceMeters,
        };
      });
      setPopularStores(normalized);
      setPopularProducts(prods || []);
    } catch {
      setPopularStores([]);
      setPopularProducts([]);
    } finally {
      setPopularLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!location?.lat || !location?.lng) return;
    const key = `${location.lat.toFixed(6)}_${location.lng.toFixed(6)}`;
    if (lastPopularCoordsRef.current === key) return;
    lastPopularCoordsRef.current = key;
    loadPopular(location.lat, location.lng);
  }, [location?.lat, location?.lng, loadPopular]);

  useEffect(() => {
    if (!query.trim()) {
      setStations([]);
      setProducts([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await searchService.suggest({
          q: query,
          types: 'both',
          lat: location?.lat,
          lng: location?.lng,
        });
        setProducts((res?.products || []) as ProductSuggestion[]);
        setStations((res?.stations || []) as StationSuggestion[]);
      } catch {
        setProducts([]);
        setStations([]);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query, location]);

  const trimmedQuery = query.trim();
  const isSearching = trimmedQuery.length > 0;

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
      return displayedSearchProducts.map((p, index) =>
        mapProductSuggestionToTrending(p, index, {
          favorited: favoriteIds[p.id || p.productId || String(index)],
        }),
      );
    }
    return displayedPopularProducts.map((p, index) => {
      const card = mapPopularProductToTrending(p as IProduct & Record<string, unknown>, index);
      const id = card.id;
      return { ...card, favorited: favoriteIds[id] ?? card.favorited };
    });
  }, [displayedPopularProducts, displayedSearchProducts, favoriteIds, isSearching]);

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
      searchService.record({ term: product.title, type: 'product', targetId: product.id });
      navigation.navigate('top-deals-detail', {
        productId: product.id,
        storeId: product.storeId,
        productName: product.title,
        category: product.description,
        favorited: product.favorited,
        dealPrice: parseMoneyParam(product.price),
        originalPrice: parseMoneyParam(product.originalPrice),
        badgeLabel: product.discountBadge,
        rewardPoints: product.points,
      });
    },
    [navigation],
  );

  const toggleFavorite = useCallback(async (productId: string) => {
    setFavoriteIds((prev) => ({ ...prev, [productId]: !prev[productId] }));
    try {
      await favoriteService.toggleProduct(productId);
    } catch {
      setFavoriteIds((prev) => ({ ...prev, [productId]: !prev[productId] }));
    }
  }, []);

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
  };
}
