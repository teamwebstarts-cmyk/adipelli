import React, { useCallback, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  useNavigation,
  type CompositeNavigationProp,
} from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import BackArrowIcon from '@/assets/icons/auth/sign-in/icon-back-arrow.svg';
import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import type { DealsStackParamList, MainTabParamList } from '@/navigation/types';
import { ProductCardCarousel } from '@/components/product';
import { FyngoSearchBar } from '@/components/search';
import { FyngoEmptyState } from '@/components/common/FyngoEmptyState';
import { HomeCoinBadge, HomeSectionHeader } from '@/screens/Home/homeFigmaUi';

import {
  DEALS_BANNERS,
  DEALS_FOR_YOU,
  DEALS_ICONS,
  DEALS_MAIN_COPY,
  DEALS_MAIN_LAYOUT,
  type DealsProductItem,
  type DealsTabId,
} from '../dealsScreenAssets';
import { DealsBannerCarousel, DealsTabSwitcher } from '../dealsFigmaUi';
import { DealsStoredTabContent } from '../DealsStoredTabContent';
import { STORE_DEALS_SECTION_1, STORE_DEALS_SECTION_2, STORE_DEALS_SECTION_3 } from '../storeDealsScreenAssets';

type DealsNavProp = CompositeNavigationProp<
  NativeStackNavigationProp<DealsStackParamList, 'DealsMain'>,
  BottomTabNavigationProp<MainTabParamList>
>;

function filterDeals(deals: DealsProductItem[], query: string): DealsProductItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return deals;
  return deals.filter((deal) => deal.title.toLowerCase().includes(q));
}

function DealsProductRow({
  sx,
  u,
  deals,
  padX,
  onDealPress,
  onToggleFavorite,
}: {
  sx: number;
  u: (n: number) => number;
  deals: DealsProductItem[];
  padX: number;
  onDealPress: (id: string) => void;
  onToggleFavorite: (id: string) => void;
}) {
  if (deals.length === 0) return null;

  return (
    <ProductCardCarousel
      sx={sx}
      u={u}
      items={deals}
      paddingLeft={padX}
      paddingRight={padX}
      marginBottom={DEALS_MAIN_LAYOUT.sectionGap}
      onItemPress={(deal) => onDealPress(deal.id)}
      onToggleFavorite={onToggleFavorite}
    />
  );
}

function DealsForYouTabContent({
  sx,
  u,
  padX,
  searchQuery,
  forYouDeals,
  onToggleFavorite,
  onDealPress,
  openTopDealsList,
}: {
  sx: number;
  u: (n: number) => number;
  padX: number;
  searchQuery: string;
  forYouDeals: DealsProductItem[];
  onToggleFavorite: (id: string) => void;
  onDealPress: (id: string) => void;
  openTopDealsList: () => void;
}) {
  const layout = DEALS_MAIN_LAYOUT;

  const visibleDeals = useMemo(
    () => filterDeals(forYouDeals, searchQuery),
    [forYouDeals, searchQuery],
  );

  const sectionDeals = useMemo(() => {
    if (visibleDeals.length === 0) return [[], [], []] as DealsProductItem[][];
    const chunk = Math.max(1, Math.ceil(visibleDeals.length / 3));
    return [
      visibleDeals.slice(0, chunk),
      visibleDeals.slice(chunk, chunk * 2),
      visibleDeals.slice(chunk * 2),
    ];
  }, [visibleDeals]);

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

  // Condition 1: No products at all (initial state)
  if (forYouDeals.length === 0) {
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

  // Condition 3: Search text active and no products match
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

  // Normal / Condition 2
  if (visibleDeals.length === 0) {
    return (
      <View style={{ justifyContent: 'center', alignItems: 'center', paddingHorizontal: u(padX), paddingVertical: u(60), minHeight: u(350) }}>
        <FyngoEmptyState
          u={u}
          title={'Recommendations Improve\nas you shop'}
          description={'Scan receipt to unlock personalized\npicked'}
        />
      </View>
    );
  }

  return (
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
          <DealsProductRow
            sx={sx}
            u={u}
            deals={sectionDeals[0]}
            padX={padX}
            onDealPress={onDealPress}
            onToggleFavorite={onToggleFavorite}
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
          <DealsProductRow
            sx={sx}
            u={u}
            deals={sectionDeals[1]}
            padX={padX}
            onDealPress={onDealPress}
            onToggleFavorite={onToggleFavorite}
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
          <DealsProductRow
            sx={sx}
            u={u}
            deals={sectionDeals[2]}
            padX={padX}
            onDealPress={onDealPress}
            onToggleFavorite={onToggleFavorite}
          />
        </View>
      ) : null}
    </>
  );
}

