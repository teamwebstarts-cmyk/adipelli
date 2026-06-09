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
import { FyngoSearchBar } from '@/components/search';
import { FyngoEmptyState } from '@/components/common/FyngoEmptyState';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import type { DealsStackParamList, MainTabParamList } from '@/navigation/types';

import {
  SMART_BASKET_CATEGORIES,
  SMART_BASKET_COPY,
  SMART_BASKET_LAYOUT,
  SMART_BASKET_PRODUCTS,
  filterSmartBasketProducts,
  type SmartBasketCategory,
} from '../smartBasketScreenAssets';
import {
  SmartBasketCartHeaderActions,
  SmartBasketCategoryRow,
  SmartBasketExclusiveProductCard,
} from '../smartBasketFigmaUi';

type NavProp = CompositeNavigationProp<
  NativeStackNavigationProp<DealsStackParamList, 'SmartDeals'>,
  BottomTabNavigationProp<MainTabParamList>
>;

/** Figma 534:2363 — Handpicked Exclusive Deals (default Smart Basket entry). */
export default function SmartDealsScreen() {
  const navigation = useNavigation<NavProp>();
  const { sx, u, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const layout = SMART_BASKET_LAYOUT;

  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState<SmartBasketCategory>('Bakery');
  const [products, setProducts] = useState(() => [...SMART_BASKET_PRODUCTS]);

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
      }),
    [insets.bottom, insets.top, layout, u],
  );

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  const openCart = useCallback(() => {
    navigation.navigate('SmartBasketBestPrice');
  }, [navigation]);

  const openProductDetail = useCallback(
    (dealId: string) => {
      navigation.getParent()?.navigate('HomeTab', {
        screen: 'TopDealsDetail',
        params: { dealId },
      });
    },
    [navigation],
  );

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
          <Text style={styles.subtitle}>{SMART_BASKET_COPY.subtitleExclusive}</Text>

          <View style={styles.searchBlock}>
            <FyngoSearchBar
              u={u}
              width={layout.contentWidth}
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder={SMART_BASKET_COPY.searchPlaceholder}
              onScannerPress={() => navigation.getParent()?.navigate('ScanTab')}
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
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', minHeight: u(300) }}>
              <FyngoEmptyState
                u={u}
                query={searchQuery}
                title="No Products Found"
                description={searchQuery ? `No products matching "${searchQuery}"` : "No products available in this category."}
              />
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
