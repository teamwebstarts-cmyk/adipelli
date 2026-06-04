import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
  type ListRenderItem,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FyngoEmptyState } from '@/components/common/FyngoEmptyState';
import { TOP_DEALS_EMPTY_COPY } from '@/components/common/emptyStateAssets';
import type { HomeStackParamList } from '@/navigation/types';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { FyngoScreenHeader } from '@/components/common/FyngoScreenHeader';
import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';

import { HomeDealCard } from '../homeFigmaUi';
import { TopDealsSearchBar } from '../topDealsFigmaUi';
import {
  TOP_DEALS_GRID,
  TOP_DEALS_LIST_LAYOUT,
  type TopDealItem,
} from '../topDealsListAssets';

type NavProp = NativeStackNavigationProp<HomeStackParamList, 'TopDealsList'>;

function filterDeals(deals: TopDealItem[], query: string): TopDealItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return deals;
  return deals.filter((deal) => deal.title.toLowerCase().includes(q));
}

export default function TopDealsListScreen() {
  const navigation = useNavigation<NavProp>();
  const { sx, u, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const [deals, setDeals] = useState(() => [...TOP_DEALS_GRID]);
  const [searchQuery, setSearchQuery] = useState('');

  const layout = TOP_DEALS_LIST_LAYOUT;
  const visibleDeals = useMemo(
    () => filterDeals(deals, searchQuery),
    [deals, searchQuery],
  );
  const isEmpty = visibleDeals.length === 0;

  const toggleFavorite = useCallback((id: string) => {
    setDeals((prev) =>
      prev.map((deal) =>
        deal.id === id ? { ...deal, favorited: !deal.favorited } : deal,
      ),
    );
  }, []);

  const openSearch = useCallback(() => {
    navigation.navigate('Search', { initialQuery: searchQuery });
  }, [navigation, searchQuery]);

  const openDetail = useCallback(() => {
    navigation.navigate('TopDealsDetail');
  }, [navigation]);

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
          top: 0,
          left: 0,
        },
        listContent: {
          paddingHorizontal: u(layout.contentPadX),
          paddingBottom: insets.bottom + u(32),
        },
        column: {
          justifyContent: 'space-between',
          marginBottom: u(layout.rowGap),
        },
        emptyScroll: {
          flexGrow: 1,
        },
        emptyBlock: {
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          paddingTop: u(24),
          minHeight: u(420),
        },
        homeIndicator: {
          alignSelf: 'center',
          width: u(148.373),
          height: u(5.707),
          borderRadius: u(100),
          backgroundColor: 'rgba(143,143,143,0.15)',
          marginBottom: insets.bottom > 0 ? insets.bottom : u(8),
        },
      }),
    [insets.top, insets.bottom, layout, screenWidth, u],
  );

  const renderItem: ListRenderItem<TopDealItem> = useCallback(
    ({ item }) => (
      <HomeDealCard
        sx={sx}
        variant="grid"
        title={item.title}
        points={item.points}
        badge={item.badge}
        image={item.image}
        borderColor={item.borderColor}
        favorited={item.favorited}
        onPress={openDetail}
        onToggleFavorite={() => toggleFavorite(item.id)}
      />
    ),
    [openDetail, sx, toggleFavorite],
  );

  const keyExtractor = useCallback((item: TopDealItem) => item.id, []);

  const listHeader = useMemo(
    () => (
      <View style={{ paddingTop: insets.top + u(16) }}>
        <FyngoScreenHeader
          u={u}
          title="Top Deals"
          onBack={handleBack}
          titleMarginBottom={layout.searchBarTop}
        />
        <TopDealsSearchBar
          u={u}
          sx={sx}
          value={searchQuery}
          onChangeText={setSearchQuery}
          onFocus={openSearch}
          width={layout.contentWidth}
          marginBottom={layout.searchBarMarginBottom}
          placeholder={TOP_DEALS_EMPTY_COPY.searchPlaceholder}
        />
      </View>
    ),
    [
      handleBack,
      insets.top,
      layout.contentWidth,
      layout.searchBarMarginBottom,
      layout.searchBarTop,
      openSearch,
      searchQuery,
      sx,
      u,
    ],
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
      </View>

      {isEmpty ? (
        <ScrollView
          contentContainerStyle={[styles.listContent, styles.emptyScroll]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {listHeader}
          <View style={styles.emptyBlock}>
            <FyngoEmptyState
              u={u}
              title={TOP_DEALS_EMPTY_COPY.title}
              description={TOP_DEALS_EMPTY_COPY.description}
            />
          </View>
        </ScrollView>
      ) : (
        <FlatList
          data={visibleDeals}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          numColumns={2}
          ListHeaderComponent={listHeader}
          columnWrapperStyle={styles.column}
          contentContainerStyle={[styles.listContent, { paddingTop: 0 }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        />
      )}

      <View style={styles.homeIndicator} pointerEvents="none" />
    </View>
  );
}
