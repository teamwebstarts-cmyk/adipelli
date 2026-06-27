import React from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PRODUCT_CARD_LAYOUT } from '@/components/product/productCardAssets';
import { SHOP_PRODUCT_CARD_LAYOUT } from '@/components/product/shopProductCardAssets';
import { PRODUCT_DETAIL_LAYOUT } from '@/components/product-detail/productDetailAssets';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { AuthCardBackground } from '@/screens/Auth/authFigmaUi';
import { HOME_ASSETS, HOME_LAYOUT } from '@/screens/Dashboard/figma/homeScreenAssets';

import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';

import { FyngoShimmerBone } from './FyngoShimmer';

type ScaleFn = (n: number) => number;

function ProductCardSkeleton({ u }: { u: ScaleFn }) {
  const layout = PRODUCT_CARD_LAYOUT;
  return (
    <View
      style={{
        width: u(layout.gridWidth),
        height: u(layout.height),
        borderRadius: u(layout.radius),
        borderWidth: 1,
        borderColor: layout.borderColor,
        backgroundColor: '#fefefe',
        padding: u(layout.padding),
        marginBottom: u(layout.gridRowGap),
      }}
    >
      <FyngoShimmerBone
        width="100%"
        height={u(layout.gridImageHeight)}
        borderRadius={u(layout.imageRadius)}
        style={{ marginBottom: u(8) }}
      />
      <FyngoShimmerBone width="70%" height={u(12)} borderRadius={u(4)} style={{ marginBottom: u(6) }} />
      <FyngoShimmerBone width="45%" height={u(10)} borderRadius={u(4)} />
    </View>
  );
}

function StoreCardSkeleton({ u }: { u: ScaleFn }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        padding: u(14),
        borderRadius: u(16),
        borderWidth: 1,
        borderColor: '#ffe6d5',
        backgroundColor: '#ffffff',
        marginBottom: u(12),
      }}
    >
      <FyngoShimmerBone width={u(56)} height={u(56)} borderRadius={u(12)} />
      <View style={{ flex: 1, marginLeft: u(12) }}>
        <FyngoShimmerBone width="65%" height={u(14)} borderRadius={u(4)} style={{ marginBottom: u(8) }} />
        <FyngoShimmerBone width="40%" height={u(10)} borderRadius={u(4)} style={{ marginBottom: u(8) }} />
        <View style={{ flexDirection: 'row', gap: u(8) }}>
          <FyngoShimmerBone width={u(48)} height={u(20)} borderRadius={u(10)} />
          <FyngoShimmerBone width={u(56)} height={u(20)} borderRadius={u(10)} />
        </View>
      </View>
    </View>
  );
}

export function TrendingProductSkeleton({ u }: { u: ScaleFn }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        padding: u(12),
        borderRadius: u(16),
        borderWidth: 1,
        borderColor: '#ffe6d5',
        backgroundColor: '#ffffff',
        marginBottom: u(12),
      }}
    >
      <FyngoShimmerBone width={u(72)} height={u(72)} borderRadius={u(12)} />
      <View style={{ flex: 1, marginLeft: u(12) }}>
        <FyngoShimmerBone width="75%" height={u(14)} borderRadius={u(4)} style={{ marginBottom: u(8) }} />
        <FyngoShimmerBone width="50%" height={u(10)} borderRadius={u(4)} style={{ marginBottom: u(8) }} />
        <FyngoShimmerBone width={u(64)} height={u(22)} borderRadius={u(11)} />
      </View>
      <FyngoShimmerBone width={u(28)} height={u(28)} borderRadius={u(14)} />
    </View>
  );
}

