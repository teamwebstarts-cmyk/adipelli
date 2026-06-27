import React, { useCallback, useMemo } from 'react';
import {
  FlatList,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
  type ListRenderItem,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';
import { FyngoEmptyState } from '@/components/common/FyngoEmptyState';
import { FyngoScreenHeader } from '@/components/common/FyngoScreenHeader';
import {
  createProductCardGridRenderer,
  productCardGridColumnStyle,
  productCardGridKeyExtractor,
  type ProductCardData,
} from '@/components/product';
import { FyngoSearchBar } from '@/components/search';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { FIGMA_COLORS } from '@/theme/figmaTheme';

import { TopDealsListSkeleton } from '@/components/skeleton';
import { SmartBasketCategoryRow } from '../DealsHub/SmartBasket/smartBasketFigmaUi';
import {
  TOP_DEALS_EMPTY_COPY,
  TOP_DEALS_LIST_LAYOUT,
} from './topDealsListAssets';
import { useTopDealsListData } from './useTopDealsListData';

export default function TopDealsListScreen() {
  const navigation = useNavigation<any>();
  const { sx, u, screenWidth } = useFigmaScale(TOP_DEALS_LIST_LAYOUT.frameWidth);
  const insets = useSafeAreaInsets();

  const {
    searchQuery,
    setSearchQuery,
    activeCategory,
    setActiveCategory,
    categoryOptions,
    visibleDeals,
    loading,
    refreshing,
    refresh,
    toggleFavorite,
    isEmpty,
    hasDeals,
  } = useTopDealsListData();

  const layout = TOP_DEALS_LIST_LAYOUT;

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) navigation.goBack();
  }, [navigation]);

  const openDetail = useCallback(
    (item: ProductCardData) => {
      // The detail screen calls `promoProductService.getByProductId(productId)`,
      // which takes the underlying Product ObjectId — not the PromoProduct's
      // own id (that's stored in `item.promoProductId`). The card now carries
      // both, and the router consumes the one the backend actually wants.
      navigation.navigate('top-deals-detail', {
        productId: item.productId || item.id,
        storeId: item.storeId,
        productName: item.title,
        category: item.category,
        dealPrice: item.dealPrice,
        originalPrice: item.originalPrice,
        dealDescription: item.dealDescription,
        badgeLabel: item.badge,
        rewardPoints: item.points,
        favorited: item.favorited,
      });
    },
    [navigation],
  );

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: { flex: 1, backgroundColor: FIGMA_COLORS.screenBg },
        topToMiddleBg: { position: 'absolute', top: 0, left: 0 },
        stickyHeader: {
          paddingHorizontal: u(layout.contentPadX),
          paddingTop: insets.top + u(16),
        },
        listContent: {
          paddingHorizontal: u(layout.contentPadX),
          paddingBottom: insets.bottom + u(32),
        },
        emptyScroll: { flexGrow: 1 },
        emptyBlock: {
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          paddingTop: u(24),
          minHeight: u(420),
        },
        loader: { paddingTop: u(120), alignItems: 'center' },
      }),
    [insets.bottom, insets.top, layout, u],
  );

  const stickyHeader = useMemo(
    () => (
      <View style={styles.stickyHeader}>
        <FyngoScreenHeader
          u={u}
          title="Top Deals"
          onBack={handleBack}
          titleMarginBottom={layout.searchBarTop}
        />
        <FyngoSearchBar
          u={u}
          value={searchQuery}
          onChangeText={setSearchQuery}
          width={layout.contentWidth}
          marginBottom={layout.searchBarMarginBottom}
          placeholder={TOP_DEALS_EMPTY_COPY.searchPlaceholder}
          hideScanner
        />
      </View>
    ),
    [
      handleBack,
      layout.contentWidth,
      layout.searchBarMarginBottom,
      layout.searchBarTop,
      searchQuery,
      setSearchQuery,
      styles.stickyHeader,
      u,
    ],
  );

  const renderItem: ListRenderItem<ProductCardData> = useCallback(
    createProductCardGridRenderer(sx, {
      onItemPress: openDetail,
      onToggleFavorite: toggleFavorite,
    }),
    [openDetail, sx, toggleFavorite],
  );

  const showCategoryFilter = categoryOptions.length > 1;

  const listHeader = useMemo(
    () =>
      showCategoryFilter ? (
        <View style={{ marginBottom: u(layout.categoryRowMarginBottom) }}>
          <SmartBasketCategoryRow
            u={u}
            items={categoryOptions}
            active={activeCategory}
            onChange={setActiveCategory}
          />
        </View>
      ) : null,
    [
      activeCategory,
      categoryOptions,
      layout.categoryRowMarginBottom,
      setActiveCategory,
      showCategoryFilter,
      u,
    ],
  );

  const emptyTitle = hasDeals ? 'No matching deals' : TOP_DEALS_EMPTY_COPY.title;
  const emptyDescription = hasDeals
    ? 'Try another category or clear your search.'
    : TOP_DEALS_EMPTY_COPY.description;

  const columnWrapperStyle = useMemo(
    () => productCardGridColumnStyle(u, layout.rowGap),
    [layout.rowGap, u],
  );

  if (loading && visibleDeals.length === 0) {
    return (
      <View style={styles.root}>
        <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
        <TopDealsListSkeleton />
      </View>
    );
  }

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
      </View>

      {isEmpty && !hasDeals ? (
        <>
          {stickyHeader}
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={[styles.listContent, styles.emptyScroll]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor="#FE5200" />}
          >
            <View style={styles.emptyBlock}>
              <FyngoEmptyState
                u={u}
                title={emptyTitle}
                description={emptyDescription}
              />
            </View>
          </ScrollView>
        </>
      ) : (
        <>
          {stickyHeader}
          <FlatList
            style={{ flex: 1 }}
            data={visibleDeals}
            renderItem={renderItem}
            keyExtractor={productCardGridKeyExtractor}
            numColumns={2}
            columnWrapperStyle={columnWrapperStyle}
            contentContainerStyle={styles.listContent}
            ListHeaderComponent={listHeader}
            ListEmptyComponent={
              isEmpty ? (
                <View style={styles.emptyBlock}>
                  <FyngoEmptyState
                    u={u}
                    title={emptyTitle}
                    description={emptyDescription}
                  />
                </View>
              ) : null
            }
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor="#FE5200" />}
          />
        </>
      )}
    </View>
  );
}
