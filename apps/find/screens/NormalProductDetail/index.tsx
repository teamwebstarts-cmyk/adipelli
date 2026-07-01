import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Share,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TopDealsDetailSkeleton } from '@/components/skeleton';
import {
  mapNormalProductRouteToDetail,
  NORMAL_PRODUCT_DETAIL_COPY,
  NORMAL_PRODUCT_DETAIL_LAYOUT,
  PRODUCT_DETAIL_LAYOUT,
  ProductDetailDealInfoCard,
  ProductDetailDescriptionBlock,
  ProductDetailHeroCarousel,
  ProductDetailHeroHeader,
  ProductDetailPointsRow,
  ProductDetailSplitSectionTitle,
  ProductDetailStickyTitleBar,
  ProductDetailNormalHeader,
  type NormalProductDetailData,
} from '@/components/product-detail';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { useFavoriteProductIds } from '@/hooks/useFavoriteProductIds';
import { useToggleFavoriteProduct } from '@/hooks/query';
import { isProductFavorited, resolveFavoriteProductId } from '@/utils/favoriteProductId';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { favoriteService, productService, searchService, storeProductConfigService } from '../../services';
import type { IProduct } from '@adipeli/shared-types/src/product';

type RouteParams = {
  productId?: string;
  id?: string;
  storeId?: string;
  stationId?: string;
  productName?: string;
  title?: string;
  category?: string;
  dealPrice?: number | null;
  originalPrice?: number | null;
  productPrice?: number | null;
  dealDescription?: string;
  productDescription?: string;
  badgeLabel?: string;
  rewardPoints?: string | number;
  favorited?: boolean;
};

function mapSearchProductToEntity(raw: unknown): IProduct | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Record<string, unknown>;
  const name = typeof p.name === 'string' ? p.name.trim() : '';
  if (!name && !p._id && !p.productId) return null;
  return {
    _id: String(p._id ?? p.productId ?? ''),
    productId: String(p.productId ?? p._id ?? ''),
    name: name || 'Product',
    brand: typeof p.brand === 'string' ? p.brand : undefined,
    category: typeof p.category === 'string' ? p.category : undefined,
    description: typeof p.description === 'string' ? p.description : undefined,
    images: Array.isArray(p.images) ? (p.images as string[]) : undefined,
    price: typeof p.price === 'number' ? p.price : undefined,
  } as IProduct;
}

