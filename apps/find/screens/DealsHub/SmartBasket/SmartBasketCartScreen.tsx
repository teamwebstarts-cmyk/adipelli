/**
 * Smart Basket — Screen 2 (Find app): "Best Price, Every Product".
 *
 * Source of truth for visuals: Fyngo `SmartBasketBestPrice` in
 * `apps/fingo-ui/screens/Deals/SmartBasketBestPrice/index.tsx` (Figma 850:3037).
 *
 * Header layout (back arrow + coin + help `?` icon), the search field, the
 * sub-category pill row, the category chip row, the cross-store price-compare
 * product card, and the "Compare nearby stores" bottom-sheet modal all come
 * from `./smartBasketFigmaUi.tsx`.
 *
 * The route-param contract with Screen 1 is preserved: Screen 1 passes
 * `{ items: Array<Omit<CartLine, 'quantity'>> }`. We defensively derive
 * `lowestPrice` / `lowestPriceStore` from each line's `price` and `storeName`,
 * with `otherStores` initially empty. On mount we *attempt* to enrich each
 * line by calling `dealsHubService.searchSmartBasket` (which returns real
 * cross-store offers from the Find backend), but the screen renders the cart
 * with the featured price immediately and only swaps in the expansion list
 * if the call succeeds.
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
import { dealsHubService } from '../../../services';

import {
  SMART_BASKET_CATEGORIES,
  SMART_BASKET_COPY,
  SMART_BASKET_IMAGES,
  SMART_BASKET_LAYOUT,
  SMART_BASKET_SUB_CATEGORIES,
  type CartLine,
  type SmartBasketCategory,
  type SmartBasketProduct,
  type SmartBasketStorePrice,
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

type CartRouteParams = {
  items: Array<Omit<CartLine, 'quantity'>>;
};

type Props = {
  onOpenStore?: (storeId: string) => void;
};

const FALLBACK_IMAGE = SMART_BASKET_IMAGES.productCake;

export default function SmartBasketCartScreen({ onOpenStore: _onOpenStore }: Props) {
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<Record<string, CartRouteParams>, string>>();
  const insets = useSafeAreaInsets();
  const { sx, u, screenWidth } = useFigmaScale(SMART_BASKET_LAYOUT.frameWidth);
  const layout = SMART_BASKET_LAYOUT;

  const [searchQuery, setSearchQuery] = useState('');
  const [subCategory, setSubCategory] = useState<SmartBasketSubCategory>('Candles');
  const [category, setCategory] = useState<SmartBasketCategory>('Bakery');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [compareVisible, setCompareVisible] = useState(false);

  // Initial cart items: defensively derive fyngo `SmartBasketProduct` shape.
  const initialProducts = useMemo<SmartBasketProduct[]>(() => {
    const raw = (route.params as CartRouteParams | undefined)?.items ?? [];
    return raw.map((line, index) => {
      const id = line.comparisonKey || `${line.productId || 'line'}-${index}`;
      const formatted = formatPriceForCard(line.price);
      return {
        id,
        title: line.productName,
        description: line.category ?? 'Hand-picked product from the smart basket',
        storeName: line.storeName,
        image: FALLBACK_IMAGE,
        discountBadge: '25% OFF',
        price: formatted,
        lowestPrice: formatted,
        lowestPriceStore: line.storeName,
        inCart: true,
        favorited: false,
        otherStores: [],
        subCategory: 'Bread',
        category: (line.category as SmartBasketCategory) ?? 'Bakery',
      };
    });
  }, [route.params]);

  const [products, setProducts] = useState<SmartBasketProduct[]>(initialProducts);

  // Background enrichment: try to attach real cross-store prices from the
  // existing `dealsHubService.searchSmartBasket` call. Failures are silent.
  useEffect(() => {
    if (initialProducts.length === 0) return;
    let cancelled = false;

    (async () => {
      try {
        const enriched = await Promise.all(
          initialProducts.map(async (item) => {
            try {
              const response = await dealsHubService.searchSmartBasket({
                lat: 0,
                lng: 0,
                productIds: [item.id],
                maxComparisons: 6,
              });
              if (cancelled) return item;
              const offer = (response.comparisonItems || []).find(
                (entry: any) =>
                  String(entry.productId) === item.id ||
                  String(entry.comparisonKey) === item.id,
              );
              if (!offer) return item;
              const offers = (offer.offers || []) as Array<{
                storeName: string;
                effectivePrice: number;
              }>;
              if (offers.length <= 1) return item;
              const sorted = [...offers].sort(
                (a, b) => a.effectivePrice - b.effectivePrice,
              );
              const [best, ...rest] = sorted;
              const otherStores: SmartBasketStorePrice[] = rest.map((o) => ({
                storeName: o.storeName,
                price: formatPriceForCard(o.effectivePrice),
              }));
              return {
                ...item,
                lowestPrice: formatPriceForCard(best.effectivePrice),
                lowestPriceStore: best.storeName,
                otherStores,
              };
            } catch {
              return item;
            }
          }),
        );
        if (!cancelled) setProducts(enriched);
      } catch {
        /* no-op: keep featured price only */
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [initialProducts]);

  const visibleProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((item) => {
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.storeName.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      const matchesCategory = category === 'All' || item.category === category;
      return matchesQuery && matchesCategory;
    });
  }, [category, products, searchQuery]);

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
        emptyState: {
          minHeight: u(220),
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: u(24),
        },
        emptyTitle: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(16),
          color: layout.titleColor,
          textAlign: 'center',
        },
        emptyBody: {
          marginTop: u(6),
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(13),
          color: layout.subtitleColor,
          opacity: 0.7,
          textAlign: 'center',
          lineHeight: u(20),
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

  const toggleFavorite = useCallback((id: string) => {
    setProducts((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, favorited: !item.favorited } : item,
      ),
    );
  }, []);

  const toggleExpand = useCallback((id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  }, []);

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
          {visibleProducts.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>No Products Found</Text>
              <Text style={styles.emptyBody}>
                {searchQuery
                  ? `No products matching "${searchQuery}"`
                  : 'Your cart is empty.'}
              </Text>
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
                onToggleFavorite={() => toggleFavorite(item.id)}
                onPress={() => openProductDetail(item.id)}
              />
            ))
          )}
        </View>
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

/** Convert a numeric price to the fyngo-style "$12.99" string. */
function formatPriceForCard(price?: number | string | null): string {
  if (price == null) return '$0.00';
  const value =
    typeof price === 'number' ? price : parseFloat(String(price).replace(/[^0-9.]/g, ''));
  if (!Number.isFinite(value)) return '$0.00';
  return `$${value.toFixed(2)}`;
}