const CATEGORY_SKELETON_STYLES = [
  { borderColor: '#ffe6d5', gradient: ['#fefefe', '#fff3ea'] as const },
  { borderColor: '#d3f3ff', gradient: ['#fefefe', '#f0f9ff'] as const },
  { borderColor: '#ffe0f0', gradient: ['#fefefe', '#fff5f8'] as const },
  { borderColor: '#e5f5e8', gradient: ['#fefefe', '#f3fff5'] as const },
  { borderColor: '#ffe6d5', gradient: ['#fefefe', '#fff8f0'] as const },
] as const;

export function HomeCategoryChipSkeleton({ u, index = 0 }: { u: ScaleFn; index?: number }) {
  const { width, height, radius } = HOME_LAYOUT.categoryCardSize;
  const style = CATEGORY_SKELETON_STYLES[index % CATEGORY_SKELETON_STYLES.length];

  return (
    <View
      style={{
        width: u(width),
        height: u(height),
        borderRadius: u(radius),
        borderWidth: 1,
        borderColor: style.borderColor,
        marginRight: u(8),
        overflow: 'hidden',
      }}
    >
      <LinearGradient
        colors={[...style.gradient]}
        style={[StyleSheet.absoluteFillObject, { borderRadius: u(radius) }]}
      />
      <View style={{ alignItems: 'center', paddingTop: u(14) }}>
        <FyngoShimmerBone
          tone="warm"
          width={u(35.38)}
          height={u(32.65)}
          borderRadius={u(8)}
          style={{ marginBottom: u(6), backgroundColor: 'rgba(255, 255, 255, 0.55)' }}
        />
        <FyngoShimmerBone
          tone="warm"
          width={u(48)}
          height={u(10)}
          borderRadius={u(5)}
          style={{ backgroundColor: 'rgba(255, 255, 255, 0.45)' }}
        />
      </View>
    </View>
  );
}

