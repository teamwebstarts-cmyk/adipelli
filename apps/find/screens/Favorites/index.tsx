import React, { useCallback, useMemo, useState, useEffect, useRef } from 'react';
import {
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';

import { FyngoEmptyState } from '@/components/common/FyngoEmptyState';
import { TrendingProductCard, TRENDING_PRODUCT_IMAGES } from '@/components/trending-product';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { AuthCardBackground } from '../Auth/authFigmaUi';
import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';
import { SettingsBackButton } from '../Profile/settingsFigmaUi';
import StandaloneBottomBar from '../../components/StandaloneBottomBar';

import { fetchWithCache, queryKeys, queryTTL, useToggleFavoriteProduct } from '../../hooks/query';
import { useFavoriteProductIds } from '@/hooks/useFavoriteProductIds';
import { favoriteService, locationService, session } from '../../services';
import { filterStationsForUser } from '../../services/ageRestriction';
import { resolveImageUrl } from '../../services/utils';
import { getStorePlaceholder, getProductPlaceholder } from '../../utils/fallbackImages';
import { resolveFavoriteProductId } from '../../utils/favoriteProductId';
import { shouldFetchForCoords } from '@/utils/refreshRace';
import { isGasStationStation } from '../Dashboard/dashboardHelpers';
import { FyngoShimmerBone } from '@/components/skeleton';

import {
  FAVOURITES_COPY,
  FAVOURITES_EMPTY_COPY,
  FAVOURITES_LAYOUT,
  type FavouritesTabId,
} from './myFavouritesScreenAssets';
import { FavoriteStoreCardRow, FavouritesTabSwitcher } from './myFavouritesFigmaUi';
import { resolveProductImageUri, resolveStoreImageUri } from '../Dashboard/homeDataMappers';

function toImageSource(uri?: string | null): any {
  const resolved = uri ? resolveImageUrl(uri) : null;
  if (resolved && (resolved.startsWith('http') || resolved.startsWith('file'))) {
    return { uri: resolved };
  }
  return undefined;
}

function formatRating(rating: any): string {
  if (rating == null) return '0.0';
  if (typeof rating === 'number') return rating.toFixed(1);
  if (typeof rating === 'object' && rating.avg != null) return Number(rating.avg).toFixed(1);
  const num = Number(rating);
  if (Number.isFinite(num)) return num.toFixed(1);
  return '0.0';
}

function resolveGasPrice(station: any): string | undefined {
  const prices = station.effectiveGasStationPrices || station.gasStationPrices;
  const pick =
    prices?.regularCash ??
    prices?.regularCredit ??
    station.effectiveGasStationPrice ??
    station.gasStationPrice;
  if (pick == null || !Number.isFinite(Number(pick))) return undefined;
  return Number(pick).toFixed(2);
}

function resolveStoreVariant(station: any, isGas: boolean): 'gas-station' | 'retail-time' | 'retail-inline' {
  if (isGas) return 'gas-station';
  if (station._durationText || station.time) return 'retail-time';
  return 'retail-inline';
}

function mapFavoriteStoreToCardData(station: any): any {
  const isGas = isGasStationStation({
    ...station,
    categories: station.categories,
    category: station.category,
  } as any);

  const gasPrice = resolveGasPrice(station);
  const promo = station.promoLabel || (station.isStreakPartner ? 'Free Coffee' : 'Deals');
  const isOpen = station.status === 'active' || station.status === 'open' || station.status === 'Open';
  const imageUri = resolveStoreImageUri(station);

  return {
    id: station._id,
    name: station.name,
    image: toImageSource(imageUri) || getStorePlaceholder(station._id || station.name),
    promo,
    status: isOpen ? 'Open' : 'Closed',
    rating: formatRating(station.rating),
    distance: station._distanceText || '–',
    eta: station._durationText ? station._durationText.replace(/\s*drive/i, '').trim() : undefined,
    gasPrice,
    variant: resolveStoreVariant(station, isGas),
    category: station.category || station.categories?.[0],
  };
}

function toProductImage(uri?: string | null): any {
  const resolved = uri ? resolveImageUrl(uri) : null;
  if (resolved && (resolved.startsWith('http') || resolved.startsWith('file'))) {
    return { uri: resolved };
  }
  return undefined;
}

function formatMoney(value?: number | null): string | undefined {
  if (value == null || !Number.isFinite(Number(value))) return undefined;
  return `$${Number(value).toFixed(2)}`;
}

function mapFavoriteProductToCardData(product: any, index: number): any {
  const imageRaw = resolveProductImageUri({
    images: product.images,
    image: product.image,
    productImage: product.productImage,
  });
  const dealPrice = product.dealPrice;
  const originalPrice = product.originalPrice ?? product.price;
  const savingsPercent = product.savingsPercent;
  const storeName = product.storeName || 'Nearby store';

  return {
    id: resolveFavoriteProductId(product) || String(product.productId ?? product._id ?? index),
    title: [product.brand, product.name, product.sizeOrVariant].filter(Boolean).join(' ') || product.name,
    description: String(product.category || product.description || 'Product').slice(0, 48),
    storeName,
    image: toProductImage(imageRaw) || getProductPlaceholder(product.productId || product._id || product.name),
    discountBadge: savingsPercent ? `${Math.round(savingsPercent)}% off` : undefined,
    price: formatMoney(dealPrice ?? product.price),
    originalPrice:
      originalPrice != null && dealPrice != null && originalPrice > dealPrice
        ? formatMoney(originalPrice)
        : undefined,
    // The favorites feed is currently non-promo data, so the coin UI
    // is not rendered for any row. We intentionally do NOT set
    // `points` here — `TrendingProductCard` hides its coin row when
    // `promoProductId` is undefined, so leaving the field out keeps
    // the row out of the layout. The legacy `rewardPoints` value is
    // not surfaced.
    favorited: true,
    storeId: String(product.storeId ?? ''),
  };
}

function StoreCardSkeleton({ u }: { u: (n: number) => number }) {
  const layout = FAVOURITES_LAYOUT;
  return (
    <View
      style={{
        width: u(layout.contentWidth),
        alignSelf: 'center',
        flexDirection: 'row',
        alignItems: 'center',
        padding: u(14),
        borderRadius: u(16),
        borderWidth: 1,
        borderColor: '#ffe6d5',
        backgroundColor: '#ffffff',
        marginBottom: u(layout.storeCardGap),
      }}
    >
      <FyngoShimmerBone width={u(56)} height={u(56)} borderRadius={u(12)} />
      <View style={{ flex: 1, marginLeft: u(12) }}>
        <FyngoShimmerBone width="65%" height={u(14)} borderRadius={u(4)} style={{ marginBottom: u(8) }} />
        <FyngoShimmerBone width="40%" height={u(10)} borderRadius={u(4)} style={{ marginBottom: u(8) }} />
        <View style={{ flexDirection: 'row', gap: u(8) }}>
          <FyngoShimmerBone width={u(48)} height={u(20)} borderRadius={u(10)} />
          <FyngoShimmerBone width={u(56)} height={u(20)} borderRadius={u(10)} />
        </View>
      </View>
    </View>
  );
}

function ProductCardSkeleton({ u }: { u: (n: number) => number }) {
  const layout = FAVOURITES_LAYOUT;
  return (
    <View
      style={{
        width: u(layout.contentWidth),
        alignSelf: 'center',
        flexDirection: 'row',
        alignItems: 'center',
        padding: u(12),
        borderRadius: u(16),
        borderWidth: 1,
        borderColor: '#ffe6d5',
        backgroundColor: '#ffffff',
        marginBottom: u(12),
      }}
    >
      <FyngoShimmerBone width={u(72)} height={u(72)} borderRadius={u(12)} />
      <View style={{ flex: 1, marginLeft: u(12) }}>
        <FyngoShimmerBone width="75%" height={u(14)} borderRadius={u(4)} style={{ marginBottom: u(8) }} />
        <FyngoShimmerBone width="50%" height={u(10)} borderRadius={u(4)} style={{ marginBottom: u(8) }} />
        <FyngoShimmerBone width={u(64)} height={u(22)} borderRadius={u(11)} />
      </View>
      <FyngoShimmerBone width={u(28)} height={u(28)} borderRadius={u(14)} style={{ marginLeft: 'auto' }} />
    </View>
  );
}


export default function FavoritesScreen() {
  const navigation = useNavigation<any>();
  const { u, sx, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const layout = FAVOURITES_LAYOUT;
  const toggleFavoriteMutation = useToggleFavoriteProduct();
  const {
    data: cachedProducts,
    isLoading: productsQueryLoading,
    refetch: refetchFavoriteProducts,
  } = useFavoriteProductIds();

  const [activeTab, setActiveTab] = useState<FavouritesTabId>('stores');
  const [favoriteStores, setFavoriteStores] = useState<any[]>([]);
  const [favoriteProducts, setFavoriteProducts] = useState<any[]>([]);
  const [user, setUser] = useState<any>(null);
  const [loadingStores, setLoadingStores] = useState(true);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);

  // Get current user for age restriction filtering
  useEffect(() => {
    let mounted = true;
    session.getUser().then((u) => {
      if (mounted) setUser(u);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Filter stores based on age restrictions
  const displayedStores = useMemo(() => {
    const stationList = favoriteStores.map((f) => f.station).filter(Boolean);
    const filtered = filterStationsForUser(stationList, user);
    const set = new Set(filtered);
    return favoriteStores.filter((f) => f.station && set.has(f.station));
  }, [favoriteStores, user]);

  // Subscribe to locationService changes
  useEffect(() => {
    const updateLocation = () => {
      const current = locationService.getCurrentLocation();
      if (current) {
        setLocation({ lat: current.lat, lng: current.lng });
      } else {
        // Fallback to GPS if no selected location
        (async () => {
          try {
            const { status } = await Location.getForegroundPermissionsAsync();
            if (status === 'granted') {
              const loc =
                (await Location.getLastKnownPositionAsync({})) ||
                (await Location.getCurrentPositionAsync({}));
              if (loc) {
                setLocation({
                  lat: loc.coords.latitude,
                  lng: loc.coords.longitude,
                });
              }
            }
          } catch (e) {
            console.warn('Location permission/fetch failed in favorites screen', e);
          }
        })();
      }
    };

    updateLocation();

    const unsubscribe = locationService.subscribe((addr) => {
      if (addr) {
        setLocation({ lat: addr.lat, lng: addr.lng });
      }
    });

    const focusUnsubscribe = navigation.addListener('focus', updateLocation);

    return () => {
      unsubscribe();
      focusUnsubscribe();
    };
  }, [navigation]);

  // Load favorite stores from the API
  const loadFavoriteStores = async (isRefresh = false) => {
    if (!isRefresh) setLoadingStores(true);
    try {
      const lat = location?.lat;
      const lng = location?.lng;
      const data = await fetchWithCache(
        queryKeys.favoriteStores(),
        () => favoriteService.list(lat, lng),
        { staleTime: queryTTL.nearRealtime },
      );
      const apiStores = (data as any[]) || [];
      setFavoriteStores(apiStores);
    } catch (error) {
      console.error('Failed to load favorite stores', error);
      setFavoriteStores([]);
    } finally {
      setLoadingStores(false);
    }
  };

  // Load favorite products — reuse shared favorites cache; refetch for full enriched rows.
  const loadFavoriteProducts = useCallback(async (isRefresh = false) => {
    if (!isRefresh) setLoadingProducts(true);
    try {
      await refetchFavoriteProducts();
    } catch (error) {
      console.error('Failed to load favorite products', error);
      setFavoriteProducts([]);
    } finally {
      setLoadingProducts(false);
    }
  }, [refetchFavoriteProducts]);

  const isEnrichedProductList = useCallback((rows: unknown): rows is any[] => {
    if (!Array.isArray(rows)) return false;
    if (rows.length === 0) return true;
    return rows.every(
      (p) => p && typeof p === 'object' && typeof (p as { name?: string }).name === 'string',
    );
  }, []);

  const cacheHasStubRows = useMemo(() => {
    if (!Array.isArray(cachedProducts) || cachedProducts.length === 0) return false;
    return cachedProducts.some(
      (p) => !p || typeof p !== 'object' || typeof (p as { name?: string }).name !== 'string',
    );
  }, [cachedProducts]);

  useEffect(() => {
    if (cacheHasStubRows && !productsQueryLoading && !refreshing) {
      void loadFavoriteProducts();
    }
  }, [cacheHasStubRows, productsQueryLoading, refreshing, loadFavoriteProducts]);

  useEffect(() => {
    if (!Array.isArray(cachedProducts)) return;
    if (!isEnrichedProductList(cachedProducts)) return;
    setFavoriteProducts(cachedProducts);
    setLoadingProducts(false);
  }, [cachedProducts, isEnrichedProductList]);

  const refreshAllFavorites = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([loadFavoriteStores(true), loadFavoriteProducts(true)]);
    } finally {
      setRefreshing(false);
    }
  }, [loadFavoriteProducts, location?.lat, location?.lng]);

  // Trigger reload when lat/lng change
  const lastCoordsRef = useRef<string | null>(null);
  useEffect(() => {
    if (!location?.lat || !location?.lng) return;
    if (!shouldFetchForCoords(lastCoordsRef.current, location.lat, location.lng)) return;
    lastCoordsRef.current = `${location.lat.toFixed(6)}_${location.lng.toFixed(6)}`;
    loadFavoriteStores();
  }, [location?.lat, location?.lng]);

  // Load products on mount when cache is not enriched yet; refresh on screen focus.
  useEffect(() => {
    if (!isEnrichedProductList(cachedProducts) && !productsQueryLoading) {
      void loadFavoriteProducts();
    } else if (productsQueryLoading && favoriteProducts.length === 0) {
      setLoadingProducts(true);
    }
    const unsubscribe = navigation.addListener('focus', () => {
      void refreshAllFavorites();
    });
    return unsubscribe;
  }, [
    navigation,
    refreshAllFavorites,
    cachedProducts,
    isEnrichedProductList,
    loadFavoriteProducts,
    productsQueryLoading,
    favoriteProducts.length,
  ]);

  const onRefresh = useCallback(() => {
    if (activeTab === 'stores') {
      setRefreshing(true);
      void loadFavoriteStores(true).finally(() => setRefreshing(false));
    } else {
      setRefreshing(true);
      void loadFavoriteProducts(true).finally(() => setRefreshing(false));
    }
  }, [activeTab, loadFavoriteProducts, location?.lat, location?.lng]);

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  const removeStoreFavorite = async (stationId: string) => {
    const hadItem = favoriteStores.some((item) => item.station?._id === stationId);
    if (!hadItem) return;
    try {
      // Optimistic update
      setFavoriteStores((prev) => prev.filter((item) => item.station?._id !== stationId));
      await favoriteService.toggle(stationId);
    } catch (error) {
      console.error('Failed to remove favorite store', error);
      loadFavoriteStores(); // Revert on error
    }
  };

  const toggleProductFavorite = useCallback(
    (productKey: string) => {
      const snapshot = favoriteProducts;
      setFavoriteProducts((prev) =>
        prev.filter((p) => resolveFavoriteProductId(p) !== productKey),
      );
      void toggleFavoriteMutation.mutate({ productId: productKey, favorited: false }).catch(() => {
        setFavoriteProducts(snapshot);
      });
    },
    [favoriteProducts, toggleFavoriteMutation],
  );

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: {
          flex: 1,
          backgroundColor: FIGMA_COLORS.screenBg,
        },
        topToMiddleBg: {
          position: 'absolute',
          top: 0,
          left: 0,
        },
        body: {
          flex: 1,
        },
        stickyHeader: {
          zIndex: 2,
          backgroundColor: 'transparent',
          paddingHorizontal: u(layout.contentPadX),
          paddingTop: insets.top + u(16),
          paddingBottom: u(layout.subtitleMarginBottom),
        },
        title: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(layout.titleSize),
          lineHeight: u(layout.titleLineHeight),
          color: layout.titleColor,
          textTransform: 'capitalize',
          marginTop: u(layout.titleGapAfterBackButton),
        },
        subtitle: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(layout.subtitleSize),
          lineHeight: u(layout.subtitleLineHeight),
          color: layout.subtitleColor,
          marginTop: u(layout.subtitleMarginTop),
        },
        tabBlock: {
          marginTop: u(layout.tabMarginTop),
          marginBottom: u(layout.tabMarginBottom),
        },
        listScroll: {
          flex: 1,
        },
        emptyBlock: {
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: u(350),
          paddingBottom: u(60),
        },
        scrollContent: {
          flexGrow: 1,
          paddingHorizontal: u(layout.contentPadX),
          paddingBottom: insets.bottom + u(32),
        },
      }),
    [insets.top, insets.bottom, layout, screenWidth, u],
  );

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      <View style={[StyleSheet.absoluteFillObject, { backgroundColor: '#ffffff' }]}>
        <TopToMiddleBg
          width={screenWidth}
          height={u(layout.headerGradientHeight)}
          preserveAspectRatio="none"
          style={styles.topToMiddleBg}
        />
        <AuthCardBackground screenW={screenWidth} sx={sx} />
      </View>

      <View style={styles.body}>
        <View style={styles.stickyHeader}>
          <SettingsBackButton u={u} onPress={handleBack} />
          <Text style={styles.title}>{FAVOURITES_COPY.title}</Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {FAVOURITES_COPY.subtitle}
          </Text>
          <View style={styles.tabBlock}>
            <FavouritesTabSwitcher
              u={u}
              activeTab={activeTab}
              onTabChange={setActiveTab}
              width={layout.contentWidth}
            />
          </View>
        </View>

        <ScrollView
          style={styles.listScroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          bounces
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fe5200" />
          }
        >
          {activeTab === 'stores' ? (
            loadingStores ? (
              <View style={{ gap: u(8) }}>
                <StoreCardSkeleton u={u} />
                <StoreCardSkeleton u={u} />
                <StoreCardSkeleton u={u} />
              </View>
            ) : displayedStores.length === 0 ? (
              <View style={styles.emptyBlock}>
                <FyngoEmptyState
                  u={u}
                  title={FAVOURITES_EMPTY_COPY.title}
                  description={FAVOURITES_EMPTY_COPY.description}
                />
              </View>
            ) : (
              displayedStores.map((fav, index) => {
                const storeData = mapFavoriteStoreToCardData(fav.station);
                return (
                  <FavoriteStoreCardRow
                    key={`${fav.station._id}-${index}`}
                    u={u}
                    sx={sx}
                    store={storeData}
                    onPress={() => navigation.navigate('station-profile', { stationId: fav.station._id })}
                    onRatingPress={() =>
                      navigation.navigate('ratings-reviews', {
                        stationId: fav.station._id,
                        storeName: fav.station.name,
                        category: fav.station.category || fav.station.categories?.[0],
                      })
                    }
                    onRemoveFavorite={() => removeStoreFavorite(fav.station._id)}
                  />
                );
              })
            )
          ) : loadingProducts ? (
            <View style={{ gap: u(8) }}>
              <ProductCardSkeleton u={u} />
              <ProductCardSkeleton u={u} />
              <ProductCardSkeleton u={u} />
            </View>
          ) : favoriteProducts.length === 0 ? (
            <View style={styles.emptyBlock}>
              <FyngoEmptyState
                u={u}
                title={FAVOURITES_EMPTY_COPY.title}
                description={FAVOURITES_EMPTY_COPY.description}
              />
            </View>
          ) : (
            favoriteProducts.map((product, index) => {
              const productData = mapFavoriteProductToCardData(product, index);
              return (
                <TrendingProductCard
                  key={`${product.productId || product._id || index}-${index}`}
                  u={u}
                  coinImage={TRENDING_PRODUCT_IMAGES.goldCoin}
                  {...productData}
                  onToggleFavorite={() => toggleProductFavorite(resolveFavoriteProductId(product))}
                />
              );
            })
          )}
        </ScrollView>
      </View>

      <StandaloneBottomBar />
    </View>
  );
}
