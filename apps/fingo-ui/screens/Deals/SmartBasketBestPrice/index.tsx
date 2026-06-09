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

import {
  SMART_BASKET_CATEGORIES,
  SMART_BASKET_COPY,
  SMART_BASKET_LAYOUT,
  SMART_BASKET_PRODUCTS,
  SMART_BASKET_SUB_CATEGORIES,
  filterSmartBasketProducts,
  type SmartBasketCategory,
  type SmartBasketSubCategory,
} from '../smartBasketScreenAssets';
import {
  SmartBasketCategoryRow,
  SmartBasketCompareModal,
  SmartBasketHeaderActions,
  SmartBasketProductCard,
  SmartBasketSearchField,
  SmartBasketSubCategoryRow,
} from '../smartBasketFigmaUi';

type NavProp = CompositeNavigationProp<
  NativeStackNavigationProp<DealsStackParamList, 'SmartBasketBestPrice'>,
  BottomTabNavigationProp<MainTabParamList>
>;

/** Figma 850:3037 — Best Price compare screen (opened from cart on screen 1). */
export default function SmartBasketBestPriceScreen() {
  const navigation = useNavigation<NavProp>();
  const { sx, u, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const layout = SMART_BASKET_LAYOUT;

  const [searchQuery, setSearchQuery] = useState('');
  const [subCategory, setSubCategory] = useState<SmartBasketSubCategory>('Candles');
  const [category, setCategory] = useState<SmartBasketCategory>('Bakery');
  const [products, setProducts] = useState(() => [...SMART_BASKET_PRODUCTS]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [compareVisible, setCompareVisible] = useState(false);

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
      }),
    [insets.bottom, insets.top, layout, u],
  );

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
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

  const toggleExpand = useCallback((id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  }, []);

  const openCompareModal = useCallback(() => {
    setCompareVisible(true);
  }, []);

  const closeCompareModal = useCallback(() => {
    setCompareVisible(false);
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

            <SmartBasketHeaderActions
              u={u}
              sx={sx}
              onHelpPress={openCompareModal}
            />
          </View>

          <Text style={styles.title}>{SMART_BASKET_COPY.title}</Text>
          <Text style={styles.subtitle}>{SMART_BASKET_COPY.subtitleBestPrice}</Text>

          <View style={styles.searchBlock}>
            <SmartBasketSearchField
              u={u}
              sx={sx}
              width={layout.contentWidth}
              value={searchQuery}
              onChangeText={setSearchQuery}
              onScannerPress={() => navigation.getParent()?.navigate('ScanTab')}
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
          {visibleProducts.map((item) => (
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
          ))}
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
