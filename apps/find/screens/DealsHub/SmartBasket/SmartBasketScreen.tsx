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
 *  - The heart icon posts `favoriteService.toggleProduct` on tap (optimistic UI);
 *    no full favorites list is fetched when the screen opens.
 *  - The search field shows live typeahead suggestions from
 *    `searchService.suggest` and runs the backend compare-search when a
 *    suggestion is tapped.
 *
 * UI states (the empty / loading states are rendered *inside* the main
 * screen layout — never as separate screens — so the user keeps the
 * header, search bar, and category chips visible the whole time):
 *  - `loading && !products`              → `SmartBasketHandPickedSkeleton`
 *  - `!loading && products.length === 0` → `FyngoEmptyState` (mascot + text)
 *                                          rendered in the middle of the
 *                                          list area.
 *  - else                                → list of product cards.
 */
import React, { useCallback, useMemo, useState } from 'react';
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
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import TopToMiddleBg from '../../../assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';
import BackArrowIcon from '../../../assets/icons/auth/sign-in/icon-back-arrow.svg';
import { AuthCardBackground } from '../../../screens/Auth/authFigmaUi';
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
  SMART_BASKET_COPY,
  SMART_BASKET_LAYOUT,
  buildSmartBasketShowcaseProducts,
  collectSmartBasketCategoryOptions,
  SMART_BASKET_CATEGORY_ALL,
  SMART_BASKET_SHOWCASE_MAX,
  SMART_BASKET_SHOWCASE_MIN,
  type CartLine,
  type ComparisonItem,
  type SmartBasketCategory,
  type SmartBasketProduct,
} from './smartBasketAssets';
import {
  SmartBasketCartHeaderActions,
  SmartBasketCategoryRow,
  SmartBasketCompareModal,
  SmartBasketExclusiveProductCard,
  SmartBasketSearchField,
} from './smartBasketFigmaUi';
import { useSmartBasket } from './useSmartBasket';
import { useSmartBasketCoords } from './useSmartBasketCoords';
import { useSmartBasketStickyHeader } from './useSmartBasketStickyHeader';

type Props = {
  lat?: number;
  lng?: number;
  addedItems?: IDealCard[];
  onOpenStore?: (storeId: string) => void;
};

