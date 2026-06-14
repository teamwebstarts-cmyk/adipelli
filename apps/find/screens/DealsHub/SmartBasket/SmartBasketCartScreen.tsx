/**
 * Smart Basket — Screen 2 (Find app): "Best Price, Every Product".
 *
 * Source of truth for visuals: Fyngo `SmartBasketBestPrice` in
 * `apps/fingo-ui/screens/Deals/SmartBasketBestPrice/index.tsx` (Figma 850:3037).
 *
 * Backend integration:
 *  - Uses `useSmartBasket` to fetch `comparisonItems` from the
 *    `/deals-hub/smart-basket/search` endpoint in real time.
 *  - Displays a full cross-store price comparison for every product the
 *    user has added to cart (tracked via the hook's `cartLineKeys`).
 *  - The list of products is sourced from the live `comparisonItems`
 *    which the user previously selected on Screen 1 (and which we also
 *    persist on the backend via `dealsHubService.createSavedSmartBasket`).
 *  - The favorite (heart) icon and the remove-from-cart icon are wired
 *    to the live services via the hook.
 *  - When the screen mounts with `route.params.items`, the keys are
 *    re-hydrated into the hook's `cartLineKeys` cache (handled inside
 *    `useSmartBasket.toggleCartLine` for add; the cart screen
 *    intentionally does not re-add on mount to avoid double-add).
 *
 * UI states (matched to `ForYouTab.tsx` / `StoreDealsTab.tsx`):
 *  - `loading && cartProducts.length === 0` → `SmartBasketCartSkeleton`
 *  - `!loading && cartProducts.length === 0` → `FyngoEmptyState`
 *  - else → list of cross-store price-compare cards
 *
 * Dev/QA:
 *  - Tap the orange "Use mock data" pill in the header to flip the
 *    toggle on/off from the UI (writes
 *    `globalThis.__FYNGO_SMART_BASKET_MOCK__`).
 *  - When the toggle is ON, the live backend is bypassed and
 *    `SMART_BASKET_MOCK_COMPARISON_ITEMS` is used instead. The cart is
 *    also pre-seeded with the first two mock products so the screen is
 *    testable without going through Screen 1.
 *
 * The cart screen still accepts the legacy `route.params.items` for
 * backwards compatibility with the existing navigation, but treats it
 * as a *seed*: the live data is the source of truth.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
import { SmartBasketCartSkeleton } from '../../../components/skeleton/DealsHubSkeleton';
import { SMART_BASKET_EMPTY_COPY } from '../../../components/common/emptyStateAssets';

import {
  SMART_BASKET_CATEGORIES,
  SMART_BASKET_COPY,
  SMART_BASKET_IMAGES,
  SMART_BASKET_LAYOUT,
  SMART_BASKET_MOCK_COMPARISON_ITEMS,
  SMART_BASKET_SUB_CATEGORIES,
  comparisonItemsToProducts,
  setSmartBasketMock,
  shouldUseSmartBasketMock,
  type CartLine,
  type ComparisonItem,
  type SmartBasketCategory,
  type SmartBasketProduct,
  type SmartBasketSubCategory,
} from './smartBasketAssets';
import {
  SmartBasketCategoryRow,
  SmartBasketCompareModal,
  SmartBasketHeaderActions,
  SmartBasketProductCard,
  SmartBasketSearchField,
  SmartBasketSubCategoryRow,
} from './smartBasketFigmaUi';
import { useSmartBasket } from './useSmartBasket';

type CartRouteParams = {
  items: Array<Omit<CartLine, 'quantity'>>;
  mockData?: boolean;
};

type Props = {
  lat?: number;
  lng?: number;
  onOpenStore?: (storeId: string) => void;
  /** QA / dev hook: when `true`, the screen uses mock data instead of the API. */
  mockData?: boolean;
};

const FALLBACK_IMAGE = SMART_BASKET_IMAGES.productCake;