export default function DealsMainScreen() {
  const navigation = useNavigation<DealsNavProp>();
  const { sx, u, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const layout = DEALS_MAIN_LAYOUT;

  const [activeTab, setActiveTab] = useState<DealsTabId>('forYou');
  const [storedSearchQuery, setStoredSearchQuery] = useState('');
  const [forYouSearchQuery, setForYouSearchQuery] = useState('');
  const [forYouDeals, setForYouDeals] = useState(() => [...DEALS_FOR_YOU]);
  const [storedDeals, setStoredDeals] = useState(() => [
    ...STORE_DEALS_SECTION_1,
    ...STORE_DEALS_SECTION_2,
    ...STORE_DEALS_SECTION_3,
  ]);

  const padX = layout.contentPadX;
  const contentWidth = layout.contentWidth;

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
        scrollContent: {
          flexGrow: 1,
          paddingBottom: insets.bottom + u(100),
        },
        headerBlock: {
          paddingHorizontal: u(padX),
          paddingTop: insets.top + u(16),
        },
        topRow: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: u(20),
        },
        headerActions: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: u(10),
        },
        backButton: {
          backgroundColor: '#ffffff',
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 1,
          borderColor: '#ffe6d5',
        },
        cartButton: {
          backgroundColor: 'rgba(255,255,255,0.8)',
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 1,
          borderColor: '#ffffff',
        },
        title: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(layout.titleSize),
          lineHeight: u(35),
          color: layout.titleColor,
          textTransform: 'capitalize',
        },
        subtitle: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(layout.subtitleSize),
          lineHeight: u(24),
          color: layout.subtitleColor,
          opacity: layout.subtitleOpacity,
          marginTop: u(4),
          marginBottom: u(16),
        },
      }),
    [insets.bottom, insets.top, layout, padX, u],
  );

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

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

  const handleScanner = useCallback(() => {
    navigation.getParent()?.navigate('ScanTab');
  }, [navigation]);

  const openSmartBasket = useCallback(() => {
    navigation.navigate('SmartDeals');
  }, [navigation]);

  const toggleForYouFavorite = useCallback((id: string) => {
    setForYouDeals((prev) =>
      prev.map((deal) =>
        deal.id === id ? { ...deal, favorited: !deal.favorited } : deal,
      ),
    );
  }, []);

  const BasketIcon = DEALS_ICONS.basket;
  const showBack = navigation.canGoBack();
  const hasDeals = activeTab === 'stored' ? storedDeals.length > 0 : forYouDeals.length > 0;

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

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.headerBlock}>
          <View style={styles.topRow}>
            {showBack ? (
              <Pressable
                onPress={handleBack}
                accessibilityRole="button"
                accessibilityLabel="Go back"
                style={[
                  styles.backButton,
                  { width: u(35), height: u(35), borderRadius: u(10) },
                ]}
              >
                <BackArrowIcon width={u(8)} height={u(13)} />
              </Pressable>
            ) : (
              <View style={{ width: u(35) }} />
            )}

            <View style={styles.headerActions}>
              <HomeCoinBadge sx={sx} amount={layout.coinAmount} />
              <Pressable
                onPress={openSmartBasket}
                accessibilityRole="button"
                accessibilityLabel="Smart Basket"
                style={[
                  styles.cartButton,
                  {
                    width: u(35),
                    height: u(35),
                    borderRadius: u(20),
                  },
                ]}
              >
                <BasketIcon width={u(18)} height={u(18)} />
              </Pressable>
            </View>
          </View>

          <Text style={styles.title}>{DEALS_MAIN_COPY.title}</Text>
          <Text style={styles.subtitle}>{DEALS_MAIN_COPY.subtitle}</Text>

          <DealsTabSwitcher
            u={u}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            width={contentWidth}
          />

          {hasDeals ? (
            <FyngoSearchBar
              u={u}
              value={activeTab === 'stored' ? storedSearchQuery : forYouSearchQuery}
              onChangeText={activeTab === 'stored' ? setStoredSearchQuery : setForYouSearchQuery}
              hideScanner={true}
              width={contentWidth}
              marginBottom={layout.sectionMarginBottom}
              placeholder={DEALS_MAIN_COPY.searchPlaceholder}
            />
          ) : null}
        </View>

        {activeTab === 'stored' ? (
          <DealsStoredTabContent
            sx={sx}
            u={u}
            padX={padX}
            searchQuery={storedSearchQuery}
            deals={storedDeals}
            setDeals={setStoredDeals}
          />
        ) : (
          <DealsForYouTabContent
            sx={sx}
            u={u}
            padX={padX}
            searchQuery={forYouSearchQuery}
            forYouDeals={forYouDeals}
            onToggleFavorite={toggleForYouFavorite}
            onDealPress={openDealDetail}
            openTopDealsList={openTopDealsList}
          />
        )}
      </ScrollView>
    </View>
  );
}