/** Promo banner carousel placeholder while feed banners load. */
export function HomeBannerSkeleton({
  u,
  contentWidth,
  style,
}: {
  u: ScaleFn;
  contentWidth: number;
  style?: object;
}) {
  return (
    <View
      style={[
        {
          width: contentWidth,
          height: u(HOME_LAYOUT.bannerHeight),
          borderRadius: u(HOME_LAYOUT.bannerRadius),
          overflow: 'hidden',
          alignSelf: 'center',
          position: 'relative',
        },
        style,
      ]}
    >
      <FyngoShimmerBone
        width="100%"
        height={u(HOME_LAYOUT.bannerHeight)}
        borderRadius={u(HOME_LAYOUT.bannerRadius)}
      />
      <View
        style={{
          position: 'absolute',
          bottom: u(8),
          alignSelf: 'center',
          left: 0,
          right: 0,
          alignItems: 'center',
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: u(6),
            backgroundColor: 'rgba(255,255,255,0.85)',
            paddingHorizontal: u(8),
            paddingVertical: u(4),
            borderRadius: u(100),
          }}
        >
          {[1, 2, 3].map((i) => (
            <FyngoShimmerBone
              key={i}
              width={i === 1 ? u(20) : u(6)}
              height={u(6)}
              borderRadius={u(3)}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

/** Nearby store card placeholders while stations load. */
export function HomeStoreCardListSkeleton({ u, count = 2 }: { u: ScaleFn; count?: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <StoreCardSkeleton key={`home-store-${i}`} u={u} />
      ))}
    </>
  );
}

/** Shop by Categories — horizontal chip row while feed loads. */
export function HomeCategoryRowSkeleton({
  u,
  count = 5,
  contentContainerStyle,
}: {
  u: ScaleFn;
  count?: number;
  contentContainerStyle?: object;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={contentContainerStyle}
    >
      {Array.from({ length: count }, (_, i) => (
        <HomeCategoryChipSkeleton key={`home-cat-${i}`} u={u} index={i} />
      ))}
    </ScrollView>
  );
}

/** Home dashboard — location, search, categories, banner, deals carousel, stores. */
export function HomeScreenSkeleton() {
  const { u, screenWidth, sx } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const padX = u(HOME_LAYOUT.contentPadX);
  const contentWidth = u(HOME_LAYOUT.contentWidth);
  const headerBgHeight = u(HOME_LAYOUT.headerBgHeight) + insets.top;

  return (
    <View style={{ flex: 1, backgroundColor: FIGMA_COLORS.screenBg }}>
      <View style={[StyleSheet.absoluteFillObject, { backgroundColor: '#ffffff' }]}>
        <Image
          source={HOME_ASSETS.headerBg}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: screenWidth,
            height: headerBgHeight,
          }}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
        />
        <TopToMiddleBg
          width={screenWidth}
          height={headerBgHeight}
          preserveAspectRatio="none"
          style={{ position: 'absolute', top: 0, left: 0 }}
        />
        <AuthCardBackground screenW={screenWidth} sx={sx} />
      </View>

      <View
        style={{
          height: headerBgHeight,
          paddingTop: insets.top + u(HOME_LAYOUT.headerContentTop),
          paddingHorizontal: padX,
        }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: u(16) }}>
          <FyngoShimmerBone width={u(160)} height={u(16)} borderRadius={u(6)} />
          <FyngoShimmerBone width={u(74)} height={u(35)} borderRadius={u(20)} />
        </View>
        <FyngoShimmerBone width="100%" height={u(HOME_LAYOUT.searchHeight)} borderRadius={u(HOME_LAYOUT.searchRadius)} style={{ marginBottom: u(20) }} />
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: padX, paddingTop: u(20), paddingBottom: insets.bottom + u(32) }}>
        <HomeBannerSkeleton u={u} contentWidth={contentWidth} style={{ marginBottom: u(24) }} />

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: u(12) }}>
          <FyngoShimmerBone width={u(160)} height={u(18)} borderRadius={u(4)} />
          <FyngoShimmerBone width={u(60)} height={u(14)} borderRadius={u(4)} />
        </View>
        <HomeCategoryRowSkeleton u={u} contentContainerStyle={{ marginBottom: u(24) }} />

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: u(12) }}>
          <FyngoShimmerBone width={u(100)} height={u(18)} borderRadius={u(4)} />
          <FyngoShimmerBone width={u(60)} height={u(14)} borderRadius={u(4)} />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: u(12), marginBottom: u(24) }}>
          {[1, 2, 3].map((i) => (
            <View key={i} style={{ width: u(PRODUCT_CARD_LAYOUT.carouselWidth) }}>
              <FyngoShimmerBone width="100%" height={u(PRODUCT_CARD_LAYOUT.height)} borderRadius={u(15)} />
            </View>
          ))}
        </ScrollView>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: u(12) }}>
          <FyngoShimmerBone width={u(120)} height={u(18)} borderRadius={u(4)} />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: u(8), marginBottom: u(16) }}>
          {[1, 2, 3, 4].map((i) => (
            <FyngoShimmerBone key={i} width={u(64)} height={u(28)} borderRadius={u(14)} />
          ))}
        </ScrollView>

        <HomeStoreCardListSkeleton u={u} count={3} />
      </ScrollView>
    </View>
  );
}

/** Search screen — header + search bar + store + trending sections. */
export function SearchScreenSkeleton() {
  const { u, screenWidth } = useFigmaScale(428);
  const insets = useSafeAreaInsets();
  const padX = u(22);

  return (
    <View style={{ flex: 1, backgroundColor: FIGMA_COLORS.screenBg }}>
      <TopToMiddleBg
        width={screenWidth}
        height={u(280) + insets.top}
        preserveAspectRatio="none"
        style={{ position: 'absolute', top: 0, left: 0 }}
      />
      <View style={{ paddingTop: insets.top + u(16), paddingHorizontal: padX }}>
        <FyngoShimmerBone width={u(35)} height={u(35)} borderRadius={u(10)} style={{ marginBottom: u(12) }} />
        <FyngoShimmerBone width={u(120)} height={u(28)} borderRadius={u(6)} style={{ marginBottom: u(20) }} />
        <FyngoShimmerBone width="100%" height={u(52)} borderRadius={u(12)} style={{ marginBottom: u(28) }} />

        <FyngoShimmerBone width={u(180)} height={u(16)} borderRadius={u(4)} style={{ marginBottom: u(16) }} />
        <StoreCardSkeleton u={u} />
        <StoreCardSkeleton u={u} />

        <FyngoShimmerBone width={u(200)} height={u(16)} borderRadius={u(4)} style={{ marginTop: u(20), marginBottom: u(16) }} />
        <TrendingProductSkeleton u={u} />
        <TrendingProductSkeleton u={u} />
        <TrendingProductSkeleton u={u} />
      </View>
    </View>
  );
}

