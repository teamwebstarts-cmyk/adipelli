import React, { useCallback, useMemo } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  RefreshControl,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';
import { FyngoEmptyState } from '@/components/common/FyngoEmptyState';
import { SEARCH_IDLE_EMPTY_COPY } from '@/components/common/emptyStateAssets';
import { FyngoScreenHeader } from '@/components/common/FyngoScreenHeader';
import { FyngoSearchBar, SearchSectionTitle } from '@/components/search';
import { TrendingProductCard, TRENDING_PRODUCT_IMAGES } from '@/components/trending-product';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { AuthCardBackground } from '@/screens/Auth/authFigmaUi';
import { HomeStoreCard } from '@/screens/Dashboard/figma/homeFigmaUi';
import { FIGMA_COLORS } from '@/theme/figmaTheme';

import { SearchScreenSkeleton, SearchContentSkeleton } from '@/components/skeleton';
import { SEARCH_SCREEN_COPY, SEARCH_SCREEN_LAYOUT } from './searchScreenAssets';
import { useSearchScreenData } from './useSearchScreenData';

export default function SearchScreen() {
  const navigation = useNavigation<any>();
  const { sx, u, screenWidth } = useFigmaScale(SEARCH_SCREEN_LAYOUT.frameWidth);
  const insets = useSafeAreaInsets();

  const {
    query,
    setQuery,
    loading,
    isSearching,
    showNoResults,
    showIdleEmpty,
    popularLoading,
    storeCards,
    trendingCards,
    openStation,
    openProduct,
    toggleFavorite,
    openScanner,
    refetchAll,
    isRefetching,
  } = useSearchScreenData();

  const layout = SEARCH_SCREEN_LAYOUT;
  const padX = u(layout.contentPadX);

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) navigation.goBack();
  }, [navigation]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: { flex: 1, backgroundColor: FIGMA_COLORS.screenBg },
        content: { flexGrow: 1, paddingHorizontal: padX },
        headerBlock: { paddingTop: insets.top + u(16) },
        scrollContent: { flexGrow: 1, paddingBottom: insets.bottom + u(40) },
        sectionBlock: { marginTop: u(layout.sectionGap) },
        emptyBlock: {
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: u(420),
          paddingBottom: u(40),
        },
        loadingRow: { alignItems: 'center', paddingVertical: u(24) },
      }),
    [insets.bottom, insets.top, layout, padX, u],
  );

  const storesCopy = isSearching
    ? { light: SEARCH_SCREEN_COPY.resultsStoresLight, bold: SEARCH_SCREEN_COPY.resultsStoresBold }
    : { light: SEARCH_SCREEN_COPY.popularLight, bold: SEARCH_SCREEN_COPY.popularBold };

  const productsCopy = isSearching
    ? { light: SEARCH_SCREEN_COPY.resultsProductsLight, bold: SEARCH_SCREEN_COPY.resultsProductsBold }
    : { light: SEARCH_SCREEN_COPY.trendingLight, bold: SEARCH_SCREEN_COPY.trendingBold };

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

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetchAll}
              tintColor={FIGMA_COLORS.primary}
              colors={[FIGMA_COLORS.primary]}
            />
          }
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
                onScannerPress={openScanner}
                placeholder={SEARCH_SCREEN_COPY.placeholder}
                autoFocus
              />
            </View>

            {showNoResults ? (
              <View style={styles.emptyBlock}>
                <FyngoEmptyState u={u} query={query} />
              </View>
            ) : showIdleEmpty ? (
              <View style={styles.emptyBlock}>
                <FyngoEmptyState
                  u={u}
                  title={SEARCH_IDLE_EMPTY_COPY.title}
                  description={SEARCH_IDLE_EMPTY_COPY.description}
                />
              </View>
            ) : (loading || popularLoading) && storeCards.length === 0 && trendingCards.length === 0 ? (
              <SearchContentSkeleton u={u} />
            ) : (
              <>
                {storeCards.length > 0 ? (
                  <View style={styles.sectionBlock}>
                    <SearchSectionTitle u={u} light={storesCopy.light} bold={storesCopy.bold} />
                    {storeCards.map((store, index) => (
                      <HomeStoreCard
                        key={`${store.id}-${index}`}
                        sx={sx}
                        {...store}
                        onPress={() => openStation(store.id, store.name)}
                        onRatingPress={() =>
                          navigation.navigate('ratings-reviews', {
                            stationId: store.id,
                            storeName: store.name,
                            category: store.category,
                          })
                        }
                        marginBottom={index < storeCards.length - 1 ? layout.storeCardGap : 0}
                      />
                    ))}
                  </View>
                ) : null}

                {trendingCards.length > 0 ? (
                  <View style={styles.sectionBlock}>
                    <SearchSectionTitle u={u} light={productsCopy.light} bold={productsCopy.bold} />
                    {trendingCards.map((product, index) => {
                      const isPromo = !!product.discountBadge || !!product.promoProductId || (!!product.price && !!product.originalPrice && product.price !== product.originalPrice);
                      return (
                        <TrendingProductCard
                          key={`${product.id}-${index}`}
                          u={u}
                          coinImage={TRENDING_PRODUCT_IMAGES.goldCoin}
                          {...product}
                          disabled={!isPromo}
                          onToggleFavorite={() => toggleFavorite(product.id)}
                          onPress={() => openProduct(product)}
                        />
                      );
                    })}
                  </View>
                ) : null}
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
