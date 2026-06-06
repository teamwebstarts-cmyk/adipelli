import React, { useCallback, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FyngoEmptyState } from '@/components/common/FyngoEmptyState';
import { FyngoScreenHeader } from '@/components/common/FyngoScreenHeader';
import { FyngoSearchBar, SearchSectionTitle } from '@/components/search';
import { TrendingProductCard } from '@/components/trending-product';
import type { HomeStackParamList } from '@/navigation/types';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { AuthCardBackground } from '@/screens/Auth/authFigmaUi';
import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';

import { HomeStoreCard } from '../homeFigmaUi';
import { TRENDING_PRODUCT_IMAGES } from '@/components/trending-product';
import {
  SEARCH_NEARBY_STORES,
  SEARCH_SCREEN_COPY,
  SEARCH_SCREEN_LAYOUT,
  SEARCH_TRENDING_PRODUCTS,
} from '../searchScreenAssets';

type NavProp = NativeStackNavigationProp<HomeStackParamList, 'Search'>;
type SearchRoute = RouteProp<HomeStackParamList, 'Search'>;

function matchesQuery(text: string, query: string) {
  return text.toLowerCase().includes(query.toLowerCase());
}

export default function SearchScreen() {
  const navigation = useNavigation<NavProp>();
  const route = useRoute<SearchRoute>();
  const { u, screenWidth, sx } = useFigmaScale();
  const insets = useSafeAreaInsets();

  const initialQuery = route.params?.initialQuery ?? '';
  const [query, setQuery] = useState(initialQuery);
  const [favoriteIds, setFavoriteIds] = useState<Record<string, boolean>>({});

  const trimmedQuery = query.trim();

  const filteredStores = useMemo(() => {
    if (!trimmedQuery) return SEARCH_NEARBY_STORES;
    return SEARCH_NEARBY_STORES.filter(
      (store) =>
        matchesQuery(store.name, trimmedQuery) ||
        matchesQuery(store.promo, trimmedQuery) ||
        matchesQuery(store.status, trimmedQuery),
    );
  }, [trimmedQuery]);

  const filteredProducts = useMemo(() => {
    if (!trimmedQuery) return SEARCH_TRENDING_PRODUCTS;
    return SEARCH_TRENDING_PRODUCTS.filter(
      (product) =>
        matchesQuery(product.title, trimmedQuery) ||
        matchesQuery(product.description, trimmedQuery) ||
        matchesQuery(product.storeName, trimmedQuery),
    );
  }, [trimmedQuery]);

  const showNoResults =
    trimmedQuery.length > 0 &&
    filteredStores.length === 0 &&
    filteredProducts.length === 0;

  const layout = SEARCH_SCREEN_LAYOUT;
  const padX = u(layout.contentPadX);

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  const handleScanner = useCallback(() => {
    navigation.getParent()?.navigate('ScanTab');
  }, [navigation]);

  const handleProductPress = useCallback(
    (productId: string) => {
      navigation.navigate('TopDealsDetail', { dealId: productId });
    },
    [navigation],
  );

  const toggleFavorite = useCallback((id: string) => {
    setFavoriteIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: {
          flex: 1,
          backgroundColor: FIGMA_COLORS.screenBg,
        },
        content: {
          paddingHorizontal: padX,
        },
        headerBlock: {
          paddingTop: insets.top + u(16),
        },
        scrollContent: {
          flexGrow: 1,
          paddingBottom: insets.bottom + u(40),
        },
        sectionBlock: {
          marginTop: u(layout.sectionGap),
        },
        emptyBlock: {
          alignItems: 'center',
          marginTop: u(48),
        },
        homeIndicator: {
          position: 'absolute',
          bottom: insets.bottom > 0 ? insets.bottom : u(8),
          left: (screenWidth - u(layout.homeIndicatorWidth)) / 2,
          width: u(layout.homeIndicatorWidth),
          height: u(layout.homeIndicatorHeight),
          borderRadius: u(100),
          backgroundColor: 'rgba(143,143,143,0.15)',
        },
      }),
    [insets.bottom, insets.top, layout, padX, screenWidth, u],
  );

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      <View style={[StyleSheet.absoluteFillObject, { backgroundColor: '#ffffff' }]}>
        <TopToMiddleBg
          width={screenWidth}
          height={u(layout.headerGradientHeight) + insets.top}
          preserveAspectRatio="none"
          style={{ position: 'absolute', top: 0, left: 0 }}
        />
        <AuthCardBackground screenW={screenWidth} sx={sx} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.content}>
            <View style={styles.headerBlock}>
              <FyngoScreenHeader
                u={u}
                title={SEARCH_SCREEN_COPY.title}
                onBack={handleBack}
                titleMarginBottom={layout.titleToSearchGap}
              />

              <FyngoSearchBar
                u={u}
                width={layout.contentWidth}
                value={query}
                onChangeText={setQuery}
                onScannerPress={handleScanner}
                placeholder={SEARCH_SCREEN_COPY.placeholder}
                autoFocus
              />
            </View>

            {showNoResults ? (
              <View style={styles.emptyBlock}>
                <FyngoEmptyState u={u} query={query} />
              </View>
            ) : (
              <>
                {filteredStores.length > 0 ? (
                  <View style={styles.sectionBlock}>
                    <SearchSectionTitle
                      u={u}
                      light={SEARCH_SCREEN_COPY.popularLight}
                      bold={SEARCH_SCREEN_COPY.popularBold}
                    />
                    {filteredStores.map((store, index) => (
                      <HomeStoreCard
                        key={store.id}
                        sx={sx}
                        onPress={() => navigation.navigate('ShopDetail', { storeId: store.id })}
                        {...store}
                        marginBottom={
                          index < filteredStores.length - 1
                            ? layout.storeCardGap
                            : 0
                        }
                      />
                    ))}
                  </View>
                ) : null}

                {filteredProducts.length > 0 ? (
                  <View style={styles.sectionBlock}>
                    <SearchSectionTitle
                      u={u}
                      light={SEARCH_SCREEN_COPY.trendingLight}
                      bold={SEARCH_SCREEN_COPY.trendingBold}
                    />
                    {filteredProducts.map((product) => (
                      <TrendingProductCard
                        key={product.id}
                        u={u}
                        coinImage={TRENDING_PRODUCT_IMAGES.goldCoin}
                        {...product}
                        favorited={favoriteIds[product.id] ?? product.favorited ?? false}
                        onToggleFavorite={() => toggleFavorite(product.id)}
                        onPress={() => handleProductPress(product.id)}
                      />
                    ))}
                  </View>
                ) : null}
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={styles.homeIndicator} pointerEvents="none" />
    </View>
  );
}
