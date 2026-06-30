import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ImageSourcePropType,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ShopProductCard } from '@/components/product/ShopProductCard';
import { SHOP_PRODUCT_CARD_LAYOUT, type ShopProductCardData } from '@/components/product/shopProductCardAssets';
import { TrendingProductCard, TRENDING_PRODUCT_IMAGES } from '@/components/trending-product';
import { FyngoSearchBar } from '@/components/search';
import { FyngoEmptyState } from '@/components/common/FyngoEmptyState';
import { ShopDetailProductsSkeleton } from '@/components/skeleton/FyngoScreenSkeletons';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { useQuery, useToggleFavoriteProduct, queryKeys, queryTTL } from '../../hooks/query';
import { favoriteService } from '../../services';
import {
  collectFavoriteProductIds,
  isProductFavorited,
  resolveFavoriteProductId,
} from '../../utils/favoriteProductId';
import { AuthCardBackground } from '@/screens/Auth/authFigmaUi';
import { HomeFilterChip } from '@/screens/Dashboard/figma/homeFigmaUi';
import { getStorePlaceholder } from '../../utils/fallbackImages';
import { openProductDetail, pricesFromShopCard } from '@/utils/productDetailNav';
import { promoProductService } from '../../services';

import {
  ShopDetailActionRow,
  ShopDetailCarouselDots,
  ShopDetailFlashSaleCarousel,
  ShopDetailHeroHeader,
  ShopDetailProductsHeader,
  ShopDetailRewardsBanner,
  ShopDetailStatsRow,
  ShopDetailStoreInfo,
} from './figma/shopDetailFigmaUi';
import { OpeningHoursModal } from './figma/openingHoursModalFigmaUi';
import { OPENING_HOURS_MODAL_COPY } from './figma/openingHoursModalAssets';
import { ShopDetailScreenSkeleton } from './figma/shopDetailSkeleton';
import {
  SHOP_DETAIL_FLASH_SALE_AFTER_INDEX,
  SHOP_DETAIL_IMAGES,
  SHOP_DETAIL_LAYOUT,
  toShopDetailListCard,
} from './figma/shopDetailScreenAssets';
import { filterShopProducts } from './storeDetailMappers';
import { useStoreDetailData } from './useStoreDetailData';
import { mapFuelPricesFromStore } from './storeDetailFuelHelpers';
import { ShopDetailFuelPricesPanel } from './figma/fuelPricesFigmaUi';
import { FuelPriceUpdateModal } from './figma/fuelPriceUpdateModalFigmaUi';

type NavProp = NativeStackNavigationProp<Record<string, object | undefined>>;

function chunkProducts<T>(items: T[], size: number): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    rows.push(items.slice(i, i + size));
  }
  return rows;
}

