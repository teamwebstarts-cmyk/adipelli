import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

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

function filterStoreDeals(deals: StoreDealCardData[], query: string): StoreDealCardData[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...deals];
  return deals.filter(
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
};

export function DealsStoredTabContent({ sx, u, padX, searchQuery }: Props) {
  const navigation = useNavigation();
  const layout = DEALS_MAIN_LAYOUT;

  const [deals, setDeals] = useState(() => [
    ...STORE_DEALS_SECTION_1,
    ...STORE_DEALS_SECTION_2,
    ...STORE_DEALS_SECTION_3,
  ]);
  const [activeCategory, setActiveCategory] = useState('All');

  const visibleDeals = useMemo(
    () => filterStoreDeals(deals, searchQuery),
    [deals, searchQuery],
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
  }, []);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        sectionBlock: {
          paddingHorizontal: u(padX),
          marginBottom: u(12),
        },
        dealsSection: {
          marginBottom: u(layout.sectionGap),
        },
      }),
    [layout.sectionGap, padX, u],
  );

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
              >
                {category}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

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
    </View>
  );
}
