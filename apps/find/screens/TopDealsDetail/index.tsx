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

import { favoriteService, productService, searchService, storeProductConfigService } from '../../services';
import type { IProduct } from '@adipeli/shared-types/src/product';

import { FIGMA_COLORS } from '@/theme/figmaTheme';

import { FIGMA_FONT } from '@/theme/fonts';

import { ScanOrangeButton } from '@/screens/Scan/scanFigmaUi';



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

  const [deal, setDeal] = useState<ProductDetailData>(() =>

    mapDealRouteToProductDetail({ route: params, deal: params }),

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
            .getByProductId(params.productId)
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

            deal: params,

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

      }),

    [insets.bottom, layout, screenWidth, u],

  );



  const showBadgesRow =
    !!deal.discountBadge || !!deal.spendBadge || params.productId != null;
  const showPointsBlock = Number(deal.points) > 0;
  const showSpendProgress = deal.progressTarget > 0;
  const showChallenge = deal.challengeRedemptions > 0;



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

          {deal.heroImage ? (

            <Image source={deal.heroImage} style={styles.hero} resizeMode="cover" />

          ) : (

            <View

              style={[

                styles.hero,

                {

                  backgroundColor: '#FFF1E7',

                  alignItems: 'center',

                  justifyContent: 'center',

                },

              ]}

            >

              <Text

                style={{

                  fontFamily: FIGMA_FONT.semibold,

                  fontSize: u(72),

                  color: '#FE5200',

                  textTransform: 'uppercase',

                }}

              >

                {deal.shortTitle ? deal.shortTitle.trim().charAt(0) : ''}

              </Text>

            </View>

          )}

          <LinearGradient

            colors={['rgba(0,0,0,0.71)', 'rgba(0,0,0,0)']}

            style={styles.heroOverlay}

          />

          <ProductDetailHeroHeader u={u} topInset={insets.top} onBack={handleBack} />

        </View>



        <View style={styles.body}>

          {showBadgesRow ? (

            <ProductDetailBadges

              u={u}

              deal={deal}

              favorited={favorited}

              onToggleFavorite={toggleFavorite}

            />

          ) : null}



          {deal.category ? <Text style={styles.category}>{deal.category}</Text> : null}

          <Text style={styles.title}>{deal.shortTitle || deal.title}</Text>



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

