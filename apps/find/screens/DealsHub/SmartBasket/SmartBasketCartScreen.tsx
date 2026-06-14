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
 * UI states (empty / loading states are rendered *inside* the main screen
 * layout — never as separate screens — so the user keeps the header,
 * search bar, sub-category row, and category row visible the whole time):
 *  - `loading && cartProducts.length === 0` → `SmartBasketCartSkeleton`
 *  - `!loading && cartProducts.length === 0` → `FyngoEmptyState`
 *                                          rendered in the middle of the
 *                                          list area.
 *  - else → list of cross-store price-compare cards.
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
  SMART_BASKET_SUB_CATEGORIES,
  comparisonItemsToProducts,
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
};

type Props = {
  lat?: number;
  lng?: number;
  onOpenStore?: (storeId: string) => void;
};

const FALLBACK_IMAGE = SMART_BASKET_IMAGES.productCake;

export default function SmartBasketCartScreen({ lat, lng, onOpenStore: _onOpenStore }: Props) {
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<Record<string, CartRouteParams>, string>>();
  const insets = useSafeAreaInsets();
  const { sx, u, screenWidth } = useFigmaScale(SMART_BASKET_LAYOUT.frameWidth);
  const layout = SMART_BASKET_LAYOUT;

  const seededKeys = useMemo<string[]>(() => {
    const raw = (route.params as CartRouteParams | undefined)?.items ?? [];
    return raw.map((line) => line.comparisonKey).filter(Boolean);
  }, [route.params]);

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

  const comparisonItems: ComparisonItem[] = liveComparisonItems;

  /* Show only the products the user has put in their cart. When the
   * hook is still hydrating (no cartLineKeys yet) we use the seeded
   * keys from the navigation params so the user sees the items they
   * just added immediately. */
  const cartKeys = useMemo(() => {
    if (cartLineKeys.length > 0) return cartLineKeys;
    return seededKeys;
  }, [cartLineKeys, seededKeys]);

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
        scrollContent: {
          flexGrow: 1,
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
          flex: 1,
          paddingHorizontal: u(layout.contentPadX),
          marginTop: u(layout.listMarginTop),
        },
        /* Empty state lives *inside* the main scroll, not as a separate
         * screen — so the user keeps the header, search bar, sub-category
         * row, and category row visible while the empty state shows in
         * the list area. */
        emptyBlock: {
          flex: 1,
          minHeight: u(360),
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: u(24),
          paddingTop: u(40),
          paddingBottom: u(40),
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

  /* ---------- Render the skeleton (first load only) ----------
   * The skeleton is its own full-screen loading state — by design. */
  if (showSkeleton) {
    return <SmartBasketCartSkeleton />;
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
          {isEmpty ? (
            /* Empty state is part of the main screen — header + search +
             * sub-category + category rows above stay visible, and the
             * mascot block shows in the middle of the list area. */
            <View style={styles.emptyBlock}>
              <FyngoEmptyState
                u={u}
                title={SMART_BASKET_COPY.cartEmptyTitle}
                description={SMART_BASKET_EMPTY_COPY.description}
              />
            </View>
          ) : (
            visibleProducts.map((item) => (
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
            ))
          )}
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