export default function StoreDetailScreen() {
  const navigation = useNavigation<NavProp>();
  const { sx, u, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();

  const {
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
    isFavorite,
    isStreakPartner,
    openingHoursSchedule,
    coordinates,
    searchQuery,
    setSearchQuery,
    loadMoreProducts,
    toggleFavorite,
    refresh,
    rawStation,
  } = useStoreDetailData();

  const [openingHoursVisible, setOpeningHoursVisible] = useState(false);
  const [fuelModalVisible, setFuelModalVisible] = useState(false);
  const [activeFilter, setActiveFilter] = useState('All');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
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
  const [storeHeaderPinned, setStoreHeaderPinned] = useState(false);
  const storeHeaderPinnedRef = useRef(false);

  const loadMoreRef = useRef(loadMoreProducts);
  loadMoreRef.current = loadMoreProducts;
  const hasMoreRef = useRef(hasMore);
  hasMoreRef.current = hasMore;
  const loadingMoreRef = useRef(loadingMore);
  loadingMoreRef.current = loadingMore;
  const loadingProductsRef = useRef(loadingProducts);
  loadingProductsRef.current = loadingProducts;

  const layout = SHOP_DETAIL_LAYOUT;
  const heroHeightPx = u(layout.heroHeight);
  const fuelData = useMemo(
    () => mapFuelPricesFromStore(rawStation),
    [rawStation],
  );

  const updateStoreHeaderPinned = useCallback(
    (y: number) => {
      const pinned = y >= heroHeightPx - u(2);
      if (pinned === storeHeaderPinnedRef.current) return;
      storeHeaderPinnedRef.current = pinned;
      setStoreHeaderPinned(pinned);
    },
    [heroHeightPx, u],
  );

  const tryLoadMore = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
      const distanceFromBottom =
        contentSize.height - layoutMeasurement.height - contentOffset.y;
      if (
        distanceFromBottom < 320 &&
        hasMoreRef.current &&
        !loadingMoreRef.current &&
        !loadingProductsRef.current
      ) {
        loadMoreRef.current();
      }
    },
    [],
  );

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      updateStoreHeaderPinned(event.nativeEvent.contentOffset.y);
      tryLoadMore(event);
    },
    [tryLoadMore, updateStoreHeaderPinned],
  );

  const resolvedFilters = filters.length > 0 ? filters : ['All'];

  const visibleProducts = useMemo(
    () => filterShopProducts(products, '', activeFilter),
    [products, activeFilter],
  );

  const flashSaleImages = useMemo((): readonly ImageSourcePropType[] => {
    return flashSaleBanners.map((banner) => ({ uri: banner.imageUrl }));
  }, [flashSaleBanners]);

  const showFlashSaleCarousel = flashSaleBanners.length > 0;

  const [heroImageError, setHeroImageError] = useState(false);
  const [activeHeroIndex, setActiveHeroIndex] = useState(0);
  const heroScrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    setHeroImageError(false);
    setActiveHeroIndex(0);
    heroScrollRef.current?.scrollTo({ x: 0, animated: false });
  }, [store?.id, store?.heroImage]);

  const heroSource = useMemo((): ImageSourcePropType => {
    if (!store) return SHOP_DETAIL_IMAGES.hero;
    if (heroImageError) return getStorePlaceholder(store.id ?? store.name);
    const img = store.heroImage;
    if (
      typeof img === 'object' &&
      img !== null &&
      'uri' in img &&
      typeof img.uri === 'string' &&
      !img.uri
    ) {
      return getStorePlaceholder(store.id ?? store.name);
    }
    return img;
  }, [store, heroImageError]);

  const heroImages = useMemo((): ImageSourcePropType[] => {
    if (!store) return [SHOP_DETAIL_IMAGES.hero];
    const imgs = store.heroImages?.length ? store.heroImages : [store.heroImage];
    if (heroImageError && imgs.length === 1) {
      return [getStorePlaceholder(store.id ?? store.name)];
    }
    return imgs;
  }, [store, heroImageError]);

  const handleHeroScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const slideWidth = event.nativeEvent.layoutMeasurement.width;
      if (!slideWidth) return;
      setActiveHeroIndex(Math.round(event.nativeEvent.contentOffset.x / slideWidth));
    },
    [],
  );


  const beforeFlashSale = useMemo(
    () =>
      showFlashSaleCarousel
        ? visibleProducts.slice(0, SHOP_DETAIL_FLASH_SALE_AFTER_INDEX)
        : visibleProducts,
    [showFlashSaleCarousel, visibleProducts],
  );
  const afterFlashSale = useMemo(
    () =>
      showFlashSaleCarousel
        ? visibleProducts.slice(SHOP_DETAIL_FLASH_SALE_AFTER_INDEX)
        : [],
    [showFlashSaleCarousel, visibleProducts],
  );

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  const openCoffeeStreak = useCallback(() => {
    if (!stationId) return;
    navigation.navigate('coffee-streak', { storeId: stationId });
  }, [navigation, stationId]);

  const openRatingsReviews = useCallback(() => {
    if (!stationId || !store) return;
    navigation.navigate('ratings-reviews', {
      stationId,
      storeName: store.name,
      category: store.category,
    });
  }, [navigation, stationId, store]);

  const openOpeningHours = useCallback(() => setOpeningHoursVisible(true), []);
  const closeOpeningHours = useCallback(() => setOpeningHoursVisible(false), []);

  const openRoutePreview = useCallback(() => {
    if (!coordinates || !stationId) {
      Alert.alert('Location not available', 'Unable to get directions for this store.');
      return;
    }
    navigation.navigate('route-navigation', {
      storeId: stationId,
      destinationName: store?.name,
      destinationAddress: store?.address,
      latitude: coordinates.lat,
      longitude: coordinates.lng,
      preview: true,
    });
  }, [coordinates, navigation, stationId, store?.address, store?.name]);

  const handleShare = useCallback(async () => {
    if (!store) return;
    try {
      await Share.share({
        message: `Check out ${store.name}${store.address ? ` — ${store.address}` : ''}`,
      });
    } catch (shareErr) {
      console.warn('Share failed:', shareErr);
    }
  }, [store]);

  const openProduct = useCallback(
    (item: ShopProductCardData) => {
      if (!stationId) return;
      const { dealPrice, originalPrice } = pricesFromShopCard(item);
      const payload = {
        productId: item.id,
        storeId: stationId,
        productName: item.title,
        category: item.category,
        dealPrice,
        originalPrice,
        dealDescription: item.description,
        productDescription: item.description,
        badgeLabel: item.discountLabel || 'Limited Deal',
        favorited: item.favorited,
      };

      void (async () => {
        try {
          const promo = await promoProductService.getByProductId(item.id);
          if (promo?._id) {
            openProductDetail(navigation, { ...payload, promoProductId: String(promo._id) });
            return;
          }
        } catch {
          /* non-promo product */
        }
        openProductDetail(navigation, payload);
      })();
    },
    [navigation, stationId],
  );

  const toggleListFavorite = useCallback(
    (item: ShopProductCardData) => {
      const key = resolveFavoriteProductId(item);
      if (!key) return;
      toggleFavoriteMutation.mutate(key);
    },
    [toggleFavoriteMutation],
  );

  const handleScrollEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      updateStoreHeaderPinned(event.nativeEvent.contentOffset.y);
      tryLoadMore(event);
    },
    [tryLoadMore, updateStoreHeaderPinned],
  );

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: {
          flex: 1,
          backgroundColor: '#ffffff',
        },
        bgLayer: {
          ...StyleSheet.absoluteFillObject,
          backgroundColor: '#ffffff',
        },
        heroBlock: {
          width: screenWidth,
          height: heroHeightPx,
          position: 'relative',
          backgroundColor: '#000',
        },
        hero: {
          width: screenWidth,
          height: heroHeightPx,
        },
        heroOverlay: {
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: u(layout.heroOverlayHeight),
          pointerEvents: 'none',
        },
        stickyStoreHeader: {
          backgroundColor: '#ffffff',
          paddingBottom: u(4),
          zIndex: 2,
        },
        productsSheet: {
          backgroundColor: '#ffffff',
          borderTopLeftRadius: u(layout.productsSheetRadius),
          borderTopRightRadius: u(layout.productsSheetRadius),
          marginTop: u(layout.productsSheetMarginTop),
          paddingBottom: insets.bottom + u(32),
        },
        filterRow: {
          flexDirection: 'row',
          flexWrap: 'nowrap',
          paddingHorizontal: u(layout.contentPadX),
          marginTop: u(layout.filterMarginTop),
        },
        gridWrap: {
          paddingHorizontal: u(layout.gridPadX),
          marginTop: u(layout.gridMarginTop),
        },
        gridRow: {
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginBottom: u(layout.rowGap),
        },
        listItem: {
          alignItems: 'center',
        },
        errorText: {
          marginTop: u(16),
          fontSize: u(16),
          color: '#666666',
          textAlign: 'center',
        },
        retryHint: {
          marginTop: u(8),
          fontSize: u(14),
          color: '#fe5200',
        },
      }),
    [heroHeightPx, insets.bottom, insets.top, layout, screenWidth, u],
  );

  const renderGridRows = useCallback(
    (items: ShopProductCardData[]) => {
      if (!store) return null;

      if (viewMode === 'list') {
        return items.map((item, index) => {
          const listItem = toShopDetailListCard(
            {
              ...item,
              favorited: isProductFavorited(favoriteIdSet, item, item.favorited),
            },
            store.name,
          );
          return (
            <View key={`${item.id}-${index}`} style={styles.listItem}>
              <TrendingProductCard
                u={u}
                coinImage={TRENDING_PRODUCT_IMAGES.goldCoin}
                {...listItem}
                onToggleFavorite={() => toggleListFavorite(item)}
                onPress={() => openProduct(item)}
              />
            </View>
          );
        });
      }

      return chunkProducts(items, 2).map((row, rowIndex) => (
        <View key={`row-${rowIndex}`} style={styles.gridRow}>
          {row.map((item, colIndex) => (
            <ShopProductCard
              key={`${item.id}-${rowIndex}-${colIndex}`}
              sx={sx}
              {...item}
              onPress={() => openProduct(item)}
            />
          ))}
          {row.length === 1 ? (
            <View style={{ width: u(SHOP_PRODUCT_CARD_LAYOUT.width) }} />
          ) : null}
        </View>
      ));
    },
    [
      openProduct,
      favoriteIdSet,
      store,
      styles.gridRow,
      styles.listItem,
      sx,
      toggleListFavorite,
      u,
      viewMode,
    ],
  );

  if ((loading || error) && !store) {
    return (
      <View style={{ flex: 1 }}>
        <ShopDetailScreenSkeleton
          u={u}
          sx={sx}
          screenWidth={screenWidth}
          topInset={insets.top}
          bottomInset={insets.bottom}
          onBack={handleBack}
        />
        {error ? (
          <View
            style={{
              position: 'absolute',
              left: u(24),
              right: u(24),
              bottom: insets.bottom + u(32),
              padding: u(16),
              borderRadius: u(12),
              backgroundColor: 'rgba(255,255,255,0.96)',
              borderWidth: 1,
              borderColor: '#ffe6d5',
              alignItems: 'center',
            }}
          >
            <Text style={styles.errorText}>{error}</Text>
            <Text style={styles.retryHint} onPress={() => refresh()}>
              Tap to retry
            </Text>
          </View>
        ) : null}
      </View>
    );
  }

  if (!store) {
    return null;
  }

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      <View style={styles.bgLayer} pointerEvents="none">
        <AuthCardBackground screenW={screenWidth} sx={sx} />
      </View>

      <ScrollView
        style={{ flex: 1, zIndex: 1 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + u(16) }}
        scrollEventThrottle={16}
        stickyHeaderIndices={[1]}
        onScroll={handleScroll}
        onScrollEndDrag={handleScrollEnd}
        onMomentumScrollEnd={handleScrollEnd}
      >
        <View style={styles.heroBlock}>
          {heroImages.length > 1 ? (
            <ScrollView
              ref={heroScrollRef}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={handleHeroScroll}
              style={{ width: screenWidth, height: heroHeightPx }}
            >
              {heroImages.map((source, index) => (
                <Image
                  key={`hero-${index}`}
                  source={index === 0 && heroImageError ? heroSource : source}
                  onError={() => {
                    if (index === 0) setHeroImageError(true);
                  }}
                  style={styles.hero}
                  resizeMode="cover"
                  accessibilityLabel={`${store.name} photo ${index + 1}`}
                />
              ))}
            </ScrollView>
          ) : (
            <Image
              source={heroSource}
              onError={() => setHeroImageError(true)}
              style={styles.hero}
              resizeMode="cover"
              accessibilityLabel={store.name}
            />
          )}
          <LinearGradient
            colors={['rgba(0,0,0,0.71)', 'rgba(0,0,0,0)']}
            style={styles.heroOverlay}
          />
          <ShopDetailCarouselDots
            u={u}
            count={heroImages.length}
            activeIndex={activeHeroIndex}
          />
          <ShopDetailHeroHeader
            u={u}
            topInset={insets.top}
            favorited={isFavorite}
            onBack={handleBack}
            onToggleFavorite={toggleFavorite}
          />
        </View>

        <View
          style={[
            styles.stickyStoreHeader,
            storeHeaderPinned
              ? { paddingTop: insets.top + u(8) }
              : null,
          ]}
          collapsable={false}
        >
          <ShopDetailStoreInfo
            u={u}
            store={store}
            onOpenHoursPress={openOpeningHours}
            showCategory={!storeHeaderPinned}
          />
          <ShopDetailStatsRow
            u={u}
            store={store}
            screenWidth={screenWidth}
            onRatingPress={openRatingsReviews}
          />
          {fuelData ? (
            <ShopDetailFuelPricesPanel
              u={u}
              fuel={fuelData}
              onUpdatePress={() => setFuelModalVisible(true)}
            />
          ) : null}
          <ShopDetailActionRow
            u={u}
            onDirections={openRoutePreview}
            onShare={handleShare}
          />
        </View>

        {isStreakPartner ? (
          <ShopDetailRewardsBanner u={u} onGetStarted={openCoffeeStreak} />
        ) : null}

        <View style={styles.productsSheet}>
          <ShopDetailProductsHeader
            u={u}
            viewMode={viewMode}
            onToggleViewMode={setViewMode}
          />

          <View
            style={{
              paddingHorizontal: u(layout.contentPadX),
              marginTop: u(layout.searchMarginTop),
            }}
          >
            <FyngoSearchBar
              u={u}
              width={layout.contentWidth}
              marginBottom={layout.searchMarginBottom}
              placeholder="search products..."
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>

          <ScrollView
            horizontal
            nestedScrollEnabled
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {resolvedFilters.map((label) => (
              <HomeFilterChip
                key={label}
                sx={sx}
                label={label}
                selected={label === activeFilter}
                onPress={() => setActiveFilter(label)}
              />
            ))}
          </ScrollView>

          {loadingProducts ? (
            <View style={styles.gridWrap}>
              <ShopDetailProductsSkeleton u={u} rows={3} />
            </View>
          ) : visibleProducts.length === 0 ? (
            <View
              style={{
                justifyContent: 'center',
                alignItems: 'center',
                paddingTop: u(32),
                paddingBottom: u(40),
                minHeight: u(250),
              }}
            >
              <FyngoEmptyState
                u={u}
                query={searchQuery}
                title="No Products Found"
                description={
                  searchQuery
                    ? `No products matching "${searchQuery}"`
                    : 'No products available in this category.'
                }
              />
            </View>
          ) : (
            <>
              <View style={styles.gridWrap}>{renderGridRows(beforeFlashSale)}</View>

              {showFlashSaleCarousel ? (
                <ShopDetailFlashSaleCarousel u={u} banners={flashSaleImages} />
              ) : null}

              {afterFlashSale.length > 0 ? (
                <View style={styles.gridWrap}>{renderGridRows(afterFlashSale)}</View>
              ) : null}

              {loadingMore ? (
                <View style={{ alignItems: 'center', paddingVertical: u(16) }}>
                  <ActivityIndicator color="#fe5200" />
                </View>
              ) : null}
            </>
          )}
        </View>
      </ScrollView>

      <OpeningHoursModal
        u={u}
        sx={sx}
        screenWidth={screenWidth}
        bottomInset={insets.bottom}
        visible={openingHoursVisible}
        onClose={closeOpeningHours}
        schedule={openingHoursSchedule}
        openStatus={
          store.status === 'Open'
            ? OPENING_HOURS_MODAL_COPY.openStatus
            : store.status
        }
      />

      {fuelData && stationId ? (
        <FuelPriceUpdateModal
          u={u}
          visible={fuelModalVisible}
          screenWidth={screenWidth}
          bottomInset={insets.bottom}
          storeId={stationId}
          fuel={fuelData}
          onClose={() => setFuelModalVisible(false)}
          onUpdated={() => {
            void refresh();
          }}
        />
      ) : null}

    </View>
  );
}