export function SearchContentSkeleton({ u }: { u: ScaleFn }) {
  return (
    <View style={{ marginTop: u(12) }}>
      <FyngoShimmerBone width={u(180)} height={u(16)} borderRadius={u(4)} style={{ marginBottom: u(16) }} />
      <StoreCardSkeleton u={u} />
      <StoreCardSkeleton u={u} />

      <FyngoShimmerBone width={u(200)} height={u(16)} borderRadius={u(4)} style={{ marginTop: u(20), marginBottom: u(16) }} />
      <TrendingProductSkeleton u={u} />
      <TrendingProductSkeleton u={u} />
      <TrendingProductSkeleton u={u} />
    </View>
  );
}


function ShopProductCardSkeleton({ u }: { u: ScaleFn }) {
  const layout = SHOP_PRODUCT_CARD_LAYOUT;
  return (
    <View
      style={{
        width: u(layout.width),
        height: u(layout.height),
        borderRadius: u(layout.radius),
        borderWidth: layout.borderWidth,
        borderColor: layout.borderColor,
        backgroundColor: layout.background,
        padding: u(layout.padding),
      }}
    >
      <FyngoShimmerBone
        width="100%"
        height={u(layout.imageHeight)}
        borderRadius={u(layout.imageRadius)}
        style={{ marginBottom: u(8) }}
      />
      <FyngoShimmerBone width="55%" height={u(10)} borderRadius={u(4)} style={{ marginBottom: u(6) }} />
      <FyngoShimmerBone width="80%" height={u(12)} borderRadius={u(4)} style={{ marginBottom: u(8) }} />
      <FyngoShimmerBone width="40%" height={u(14)} borderRadius={u(4)} />
    </View>
  );
}

/** Shop detail — 2-column product grid while inventory loads. */
export function ShopDetailProductsSkeleton({ u, rows = 2 }: { u: ScaleFn; rows?: number }) {
  return (
    <>
      {Array.from({ length: rows }, (_, rowIndex) => (
        <View
          key={`shop-skeleton-row-${rowIndex}`}
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            marginBottom: u(12),
          }}
        >
          <ShopProductCardSkeleton u={u} />
          <ShopProductCardSkeleton u={u} />
        </View>
      ))}
    </>
  );
}

/** Top deals list — 2-column product grid. */
export function TopDealsListSkeleton() {
  const { u, screenWidth } = useFigmaScale(428);
  const insets = useSafeAreaInsets();
  const padX = u(22);

  return (
    <View style={{ flex: 1, backgroundColor: FIGMA_COLORS.screenBg }}>
      <TopToMiddleBg
        width={screenWidth}
        height={u(200)} preserveAspectRatio="none"
        style={{ position: 'absolute', top: 0, left: 0 }}
      />
      <View style={{ paddingTop: insets.top + u(16), paddingHorizontal: padX }}>
        <FyngoShimmerBone width={u(35)} height={u(35)} borderRadius={u(10)} style={{ marginBottom: u(12) }} />
        <FyngoShimmerBone width={u(140)} height={u(28)} borderRadius={u(6)} style={{ marginBottom: u(20) }} />
        <FyngoShimmerBone width="100%" height={u(52)} borderRadius={u(12)} style={{ marginBottom: u(16) }} />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: u(10), marginBottom: u(16) }}
        >
          {[72, 88, 96, 72].map((w, i) => (
            <FyngoShimmerBone key={i} width={u(w)} height={u(40)} borderRadius={u(8)} />
          ))}
        </ScrollView>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <ProductCardSkeleton key={i} u={u} />
          ))}
        </View>
      </View>
    </View>
  );
}