export default function NormalProductDetailScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const rawParams = (route.params || {}) as RouteParams;

  const params = useMemo(
    () => ({
      ...rawParams,
      productId: rawParams.productId || rawParams.id,
      storeId: rawParams.storeId || rawParams.stationId,
      productName: rawParams.productName || rawParams.title,
      originalPrice:
        rawParams.originalPrice != null
          ? rawParams.originalPrice
          : rawParams.productPrice != null
            ? rawParams.productPrice
            : undefined,
      favorited: rawParams.favorited,
    }),
    [rawParams],
  );

  const { u, screenWidth } = useFigmaScale(PRODUCT_DETAIL_LAYOUT.frameWidth);
  const insets = useSafeAreaInsets();
  const layout = PRODUCT_DETAIL_LAYOUT;
  const heroHeightPx = u(layout.heroHeight);
  const scrollY = useRef(new Animated.Value(0)).current;

  const [loading, setLoading] = useState(true);
  const [favorited, setFavorited] = useState(!!params.favorited);
  const { favoriteIdSet, data: favoriteProductsData } = useFavoriteProductIds();
  const toggleFavoriteMutation = useToggleFavoriteProduct();
  const favoriteProductKey = useMemo(
    () => resolveFavoriteProductId({ productId: params.productId }),
    [params.productId],
  );
  const [product, setProduct] = useState<NormalProductDetailData>(() =>
    mapNormalProductRouteToDetail({ route: params }),
  );

  useEffect(() => {
    let mounted = true;

    (async () => {
      if (!params.productId) {
        setLoading(false);
        return;
      }

      setLoading(true);

      try {
        const productPromise = Promise.all([
          productService.resolveByIdOrProductId(params.productId),
          searchService
            .getByProductId(params.productId, { skipLocation: true })
            .then((res) => mapSearchProductToEntity(res?.product))
            .catch(() => null),
        ]).then(([fromProducts, fromSearch]) => fromProducts ?? fromSearch);

        const configPromise =
          params.storeId && params.productId
            ? storeProductConfigService.get(params.storeId, params.productId).catch(() => null)
            : Promise.resolve(null);

        const favPromise = favoriteService.checkProduct(params.productId).catch(() => ({ isFavorite: false }));

        const [entity, storeConfig, favCheck] = await Promise.all([
          productPromise,
          configPromise,
          favPromise,
        ]);

        if (!mounted) return;

        const mapped = mapNormalProductRouteToDetail({
          product: entity ?? null,
          storeConfig,
          route: {
            ...params,
            favorited: favCheck.isFavorite,
          },
        });

        setProduct(mapped);
        setFavorited(mapped.favorited);
      } catch {
        if (mounted) {
          const fallback = mapNormalProductRouteToDetail({ route: params });
          setProduct(fallback);
          setFavorited(fallback.favorited);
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
    params.productName,
    params.category,
    params.dealPrice,
    params.originalPrice,
    params.dealDescription,
    params.productDescription,
    params.badgeLabel,
    params.rewardPoints,
  ]);

  useEffect(() => {
    if (favoriteProductsData === undefined || !favoriteProductKey) return;
    setFavorited((prev) =>
      isProductFavorited(
        favoriteIdSet,
        { productId: favoriteProductKey },
        prev,
      ),
    );
    setProduct((prev) => {
      const nextFavorited = isProductFavorited(
        favoriteIdSet,
        { productId: favoriteProductKey },
        prev.favorited,
      );
      return prev.favorited === nextFavorited ? prev : { ...prev, favorited: nextFavorited };
    });
  }, [favoriteProductsData, favoriteIdSet, favoriteProductKey]);

  const stickyTitleOpacity = scrollY.interpolate({
    inputRange: [28, 96],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });
  const inlineTitleOpacity = scrollY.interpolate({
    inputRange: [28, 96],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) navigation.goBack();
  }, [navigation]);

  const handleShare = useCallback(async () => {
    const title = product.shortTitle || product.title || 'this product';
    try {
      await Share.share({
        message: `${title} — check it out on FYNGO!`,
      });
    } catch {
      // dismissed
    }
  }, [product.shortTitle, product.title]);

  const toggleFavorite = useCallback(() => {
    if (!favoriteProductKey) return;
    setFavorited((prev) => {
      const next = !prev;
      void toggleFavoriteMutation.mutate({ productId: favoriteProductKey, favorited: next });
      setProduct((p) => (p.favorited === next ? p : { ...p, favorited: next }));
      return next;
    });
  }, [favoriteProductKey, toggleFavoriteMutation]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: { flex: 1, backgroundColor: FIGMA_COLORS.screenBg },
        heroFixed: {
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 5,
          width: screenWidth,
          height: heroHeightPx,
          backgroundColor: '#000',
        },
        heroOverlay: {
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: u(layout.heroOverlayHeight),
          pointerEvents: 'none',
        },
        stickyTitleBar: {
          position: 'absolute',
          top: heroHeightPx,
          left: 0,
          right: 0,
          zIndex: 8,
          backgroundColor: '#ffffff',
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: 'rgba(0,0,0,0.08)',
          paddingHorizontal: u(layout.contentPadX),
          paddingTop: u(10),
          paddingBottom: u(10),
        },
        body: {
          paddingHorizontal: u(layout.contentPadX),
          paddingTop: u(layout.bodyTopPad),
        },
        scrollContent: {
          backgroundColor: '#ffffff',
          paddingTop: heroHeightPx,
          paddingBottom: insets.bottom + u(40),
        },
      }),
    [heroHeightPx, insets.bottom, layout, screenWidth, u],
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

      <Animated.ScrollView
        style={StyleSheet.absoluteFillObject}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces
        scrollEventThrottle={16}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true },
        )}
      >
        <View style={styles.body}>
          <Animated.View style={{ opacity: inlineTitleOpacity }}>
            <ProductDetailNormalHeader
              u={u}
              category={product.category}
              title={product.shortTitle || product.title}
              favorited={favorited}
              onToggleFavorite={toggleFavorite}
            />
          </Animated.View>

          <ProductDetailPointsRow u={u} points={product.points} />

          {product.hasDeal && product.dealPrice != null ? (
            <View style={{ marginBottom: u(NORMAL_PRODUCT_DETAIL_LAYOUT.sectionGap) }}>
              <ProductDetailSplitSectionTitle
                u={u}
                titleBold={NORMAL_PRODUCT_DETAIL_COPY.dealInfoTitleBold}
                titleRegular={NORMAL_PRODUCT_DETAIL_COPY.dealInfoTitleRegular}
              />
              <ProductDetailDealInfoCard
                u={u}
                badge={product.dealBadge}
                dealPrice={product.dealPrice}
                originalPrice={product.originalPrice}
                caption={product.dealCaption}
              />
            </View>
          ) : null}

          {product.productDescription ? (
            <View>
              <ProductDetailSplitSectionTitle
                u={u}
                titleBold={NORMAL_PRODUCT_DETAIL_COPY.descriptionTitleBold}
                titleRegular={NORMAL_PRODUCT_DETAIL_COPY.descriptionTitleRegular}
              />
              <ProductDetailDescriptionBlock u={u} body={product.productDescription} />
            </View>
          ) : null}
        </View>
      </Animated.ScrollView>

      <View style={styles.heroFixed}>
        <ProductDetailHeroCarousel
          u={u}
          width={screenWidth}
          height={PRODUCT_DETAIL_LAYOUT.heroHeight}
          images={product.heroImages}
          fallbackLetter={product.shortTitle ? product.shortTitle.trim().charAt(0) : ''}
          fallbackId={product.id}
        />
        <LinearGradient
          colors={['rgba(0,0,0,0.71)', 'rgba(0,0,0,0)']}
          style={styles.heroOverlay}
        />
      </View>

      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 12 }} pointerEvents="box-none">
        <ProductDetailHeroHeader
          u={u}
          topInset={insets.top}
          onBack={handleBack}
          onShare={handleShare}
        />
      </View>

      <Animated.View
        style={[styles.stickyTitleBar, { opacity: stickyTitleOpacity }]}
        pointerEvents="box-none"
      >
        <ProductDetailStickyTitleBar
          u={u}
          title={product.shortTitle || product.title}
          favorited={favorited}
          onToggleFavorite={toggleFavorite}
        />
      </Animated.View>
    </View>
  );
}
