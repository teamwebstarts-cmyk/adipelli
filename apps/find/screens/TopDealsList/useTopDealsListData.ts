import { useCallback, useEffect, useMemo, useState } from 'react';
import { DeviceEventEmitter } from 'react-native';

import type { ProductCardData } from '@/components/product';
import type { IDealCard } from '@adipeli/shared-types/src/dealsHub';
import type { IPromoDealCard } from '@adipeli/shared-types/src/dealsHubPromo';

import { fetchWithCache, queryKeys, queryTTL, useQuery, useToggleFavoriteProduct } from '../../hooks/query';
import {
  favoriteService,
  homeService,
  locationService,
  promoProductService,
} from '../../services';
import {
  collectFavoriteProductIds,
  isProductFavorited,
  productCardFavoriteKeyMatches,
} from '../../utils/favoriteProductId';
import { hydrateUserLocation } from '../../services/locationHydration';
import { mapDealToProductCard, mapPromoDealToProductCard } from '../Dashboard/homeDataMappers';
import {
  TOP_DEALS_CATEGORY_ALL,
  collectTopDealsCategoryOptions,
  type TopDealsCategory,
} from './topDealsListAssets';

function filterDeals(deals: ProductCardData[], query: string): ProductCardData[] {
  const q = query.trim().toLowerCase();
  if (!q) return deals;
  return deals.filter((deal) => deal.title.toLowerCase().includes(q));
}

function filterDealsByCategory(deals: ProductCardData[], category: TopDealsCategory): ProductCardData[] {
  if (category === TOP_DEALS_CATEGORY_ALL) return deals;
  return deals.filter((deal) => deal.category === category);
}

export function useTopDealsListData() {
  const [deals, setDeals] = useState<ProductCardData[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<TopDealsCategory>(TOP_DEALS_CATEGORY_ALL);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const toggleFavoriteMutation = useToggleFavoriteProduct();

  const favoriteProductsQuery = useQuery({
    queryKey: queryKeys.favoriteProducts(),
    queryFn: () => favoriteService.listProducts(),
    staleTime: queryTTL.medium,
  });
  const favoriteIdSet = useMemo(
    () => collectFavoriteProductIds(favoriteProductsQuery.data),
    [favoriteProductsQuery.data],
  );

  const applyFavoriteHydration = useCallback(
    (rows: ProductCardData[]) =>
      rows.map((deal) => ({
        ...deal,
        favorited: isProductFavorited(favoriteIdSet, deal, deal.favorited),
      })),
    [favoriteIdSet],
  );

  const loadDeals = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      let loc = locationService.getCurrentLocation();
      if (!loc) {
        loc = await locationService.getCachedCurrentLocation();
      }
      if (!loc) {
        loc = await hydrateUserLocation();
      }

      // Locked decision: TopDealsList renders ONLY promo products.
      // If we don't have a GPS fix we still try — the backend can return
      // promos sorted by coin reward. The promo service handles the no-coords
      // case by skipping the geo filter.
      let promos: IPromoDealCard[] = [];
      try {
        const params: { lat?: number; lng?: number; limit: number } = { limit: 24 };
        if (loc) {
          params.lat = loc.lat;
          params.lng = loc.lng;
        }
        promos = await fetchWithCache(
          queryKeys.promoTopDeals(params),
          () => promoProductService.getTopDeals(params),
          { staleTime: queryTTL.long },
        );
      } catch (e) {
        // Never break the page because of a promo-engine failure.
        // eslint-disable-next-line no-console
        console.warn('[TopDealsList] promo top deals failed', e);
        promos = [];
      }

      if (promos.length === 0 && loc) {
        // Fall back to the legacy home/feed top deals so the page is not
        // empty while admins are still creating promo products.
        const feed = await homeService.getFeed({
          lat: loc.lat,
          lng: loc.lng,
          dealLimit: 24,
          storeLimit: 0,
        });
        const mapped = (feed.topDeals || [])
          .map((deal: IDealCard, index: number) => mapDealToProductCard(deal, index))
          .filter((deal): deal is ProductCardData => deal != null);
        setDeals(applyFavoriteHydration(mapped));
        return;
      }

      const mappedPromos = promos
        .map((promo, index) => mapPromoDealToProductCard(promo, index))
        .filter((deal): deal is ProductCardData => deal != null);
      setDeals(applyFavoriteHydration(mappedPromos));
    } catch {
      setDeals([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [applyFavoriteHydration]);

  useEffect(() => {
    if (favoriteIdSet.size === 0) return;
    setDeals((prev) => {
      if (prev.length === 0) return prev;
      const next = applyFavoriteHydration(prev);
      const changed = next.some((deal, i) => deal.favorited !== prev[i]?.favorited);
      return changed ? next : prev;
    });
  }, [applyFavoriteHydration, favoriteIdSet]);

  useEffect(() => {
    loadDeals();
    const unsub = locationService.subscribe(() => loadDeals(true));
    const eventSub = DeviceEventEmitter.addListener('location_updated', () => loadDeals(true));
    return () => {
      unsub();
      eventSub.remove();
    };
  }, [loadDeals]);

  const categoryOptions = useMemo(() => collectTopDealsCategoryOptions(deals), [deals]);

  useEffect(() => {
    if (activeCategory !== TOP_DEALS_CATEGORY_ALL && !categoryOptions.includes(activeCategory)) {
      setActiveCategory(TOP_DEALS_CATEGORY_ALL);
    }
  }, [activeCategory, categoryOptions]);

  const visibleDeals = useMemo(
    () => filterDeals(filterDealsByCategory(deals, activeCategory), searchQuery),
    [deals, searchQuery, activeCategory],
  );

  const toggleFavorite = useCallback(
    (productKey: string) => {
      toggleFavoriteMutation.mutate(productKey);
      setDeals((prev) =>
        prev.map((deal) =>
          productCardFavoriteKeyMatches(productKey, deal)
            ? { ...deal, favorited: !deal.favorited }
            : deal,
        ),
      );
    },
    [toggleFavoriteMutation],
  );

  return {
    searchQuery,
    setSearchQuery,
    activeCategory,
    setActiveCategory,
    categoryOptions,
    deals,
    visibleDeals,
    loading,
    refreshing,
    refresh: () => loadDeals(true),
    toggleFavorite,
    isEmpty: !loading && visibleDeals.length === 0,
    hasDeals: deals.length > 0,
  };
}