/** Horizontal carousel of 3 trending product card skeletons, used by the Home screen
 *  on first load when `topDeals` is still empty. The real `ProductCardCarousel` is
 *  rendered once data arrives, so the layout never shifts. */
export function TopDealsCarouselSkeleton({ u, padX = 0, count = 3 }: { u: ScaleFn; padX?: number; count?: number }) {
  const cardW = u(180);
  const cardH = u(220);
  const gap = u(12);
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingLeft: padX, paddingRight: padX, gap }}
    >
      {Array.from({ length: count }).map((_, i) => (
        <View key={i} style={{ width: cardW, height: cardH }}>
          <FyngoShimmerBone width="100%" height={u(120)} borderRadius={u(12)} style={{ marginBottom: u(8) }} />
          <FyngoShimmerBone width="80%" height={u(12)} borderRadius={u(4)} style={{ marginBottom: u(6) }} />
          <FyngoShimmerBone width="55%" height={u(12)} borderRadius={u(4)} style={{ marginBottom: u(10) }} />
          <FyngoShimmerBone width={u(70)} height={u(20)} borderRadius={u(10)} />
        </View>
      ))}
    </ScrollView>
  );
}

/** Product detail — hero image + badges + sections. */
export function TopDealsDetailSkeleton() {
  const { u, screenWidth } = useFigmaScale(PRODUCT_DETAIL_LAYOUT.frameWidth);
  const insets = useSafeAreaInsets();
  const layout = PRODUCT_DETAIL_LAYOUT;
  const padX = u(layout.contentPadX);

  return (
    <View style={{ flex: 1, backgroundColor: FIGMA_COLORS.screenBg }}>
      <FyngoShimmerBone width={screenWidth} height={u(layout.heroHeight)} borderRadius={0} />
      <View style={{ paddingHorizontal: padX, paddingTop: u(layout.bodyTopPad), paddingBottom: insets.bottom + u(40) }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: u(16) }}>
          <FyngoShimmerBone width={u(80)} height={u(28)} borderRadius={u(14)} />
          <FyngoShimmerBone width={u(36)} height={u(36)} borderRadius={u(18)} />
        </View>
        <FyngoShimmerBone width={u(80)} height={u(12)} borderRadius={u(4)} style={{ marginBottom: u(8) }} />
        <FyngoShimmerBone width="85%" height={u(24)} borderRadius={u(6)} style={{ marginBottom: u(20) }} />
        <FyngoShimmerBone width="100%" height={u(80)} borderRadius={u(16)} style={{ marginBottom: u(16) }} />
        <FyngoShimmerBone width="100%" height={u(100)} borderRadius={u(16)} style={{ marginBottom: u(24) }} />

        {[1, 2, 3].map((i) => (
          <View key={i} style={{ marginBottom: u(20) }}>
            <FyngoShimmerBone width={u(100)} height={u(16)} borderRadius={u(4)} style={{ marginBottom: u(12) }} />
            <FyngoShimmerBone width="100%" height={u(14)} borderRadius={u(4)} style={{ marginBottom: u(8) }} />
            <FyngoShimmerBone width="90%" height={u(14)} borderRadius={u(4)} style={{ marginBottom: u(8) }} />
            <FyngoShimmerBone width="75%" height={u(14)} borderRadius={u(4)} />
          </View>
        ))}
      </View>
    </View>
  );
}

