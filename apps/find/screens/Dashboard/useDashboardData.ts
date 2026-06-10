import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, DeviceEventEmitter } from 'react-native';
import * as Location from 'expo-location';
import { useNavigation } from '@react-navigation/native';

import type { ICategory } from '@adipeli/shared-types/src/category';
import type { IHomeStoreFilter } from '@adipeli/shared-types/src/home';
import type { ProductCardData } from '@/components/product';

import {
  favoriteService,
  homeService,
  locationService,
  notificationService,
  session,
} from '../../services';
import { filterCategoriesForUser, filterStationsForUser } from '../../services/ageRestriction';
import type { StationSuggestion } from '../../services/search';
import { resolveImageUrl } from '../../services/utils';
import { formatDuration } from '../../utils/formatters';

import { computeOpenNow } from './dashboardHelpers';
import { mapCategoryToHomeChip, mapDealToProductCard, mapStationToHomeStoreCard } from './homeDataMappers';

type AdBanner = {
  id: string;
  imageUrl?: string;
  link?: string;
  title?: string;
};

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
    image: Array.isArray(s.photos) && s.photos.length > 0 ? s.photos[0] : s.imageUrl || s.image,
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
  const [refreshing, setRefreshing] = useState(false);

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
    (async () => {
      if (locationService.getCurrentLocation()) return;

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission denied', 'Allow location access to find nearby stores.');
        return;
      }

      try {
        const recents = await locationService.getRecentLocations();
        if (recents?.length) {
          locationService.setCurrentLocation(recents[0]);
          return;
        }
      } catch (e) {
        console.warn('Failed to load recent location', e);
      }

      let location = await Location.getLastKnownPositionAsync({});
      if (!location) {
        location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      }
      if (!location) return;

      const reverse = await Location.reverseGeocodeAsync({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });

      let addressName = 'Current Location';
      if (reverse?.length) {
        const r = reverse[0];
        addressName = [r.street, r.district, r.city, r.region].filter(Boolean).join(', ');
      }

      locationService.setCurrentLocation({
        id: 'curr',
        type: 'Other' as const,
        label: 'Current Location',
        address: addressName,
        lat: location.coords.latitude,
        lng: location.coords.longitude,
      });
    })();
  }, []);

  const loadHomeFeed = useCallback(async () => {
    if (!coordinates) return;

    fetchingRef.current = true;
    setIsStationLoading(true);

    try {
      const feed = await homeService.getFeed({
        lat: coordinates.lat,
        lng: coordinates.lng,
        radius: 100000,
        storeLimit: 20,
        dealLimit: 6,
        storeFilter: activeFilter !== 'all' ? activeFilter : undefined,
        categoryId: selectedCategoryId || undefined,
      });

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

      setTopDeals((feed.topDeals || []).map((deal, index) => mapDealToProductCard(deal, index)));
      setStations((feed.stores || []).map(mapStoreToStation));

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
    if (!coordinates) return;

    if (fetchTimeoutRef.current) clearTimeout(fetchTimeoutRef.current);

    const fetchKey = `${coordinates.lat.toFixed(6)}_${coordinates.lng.toFixed(6)}_${activeFilter}_${selectedCategoryId || 'none'}`;
    if (fetchingRef.current || lastFetchKeyRef.current === fetchKey) return;

    fetchTimeoutRef.current = setTimeout(async () => {
      if (fetchingRef.current || lastFetchKeyRef.current === fetchKey) return;
      lastFetchKeyRef.current = fetchKey;
      await loadHomeFeed();
    }, 400);

    return () => {
      if (fetchTimeoutRef.current) clearTimeout(fetchTimeoutRef.current);
    };
  }, [coordinates?.lat, coordinates?.lng, activeFilter, selectedCategoryId, loadHomeFeed]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    lastFetchKeyRef.current = null;
    await loadHomeFeed();
    setRefreshing(false);
  }, [loadHomeFeed]);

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
    refreshing,
    onRefresh,
    fetchStationsRef,
    toggleDealFavorite,
    mapCategoryToHomeChip,
    mapStationToHomeStoreCard,
  };
}
