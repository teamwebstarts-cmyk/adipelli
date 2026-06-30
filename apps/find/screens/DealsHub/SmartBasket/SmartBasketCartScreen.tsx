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
  Animated,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import TopToMiddleBg from '../../../assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';
import BackArrowIcon from '../../../assets/icons/auth/sign-in/icon-back-arrow.svg';
import { AuthCardBackground } from '../../../screens/Auth/authFigmaUi';
import { useFigmaScale } from '../../../hooks/useFigmaScale';
import { FIGMA_COLORS } from '../../../theme/figmaTheme';
import { FIGMA_FONT } from '../../../theme/fonts';
import { FyngoEmptyState } from '../../../components/common/FyngoEmptyState';
import { SmartBasketCartSkeleton } from '../../../components/skeleton/DealsHubSkeleton';
import { SMART_BASKET_EMPTY_COPY } from '../../../components/common/emptyStateAssets';

import {
  SMART_BASKET_COPY,
  SMART_BASKET_IMAGES,
  SMART_BASKET_LAYOUT,
  comparisonItemsToProducts,
  cartKeysNewestFirst,
  resolveCartComparisonItems,
  type CartLine,
  type ComparisonItem,
  type SmartBasketProduct,
} from './smartBasketAssets';
import {
  SmartBasketHeaderActions,
  SmartBasketProductCard,
  SmartBasketSearchField,
} from './smartBasketFigmaUi';
import { useSmartBasket } from './useSmartBasket';
import { useSmartBasketCoords } from './useSmartBasketCoords';
import { useSmartBasketStickyHeader } from './useSmartBasketStickyHeader';

type CartRouteParams = {
  items: Array<Omit<CartLine, 'quantity'>>;
};

type Props = {
  lat?: number;
  lng?: number;
  onOpenStore?: (storeId: string) => void;
};

const FALLBACK_IMAGE = SMART_BASKET_IMAGES.productCake;