function WalletShimmerCard({
  u,
  height,
  borderRadius = 15,
  style,
}: {
  u: ScaleFn;
  height: number;
  borderRadius?: number;
  style?: { marginBottom?: number; width?: number };
}) {
  return (
    <FyngoShimmerBone
      width={u(WALLET_SKELETON_LAYOUT.contentWidth)}
      height={u(height)}
      borderRadius={u(borderRadius)}
      style={style as any}
    />
  );
}

const WALLET_SKELETON_LAYOUT = {
  frameWidth: 428,
  contentPadX: 21.64,
  contentWidth: 385,
  headerGradientHeight: 395.523,
  titleSize: 24,
  balanceCardHeight: 131.661,
  actionCardWidth: 180,
  actionCardHeight: 93.639,
  cardRadius: 15,
  payoutCardHeight: 230,
  transactionsCardHeight: 280,
  withdrawLinkHeight: 60,
  limitsCardHeight: 240,
  transactionRowHeight: 91.512,
  transactionIconSize: 37.73,
} as const;

/** Wallet screen — balance + quick actions + payout + transactions + limits. */
export function WalletScreenSkeleton() {
  const { u, screenWidth } = useFigmaScale(WALLET_SKELETON_LAYOUT.frameWidth);
  const insets = useSafeAreaInsets();
  const L = WALLET_SKELETON_LAYOUT;
  const padX = u(L.contentPadX);

  return (
    <View style={{ flex: 1, backgroundColor: FIGMA_COLORS.screenBg }}>
      <TopToMiddleBg
        width={screenWidth}
        height={u(L.headerGradientHeight) + insets.top}
        preserveAspectRatio="none"
        style={{ position: 'absolute', top: 0, left: 0 }}
      />
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: padX,
          paddingTop: insets.top + u(16),
          paddingBottom: insets.bottom + u(32),
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header row: back button + help button */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: u(16) }}>
          <FyngoShimmerBone width={u(35)} height={u(35)} borderRadius={u(20)} />
          <FyngoShimmerBone width={u(35)} height={u(35)} borderRadius={u(20)} />
        </View>
        {/* Title */}
        <FyngoShimmerBone
          width={u(160)}
          height={u(L.titleSize)}
          borderRadius={u(6)}
          style={{ marginBottom: u(16) }}
        />

        {/* Balance card */}
        <WalletShimmerCard
          u={u}
          height={L.balanceCardHeight}
          style={{ marginBottom: u(16) }}
        />

        {/* Quick action cards row */}
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            marginBottom: u(16),
          }}
        >
          <FyngoShimmerBone
            width={u(L.actionCardWidth)}
            height={u(L.actionCardHeight)}
            borderRadius={u(L.cardRadius)}
          />
          <FyngoShimmerBone
            width={u(L.actionCardWidth)}
            height={u(L.actionCardHeight)}
            borderRadius={u(L.cardRadius)}
          />
        </View>

        {/* Payout account card */}
        <WalletShimmerCard
          u={u}
          height={L.payoutCardHeight}
          style={{ marginBottom: u(16) }}
        />

        {/* Recent transactions card */}
        <WalletShimmerCard
          u={u}
          height={L.transactionsCardHeight}
          style={{ marginBottom: u(16) }}
        />

        {/* Withdraw history link */}
        <FyngoShimmerBone
          width={u(L.contentWidth)}
          height={u(L.withdrawLinkHeight)}
          borderRadius={u(10)}
          style={{ marginBottom: u(16) }}
        />

        {/* Withdrawal limits card */}
        <WalletShimmerCard
          u={u}
          height={L.limitsCardHeight}
          style={{ marginBottom: u(16) }}
        />
      </ScrollView>
    </View>
  );
}

const STATION_PROFILE_SKELETON_LAYOUT = {
  frameWidth: 428,
  contentPadX: 22,
  heroHeight: 240,
  categoryRowHeight: 40,
  adsCarouselHeight: 140,
  productCardHeight: 230,
  productCardWidth: 180,
  productsColumns: 2,
} as const;

