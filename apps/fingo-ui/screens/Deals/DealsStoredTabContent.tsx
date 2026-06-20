import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { FyngoEmptyState } from '@/components/common/FyngoEmptyState';
import { CoffeeStreakDealsBanner } from '@/components/coffee-streak-banner/CoffeeStreakDealsBanner';
import {
  StoreDealCardCarousel,
  type StoreDealCardData,
} from '@/components/store-deal-card';
import { FIGMA_FONT } from '@/theme/fonts';
import { HomeSectionHeader } from '@/screens/Home/homeFigmaUi';

import { DEALS_BANNERS, DEALS_MAIN_LAYOUT } from './dealsScreenAssets';
import { DealsBannerCarousel } from './dealsFigmaUi';
import {
  STORE_DEALS_COIN_IMAGE,
  STORE_DEALS_SECTION_1,
  STORE_DEALS_SECTION_2,
  STORE_DEALS_SECTION_3,
} from './storeDealsScreenAssets';

function filterStoreDeals(deals: StoreDealCardData[], query: string, category: string): StoreDealCardData[] {
  let filtered = [...deals];
  if (category !== 'All') {
    const cat = category.toLowerCase();
    if (cat === 'bakery') {
      filtered = filtered.filter(
        (deal) =>
          deal.storeName.toLowerCase().includes('bakery') ||
          deal.title.toLowerCase().match(/(croissant|cake|donut|pastry|bakery)/)
      );
    } else if (cat === 'cigar') {
      filtered = filtered.filter(
        (deal) =>
          deal.title.toLowerCase().includes('cigar') ||
          deal.storeName.toLowerCase().includes('cigar')
      );
    } else if (cat === 'limited deal') {
      filtered = filtered.filter((deal) => deal.discountBadge !== undefined);
    }
  }

  const q = query.trim().toLowerCase();
  if (!q) return filtered;
  return filtered.filter(
    (deal) =>
      deal.title.toLowerCase().includes(q) ||
      deal.storeName.toLowerCase().includes(q),
  );
}

type Props = {
  sx: number;
  u: (n: number) => number;
  padX: number;
  searchQuery: string;
  deals: StoreDealCardData[];
  setDeals: React.Dispatch<React.SetStateAction<StoreDealCardData[]>>;
};

