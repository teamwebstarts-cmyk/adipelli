import React, { useCallback, useMemo, useState } from 'react';
import {
  Image,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  ShopProductCard,
  SHOP_PRODUCT_CARD_LAYOUT,
  type ShopProductCardData,
} from '@/components/product';
import {
  TrendingProductCard,
  TRENDING_PRODUCT_IMAGES,
} from '@/components/trending-product';
import { FyngoSearchBar } from '@/components/search';
import { FyngoEmptyState } from '@/components/common/FyngoEmptyState';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import type { HomeStackParamList } from '@/navigation/types';
import { AuthCardBackground } from '@/screens/Auth/authFigmaUi';

import { HomeFilterChip } from '../homeFigmaUi';
import {
  ShopDetailActionRow,
  ShopDetailCarouselDots,
  ShopDetailFlashSaleCarousel,
  ShopDetailHeroHeader,
  ShopDetailProductsHeader,
  ShopDetailRewardsBanner,
  ShopDetailStatsRow,
  ShopDetailStoreInfo,
} from '../shopDetailFigmaUi';
import { OpeningHoursModal } from '../openingHoursModalFigmaUi';
import { OPENING_HOURS_MODAL_COPY } from '../openingHoursModalAssets';
import { RouteOverviewModal } from '../routeOverviewModalFigmaUi';
import type { RouteTravelMode } from '../routeOverviewModalAssets';
import {
  filterShopProducts,
  getShopDetailStore,
  SHOP_DETAIL_FILTERS,
  SHOP_DETAIL_FLASH_SALE_AFTER_INDEX,
  SHOP_DETAIL_FLASH_SALE_BANNERS,
  SHOP_DETAIL_LAYOUT,
  SHOP_DETAIL_PRODUCTS,
  toShopDetailListCard,
  type ShopDetailFilter,
} from '../shopDetailScreenAssets';

type NavProp = NativeStackNavigationProp<HomeStackParamList, 'ShopDetail'>;
type DetailRoute = RouteProp<HomeStackParamList, 'ShopDetail'>;

function chunkProducts<T>(items: T[], size: number): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    rows.push(items.slice(i, i + size));
  }
  return rows;
}