export default function SmartBasketCartScreen({ lat, lng, onOpenStore: _onOpenStore, mockData }: Props) {
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<Record<string, CartRouteParams>, string>>();
  const insets = useSafeAreaInsets();
  const { sx, u, screenWidth } = useFigmaScale(SMART_BASKET_LAYOUT.frameWidth);
  const layout = SMART_BASKET_LAYOUT;

  const seededKeys = useMemo<string[]>(() => {
    const raw = (route.params as CartRouteParams | undefined)?.items ?? [];
    return raw.map((line) => line.comparisonKey).filter(Boolean);
  }, [route.params]);

  /* Bumped every time the user toggles the mock pill, so the screen
   * re-reads `shouldUseSmartBasketMock()` and switches sources. */
  const [mockTick, setMockTick] = useState<number>(0);

  /* Mock toggle: route param wins, then the prop, then the global flag. */
  const useMock = useMemo<boolean>(() => {
    const fromRoute = (route.params as CartRouteParams | undefined)?.mockData;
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
    selectSuggestionAndCompare,
    suggestions,
    typeaheadLoading,
    clearSearch,
    toggleFavorite,
    toggleCartLine,
  } = useSmartBasket({
    visible: true,
    lat,
    lng,
    addedItems: [],
  });

  const [subCategory, setSubCategory] = useState<SmartBasketSubCategory>('Candles');
  const [category, setCategory] = useState<SmartBasketCategory>('Bakery');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [compareVisible, setCompareVisible] = useState(false);

  /* In mock mode, short-circuit the live list with the mock data and
   * pre-populate the cart with the first two mock products so the user
   * can immediately see the price comparison. */
  const comparisonItems: ComparisonItem[] = useMemo(
    () => (useMock ? SMART_BASKET_MOCK_COMPARISON_ITEMS : liveComparisonItems),
    [liveComparisonItems, useMock],
  );

  /* Show only the products the user has put in their cart. When the
   * hook is still hydrating (no cartLineKeys yet) we use the seeded
   * keys from the navigation params so the user sees the items they
   * just added immediately. In mock mode, seed with the first 2 mock
   * products so the screen is testable without going through Screen 1. */
  const cartKeys = useMemo(() => {
    if (cartLineKeys.length > 0) return cartLineKeys;
    if (useMock && seededKeys.length === 0) {
      return SMART_BASKET_MOCK_COMPARISON_ITEMS.slice(0, 2).map((i) => i.comparisonKey);
    }
    return seededKeys;
  }, [cartLineKeys, seededKeys, useMock]);

  const cartComparisonItems = useMemo<ComparisonItem[]>(
    () => comparisonItems.filter((item) => cartKeys.includes(item.comparisonKey)),
    [comparisonItems, cartKeys],
  );

  /* Convert to fyngo `SmartBasketProduct` shape for the existing card. */
  const cartProducts: SmartBasketProduct[] = useMemo(() => {
    const mapped = comparisonItemsToProducts(cartComparisonItems, { fallbackImage: FALLBACK_IMAGE });
    /* Mark favorite state from the live cache. */
    return mapped.map((item) => ({
      ...item,
      favorited: favoritedProductIds.includes(item.id),
      inCart: cartKeys.includes(item.id),
    }));
  }, [cartComparisonItems, favoritedProductIds, cartKeys]);

  const visibleProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cartProducts.filter((item) => {
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.storeName.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      const matchesCategory = category === 'All' || item.category === category;
      return matchesQuery && matchesCategory;
    });
  }, [category, cartProducts, searchQuery]);

  /* If after a successful search a new product was added, expand it so the
   * user immediately sees the price comparison. */
  useEffect(() => {
    if (cartComparisonItems.length === 1) {
      setExpandedId(cartComparisonItems[0].comparisonKey);
    }
  }, [cartComparisonItems.length, cartComparisonItems]);

  /* Show the skeleton only on the very first load (no items at all yet). */
  const showSkeleton = loading && cartProducts.length === 0;
  const isEmpty = !showSkeleton && visibleProducts.length === 0;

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
        content: { paddingBottom: insets.bottom + u(160), paddingTop: u(4) },
        scrollContent: {
          paddingBottom: insets.bottom + u(24),
        },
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
          marginTop: u(layout.bestPriceSubtitleSearchGap),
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
        filtersBlock: {
          marginTop: u(layout.subCategoryMarginTop),
        },
        categoryBlock: {
          marginTop: u(layout.categoryMarginTop),
        },
        listBlock: {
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
        cta: {
          marginTop: u(16),
          backgroundColor: '#fe5200',
          borderRadius: u(14),
          height: u(52),
          alignItems: 'center',
          justifyContent: 'center',
        },
        ctaText: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(16),
          color: '#ffffff',
        },
        /* Tappable mock-data toggle pill. */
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
    if (navigation.canGoBack()) navigation.goBack();
  }, [navigation]);

  const openCompareModal = useCallback(() => {
    setCompareVisible(true);
  }, []);

  const closeCompareModal = useCallback(() => {
    setCompareVisible(false);
  }, []);

  const toggleExpand = useCallback((id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  }, []);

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

  const handleCheckout = useCallback(() => {
    /* Navigate to the user's actual cart screen if there is one; otherwise
     * we stay on the smart basket cart (cartService already mutated). */
    try {
      navigation.navigate('cart', { fromSmartBasket: true });
    } catch {
      try {
        navigation.navigate('Cart');
      } catch {
        /* no-op */
      }
    }
  }, [navigation]);

  /* ---------- Render the skeleton (first load only) ---------- */
  if (showSkeleton) {
    return <SmartBasketCartSkeleton />;
  }

  /* ---------- Render the empty state (For-You-tab style) ---------- */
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

              <SmartBasketHeaderActions
                u={u}
                sx={sx}
                onHelpPress={openCompareModal}
              />
            </View>

            <Text style={styles.title}>{SMART_BASKET_COPY.title}</Text>
            <Text style={styles.subtitle}>
              {SMART_BASKET_COPY.subtitleBestPrice}
            </Text>
          </View>

          <View style={styles.emptyWrap}>
            <FyngoEmptyState
              u={u}
              title={SMART_BASKET_COPY.cartEmptyTitle}
              description={SMART_BASKET_EMPTY_COPY.description}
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

            <SmartBasketHeaderActions
              u={u}
              sx={sx}
              onHelpPress={openCompareModal}
            />
          </View>

          <Text style={styles.title}>{SMART_BASKET_COPY.title}</Text>
          <Text style={styles.subtitle}>
            {SMART_BASKET_COPY.subtitleBestPrice}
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

          <View style={styles.filtersBlock}>
            <SmartBasketSubCategoryRow
              u={u}
              sx={sx}
              items={SMART_BASKET_SUB_CATEGORIES}
              active={subCategory}
              onChange={setSubCategory}
            />
          </View>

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
          {visibleProducts.map((item) => (
            <SmartBasketProductCard
              key={item.id}
              u={u}
              sx={sx}
              item={item}
              expanded={expandedId === item.id}
              onToggleExpand={() => toggleExpand(item.id)}
              onToggleFavorite={() => onHeartPress(item.id)}
              onPress={() => openProductDetail(item.id)}
            />
          ))}
        </View>

        {visibleProducts.length > 0 ? (
          <View style={styles.listBlock}>
            <Pressable
              onPress={handleCheckout}
              accessibilityRole="button"
              accessibilityLabel={SMART_BASKET_COPY.cartCtaLabel}
              style={styles.cta}
            >
              <Text style={styles.ctaText}>{SMART_BASKET_COPY.cartCtaLabel}</Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>

      <SmartBasketCompareModal
        u={u}
        sx={sx}
        screenWidth={screenWidth}
        bottomInset={insets.bottom}
        visible={compareVisible}
        onClose={closeCompareModal}
      />
    </View>
  );
}