export default function SmartBasketCartScreen({
  lat: latProp,
  lng: lngProp,
  onOpenStore: _onOpenStore,
}: Props) {
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<Record<string, CartRouteParams>, string>>();
  const insets = useSafeAreaInsets();
  const { sx, u, screenWidth } = useFigmaScale(SMART_BASKET_LAYOUT.frameWidth);
  const layout = SMART_BASKET_LAYOUT;
  const routeCoords = useSmartBasketCoords();
  const lat = typeof latProp === 'number' ? latProp : routeCoords.lat;
  const lng = typeof lngProp === 'number' ? lngProp : routeCoords.lng;

  const seededItems = useMemo<Array<Omit<CartLine, 'quantity'>>>(() => {
    const raw = (route.params as CartRouteParams | undefined)?.items ?? [];
    return raw.filter((line) => Boolean(line?.comparisonKey));
  }, [route.params]);

  const seededKeys = useMemo<string[]>(
    () => seededItems.map((line) => line.comparisonKey),
    [seededItems],
  );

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

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const {
    collapseHeight,
    titleTrailingGap,
    handleScroll,
    titleBlockTranslateY,
    titleBlockOpacity,
    titleClipHeight,
    titleBlockMarginBottom,
  } = useSmartBasketStickyHeader(u, layout.bestPriceSubtitleSearchGap);

  const [expandedHeaderHeight, setExpandedHeaderHeight] = useState<number | null>(null);
  const handleHeaderLayout = useCallback((event: LayoutChangeEvent) => {
    const height = event.nativeEvent.layout.height;
    setExpandedHeaderHeight((prev) => (prev == null ? height : Math.max(prev, height)));
  }, []);

  const expandedHeaderEstimate = useMemo(
    () =>
      insets.top +
      u(16) +
      u(20 + 35) +
      collapseHeight +
      titleTrailingGap +
      u(layout.searchHeight),
    [collapseHeight, insets.top, layout.searchHeight, titleTrailingGap, u],
  );
  const expandedHeader = expandedHeaderHeight ?? expandedHeaderEstimate;
  const collapsedHeaderBase = expandedHeader - collapseHeight - titleTrailingGap;
  const scrollSpacerHeight = expandedHeader;
  const headerOverlayHeight = useMemo(
    () =>
      Animated.add(
        collapsedHeaderBase,
        Animated.add(titleClipHeight, titleBlockMarginBottom),
      ),
    [collapsedHeaderBase, titleBlockMarginBottom, titleClipHeight],
  );

  const comparisonItems: ComparisonItem[] = liveComparisonItems;

  /* Show only the products the user has put in their cart. When the
   * hook is still hydrating (no cartLineKeys yet) we use the seeded
   * keys from the navigation params so the user sees the items they
   * just added immediately. */
  const cartKeys = useMemo(() => {
    const merged = new Set<string>([...seededKeys, ...cartLineKeys]);
    return cartKeysNewestFirst([...merged]);
  }, [cartLineKeys, seededKeys]);

  const cartComparisonItems = useMemo<ComparisonItem[]>(
    () => resolveCartComparisonItems(cartKeys, comparisonItems, seededItems),
    [cartKeys, comparisonItems, seededItems],
  );

  /* Convert to fyngo `SmartBasketProduct` shape for the existing card. */
  const cartProducts: SmartBasketProduct[] = useMemo(() => {
    const mapped = comparisonItemsToProducts(cartComparisonItems, { fallbackImage: FALLBACK_IMAGE });
    /* Mark favorite state from the live cache. */
    return mapped.map((item) => ({
      ...item,
      favorited: favoritedProductIds.includes(item.productId),
      inCart: cartKeys.includes(item.id),
    }));
  }, [cartComparisonItems, favoritedProductIds, cartKeys]);

  const visibleProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return cartProducts;
    return cartProducts.filter((item) =>
      [item.title, item.storeName, item.description].some((field) =>
        field.toLowerCase().includes(q),
      ),
    );
  }, [cartProducts, searchQuery]);

  /* If after a successful search a new product was added, expand it so the
   * user immediately sees the price comparison. */
  useEffect(() => {
    if (cartComparisonItems.length === 1) {
      setExpandedId(cartComparisonItems[0].comparisonKey);
    }
  }, [cartComparisonItems.length, cartComparisonItems]);

  /* Show the skeleton only on the very first load (no items at all yet). */
  const showSkeleton = loading && cartKeys.length === 0;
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
        body: {
          flex: 1,
        },
        stickyHeader: {
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 2,
          backgroundColor: '#ffffff',
        },
        scrollContent: {
          flexGrow: 1,
          paddingBottom: insets.bottom + u(24),
        },
        headerBlock: {
          paddingHorizontal: u(layout.contentPadX),
          paddingTop: insets.top + u(16),
          position: 'relative',
          zIndex: 1,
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
          marginTop: 0,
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
      }),
    [insets.bottom, insets.top, layout, u],
  );

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) navigation.goBack();
  }, [navigation]);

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

  const openScanner = useCallback(() => {
    navigation.navigate('upc-scanner');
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
        pointerEvents="none"
        style={[StyleSheet.absoluteFillObject, { backgroundColor: '#ffffff' }]}
      >
        <TopToMiddleBg
          width={screenWidth}
          height={u(layout.headerGradientHeight)}
          preserveAspectRatio="none"
          style={styles.topToMiddleBg}
        />
        <AuthCardBackground screenW={screenWidth} sx={sx} />
      </View>

      <View style={styles.body}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onScroll={handleScroll}
          scrollEventThrottle={16}
        >
          <View style={{ height: scrollSpacerHeight }} />
          <View style={styles.listBlock}>
            {isEmpty ? (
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
                  onToggleFavorite={() => onHeartPress(item.productId)}
                />
              ))
            )}
          </View>
        </ScrollView>

        <Animated.View
          style={[styles.stickyHeader, { height: headerOverlayHeight, overflow: 'hidden' }]}
          pointerEvents="box-none"
        >
          <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
            <TopToMiddleBg
              width={screenWidth}
              height={u(layout.headerGradientHeight)}
              preserveAspectRatio="none"
              style={styles.topToMiddleBg}
            />
            <AuthCardBackground screenW={screenWidth} sx={sx} />
          </View>

          <View style={styles.headerBlock} onLayout={handleHeaderLayout}>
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

              <SmartBasketHeaderActions u={u} sx={sx} />
            </View>

            <Animated.View
              style={{
                height: titleClipHeight,
                overflow: 'hidden',
                marginBottom: titleBlockMarginBottom,
              }}
            >
              <Animated.View
                style={{
                  opacity: titleBlockOpacity,
                  transform: [{ translateY: titleBlockTranslateY }],
                }}
              >
                <Text style={styles.title}>{SMART_BASKET_COPY.title}</Text>
                <Text style={styles.subtitle}>
                  {SMART_BASKET_COPY.subtitleBestPrice}
                </Text>
              </Animated.View>
            </Animated.View>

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
          </View>
        </Animated.View>
      </View>
    </View>
  );
}