/**
 * Station Profile skeleton — hero + ads carousel + categories row + product
 * grid placeholder. Mirrors the structure of `StattionProfile/index.tsx` so
 * the skeleton → content transition is seamless.
 */
export function StationProfileScreenSkeleton() {
  const { u, screenWidth } = useFigmaScale(STATION_PROFILE_SKELETON_LAYOUT.frameWidth);
  const insets = useSafeAreaInsets();
  const L = STATION_PROFILE_SKELETON_LAYOUT;
  const padX = u(L.contentPadX);
  const innerWidth = screenWidth - padX * 2;

  return (
    <View style={{ flex: 1, backgroundColor: FIGMA_COLORS.screenBg }}>
      {/* Hero block — green-tinted gradient like the live screen */}
      <View
        style={{
          width: screenWidth,
          height: u(L.heroHeight),
          backgroundColor: '#ECFDF5',
        }}
      />
      {/* Floating back/share buttons (gray circles) */}
      <View
        style={{
          position: 'absolute',
          top: insets.top + u(12),
          left: 0,
          right: 0,
          flexDirection: 'row',
          justifyContent: 'space-between',
          paddingHorizontal: padX,
        }}
        pointerEvents="none"
      >
        <FyngoShimmerBone width={u(40)} height={u(40)} borderRadius={u(20)} />
        <FyngoShimmerBone width={u(40)} height={u(40)} borderRadius={u(20)} />
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + u(40) }}
        showsVerticalScrollIndicator={false}
      >
        {/* Info card overlapping hero */}
        <View
          style={{
            marginTop: -u(40),
            marginHorizontal: padX,
            borderRadius: u(20),
            backgroundColor: '#ffffff',
            padding: u(16),
            marginBottom: u(16),
          }}
        >
          <FyngoShimmerBone
            width="70%"
            height={u(20)}
            borderRadius={u(4)}
            style={{ marginBottom: u(10) }}
          />
          <FyngoShimmerBone
            width="45%"
            height={u(12)}
            borderRadius={u(4)}
            style={{ marginBottom: u(14) }}
          />
          {/* Pill row */}
          <View style={{ flexDirection: 'row', gap: u(8), marginBottom: u(12) }}>
            {[60, 70, 80].map((w, i) => (
              <FyngoShimmerBone
                key={`pill-${i}`}
                width={u(w)}
                height={u(24)}
                borderRadius={u(12)}
              />
            ))}
          </View>
          {/* Address row */}
          <FyngoShimmerBone
            width="85%"
            height={u(12)}
            borderRadius={u(4)}
            style={{ marginBottom: u(8) }}
          />
          <FyngoShimmerBone width="60%" height={u(12)} borderRadius={u(4)} />
        </View>

        {/* Ads carousel placeholder */}
        <View style={{ marginBottom: u(16) }}>
          <FyngoShimmerBone
            width={innerWidth}
            height={u(L.adsCarouselHeight)}
            borderRadius={u(16)}
            style={{ alignSelf: 'center' }}
          />
        </View>

        {/* Category row */}
        <View
          style={{
            flexDirection: 'row',
            gap: u(8),
            paddingHorizontal: padX,
            marginBottom: u(16),
          }}
        >
          {[70, 90, 80, 100].map((w, i) => (
            <FyngoShimmerBone
              key={`cat-${i}`}
              width={u(w)}
              height={u(32)}
              borderRadius={999}
            />
          ))}
        </View>

        {/* Product grid (2 columns) */}
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            paddingHorizontal: padX,
          }}
        >
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <View key={`grid-${i}`} style={{ width: u(L.productCardWidth), marginBottom: u(16) }}>
              <FyngoShimmerBone
                width="100%"
                height={u(L.productCardHeight)}
                borderRadius={u(15)}
              />
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