export function DealsStoredTabContent({ sx, u, padX, searchQuery, deals, setDeals }: Props) {
  const navigation = useNavigation();
  const layout = DEALS_MAIN_LAYOUT;

  const [activeCategory, setActiveCategory] = useState('All');

  const visibleDeals = useMemo(
    () => filterStoreDeals(deals, searchQuery, activeCategory),
    [deals, searchQuery, activeCategory],
  );

  const sectionDeals = useMemo(() => {
    if (visibleDeals.length === 0) return [[], [], []] as StoreDealCardData[][];
    const chunk = Math.max(1, Math.ceil(visibleDeals.length / 3));
    return [
      visibleDeals.slice(0, chunk),
      visibleDeals.slice(chunk, chunk * 2),
      visibleDeals.slice(chunk * 2),
    ];
  }, [visibleDeals]);

  const openTopDealsList = useCallback(() => {
    navigation.getParent()?.navigate('HomeTab', { screen: 'TopDealsList' });
  }, [navigation]);

  const openDealDetail = useCallback(
    (dealId: string) => {
      navigation.getParent()?.navigate('HomeTab', {
        screen: 'TopDealsDetail',
        params: { dealId },
      });
    },
    [navigation],
  );

  const openShopDetail = useCallback(() => {
    navigation.getParent()?.navigate('HomeTab', {
      screen: 'ShopDetail',
      params: { storeId: 'zenvista' },
    });
  }, [navigation]);

  const toggleFavorite = useCallback((id: string) => {
    setDeals((prev) =>
      prev.map((deal) =>
        deal.id === id ? { ...deal, favorited: !deal.favorited } : deal,
      ),
    );
  }, [setDeals]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        sectionBlock: {
          paddingHorizontal: u(padX),
          marginBottom: u(6),
        },
        dealsSection: {
          marginBottom: u(layout.sectionGap),
        },
      }),
    [layout.sectionGap, padX, u],
  );

  // Condition 1: No products in the screen at all
  if (deals.length === 0) {
    return (
      <View style={{ justifyContent: 'center', alignItems: 'center', paddingHorizontal: u(padX), paddingVertical: u(60), minHeight: u(350) }}>
        <FyngoEmptyState
          u={u}
          title="No deals yet"
          description="Nothing in range right now. Try again later or widen your search area."
        />
      </View>
    );
  }

  // Condition 3: User searching any product and no match found (hide banners & category filter)
  if (searchQuery !== '' && visibleDeals.length === 0) {
    return (
      <View style={{ justifyContent: 'center', alignItems: 'center', paddingHorizontal: u(padX), paddingVertical: u(60), minHeight: u(350) }}>
        <FyngoEmptyState
          u={u}
          title="No deals yet"
          query={searchQuery}
        />
      </View>
    );
  }

  // Normal / Condition 2: Category filter has no products but banners are kept
  return (
    <View>
      <CoffeeStreakDealsBanner
        u={u}
        contentPadX={padX}
        onViewStores={openShopDetail}
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: u(padX),
          marginBottom: u(24),
          flexDirection: 'row',
          gap: u(8),
        }}
      >
        {['All', 'Limited Deal', 'Cigar', 'Bakery'].map((category) => {
          const isSelected = activeCategory === category;
          const firstWord = category.trim().split(/\s+/)[0] || '';
          return (
            <Pressable
              key={category}
              onPress={() => setActiveCategory(category)}
              style={{
                borderWidth: 1,
                borderColor: isSelected ? '#ff5b0d' : '#e5e5e5',
                borderRadius: u(10),
                paddingHorizontal: u(16),
                paddingVertical: u(8),
                backgroundColor: isSelected ? '#ff5b0d' : '#ffffff',
              }}
            >
              <Text
                style={{
                  fontFamily: isSelected ? FIGMA_FONT.medium : FIGMA_FONT.regular,
                  fontSize: u(14),
                  color: isSelected ? '#ffffff' : '#888888',
                }}
                numberOfLines={1}
                ellipsizeMode="clip"
              >
                {firstWord}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {visibleDeals.length === 0 ? (
        <View style={{ justifyContent: 'center', alignItems: 'center', paddingHorizontal: u(padX), paddingVertical: u(40) }}>
          <FyngoEmptyState
            u={u}
            title="No deals yet"
            description="We couldn't find any deals in this category."
          />
        </View>
      ) : (
        <>
          {sectionDeals[0].length > 0 ? (
            <View style={styles.dealsSection}>
              <View style={styles.sectionBlock}>
                <HomeSectionHeader
                  sx={sx}
                  title="Top "
                  titleBold="Deals"
                  actionLabel="View All"
                  onActionPress={openTopDealsList}
                />
              </View>
              <StoreDealCardCarousel
                u={u}
                coinImage={STORE_DEALS_COIN_IMAGE}
                items={sectionDeals[0]}
                paddingLeft={padX}
                paddingRight={padX}
                marginBottom={layout.sectionGap}
                onItemPress={(deal) => openDealDetail(deal.id)}
                onToggleFavorite={toggleFavorite}
              />
            </View>
          ) : null}

          <DealsBannerCarousel u={u} banners={DEALS_BANNERS} padX={padX} />

          {sectionDeals[1].length > 0 ? (
            <View style={styles.dealsSection}>
              <View style={styles.sectionBlock}>
                <HomeSectionHeader
                  sx={sx}
                  title="Top "
                  titleBold="Deals"
                  actionLabel="View All"
                  onActionPress={openTopDealsList}
                />
              </View>
              <StoreDealCardCarousel
                u={u}
                coinImage={STORE_DEALS_COIN_IMAGE}
                items={sectionDeals[1]}
                paddingLeft={padX}
                paddingRight={padX}
                marginBottom={layout.sectionGap}
                onItemPress={(deal) => openDealDetail(deal.id)}
                onToggleFavorite={toggleFavorite}
              />
            </View>
          ) : null}

          {sectionDeals[2].length > 0 ? (
            <View style={styles.dealsSection}>
              <View style={styles.sectionBlock}>
                <HomeSectionHeader
                  sx={sx}
                  title="Top "
                  titleBold="Deals"
                  actionLabel="View All"
                  onActionPress={openTopDealsList}
                />
              </View>
              <StoreDealCardCarousel
                u={u}
                coinImage={STORE_DEALS_COIN_IMAGE}
                items={sectionDeals[2]}
                paddingLeft={padX}
                paddingRight={padX}
                marginBottom={layout.sectionGap}
                onItemPress={(deal) => openDealDetail(deal.id)}
                onToggleFavorite={toggleFavorite}
              />
            </View>
          ) : null}
        </>
      )}
    </View>
  );
}
