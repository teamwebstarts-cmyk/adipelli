/**
 * Smart Basket — Screen 1 (Find app): "Handpicked Exclusive Deals".
 *
 * Source of truth for visuals: Fyngo `SmartDeals` in
 * `apps/fingo-ui/screens/Deals/SmartDeals/index.tsx` (Figma 534:2363).
 *
 * Backend integration:
 *  - Uses `useSmartBasket` to fetch `comparisonItems` from the
 *    `/deals-hub/smart-basket/search` endpoint in real time.
 *  - Renders 2-4 randomly-picked items that have a usable price (per the
 *    user requirement: only show products that have an available price,
 *    and prefer the lowest-priced one).
 *  - The heart icon and the add-to-cart icon are wired to the live
 *    `favoriteService` and `cartService` via the hook (optimistic update
 *    with rollback on failure).
 *  - The search field shows live typeahead suggestions from
 *    `searchService.suggest` and runs the backend compare-search when a
 *    suggestion is tapped.
 *
 * UI states (matched to `ForYouTab.tsx` / `StoreDealsTab.tsx`):
 *  - `loading && !products`              → `SmartBasketHandPickedSkeleton`
 *  - `!loading && products.length === 0` → `FyngoEmptyState` (mascot + text)
 *  - else                                → list of product cards
 *
 * Dev/QA:
 *  - Tap the orange "Use mock data" pill in the header to flip the
 *    toggle on/off from the UI (writes `globalThis.__FYNGO_SMART_BASKET_MOCK__`).
 *  - Or pass `mockData={true}` via navigation params / set
 *    `process.env.FYNGO_SMART_BASKET_MOCK=1` before bundling.
 *  - When the toggle is ON, the live backend is bypassed and
 *    `SMART_BASKET_MOCK_COMPARISON_ITEMS` is used instead.
 *
 * The figma card components are preserved: the live `ComparisonItem` data
 * is converted to the `SmartBasketProduct` shape via the
 * `comparisonItemToProduct` adapter in `smartBasketAssets.ts`.
 */
