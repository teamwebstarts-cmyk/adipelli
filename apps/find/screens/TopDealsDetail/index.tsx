import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Image,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TopDealsDetailSkeleton } from '@/components/skeleton';
import {
  mapDealRouteToProductDetail,
  PRODUCT_DETAIL_ICONS,
  PRODUCT_DETAIL_LAYOUT,
  ProductDetailBadges,
  ProductDetailChallengeCard,
  ProductDetailHeroHeader,
  ProductDetailPointsProgress,
  ProductDetailRedemptionInfo,
  ProductDetailSection,
  type ProductDetailData,
} from '@/components/product-detail';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { favoriteService, productService } from '../../services';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { ScanOrangeButton } from '@/screens/Scan/scanFigmaUi';

type RouteParams = {
  productId?: string;
  id?: string;
  storeId?: string;
  stationId?: string;
  dealPrice?: number | null;
  productPrice?: number | null;
  dealDescription?: string;
  productDescription?: string;
  badgeLabel?: string;
  rewardPoints?: string | number;
  favorited?: boolean;
};

export default function TopDealsDetailScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const rawParams = (route.params || {}) as RouteParams;
  const params = useMemo(
    () => ({
      ...rawParams,
      productId: rawParams.productId || rawParams.id,
      storeId: rawParams.storeId || rawParams.stationId,
      dealDescription:
        rawParams.dealDescription || rawParams.productDescription || undefined,
      dealPrice:
        rawParams.dealPrice != null
          ? rawParams.dealPrice
          : rawParams.productPrice != null
            ? rawParams.productPrice
            : undefined,
      favorited: rawParams.favorited,
    }),
    [rawParams],
  );
  const { u, screenWidth } = useFigmaScale(PRODUCT_DETAIL_LAYOUT.frameWidth);
  const insets = useSafeAreaInsets();

  const [loading, setLoading] = useState(true);
  const [favorited, setFavorited] = useState(!!params.favorited);
  const [deal, setDeal] = useState<ProductDetailData>(() =>
    mapDealRouteToProductDetail({ route: params }),
  );

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!params.productId) {
        setLoading(false);
        return;
      }
      try {
        const [product, favCheck] = await Promise.all([
          productService.get(params.productId),
          favoriteService.checkProduct(params.productId).catch(() => ({ isFavorite: false })),
        ]);
        if (!mounted) return;
        const mapped = mapDealRouteToProductDetail({
          product,
          deal: {
            productId: params.productId,
            storeId: params.storeId,
            productName: product?.name,
            productImage: product?.images?.[0],
            category: String(product?.category || ''),
            dealDescription: params.dealDescription || product?.description,
            badgeLabel: params.badgeLabel,
            rewardPoints:
              params.rewardPoints != null ? Number(params.rewardPoints) : undefined,
          },
          route: {
            ...params,
            favorited: favCheck.isFavorite,
          },
        });
        setDeal(mapped);
        setFavorited(mapped.favorited);
      } catch {
        if (mounted) {
          setDeal(mapDealRouteToProductDetail({ route: params }));
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [
    params.productId,
    params.storeId,
    params.dealDescription,
    params.badgeLabel,
    params.rewardPoints,
  ]);

  const layout = PRODUCT_DETAIL_LAYOUT;

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) navigation.goBack();
  }, [navigation]);

  const toggleFavorite = useCallback(async () => {
    if (!params.productId) return;
    const next = !favorited;
    setFavorited(next);
    setDeal((prev) => ({ ...prev, favorited: next }));
    try {
      await favoriteService.toggleProduct(params.productId);
    } catch {
      setFavorited(!next);
      setDeal((prev) => ({ ...prev, favorited: !next }));
    }
  }, [favorited, params.productId]);

  const handleFindInStores = useCallback(() => {
    if (!params.productId) return;
    navigation.navigate('product-availability', { productId: params.productId });
  }, [navigation, params.productId]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: { flex: 1, backgroundColor: FIGMA_COLORS.screenBg },
        hero: { width: screenWidth, height: u(layout.heroHeight) },
        heroOverlay: {
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: u(layout.heroOverlayHeight),
        },
        body: {
          paddingHorizontal: u(layout.contentPadX),
          paddingTop: u(layout.bodyTopPad),
          paddingBottom: insets.bottom + u(40),
          backgroundColor: '#ffffff',
        },
        category: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(layout.categorySize),
          lineHeight: u(layout.categorySize),
          color: layout.categoryColor,
          textTransform: 'uppercase',
          marginBottom: u(layout.categoryToTitleGap),
        },
        title: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(layout.titleSize),
          lineHeight: u(33),
          color: layout.titleColor,
          marginBottom: u(layout.titleMarginBottom),
        },
        scrollContent: { backgroundColor: '#ffffff' },
        loader: { flex: 1, alignItems: 'center', justifyContent: 'center' },
      }),
    [insets.bottom, layout, screenWidth, u],
  );

  if (loading) {
    return (
      <View style={styles.root}>
        <StatusBar barStyle="light-content" />
        <TopDealsDetailSkeleton />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />

      <ScrollView
        style={{ zIndex: 1, flex: 1 }}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces
      >
        <View>
          <Image source={deal.heroImage} style={styles.hero} resizeMode="cover" />
          <LinearGradient
            colors={['rgba(0,0,0,0.71)', 'rgba(0,0,0,0)']}
            style={styles.heroOverlay}
          />
          <ProductDetailHeroHeader u={u} topInset={insets.top} onBack={handleBack} />
        </View>

        <View style={styles.body}>
          <ProductDetailBadges
            u={u}
            deal={deal}
            favorited={favorited}
            onToggleFavorite={toggleFavorite}
          />

          <Text style={styles.category}>{deal.category}</Text>
          <Text style={styles.title}>{deal.shortTitle}</Text>

          <ProductDetailPointsProgress u={u} deal={deal} />
          <ProductDetailRedemptionInfo u={u} deal={deal} />
          <ProductDetailChallengeCard u={u} deal={deal} />

          <ProductDetailSection
            u={u}
            title="Includes"
            items={deal.includes}
            Icon={PRODUCT_DETAIL_ICONS.includes}
            showLineChecks
          />
          <ProductDetailSection
            u={u}
            title="Excludes"
            items={deal.excludes}
            Icon={PRODUCT_DETAIL_ICONS.excludes}
            showLineChecks
          />
          <ProductDetailSection
            u={u}
            title="conditions"
            items={deal.conditions}
            Icon={PRODUCT_DETAIL_ICONS.conditions}
            showLineChecks
          />

          {params.productId ? (
            <View style={{ marginTop: u(24) }}>
              <ScanOrangeButton u={u} label="Find in stores" onPress={handleFindInStores} />
            </View>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}
