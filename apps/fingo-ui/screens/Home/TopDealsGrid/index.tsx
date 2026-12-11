import { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  createProductCardGridRenderer,
  productCardGridColumnStyle,
  productCardGridKeyExtractor,
} from '@/components/product/productCardGrid';
import type { ProductCardData } from '@/components/product/productCardAssets';
import BackArrowIcon from '@/assets/icons/auth/sign_in/icon_back_arrow.svg';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import type { HomeStackParamList } from '@/navigation/types';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';

import { DEALS_ALL, DEALS_MAIN_LAYOUT } from '@/screens/Deals/dealsScreenAssets';

type NavProp = NativeStackNavigationProp<HomeStackParamList, 'TopDealsGrid'>;

/** Category chips shown above the grid. */
const FILTERS = ['All', 'Snacks', 'Drinks', 'Bakery', 'Frozen'] as const;

export default function TopDealsGridScreen() {
  const navigation = useNavigation<NavProp>();
  const { u } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const padX = u(DEALS_MAIN_LAYOUT.contentPadX);

  const [activeFilter, setActiveFilter] = useState<string>('All');
  const [deals, setDeals] = useState<ProductCardData[]>(() => [...DEALS_ALL]);

  const visibleDeals = useMemo(() => {
    if (activeFilter === 'All') return deals;
    const needle = activeFilter.toLowerCase();
    // `ProductCardData` has no category field, so the chip matches the title.
    return deals.filter((deal) => deal.title.toLowerCase().includes(needle));
  }, [activeFilter, deals]);

  const toggleFavorite = useCallback((id: string) => {
    setDeals((previous) =>
      previous.map((deal) => (deal.id === id ? { ...deal, favorited: !deal.favorited } : deal)),
    );
  }, []);

  const openDeal = useCallback(
    (deal: ProductCardData) => {
      navigation.navigate('TopDealsDetail', { dealId: deal.id });
    },
    [navigation],
  );

  const renderItem = useMemo(
    () => createProductCardGridRenderer(1, { onItemPress: openDeal, onToggleFavorite: toggleFavorite }),
    [openDeal, toggleFavorite],
  );

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: { flex: 1, backgroundColor: FIGMA_COLORS.screenBg },
        header: {
          paddingTop: insets.top + u(16),
          paddingHorizontal: padX,
        },
        backButton: {
          width: u(35),
          height: u(35),
          borderRadius: u(10),
          backgroundColor: '#ffffff',
          borderWidth: 1,
          borderColor: '#ffe6d5',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: u(20),
        },
        title: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(24),
          lineHeight: u(30),
          color: '#101010',
        },
        subtitle: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(14),
          lineHeight: u(20),
          color: '#888888',
          marginTop: u(4),
          marginBottom: u(20),
        },
        filtersRow: {
          paddingHorizontal: padX,
          paddingBottom: u(16),
          flexDirection: 'row',
          gap: u(8),
        },
        filterChip: {
          borderWidth: 1,
          borderRadius: u(10),
          paddingHorizontal: u(16),
          paddingVertical: u(8),
        },
        gridContent: {
          paddingHorizontal: padX,
          paddingBottom: insets.bottom + u(32),
        },
        emptyState: {
          paddingHorizontal: padX,
          paddingVertical: u(48),
          alignItems: 'center',
        },
        emptyText: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(14),
          color: '#888888',
          textAlign: 'center',
        },
      }),
    [insets.bottom, insets.top, padX, u],
  );

  const columnStyle = useMemo(() => productCardGridColumnStyle(u), [u]);

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={styles.backButton}
        >
          <BackArrowIcon width={u(8)} height={u(13)} />
        </Pressable>
        <Text style={styles.title}>Top Deals</Text>
        <Text style={styles.subtitle}>{visibleDeals.length} offers near you</Text>
      </View>

      <View style={styles.filtersRow}>
        {FILTERS.map((filter) => {
          const selected = activeFilter === filter;
          return (
            <Pressable
              key={filter}
              accessibilityRole="button"
              accessibilityLabel={`Filter by ${filter}`}
              onPress={() => setActiveFilter(filter)}
              style={[
                styles.filterChip,
                {
                  borderColor: selected ? FIGMA_COLORS.primary : '#e5e5e5',
                  backgroundColor: selected ? FIGMA_COLORS.primary : '#ffffff',
                },
              ]}
            >
              <Text
                style={{
                  fontFamily: selected ? FIGMA_FONT.medium : FIGMA_FONT.regular,
                  fontSize: u(14),
                  color: selected ? '#ffffff' : '#888888',
                }}
              >
                {filter}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {visibleDeals.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>No deals in this category yet.</Text>
        </View>
      ) : (
        <FlatList
          data={visibleDeals}
          renderItem={renderItem}
          keyExtractor={productCardGridKeyExtractor}
          numColumns={2}
          columnWrapperStyle={columnStyle}
          contentContainerStyle={styles.gridContent}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}