export default function SmartBasketScreen({
  lat: latProp,
  lng: lngProp,
  addedItems = [],
  onOpenStore: _onOpenStore = () => undefined,
}: Props) {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { sx, u, screenWidth } = useFigmaScale(SMART_BASKET_LAYOUT.frameWidth);
  const layout = SMART_BASKET_LAYOUT;
  const routeCoords = useSmartBasketCoords();
  const lat = typeof latProp === 'number' ? latProp : routeCoords.lat;
  const lng = typeof lngProp === 'number' ? lngProp : routeCoords.lng;
  const hasCoords = typeof lat === 'number' && typeof lng === 'number';

  const {
    loading,
    comparisonItems: liveComparisonItems,
    defaultKeys,
    cartLineKeys,
    favoritedProductIds,
    searchQuery,
    setSearchQuery,
    suggestions,
    typeaheadLoading,
    clearSearch,
    selectSuggestionAndCompare,
    toggleFavorite,
    toggleCartLine,
    refresh,
  } = useSmartBasket({
    visible: true,
    lat,
    lng,
    addedItems: addedItems as IDealCard[],
  });

  const [compareVisible, setCompareVisible] = useState(false);
  const [activeCategory, setActiveCategory] = useState<SmartBasketCategory>(SMART_BASKET_CATEGORY_ALL);
  const {
    collapseHeight,
    titleTrailingGap,
    handleScroll,
    titleBlockTranslateY,
    titleBlockOpacity,
    titleClipHeight,
    titleBlockMarginBottom,
  } = useSmartBasketStickyHeader(u, 16);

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

  const products: SmartBasketProduct[] = useMemo(
    () =>
      buildSmartBasketShowcaseProducts(comparisonItems, defaultKeys, {
        max: SMART_BASKET_SHOWCASE_MAX,
        min: SMART_BASKET_SHOWCASE_MIN,
        dealsOnly: true,
      }),
    [comparisonItems, defaultKeys],
  );

  /* Mark favorite / inCart based on the live cache from the hook. */
  const visibleProducts = useMemo(() => {
    return products.map((item) => ({
      ...item,
      favorited: favoritedProductIds.includes(item.productId),
      inCart: cartLineKeys.includes(item.id),
    }));
  }, [products, favoritedProductIds, cartLineKeys]);

  const categoryOptions = useMemo(
    () => collectSmartBasketCategoryOptions(visibleProducts),
    [visibleProducts],
  );

  const filteredProducts = useMemo(() => {
    let list = visibleProducts;
    if (activeCategory !== SMART_BASKET_CATEGORY_ALL) {
      list = list.filter((item) => item.category === activeCategory);
    }
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter((item) =>
      [item.title, item.category].some((field) =>
        field.toLowerCase().includes(q),
      ),
    );
  }, [searchQuery, visibleProducts, activeCategory]);

  const cartCount = cartLineKeys.length;

  /* Show the skeleton only on the very first load. Once we have any data
   * (even an empty list), we keep the screen rendered to avoid flicker. */
  const showSkeleton =
    (!hasCoords || loading) && comparisonItems.length === 0 && products.length === 0;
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
        categoryRow: {
          marginTop: u(12),
          marginBottom: u(4),
        },
        listBlock: {
          flex: 1,
          paddingHorizontal: u(layout.contentPadX),
          marginTop: u(layout.listMarginTop),
        },
        /* Empty state lives *inside* the main scroll, not as a separate
         * screen — so the user keeps the header, search bar, and category
         * chips visible while the empty state shows in the list area. */
        emptyBlock: {
          flex: 1,
          minHeight: u(360),
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: u(24),
          paddingTop: u(40),
          paddingBottom: u(40),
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
    if (cartLineKeys.length === 0) {
      setCompareVisible(true);
      return;
    }
    const items: Array<Omit<CartLine, 'quantity'>> = cartLineKeys.map((key) => {
      const item = comparisonItems.find((entry) => entry.comparisonKey === key);
      const best = item?.bestOffer;
      const price = Number(best?.effectivePrice) || 0;
      return {
        comparisonKey: key,
        productId: item?.productId ?? key,
        productName: item?.productName ?? 'Product',
        productImage: item?.productImage,
        category: item?.category,
        storeId: best?.storeId ?? '',
        storeName: best?.storeName ?? 'Nearby store',
        price,
      };
    });
    navigation.navigate('smart-basket-cart', { items });
  }, [cartLineKeys, comparisonItems, navigation]);

  const closeCompareModal = useCallback(() => {
    setCompareVisible(false);
  }, []);

  const openScanner = useCallback(() => {
    navigation.navigate('upc-scanner');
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

  /* Pick the right empty copy depending on whether the user searched or
   * there are simply no products with available prices. */
  const emptyTitle = searchQuery
    ? SMART_BASKET_EMPTY_COPY.title
    : SMART_BASKET_NO_STORES_COPY.title;
  const emptyDescription = searchQuery
    ? SMART_BASKET_EMPTY_COPY.description
    : SMART_BASKET_NO_STORES_COPY.description;

  /* ---------- Render the skeleton (first load only) ----------
   * The skeleton is its own full-screen loading state — by design. */
  if (showSkeleton) {
    return <SmartBasketHandPickedSkeleton />;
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
          onScrollBeginDrag={onRefresh}
        >
          <View style={{ height: scrollSpacerHeight }} />

          {categoryOptions.length > 1 ? (
            <View style={[styles.categoryRow, { paddingHorizontal: u(layout.contentPadX) }]}>
              <SmartBasketCategoryRow
                u={u}
                sx={sx}
                items={categoryOptions}
                active={activeCategory}
                onChange={setActiveCategory}
              />
            </View>
          ) : null}

          <View style={styles.listBlock}>
            {isEmpty ? (
              <View style={styles.emptyBlock}>
                <FyngoEmptyState
                  u={u}
                  title={emptyTitle}
                  description={emptyDescription}
                />
              </View>
            ) : (
              filteredProducts.map((item) => (
                <SmartBasketExclusiveProductCard
                  key={item.id}
                  u={u}
                  sx={sx}
                  item={item}
                  onToggleFavorite={() => onHeartPress(item.id)}
                  onToggleCart={() => onCartPress(item.id)}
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

              <SmartBasketCartHeaderActions
                u={u}
                sx={sx}
                cartCount={cartCount}
                onCartPress={openCart}
              />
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
                  {SMART_BASKET_COPY.subtitleExclusive}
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
                        accessibilityLabel={`Add ${s.productName} to basket`}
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
          </View>
        </Animated.View>
      </View>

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
