import React, { useCallback, useMemo, useState } from 'react';
import {
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FyngoEmptyState } from '@/components/common/FyngoEmptyState';
import { TrendingProductCard, TRENDING_PRODUCT_IMAGES } from '@/components/trending-product';
import type { ProfileStackParamList } from '@/navigation/types';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { AuthCardBackground } from '@/screens/Auth/authFigmaUi';
import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';
import { SettingsBackButton } from '@/screens/Profile/settingsFigmaUi';

import {
  FAVOURITE_PRODUCTS,
  FAVOURITE_STORES,
  FAVOURITES_COPY,
  FAVOURITES_EMPTY_COPY,
  FAVOURITES_LAYOUT,
  type FavouritesTabId,
} from './myFavouritesScreenAssets';
import { FavoriteStoreCardRow, FavouritesTabSwitcher } from './myFavouritesFigmaUi';

type NavProp = NativeStackNavigationProp<ProfileStackParamList, 'MyFavourites'>;

export default function MyFavouritesScreen() {
  const navigation = useNavigation<NavProp>();
  const { u, sx, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const layout = FAVOURITES_LAYOUT;

  const [activeTab, setActiveTab] = useState<FavouritesTabId>('stores');
  const [favoriteStores, setFavoriteStores] = useState(
    () => FAVOURITE_STORES.map((item) => ({ ...item })),
  );
  const [favoriteProducts, setFavoriteProducts] = useState(
    () => FAVOURITE_PRODUCTS.map((item) => ({ ...item })),
  );

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  const removeStoreFavorite = useCallback((id: string) => {
    setFavoriteStores((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toggleProductFavorite = useCallback((id: string) => {
    setFavoriteProducts((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, favorited: !item.favorited } : item,
      ),
    );
  }, []);

  const visibleProducts = useMemo(
    () => favoriteProducts.filter((item) => item.favorited),
    [favoriteProducts],
  );

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: {
          flex: 1,
          backgroundColor: FIGMA_COLORS.screenBg,
        },
        headerGradient: {
          position: 'absolute',
          top: 0,
          left: 0,
          width: screenWidth,
          height: u(layout.headerGradientHeight) + insets.top,
        },
        content: {
          flex: 1,
          paddingHorizontal: u(layout.contentPadX),
        },
        headerBlock: {
          paddingTop: insets.top + u(16),
        },
        title: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(layout.titleSize),
          lineHeight: u(layout.titleLineHeight),
          color: layout.titleColor,
          textTransform: 'capitalize',
          marginTop: u(layout.titleGapAfterBackButton),
        },
        subtitle: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(layout.subtitleSize),
          lineHeight: u(layout.subtitleLineHeight),
          color: layout.subtitleColor,
          marginTop: u(layout.subtitleMarginTop),
          marginBottom: u(layout.subtitleMarginBottom),
        },
        tabBlock: {
          marginBottom: u(layout.tabMarginBottom),
        },
        emptyBlock: {
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: u(350),
          paddingBottom: u(60),
        },
        scrollContent: {
          flexGrow: 1,
          paddingBottom: insets.bottom + u(32),
        },
      }),
    [insets.top, insets.bottom, layout, screenWidth, u],
  );

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      <View style={[StyleSheet.absoluteFillObject, { backgroundColor: '#ffffff' }]}>
        <TopToMiddleBg
          width={screenWidth}
          height={u(layout.headerGradientHeight) + insets.top}
          preserveAspectRatio="none"
          style={styles.headerGradient}
        />
        <AuthCardBackground screenW={screenWidth} sx={sx} />
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces
      >
        <View style={styles.headerBlock}>
          <SettingsBackButton u={u} onPress={handleBack} />
          <Text style={styles.title}>{FAVOURITES_COPY.title}</Text>
          <Text style={styles.subtitle}>{FAVOURITES_COPY.subtitle}</Text>
        </View>

        <View style={styles.tabBlock}>
          <FavouritesTabSwitcher
            u={u}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            width={layout.contentWidth}
          />
        </View>

        {activeTab === 'stores' ? (
          favoriteStores.length === 0 ? (
            <View style={styles.emptyBlock}>
              <FyngoEmptyState
                u={u}
                title={FAVOURITES_EMPTY_COPY.title}
                description={FAVOURITES_EMPTY_COPY.description}
              />
            </View>
          ) : (
            favoriteStores.map((store) => (
              <FavoriteStoreCardRow
                key={store.id}
                u={u}
                sx={sx}
                store={store}
                onRemoveFavorite={() => removeStoreFavorite(store.id)}
              />
            ))
          )
        ) : visibleProducts.length === 0 ? (
          <View style={styles.emptyBlock}>
            <FyngoEmptyState
              u={u}
              title={FAVOURITES_EMPTY_COPY.title}
              description={FAVOURITES_EMPTY_COPY.description}
            />
          </View>
        ) : (
          visibleProducts.map((product) => (
            <TrendingProductCard
              key={product.id}
              u={u}
              coinImage={TRENDING_PRODUCT_IMAGES.goldCoin}
              {...product}
              onToggleFavorite={() => toggleProductFavorite(product.id)}
            />
          ))
        )}
      </ScrollView>
    </View>
  );
}
