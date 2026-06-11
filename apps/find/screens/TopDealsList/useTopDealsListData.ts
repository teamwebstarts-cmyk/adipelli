import { useCallback, useEffect, useMemo, useState } from 'react';
import { DeviceEventEmitter } from 'react-native';

import type { ProductCardData } from '@/components/product';
import type { IDealCard } from '@adipeli/shared-types/src/dealsHub';

import { favoriteService, homeService, locationService } from '../../services';
import { hydrateUserLocation } from '../../services/locationHydration';
import { mapDealToProductCard } from '../Dashboard/homeDataMappers';

function filterDeals(deals: ProductCardData[], query: string): ProductCardData[] {
  const q = query.trim().toLowerCase();
  if (!q) return deals;
  return deals.filter((deal) => deal.title.toLowerCase().includes(q));
}

export function useTopDealsListData() {
  const [deals, setDeals] = useState<ProductCardData[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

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
      if (!loc) {
        setDeals([]);
        return;
      }

      const feed = await homeService.getFeed({
        lat: loc.lat,
        lng: loc.lng,
        dealLimit: 24,
        storeLimit: 0,
      });

      const mapped = (feed.topDeals || [])
        .map((deal: IDealCard, index: number) => mapDealToProductCard(deal, index))
        .filter((deal): deal is ProductCardData => deal != null);
      setDeals(mapped);
    } catch {
      setDeals([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDeals();
    const unsub = locationService.subscribe(() => loadDeals(true));
    const eventSub = DeviceEventEmitter.addListener('location_updated', () => loadDeals(true));
    return () => {
      unsub();
      eventSub.remove();
    };
  }, [loadDeals]);

  const visibleDeals = useMemo(() => filterDeals(deals, searchQuery), [deals, searchQuery]);

  const toggleFavorite = useCallback(async (id: string) => {
    setDeals((prev) =>
      prev.map((deal) => (deal.id === id ? { ...deal, favorited: !deal.favorited } : deal)),
    );
    try {
      await favoriteService.toggleProduct(id);
    } catch {
      setDeals((prev) =>
        prev.map((deal) => (deal.id === id ? { ...deal, favorited: !deal.favorited } : deal)),
      );
    }
  }, []);

  return {
    searchQuery,
    setSearchQuery,
    visibleDeals,
    loading,
    refreshing,
    refresh: () => loadDeals(true),
    toggleFavorite,
    isEmpty: !loading && visibleDeals.length === 0,
  };
}
