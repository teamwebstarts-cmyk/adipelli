import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {

  Animated,

  Pressable,

  Share,

  StatusBar,

  StyleSheet,

  Text,

  View,

} from 'react-native';

import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';

import { LinearGradient } from 'expo-linear-gradient';

import { useSafeAreaInsets } from 'react-native-safe-area-context';



import { TopDealsDetailSkeleton } from '@/components/skeleton';
import {
  mapDealRouteToProductDetail,
  PRODUCT_DETAIL_ICONS,
  PRODUCT_DETAIL_LAYOUT,
  ProductDetailBadges,
  ProductDetailChallengeCard,
  ProductDetailHeroCarousel,
  ProductDetailHeroHeader,
  ProductDetailStickyTitleBar,
  ProductDetailPointsProgress,
  ProductDetailRedemptionInfo,
  ProductDetailSection,
  type ProductDetailData,
} from '@/components/product-detail';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { useFavoriteProductIds } from '@/hooks/useFavoriteProductIds';
import { useToggleFavoriteProduct } from '@/hooks/query';
import { isProductFavorited, resolveFavoriteProductId } from '@/utils/favoriteProductId';
import { favoriteService, productService, searchService, storeProductConfigService, promoProductService } from '../../services';
import type { IProduct } from '@adipeli/shared-types/src/product';
import type { IPromoProduct } from '@adipeli/shared-types/src/promoProduct';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { normalDetailParamsFromRoute } from '@/utils/productDetailNav';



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
  minSpend?: number | null;
  savingsPercent?: number | null;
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