export default function ShopDetailScreen() {
  const navigation = useNavigation<NavProp>();
  const route = useRoute<DetailRoute>();
  const { sx, u, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();

  const store = useMemo(
    () => getShopDetailStore(route.params?.storeId),
    [route.params?.storeId],
  );

  const [favorited, setFavorited] = useState(false);
  const [openingHoursVisible, setOpeningHoursVisible] = useState(false);
  const [routeOverviewVisible, setRouteOverviewVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<ShopDetailFilter>('Bakery');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const layout = SHOP_DETAIL_LAYOUT;

  const visibleProducts = useMemo(
    () => filterShopProducts(SHOP_DETAIL_PRODUCTS, searchQuery, activeFilter),
    [searchQuery, activeFilter],
  );

  const beforeFlashSale = useMemo(
    () => visibleProducts.slice(0, SHOP_DETAIL_FLASH_SALE_AFTER_INDEX),
    [visibleProducts],
  );
  const afterFlashSale = useMemo(
    () => visibleProducts.slice(SHOP_DETAIL_FLASH_SALE_AFTER_INDEX),
    [visibleProducts],
  );

  const openCoffeeStreak = useCallback(() => {
    navigation.navigate('CoffeeStreak', { storeId: route.params?.storeId });
  }, [navigation, route.params?.storeId]);

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  const openRatingsReviews = useCallback(() => {
    navigation.navigate('RatingsReviews');
  }, [navigation]);

  const openOpeningHours = useCallback(() => {
    setOpeningHoursVisible(true);
  }, []);

  const closeOpeningHours = useCallback(() => {
    setOpeningHoursVisible(false);
  }, []);

  const openRouteOverview = useCallback(() => {
    setRouteOverviewVisible(true);
  }, []);

  const closeRouteOverview = useCallback(() => {
    setRouteOverviewVisible(false);
  }, []);

  const handleStartNavigation = useCallback(
    (travelMode: RouteTravelMode) => {
      setRouteOverviewVisible(false);
      navigation.navigate('RouteNavigation', {
        storeId: route.params?.storeId,
        travelMode,
        destinationName: store.name,
        estimatedTime: store.driveTime,
        remainingDistance: store.distance,
      });
    },
    [navigation, route.params?.storeId, store.driveTime, store.distance, store.name],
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
        hero: {
          width: screenWidth,
          height: u(layout.heroHeight),
        },
        heroOverlay: {
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: u(layout.heroOverlayHeight),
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
      }),
    [insets.bottom, layout, screenWidth, u],
  );

  const [favorites, setFavorites] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(
      SHOP_DETAIL_PRODUCTS.map((p) => [p.id, Boolean(p.favorited)]),
    ),
  );

  const toggleListFavorite = useCallback((id: string) => {
    setFavorites((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const renderGridRows = useCallback(
    (items: ShopProductCardData[]) => {
      if (viewMode === 'list') {
        return items.map((item) => {
          const listItem = toShopDetailListCard(
            { ...item, favorited: favorites[item.id] ?? item.favorited },
            store.name,
          );
          return (
            <View key={item.id} style={styles.listItem}>
              <TrendingProductCard
                u={u}
                coinImage={TRENDING_PRODUCT_IMAGES.goldCoin}
                {...listItem}
                onToggleFavorite={() => toggleListFavorite(item.id)}
              />
            </View>
          );
        });
      }

      return chunkProducts(items, 2).map((row, rowIndex) => (
        <View key={`row-${rowIndex}`} style={styles.gridRow}>
          {row.map((item) => (
            <ShopProductCard key={item.id} sx={sx} {...item} />
          ))}
          {row.length === 1 ? (
            <View style={{ width: u(SHOP_PRODUCT_CARD_LAYOUT.width) }} />
          ) : null}
        </View>
      ));
    },
    [favorites, store.name, styles.gridRow, styles.listItem, sx, toggleListFavorite, u, viewMode],
  );

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      <View style={styles.bgLayer} pointerEvents="none">
        <AuthCardBackground screenW={screenWidth} sx={sx} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + u(16) }}
      >
        <View>
          <Image
            source={store.heroImage}
            style={styles.hero}
            resizeMode="cover"
            accessibilityLabel={store.name}
          />
          <LinearGradient
            colors={['rgba(0,0,0,0.71)', 'rgba(0,0,0,0)']}
            style={styles.heroOverlay}
          />
          <ShopDetailHeroHeader
            u={u}
            topInset={insets.top}
            favorited={favorited}
            onBack={handleBack}
            onToggleFavorite={() => setFavorited((v) => !v)}
          />
          <ShopDetailCarouselDots u={u} />
        </View>

        <ShopDetailStoreInfo
          u={u}
          store={store}
          onOpenHoursPress={openOpeningHours}
        />
        <ShopDetailStatsRow
          u={u}
          store={store}
          screenWidth={screenWidth}
          onRatingPress={openRatingsReviews}
        />
        <ShopDetailActionRow u={u} onDirections={openRouteOverview} />
        <ShopDetailRewardsBanner u={u} onGetStarted={openCoffeeStreak} />

        <View style={styles.productsSheet}>
          <ShopDetailProductsHeader
            u={u}
            viewMode={viewMode}
            onToggleViewMode={setViewMode}
          />

          <View style={{ paddingHorizontal: u(layout.contentPadX), marginTop: u(layout.searchMarginTop) }}>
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
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {SHOP_DETAIL_FILTERS.map((label) => (
              <HomeFilterChip
                key={label}
                sx={sx}
                label={label}
                selected={label === activeFilter}
                onPress={() => setActiveFilter(label)}
              />
            ))}
          </ScrollView>

          {visibleProducts.length === 0 ? (
            <View style={{ justifyContent: 'center', alignItems: 'center', paddingTop: u(32), paddingBottom: u(40), minHeight: u(250) }}>
              <FyngoEmptyState
                u={u}
                query={searchQuery}
                title="No Products Found"
                description={searchQuery ? `No products matching "${searchQuery}"` : "No products available in this category."}
              />
            </View>
          ) : (
            <>
              <View style={styles.gridWrap}>
                {renderGridRows(beforeFlashSale)}
              </View>

              {visibleProducts.length > 0 ? (
                <ShopDetailFlashSaleCarousel u={u} banners={SHOP_DETAIL_FLASH_SALE_BANNERS} />
              ) : null}

              {afterFlashSale.length > 0 ? (
                <View style={styles.gridWrap}>{renderGridRows(afterFlashSale)}</View>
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
        openStatus={
          store.status === 'Open'
            ? OPENING_HOURS_MODAL_COPY.openStatus
            : store.status
        }
      />

      <RouteOverviewModal
        u={u}
        sx={sx}
        screenWidth={screenWidth}
        bottomInset={insets.bottom}
        visible={routeOverviewVisible}
        onClose={closeRouteOverview}
        onStartNavigation={handleStartNavigation}
      />
    </View>
  );
}