import React, { useCallback, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import TopToMiddleBg from '../../../assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';
import BackArrowIcon from '../../../assets/icons/auth/sign-in/icon-back-arrow.svg';
import { useFigmaScale } from '../../../hooks/useFigmaScale';
import { FIGMA_COLORS } from '../../../theme/figmaTheme';
import { FIGMA_FONT } from '../../../theme/fonts';
import { FyngoEmptyState } from '../../../components/common/FyngoEmptyState';
import { SmartBasketHandPickedSkeleton } from '../../../components/skeleton/DealsHubSkeleton';
import {
  SMART_BASKET_EMPTY_COPY,
  SMART_BASKET_NO_STORES_COPY,
} from '../../../components/common/emptyStateAssets';
import type { IDealCard } from '@adipeli/shared-types/src/dealsHub';

import {
  SMART_BASKET_CATEGORIES,
  SMART_BASKET_COPY,
  SMART_BASKET_LAYOUT,
  SMART_BASKET_MOCK_COMPARISON_ITEMS,
  comparisonItemsToProducts,
  setSmartBasketMock,
  shouldUseSmartBasketMock,
  type CartLine,
  type ComparisonItem,
  type SmartBasketCategory,
  type SmartBasketProduct,
} from './smartBasketAssets';
import {
  SmartBasketCartHeaderActions,
  SmartBasketCategoryRow,
  SmartBasketExclusiveProductCard,
  SmartBasketSearchField,
} from './smartBasketFigmaUi';
import { useSmartBasket } from './useSmartBasket';

type Props = {
  lat?: number;
  lng?: number;
  addedItems?: IDealCard[];
  onOpenStore?: (storeId: string) => void;
  /** QA / dev hook: when `true`, the screen uses mock data instead of the API. */
  mockData?: boolean;
};

type ScreenRouteParams = {
  mockData?: boolean;
};

const DEFAULT_RANDOM_PICKS = 4;
const MAX_VISIBLE_PICKS = 8;

export default function SmartBasketScreen({
  lat,
  lng,
  addedItems = [],
  onOpenStore: _onOpenStore = () => undefined,
  mockData,
}: Props) {
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<Record<string, ScreenRouteParams>, string>>();
  const insets = useSafeAreaInsets();
  const { sx, u, screenWidth } = useFigmaScale(SMART_BASKET_LAYOUT.frameWidth);
  const layout = SMART_BASKET_LAYOUT;

  /* Bumped every time the user toggles the mock pill, so the screen
   * re-reads `shouldUseSmartBasketMock()` and switches sources. */
  const [mockTick, setMockTick] = useState<number>(0);

  /* Mock toggle: route param wins, then the prop, then the global flag. */
  const useMock = useMemo<boolean>(() => {
    const fromRoute = (route.params as ScreenRouteParams | undefined)?.mockData;
    if (typeof fromRoute === 'boolean') {
      setSmartBasketMock(fromRoute);
      return fromRoute;
    }
    if (typeof mockData === 'boolean') {
      setSmartBasketMock(mockData);
      return mockData;
    }
    return shouldUseSmartBasketMock();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mockData, route.params, mockTick]);

  const toggleMockFromUi = useCallback(() => {
    const next = !shouldUseSmartBasketMock();
    setSmartBasketMock(next);
    setMockTick((t) => t + 1);
  }, []);

  const {
    loading,
    comparisonItems: liveComparisonItems,
    cartLineKeys,
    favoritedProductIds,
    searchQuery,
    setSearchQuery,
    suggestions,
    typeaheadLoading,
    clearSearch,
    selectSuggestionAndCompare,
    compareLoading,
    compareOutcome,
    compareSearchTerm,
    toggleFavorite,
    toggleCartLine,
    refresh,
  } = useSmartBasket({
    visible: true,
    lat,
    lng,
    addedItems: addedItems as IDealCard[],
  });

  const [category, setCategory] = useState<SmartBasketCategory>('All');

  /* In mock mode, short-circuit the live list with the mock data so the
   * UI can be exercised end-to-end without a backend. */
  const comparisonItems: ComparisonItem[] = useMemo(
    () => (useMock ? SMART_BASKET_MOCK_COMPARISON_ITEMS : liveComparisonItems),
    [liveComparisonItems, useMock],
  );

  /* Build the figma-shape product list from the live (or mock) comparison items. */
  const liveProducts: SmartBasketProduct[] = useMemo(
    () => comparisonItemsToProducts(comparisonItems, { max: MAX_VISIBLE_PICKS }),
    [comparisonItems],
  );

  /* If the comparison list is larger than what we show, pick a random
   * subset so the user always sees a fresh mix. */
  const products: SmartBasketProduct[] = useMemo(() => {
    if (liveProducts.length <= DEFAULT_RANDOM_PICKS) return liveProducts;
    const shuffled = [...liveProducts].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, DEFAULT_RANDOM_PICKS);
    // re-roll only when the upstream list changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liveProducts]);

  /* Mark favorite / inCart based on the live cache from the hook. */
  const visibleProducts = useMemo(() => {
    return products.map((item) => ({
      ...item,
      favorited: favoritedProductIds.includes(item.id),
      inCart: cartLineKeys.includes(item.id),
    }));
  }, [products, favoritedProductIds, cartLineKeys]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visibleProducts.filter((item) => {
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.storeName.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      const matchesCategory = category === 'All' || item.category === category;
      return matchesQuery && matchesCategory;
    });
  }, [category, searchQuery, visibleProducts]);

  const cartCount = cartLineKeys.length;

  /* Show the skeleton only on the very first load. Once we have any data
   * (even an empty list), we keep the screen rendered to avoid flicker. */
  const showSkeleton = loading && liveProducts.length === 0;
  const isEmpty = !showSkeleton && filteredProducts.length === 0;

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
          paddingBottom: insets.bottom + u(24),
        },
        content: { paddingBottom: insets.bottom + u(160), paddingTop: u(4) },
        headerBlock: {
          paddingHorizontal: u(layout.contentPadX),
          paddingTop: insets.top + u(16),
        },
        topRow: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: u(20),
        },
        backButton: {
          backgroundColor: '#ffffff',
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 1,
          borderColor: layout.backButtonBorder,
        },
        title: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(layout.titleSize),
          lineHeight: u(layout.titleLineHeight),
          color: layout.titleColor,
          textTransform: 'capitalize',
        },
        subtitle: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(layout.subtitleSize),
          lineHeight: u(layout.subtitleLineHeight),
          color: layout.subtitleColor,
          opacity: layout.subtitleOpacity,
          marginTop: u(4),
        },
        searchBlock: {
          marginTop: u(16),
        },
        categoryBlock: {
          marginTop: u(layout.exclusiveCategoryMarginTop),
        },
        listBlock: {
          flex: 1,
          paddingHorizontal: u(layout.contentPadX),
          marginTop: u(layout.listMarginTop),
        },
        /* For-You-style empty wrap: vertical padding, centred, min-height. */
        emptyWrap: {
          paddingHorizontal: u(layout.contentPadX),
          paddingVertical: u(60),
          minHeight: u(350),
          alignItems: 'center',
          justifyContent: 'center',
        },
        suggestions: {
          marginTop: u(8),
          backgroundColor: '#ffffff',
          borderRadius: u(12),
          borderWidth: 1,
          borderColor: layout.searchBorder,
          overflow: 'hidden',
        },
        suggestionRow: {
          paddingVertical: u(12),
          paddingHorizontal: u(14),
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: '#eeeeee',
        },
        suggestionText: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(14),
          color: '#101010',
          textTransform: 'capitalize',
        },
        suggestionMeta: {
          marginTop: u(2),
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(11),
          color: '#808080',
        },
        compareBanner: {
          marginTop: u(12),
          padding: u(14),
          borderRadius: u(12),
          borderWidth: 1,
          borderColor: layout.searchBorder,
          backgroundColor: '#fff7ef',
        },
        compareBannerTitle: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(15),
          color: '#101010',
          textTransform: 'capitalize',
        },
        compareBannerBody: {
          marginTop: u(4),
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(13),
          color: '#4f4f4f',
        },
        compareBannerPrice: {
          marginTop: u(6),
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(16),
          color: '#fe5200',
        },
        clearSearch: {
          alignSelf: 'flex-end',
          marginTop: u(6),
          paddingVertical: u(4),
          paddingHorizontal: u(8),
        },
        clearSearchText: {
          fontFamily: FIGMA_FONT.medium,
          fontSize: u(12),
          color: '#fe5200',
        },
        /* Tappable mock-data toggle pill (inline so it lives next to the
         * FyngoEmptyState exactly like the For You tab keeps things simple). */
        mockPill: {
          alignSelf: 'center',
          marginTop: u(20),
          paddingVertical: u(8),
          paddingHorizontal: u(14),
          borderRadius: u(999),
          borderWidth: 1,
        },
        mockPillOn: {
          backgroundColor: '#fe5200',
          borderColor: '#fe5200',
        },
        mockPillOff: {
          backgroundColor: '#fff3e6',
          borderColor: '#ffd4b3',
        },
        mockPillText: {
          fontFamily: FIGMA_FONT.medium,
          fontSize: u(11),
          textTransform: 'uppercase',
          letterSpacing: 0.5,
        },
        mockPillTextOn: { color: '#ffffff' },
        mockPillTextOff: { color: '#b85200' },
      }),
    [insets.bottom, insets.top, layout, u],
  );

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('home');
    }
  }, [navigation]);

  const openCart = useCallback(() => {
    /* Build the cart line items from the in-cart keys. We use the live
     * comparison items so the cart screen gets the real store/price data. */
    const inCartItems = comparisonItems.filter((item) =>
      cartLineKeys.includes(item.comparisonKey),
    );
    const items: Array<Omit<CartLine, 'quantity'>> = inCartItems.map((item) => {
      const best = item.bestOffer;
      const price = Number(best?.effectivePrice) || 0;
      return {
        comparisonKey: item.comparisonKey,
        productId: item.productId,
        productName: item.productName,
        productImage: item.productImage,
        category: item.category,
        storeId: best?.storeId ?? '',
        storeName: best?.storeName ?? 'Nearby store',
        price,
      };
    });
    navigation.navigate('smart-basket-cart', { items });
  }, [cartLineKeys, comparisonItems, navigation]);

  const openProductDetail = useCallback(
    (dealId: string) => {
      const parent = navigation.getParent?.();
      if (parent) {
        try {
          parent.navigate('HomeTab', {
            screen: 'TopDealsDetail',
            params: { dealId },
          });
          return;
        } catch {
          /* fall through */
        }
      }
      try {
        navigation.navigate('TopDealsDetail', { dealId });
      } catch {
        /* no-op */
      }
    },
    [navigation],
  );

  const openScanner = useCallback(() => {
    const parent = navigation.getParent?.();
    try {
      parent?.navigate?.('ScanTab');
    } catch {
      try {
        navigation.navigate('scan');
      } catch {
        /* no-op */
      }
    }
  }, [navigation]);

  const onHeartPress = useCallback(
    (id: string) => {
      const liveItem = comparisonItems.find((p) => p.comparisonKey === id);
      const productId = liveItem?.productId ?? id;
      void toggleFavorite(String(productId));
    },
    [comparisonItems, toggleFavorite],
  );

  const onCartPress = useCallback(
    (id: string) => {
      void toggleCartLine(id);
    },
    [toggleCartLine],
  );

  const onRefresh = useCallback(() => {
    void refresh();
  }, [refresh]);

  /* Render the compare-search outcome banner (the screen 2 equivalent
   * is rendered separately, but we surface a small message here so the
   * user gets feedback when a search yields no/few results). */
  const compareBanner = useMemo(() => {
    if (!compareSearchTerm && !compareOutcome) return null;
    if (compareLoading) {
      return {
        title: `Comparing "${compareSearchTerm || searchQuery}"…`,
        body: 'Fetching real-time price comparison across nearby stores.',
        price: null as string | null,
      };
    }
    if (!compareOutcome) return null;
    if (compareOutcome.kind === 'none') {
      return {
        title: compareOutcome.productName,
        body: 'Price is not available for this product in any nearby store.',
        price: null,
      };
    }
    if (compareOutcome.kind === 'single') {
      return {
        title: compareOutcome.productName,
        body: `Only available at ${compareOutcome.storeName}.`,
        price: compareOutcome.price != null ? `$${compareOutcome.price.toFixed(2)}` : null,
      };
    }
    return {
      title: compareSearchTerm || 'Multiple stores',
      body: 'Price comparison updated below — cheapest option highlighted.',
      price: null,
    };
  }, [compareLoading, compareOutcome, compareSearchTerm, searchQuery]);

  /* Pick the right empty copy depending on whether the user searched or
   * there are simply no products with available prices. */
  const emptyTitle = searchQuery
    ? SMART_BASKET_EMPTY_COPY.title
    : SMART_BASKET_NO_STORES_COPY.title;
  const emptyDescription = searchQuery
    ? SMART_BASKET_EMPTY_COPY.description
    : SMART_BASKET_NO_STORES_COPY.description;

  /* ---------- Render the skeleton (first load only) ---------- */
  if (showSkeleton) {
    return <SmartBasketHandPickedSkeleton />;
  }

  /* ---------- Render the empty state (For-You-tab style) ----------
   * Short-circuit return: just the back button, title, mock-toggle pill,
   * and the centred `FyngoEmptyState` (mascot + text). Matches the
   * screenshot — no extra chrome above the illustration. */
  if (isEmpty) {
    return (
      <View style={styles.root}>
        <StatusBar
          barStyle="dark-content"
          backgroundColor="transparent"
          translucent
        />
        <ScrollView
          style={styles.root}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.headerBlock}>
            <View style={styles.topRow}>
              <Pressable
                onPress={handleBack}
                accessibilityRole="button"
                accessibilityLabel="Go back"
                style={[
                  styles.backButton,
                  {
                    width: u(layout.backButtonSize),
                    height: u(layout.backButtonSize),
                    borderRadius: u(layout.backButtonRadius),
                  },
                ]}
              >
                <BackArrowIcon width={u(8)} height={u(13)} />
              </Pressable>

              <SmartBasketCartHeaderActions
                u={u}
                sx={sx}
                cartCount={cartCount}
                onCartPress={openCart}
              />
            </View>

            <Text style={styles.title}>{SMART_BASKET_COPY.title}</Text>
            <Text style={styles.subtitle}>
              {SMART_BASKET_COPY.subtitleExclusive}
            </Text>
          </View>

          <View style={styles.emptyWrap}>
            <FyngoEmptyState
              u={u}
              title={emptyTitle}
              description={emptyDescription}
            />
            {/* Dev / QA pill — tap to flip mock data on/off from the UI. */}
            <Pressable
              onPress={toggleMockFromUi}
              accessibilityRole="switch"
              accessibilityLabel={
                useMock
                  ? 'Mock data is on, tap to turn off'
                  : 'Mock data is off, tap to turn on'
              }
              style={[
                styles.mockPill,
                useMock ? styles.mockPillOn : styles.mockPillOff,
              ]}
            >
              <Text
                style={[
                  styles.mockPillText,
                  useMock ? styles.mockPillTextOn : styles.mockPillTextOff,
                ]}
              >
                {useMock ? 'Mock data — ON (tap to use live)' : 'Use mock data'}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="transparent"
        translucent
      />

      <View
        style={[StyleSheet.absoluteFillObject, { backgroundColor: '#ffffff' }]}
      >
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
        onScrollBeginDrag={onRefresh}
      >
        <View style={styles.headerBlock}>
          <View style={styles.topRow}>
            <Pressable
              onPress={handleBack}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              style={[
                styles.backButton,
                {
                  width: u(layout.backButtonSize),
                  height: u(layout.backButtonSize),
                  borderRadius: u(layout.backButtonRadius),
                },
              ]}
            >
              <BackArrowIcon width={u(8)} height={u(13)} />
            </Pressable>

            <SmartBasketCartHeaderActions
              u={u}
              sx={sx}
              cartCount={cartCount}
              onCartPress={openCart}
            />
          </View>

          <Text style={styles.title}>{SMART_BASKET_COPY.title}</Text>
          <Text style={styles.subtitle}>
            {SMART_BASKET_COPY.subtitleExclusive}
          </Text>

          {/* Dev / QA pill — tap to flip mock data on/off from the UI. */}
          <Pressable
            onPress={toggleMockFromUi}
            accessibilityRole="switch"
            accessibilityLabel={
              useMock
                ? 'Mock data is on, tap to turn off'
                : 'Mock data is off, tap to turn on'
            }
            style={[
              styles.mockPill,
              { alignSelf: 'flex-start' },
              useMock ? styles.mockPillOn : styles.mockPillOff,
            ]}
          >
            <Text
              style={[
                styles.mockPillText,
                useMock ? styles.mockPillTextOn : styles.mockPillTextOff,
              ]}
            >
              {useMock ? 'Mock data — ON (tap to use live)' : 'Use mock data'}
            </Text>
          </Pressable>

          <View style={styles.searchBlock}>
            <SmartBasketSearchField
              u={u}
              sx={sx}
              width={layout.contentWidth}
              value={searchQuery}
              onChangeText={setSearchQuery}
              onScannerPress={openScanner}
            />
            {typeaheadLoading || suggestions.length > 0 ? (
              <View style={styles.suggestions}>
                {typeaheadLoading ? (
                  <View style={styles.suggestionRow}>
                    <Text style={styles.suggestionText}>Searching…</Text>
                  </View>
                ) : (
                  suggestions.map((s) => (
                    <Pressable
                      key={s.comparisonKey}
                      style={styles.suggestionRow}
                      onPress={() => {
                        void selectSuggestionAndCompare({
                          comparisonKey: s.comparisonKey,
                          productId: s.productId,
                          productName: s.productName,
                          category: s.category,
                          image: s.image,
                        });
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`Compare ${s.productName}`}
                    >
                      <Text style={styles.suggestionText} numberOfLines={1}>
                        {s.productName}
                      </Text>
                      {s.category ? (
                        <Text style={styles.suggestionMeta} numberOfLines={1}>
                          {s.category}
                        </Text>
                      ) : null}
                    </Pressable>
                  ))
                )}
                {searchQuery ? (
                  <Pressable
                    style={styles.clearSearch}
                    onPress={clearSearch}
                    accessibilityRole="button"
                    accessibilityLabel="Clear search"
                  >
                    <Text style={styles.clearSearchText}>Clear</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}
          </View>

          {compareBanner ? (
            <View style={styles.compareBanner}>
              <Text style={styles.compareBannerTitle}>{compareBanner.title}</Text>
              <Text style={styles.compareBannerBody}>{compareBanner.body}</Text>
              {compareBanner.price ? (
                <Text style={styles.compareBannerPrice}>{compareBanner.price}</Text>
              ) : null}
            </View>
          ) : null}

          <View style={styles.categoryBlock}>
            <SmartBasketCategoryRow
              u={u}
              sx={sx}
              items={SMART_BASKET_CATEGORIES}
              active={category}
              onChange={setCategory}
            />
          </View>
        </View>

        <View style={styles.listBlock}>
          {filteredProducts.map((item) => (
            <SmartBasketExclusiveProductCard
              key={item.id}
              u={u}
              sx={sx}
              item={item}
              onToggleFavorite={() => onHeartPress(item.id)}
              onToggleCart={() => onCartPress(item.id)}
              onPress={() => openProductDetail(item.id)}
            />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