export default function TopDealsDetailScreen() {

  const navigation = useNavigation<any>();

  const route = useRoute<any>();

  const rawParams = (route.params || {}) as RouteParams;

  const params = useMemo(
    () => ({
      ...rawParams,
      productId: rawParams.productId || rawParams.id,
      storeId: rawParams.storeId || rawParams.stationId,
      productName: rawParams.productName || rawParams.title,
      dealDescription:
        rawParams.dealDescription || rawParams.productDescription || undefined,
      originalPrice:
        rawParams.originalPrice != null
          ? rawParams.originalPrice
          : rawParams.productPrice != null
            ? rawParams.productPrice
            : undefined,
      dealPrice:
        rawParams.dealPrice != null ? rawParams.dealPrice : undefined,
      favorited: rawParams.favorited,
    }),
    [rawParams],
  );

  const { u, screenWidth } = useFigmaScale(PRODUCT_DETAIL_LAYOUT.frameWidth);

  const insets = useSafeAreaInsets();



  const [loading, setLoading] = useState(true);

  const [favorited, setFavorited] = useState(!!params.favorited);
  const { favoriteIdSet, data: favoriteProductsData } = useFavoriteProductIds();
  const toggleFavoriteMutation = useToggleFavoriteProduct();
  const favoriteProductKey = useMemo(
    () => resolveFavoriteProductId({ productId: params.productId }),
    [params.productId],
  );

  /**
   * Locked decision Q2: Hunt every product-detail open and gate it with
   * `promoProductService.getByProductId` + `FyngoEmptyState`. We track three
   * states so the gate result is explicit and re-runnable.
   *   - `gate === "pending"` — initial / re-fetching
   *   - `gate === "active"` — an active promo exists, render the rich detail
   *   - `gate === "none"`   — no active promo for this product, render empty
   *                           state with the FYNGO mascot instead.
   */
  const [gate, setGate] = useState<"pending" | "active" | "none">("pending");
  const [activePromo, setActivePromo] = useState<IPromoProduct | null>(null);

  const [deal, setDeal] = useState<ProductDetailData>(() =>
    mapDealRouteToProductDetail({
      route: params,
      deal: {
        ...params,
        rewardPoints: params.rewardPoints != null ? Number(params.rewardPoints) : undefined,
      },
    }),
  );

  // The fetch logic is wrapped in a callback so `useFocusEffect` can
  // re-run it whenever the screen regains focus — this is how the
  // progress bar refreshes after a receipt scan without us having to
  // wire a deep-link callback.
  const loadAll = useCallback(async () => {
    let mounted = true;

    (async () => {

      if (!params.productId) {

        setGate("none");
        setLoading(false);

        return;

      }

      setLoading(true);
      setGate("pending");

      // Q2 gate: if no active promo exists for this product, render the
      // FyngoEmptyState and skip all the rich-detail work below. The
      // `gate === "active"` state is also the single source of truth
      // for whether the coin UI (points, challenge card) is rendered —
      // so a server-side promo failure that leaves us without an
      // `IPromoProduct` must keep the gate at "none" / "pending" and
      // not silently fall through to "active".
      let promo: IPromoProduct | null = null;
      try {
        promo = await promoProductService.getByProductId(params.productId);
        if (!mounted) return;
        if (!promo) {
          setActivePromo(null);
          setGate("none");
          setLoading(false);
          return;
        }
        setActivePromo(promo);
        setGate("active");
      } catch (e) {
        // Never show coin UI for a route we can't verify has an active
        // promo. Log for ops and bail to the empty state.
        // eslint-disable-next-line no-console
        console.warn('[TopDealsDetail] promo gate failed', e);
        if (!mounted) return;
        setActivePromo(null);
        setGate("none");
        setLoading(false);
        return;
      }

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

            ? storeProductConfigService

              .get(params.storeId, params.productId)

              .catch(() => null)

            : Promise.resolve(null);

        const favPromise = favoriteService

          .checkProduct(params.productId)

          .catch(() => ({ isFavorite: false }));



        const [product, storeConfig, favCheck] = await Promise.all([

          productPromise,

          configPromise,

          favPromise,

        ]);

        // Fetch the user's cached progress for this promo in parallel so the
        // mapper can populate the spend-progress bar. Best-effort: a 404 or
        // network failure is silently ignored and the bar starts at 0.
        const progressPromise = promo
          ? promoProductService.getMyProgress(String(promo._id)).catch(() => null)
          : Promise.resolve(null);



        if (!mounted) return;

        const promoProgress = await progressPromise.then((p) =>
          p
            ? {
              currentSpend: Number(p.currentSpend ?? 0),
              spendThreshold: Number(p.spendThreshold ?? 0),
              totalProgressPercent: Number(p.totalProgressPercent ?? 0),
              claimsUsed: Number(p.claimsUsed ?? 0),
              maxClaims: Number(p.maxClaims ?? 0),
              coinReward: Number(p.coinReward ?? 0),
              totalEarned: Number(p.totalEarned ?? 0),
              isComplete: Boolean(p.isComplete),
            }
            : null,
        );

        if (!mounted) return;



        const mapped = mapDealRouteToProductDetail({

          product: product ?? null,

          storeConfig,

          deal: {
            productId: params.productId,
            storeId: params.storeId,
            productName: params.productName,
            category: params.category,
            dealPrice: params.dealPrice,

            originalPrice: params.originalPrice,

            dealDescription: params.dealDescription,

            badgeLabel: params.badgeLabel,

            rewardPoints:

              params.rewardPoints != null ? Number(params.rewardPoints) : undefined,

            minSpend: params.minSpend,

            savingsPercent: params.savingsPercent,

          },

          // Q2 gate result feeds into the mapper so the detail is promo-aware.
          promo: promo,
          promoProgress,

          route: {

            ...params,

            favorited: favCheck.isFavorite,

          },

        });

        setDeal(mapped);

        setFavorited(mapped.favorited);

      } catch {

        if (mounted) {

          const fallback = mapDealRouteToProductDetail({
            route: params,
            deal: {
              ...params,
              rewardPoints: params.rewardPoints != null ? Number(params.rewardPoints) : undefined,
            },
          });

          setDeal(fallback);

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

    params.badgeLabel,

    params.rewardPoints,

    params.minSpend,

    params.savingsPercent,

  ]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (gate !== 'none') return;
    const normalParams = normalDetailParamsFromRoute({
      productId: params.productId ?? '',
      storeId: params.storeId,
      productName: params.productName,
      category: params.category,
      dealPrice: params.dealPrice,
      originalPrice: params.originalPrice,
      dealDescription: params.dealDescription,
      badgeLabel: params.badgeLabel,
      rewardPoints: params.rewardPoints,
      favorited: params.favorited,
    });
    if (!normalParams) {
      if (navigation.canGoBack()) navigation.goBack();
      return;
    }
    navigation.replace('normal-product-detail', normalParams);
  }, [gate, navigation, params]);

  // Re-fetch the progress (and the rest of the screen) every time the
  // screen regains focus. This is the cheapest way to reflect a
  // freshly-scanned receipt without plumbing callbacks through the
  // navigation tree.
  useFocusEffect(
    useCallback(() => {
      void loadAll();
    }, [loadAll]),
  );

  useEffect(() => {
    if (favoriteProductsData === undefined || !favoriteProductKey) return;
    setFavorited((prev) =>
      isProductFavorited(
        favoriteIdSet,
        { productId: favoriteProductKey },
        prev,
      ),
    );
    setDeal((prev) => {
      const nextFavorited = isProductFavorited(
        favoriteIdSet,
        { productId: favoriteProductKey },
        prev.favorited,
      );
      return prev.favorited === nextFavorited ? prev : { ...prev, favorited: nextFavorited };
    });
  }, [favoriteProductsData, favoriteIdSet, favoriteProductKey]);

  const layout = PRODUCT_DETAIL_LAYOUT;
  const heroHeightPx = u(layout.heroHeight);
  const scrollY = useRef(new Animated.Value(0)).current;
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
  const inlineHeaderOpacity = scrollY.interpolate({
    inputRange: [12, 72],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  const handleBack = useCallback(() => {

    if (navigation.canGoBack()) navigation.goBack();

  }, [navigation]);

  const handleShare = useCallback(async () => {
    const title = deal.shortTitle || deal.title || 'this promo';
    try {
      await Share.share({
        message: `${title} — check out this promo on FYNGO!`,
      });
    } catch {
      // user dismissed
    }
  }, [deal.shortTitle, deal.title]);

  const toggleFavorite = useCallback(() => {
    if (!favoriteProductKey) return;
    setFavorited((prev) => {
      const next = !prev;
      void toggleFavoriteMutation.mutate({ productId: favoriteProductKey, favorited: next });
      setDeal((d) => (d.favorited === next ? d : { ...d, favorited: next }));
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

          paddingBottom: u(24),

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

        scrollContent: {
          backgroundColor: '#ffffff',
          paddingTop: heroHeightPx,
          paddingBottom: insets.bottom + u(40),
        },

        emptyWrap: {
          backgroundColor: FIGMA_COLORS.screenBg,
          paddingTop: insets.top,
          paddingHorizontal: u(layout.contentPadX),
          paddingBottom: insets.bottom + u(40),
        },
        emptyBackRow: {
          flexDirection: 'row',
          alignItems: 'center',
          paddingTop: u(16),
        },
        emptyBackButton: {
          backgroundColor: '#ffffff',
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 1,
          borderColor: '#ffe6d5',
        },
        emptyBackArrow: {
          fontSize: u(24),
          lineHeight: u(24),
          color: '#0f172a',
        },

      }),

    [heroHeightPx, insets.bottom, layout, screenWidth, u],

  );



  const showBadgesRow =
    !!deal.discountBadge || !!deal.spendBadge || params.productId != null;
  // Coin UI on the detail screen is reserved for active promos. The
  // `gate` state tracks whether the route's underlying product has a
  // matching active promo record; when not, the screen renders the
  // empty state below instead of any coin-shaped UI.
  const isPromoActive = gate === 'active';
  const showPointsBlock = isPromoActive && Number(deal.points) > 0;
  const showSpendProgress = isPromoActive;
  const showChallenge = isPromoActive;

  if (loading) {

    return (

      <View style={styles.root}>

        <StatusBar barStyle="light-content" />

        <TopDealsDetailSkeleton />

      </View>

    );

  }

  // No active promo — fall through to normal product detail (brief skeleton while replacing).
  if (gate === 'none') {
    return (
      <View style={styles.root}>
        <StatusBar barStyle="dark-content" />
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

          <Animated.View style={{ opacity: inlineHeaderOpacity }}>
            {showBadgesRow ? (
              <ProductDetailBadges
                u={u}
                deal={deal}
                favorited={favorited}
                onToggleFavorite={toggleFavorite}
              />
            ) : null}

            {deal.category ? <Text style={styles.category}>{deal.category}</Text> : null}
          </Animated.View>

          <Animated.Text
            style={[styles.title, { opacity: inlineTitleOpacity }]}
            numberOfLines={2}
            ellipsizeMode="clip"
          >
            {deal.shortTitle || deal.title}
          </Animated.Text>

          {showPointsBlock ? (
            <ProductDetailPointsProgress
              u={u}
              deal={deal}
              showProgressBar={showSpendProgress}
            />
          ) : null}

          <ProductDetailRedemptionInfo u={u} deal={deal} />

          {showChallenge ? (
            <ProductDetailChallengeCard u={u} deal={deal} />
          ) : null}

          {deal.includes.length > 0 ? (
            <ProductDetailSection
              u={u}
              title="Includes"
              items={deal.includes}
              Icon={PRODUCT_DETAIL_ICONS.includes}
              showLineChecks
            />
          ) : null}

          {deal.excludes.length > 0 ? (
            <ProductDetailSection
              u={u}
              title="Excludes"
              items={deal.excludes}
              Icon={PRODUCT_DETAIL_ICONS.excludes}
              showLineChecks
            />
          ) : null}

          {deal.conditions.length > 0 ? (
            <ProductDetailSection
              u={u}
              title="conditions"
              items={deal.conditions}
              Icon={PRODUCT_DETAIL_ICONS.conditions}
              showLineChecks
            />
          ) : null}

        </View>

      </Animated.ScrollView>

      <View style={styles.heroFixed}>
        <ProductDetailHeroCarousel
          u={u}
          width={screenWidth}
          height={PRODUCT_DETAIL_LAYOUT.heroHeight}
          images={deal.heroImages}
          fallbackLetter={deal.shortTitle ? deal.shortTitle.trim().charAt(0) : ''}
          fallbackId={deal.id}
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
          title={deal.shortTitle || deal.title}
          spendBadge={deal.spendBadge || undefined}
          favorited={favorited}
          onToggleFavorite={toggleFavorite}
        />
      </Animated.View>

    </View>

  );

}

