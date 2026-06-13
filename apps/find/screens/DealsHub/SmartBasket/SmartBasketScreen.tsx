/**
 * Smart Basket — Screen 1 (Find app): "Handpicked Exclusive Deals".
 *
 * Source of truth for visuals: Fyngo `SmartDeals` in
 * `apps/fingo-ui/screens/Deals/SmartDeals/index.tsx` (Figma 534:2363).
 *
 * Header layout, the search field, the category chip row, and the product
 * card all come from `./smartBasketFigmaUi.tsx`. We render fyngo's
 * `SMART_BASKET_PRODUCTS` mock data with a local `inCart`/`favorited` flag
 * mirror so the cart-icon badge in the header reflects the user's choices.
 *
 * Tapping the cart icon in the header navigates to the existing
 * `smart-basket-cart` route with the inCart products as `items` (same shape
 * the cart screen already reads), preserving the route-param contract.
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
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import TopToMiddleBg from '../../../assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';
import BackArrowIcon from '../../../assets/icons/auth/sign-in/icon-back-arrow.svg';
import { useFigmaScale } from '../../../hooks/useFigmaScale';
import { FIGMA_COLORS } from '../../../theme/figmaTheme';
import { FIGMA_FONT } from '../../../theme/fonts';

import {
  SMART_BASKET_CATEGORIES,
  SMART_BASKET_COPY,
  SMART_BASKET_LAYOUT,
  SMART_BASKET_PRODUCTS,
  filterSmartBasketProducts,
  type CartLine,
  type SmartBasketCategory,
  type SmartBasketProduct,
} from './smartBasketAssets';
import {
  SmartBasketCartHeaderActions,
  SmartBasketCategoryRow,
  SmartBasketExclusiveProductCard,
  SmartBasketSearchField,
} from './smartBasketFigmaUi';

type Props = {
  lat?: number;
  lng?: number;
  addedItems?: SmartBasketProduct[];
  onOpenStore?: (storeId: string) => void;
};

export default function SmartBasketScreen({
  lat: _lat,
  lng: _lng,
  addedItems: _addedItems = [],
  onOpenStore: _onOpenStore = () => undefined,
}: Props) {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { sx, u, screenWidth } = useFigmaScale(SMART_BASKET_LAYOUT.frameWidth);
  const layout = SMART_BASKET_LAYOUT;

  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState<SmartBasketCategory>('Bakery');
  const [products, setProducts] = useState<SmartBasketProduct[]>(() => [
    ...SMART_BASKET_PRODUCTS,
  ]);

  const cartCount = useMemo(
    () => products.filter((item) => item.inCart).length,
    [products],
  );

  const visibleProducts = useMemo(
    () => filterSmartBasketProducts(products, searchQuery, category),
    [category, products, searchQuery],
  );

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
        emptyState: {
          flex: 1,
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
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('home');
    }
  }, [navigation]);

  const openCart = useCallback(() => {
    const inCartProducts = products.filter((item) => item.inCart);
    const items: Array<Omit<CartLine, 'quantity'>> = inCartProducts.map(
      (item) => ({
        comparisonKey: item.id,
        productId: item.id,
        productName: item.title,
        productImage: undefined,
        category: item.category,
        storeId: item.lowestPriceStore,
        storeName: item.lowestPriceStore,
        price: parseSmartBasketPriceValue(item.lowestPrice),
      }),
    );
    navigation.navigate('smart-basket-cart', { items });
  }, [navigation, products]);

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

  const toggleFavorite = useCallback((id: string) => {
    setProducts((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, favorited: !item.favorited } : item,
      ),
    );
  }, []);

  const toggleCart = useCallback((id: string) => {
    setProducts((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, inCart: !item.inCart } : item,
      ),
    );
  }, []);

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
                  : 'No products available in this category.'}
              </Text>
            </View>
          ) : (
            visibleProducts.map((item) => (
              <SmartBasketExclusiveProductCard
                key={item.id}
                u={u}
                sx={sx}
                item={item}
                onToggleFavorite={() => toggleFavorite(item.id)}
                onToggleCart={() => toggleCart(item.id)}
                onPress={() => openProductDetail(item.id)}
              />
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

/** Convert a fyngo-style price string ("$12.99") to a number. */
function parseSmartBasketPriceValue(price: string): number {
  const match = price.replace(/[^0-9.]/g, '');
  const value = parseFloat(match);
  return Number.isFinite(value) ? value : 0;
}
