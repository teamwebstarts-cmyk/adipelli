import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  StatusBar,
  StyleSheet,
  View,
  type ListRenderItem,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  createShopProductCardGridRenderer,
  shopProductCardGridColumnStyle,
  shopProductCardGridKeyExtractor,
  ShopProductCard,
  type ShopProductCardData,
} from '@/components/product';
import { FyngoSearchBar } from '@/components/search';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import type { HomeStackParamList } from '@/navigation/types';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';

import {
  ShopDetailActionRow,
  ShopDetailCarouselDots,
  ShopDetailFilterRow,
  ShopDetailHeroHeader,
  ShopDetailProductsHeader,
  ShopDetailRewardsBanner,
  ShopDetailStatsRow,
  ShopDetailStoreInfo,
} from '../shopDetailFigmaUi';
import {
  filterShopProducts,
  getShopDetailStore,
  SHOP_DETAIL_FILTERS,
  SHOP_DETAIL_LAYOUT,
  SHOP_DETAIL_PRODUCTS,
  type ShopDetailFilter,
} from '../shopDetailScreenAssets';

type NavProp = NativeStackNavigationProp<HomeStackParamList, 'ShopDetail'>;
type DetailRoute = RouteProp<HomeStackParamList, 'ShopDetail'>;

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
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<ShopDetailFilter>('Bakery');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const layout = SHOP_DETAIL_LAYOUT;

  const visibleProducts = useMemo(
    () => filterShopProducts(SHOP_DETAIL_PRODUCTS, searchQuery, activeFilter),
    [searchQuery, activeFilter],
  );

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: {
          flex: 1,
          backgroundColor: FIGMA_COLORS.screenBg,
        },
        topToMiddleBg: {
          position: 'absolute',
          top: u(layout.heroHeight - 40),
          left: 0,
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
          marginTop: u(-20),
          paddingBottom: insets.bottom + u(32),
          overflow: 'hidden',
        },
        listContent: {
          paddingHorizontal: u(layout.gridPadX - layout.contentPadX + layout.contentPadX),
        },
        listItem: {
          marginBottom: u(layout.rowGap),
        },
      }),
    [insets.bottom, layout, screenWidth, u],
  );

  const listHeader = useMemo(
    () => (
      <View>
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

        <TopToMiddleBg
          width={screenWidth}
          height={u(640)}
          style={styles.topToMiddleBg}
          pointerEvents="none"
        />

        <ShopDetailStoreInfo u={u} store={store} />
        <ShopDetailStatsRow u={u} store={store} />
        <ShopDetailActionRow u={u} />
        <ShopDetailRewardsBanner u={u} />

        <View style={styles.productsSheet}>
          <ShopDetailProductsHeader
            u={u}
            viewMode={viewMode}
            onToggleViewMode={setViewMode}
          />

          <View style={{ paddingHorizontal: u(layout.contentPadX), marginTop: u(layout.searchTopGap) }}>
            <FyngoSearchBar
              u={u}
              width={layout.contentWidth}
              placeholder="search products..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              style={{ borderColor: layout.searchBorderColor, borderRadius: u(layout.searchRadius) }}
            />
          </View>

          <ShopDetailFilterRow
            u={u}
            filters={SHOP_DETAIL_FILTERS}
            selected={activeFilter}
            onSelect={(value) => setActiveFilter(value as ShopDetailFilter)}
          />
        </View>
      </View>
    ),
    [
      activeFilter,
      favorited,
      handleBack,
      insets.top,
      layout,
      screenWidth,
      searchQuery,
      store,
      styles,
      u,
      viewMode,
    ],
  );

  const renderGridItem: ListRenderItem<ShopProductCardData> = useCallback(
    createShopProductCardGridRenderer(sx, {}),
    [sx],
  );

  const renderListItem: ListRenderItem<ShopProductCardData> = useCallback(
    ({ item }) => (
      <View style={{ paddingHorizontal: u(layout.contentPadX), marginBottom: u(layout.rowGap) }}>
        <ShopProductCard sx={sx} {...item} />
      </View>
    ),
    [layout.contentPadX, layout.rowGap, sx, u],
  );

  const columnWrapperStyle = useMemo(
    () => [
      shopProductCardGridColumnStyle(u, layout.rowGap),
      { paddingHorizontal: u(layout.gridPadX) },
    ],
    [layout.gridPadX, layout.rowGap, u],
  );

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {viewMode === 'grid' ? (
        <FlatList
          data={visibleProducts}
          key="grid"
          numColumns={2}
          renderItem={renderGridItem}
          keyExtractor={shopProductCardGridKeyExtractor}
          ListHeaderComponent={listHeader}
          columnWrapperStyle={columnWrapperStyle}
          contentContainerStyle={{ paddingBottom: insets.bottom + u(24) }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        />
      ) : (
        <FlatList
          data={visibleProducts}
          key="list"
          renderItem={renderListItem}
          keyExtractor={shopProductCardGridKeyExtractor}
          ListHeaderComponent={listHeader}
          contentContainerStyle={{ paddingBottom: insets.bottom + u(24) }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        />
      )}
    </View>
  );
}
