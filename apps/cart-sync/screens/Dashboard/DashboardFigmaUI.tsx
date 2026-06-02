import React, { memo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { IProduct } from '@adipeli/shared-types/src/product';
import { InventoryListProductCard } from '../../components/InventoryListProductCard';
import type { InventoryUiProduct } from '../../utils/inventoryUiProduct';
import { AppScreenHeader } from '../components/AppScreenHeader';
import {
  FIGMA_MARGIN_HEADER_BOTTOM_GAP_PT,
  FIGMA_MARGIN_HEADER_EXTRA_BAND_PT,
} from '../constants/screenHeader';
import {
  FIGMA_COLORS as C,
  FIGMA_W,
  androidNoFontPadding,
  bottomNavContentInset,
  cardShadowStrong,
  countsShadow,
  formatCatalogProductName,
  tileCardShadow,
  u,
} from './dashboardFigmaConstants';
import { dashboardFigmaImages } from '../../components/dashboardFigmaImages';
import { FigmaNotificationBellGraphic } from '../Cart/shopping-cart/FigmaShoppingCartAssets';
import { DiceBearAvatarCircle } from '../../components/DiceBearAvatar';
import {
  DashboardHeaderBannerSkeleton,
  DashboardHeaderGreetingSkeleton,
  DashboardHeaderPagerSkeleton,
  DashboardInventoryListSkeleton,
  DashboardNewProductsRowSkeleton,
  DashboardStatRowSkeleton,
} from '../../components/SkeletonLoader';

import LowStockSvg from '../../assets/images/dashboard/low stock icons.svg';
import OutOfStockSvg from '../../assets/images/dashboard/out of stuck icons.svg';
import ProductCartSvg from '../../assets/images/dashboard/prodct cart icons.svg';
import ProductAddSvg from '../../assets/images/dashboard/proect add ions of deadhin.svg';
import TotalInventorySvg from '../../assets/images/dashboard/total invernety icons.svg';
import PotentialProfitIcon from '../../assets/images/margin and profit/potential profit icons.svg';
import StockValueIcon from '../../assets/images/margin and profit/stock value.svg';
import TotalSkuIcon from '../../assets/images/margin and profit/total sku icons.svg';
import TotalUnitsIcon from '../../assets/images/margin and profit/total units icon.svg';

const HEADER_BG = dashboardFigmaImages.headerBg;
const BODY_GRAD = dashboardFigmaImages.bodyGradientBg;
const BACK_CHEVRON = dashboardFigmaImages.backChevronFigma;
const BODY_CURVE = dashboardFigmaImages.bodyHeaderCurve;
const AVATAR_INNER = dashboardFigmaImages.avatarRingInner;

const FIGMA_HEADER_GRAD_H = 346.784;
const FIGMA_CURVE_TOP_BEFORE_HEADER_END = 21.295;
const FIGMA_CURVE_H = 54.0919;
const FIGMA_PAGER_TOP = 346.78;
const FIGMA_PAGER_BAR_W = 33;
const FIGMA_PAGER_H = 6;
const FIGMA_PAGER_GAP = 6;

type BannerItem = { id: string; imageUrl: string; link?: string };

export type DashboardFigmaMainProps = {
  greetingHi: string;
  greetingSub: string;
  /** Full user name — used as DiceBear seed for the avatar. */
  userName?: string;
  /** @deprecated use userName instead — kept for backward compat */
  userInitial?: string;
  unreadNotificationCount: number;
  onPressNotifications: () => void;
  adBanners: BannerItem[];
  totalInventoryValue: string;
  outOfStock: number;
  lowStock: number;
  onPressTotalInventory: () => void;
  onPressOutOfStock: () => void;
  onPressLowStock: () => void;
  newProducts: IProduct[];
  onPressViewAllNew: () => void;
  onPressProduct: (p: IProduct) => void;
  onAddToInventory: (p: IProduct) => void;
  onAddToCart: (p: IProduct) => void;
  topInventoryProducts: InventoryUiProduct[];
  onPressViewAllInventory: () => void;
  onPressInventoryProduct: (p: InventoryUiProduct) => void;
  onInventoryMinus5: (p: InventoryUiProduct) => void;
  onInventoryPlus5: (p: InventoryUiProduct) => void;
  onInventoryQuickAdd: (p: InventoryUiProduct) => void;
  onInventoryAddToCart: (p: InventoryUiProduct) => void;
  isAddingProduct: boolean;
  isInitialLoading: boolean;
  refreshing: boolean;
  onRefresh: () => void;
};

export function DashboardFigmaMainScroll(props: DashboardFigmaMainProps) {
  const {
    greetingHi,
    greetingSub,
    userName,
    userInitial,
    unreadNotificationCount,
    onPressNotifications,
    adBanners,
    totalInventoryValue,
    outOfStock,
    lowStock,
    onPressTotalInventory,
    onPressOutOfStock,
    onPressLowStock,
    newProducts,
    onPressViewAllNew,
    onPressProduct,
    onAddToInventory,
    onAddToCart,
    topInventoryProducts,
    onPressViewAllInventory,
    onPressInventoryProduct,
    onInventoryMinus5,
    onInventoryPlus5,
    onInventoryQuickAdd,
    onInventoryAddToCart,
    isAddingProduct,
    isInitialLoading,
    refreshing,
    onRefresh,
  } = props;

  const { width: screenW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;

  const headerGradH = u(FIGMA_HEADER_GRAD_H, sx);
  const curveH = screenW * (FIGMA_CURVE_H / FIGMA_W);
  const curveTop = headerGradH - u(FIGMA_CURVE_TOP_BEFORE_HEADER_END, sx);
  const padXGreeting = u(18.56, sx);
  const bannerW = u(385, sx);
  const bannerH = (bannerW * 172) / 385;
  const statCardW = u(120, sx);
  const statCardH = u(110, sx);
  const statGap = u(12.5, sx);
  const statRowPadX = u(21.5, sx);
  const productListPadX = statRowPadX + u(2, sx);
  const productGap = u(10, sx);
  const productCardW = (screenW - 2 * productListPadX - productGap) / 2;
  const productCardH = u(215, sx);
  const imageWellW = productCardW - u(16, sx);
  const imageWellH = u(120, sx);
  const thumbSize = imageWellW * (117.487 / 190) * 0.9;
  const bellW = u(46, sx);
  const bellH = u(45, sx);
  const avatarOuter = u(50, sx);
  const avatarPhotoD = (avatarOuter * 44.192) / 50;
  const avatarRingStroke = (avatarOuter - avatarPhotoD) / 2;
  const statGlyph = u(26, sx);
  /** Tighter than Figma 11pt so long labels (e.g. Total Inventory) stay on one line. */
  const statPadX = u(7, sx);
  const statPadTop = u(14, sx);
  const statValueToLabel = u(4, sx);
  const statPadBottom = u(11, sx);
  const cartIconW = u(19.94, sx);
  const cartIconH = u(17.31, sx);
  const boxIconW = u(21.17, sx);
  const boxIconH = u(21.16, sx);
  const pagerH = u(FIGMA_PAGER_H, sx);
  const pagerGap = u(FIGMA_PAGER_GAP, sx);
  const pagerBarW = u(FIGMA_PAGER_BAR_W, sx);
  const pagerTop = u(FIGMA_PAGER_TOP, sx);
  /** Banner layout: content from below status bar. No-banner (424:1070): block sits lower in green band. */
  const heroBandContentH = curveTop;
  const heroContentPadTop = insets.top + u(6, sx) + u(18, sx);
  const heroContentPadTopNoBanner = insets.top + u(32, sx);
  const heroContentPadBottomNoBanner = u(10, sx);
  const bannerAfterGreeting = u(16, sx);
  /** Figma 424:1070 — greeting → KPI row (not extra top/bottom margin). */
  const bannerAfterGreetingNoBanner = u(18, sx);
  const bannerBeforePager = u(12, sx);
  const heroPadBelowCurve = u(10, sx);
  const headerBgClipW = u(230, sx);
  const navInset = bottomNavContentInset(sx, insets.bottom);
  const bodyGradH = screenW * (1040 / FIGMA_W);
  const headerBlockH = curveTop + curveH + heroPadBelowCurve;

  const bannerScrollRef = useRef<ScrollView>(null);
  const [bannerIndex, setBannerIndex] = useState(0);
  const bannerSnap = bannerW + u(16, sx);
  const hasPromoBanner = adBanners.length > 0;
  /** During initial load, keep banner-style header so skeleton matches the loaded layout. */
  const useBannerHeaderLayout = isInitialLoading || hasPromoBanner;
  const pagerCount = adBanners.length;

  const onBannerScroll = (e: { nativeEvent: { contentOffset: { x: number } } }) => {
    if (adBanners.length <= 1) return;
    const x = e.nativeEvent.contentOffset.x;
    const i = Math.round(x / bannerSnap);
    setBannerIndex(Math.max(0, Math.min(adBanners.length - 1, i)));
  };

  const productsSnap = productCardW + productGap;

  const kpiStatRow = (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Total inventory value and margin"
        onPress={onPressTotalInventory}
      >
        <StatTile
          sx={sx}
          w={statCardW}
          h={statCardH}
          iconSize={statGlyph}
          padX={statPadX}
          padTop={statPadTop}
          valueToLabel={statValueToLabel}
          padBottom={statPadBottom}
          borderColor={C.statBorderInv}
          gradientColors={['#ffffff', '#e3f8e6']}
          value={totalInventoryValue}
          label="Total Inventory"
          icon={<TotalInventorySvg width={statGlyph} height={statGlyph} />}
        />
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Out of stock products" onPress={onPressOutOfStock}>
        <StatTile
          sx={sx}
          w={statCardW}
          h={statCardH}
          iconSize={statGlyph}
          padX={statPadX}
          padTop={statPadTop}
          valueToLabel={statValueToLabel}
          padBottom={statPadBottom}
          borderColor={C.statBorderStock}
          gradientColors={['#ffffff', '#fff5cd']}
          value={String(outOfStock)}
          label="Out of Stock"
          icon={<OutOfStockSvg width={statGlyph} height={statGlyph} />}
        />
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Low stock products" onPress={onPressLowStock}>
        <StatTile
          sx={sx}
          w={statCardW}
          h={statCardH}
          iconSize={statGlyph}
          padX={statPadX}
          padTop={statPadTop}
          valueToLabel={statValueToLabel}
          padBottom={statPadBottom}
          borderColor={C.statBorderLow}
          gradientColors={['#ffffff', '#ffdecd']}
          value={String(lowStock)}
          label="Low Stock"
          icon={<LowStockSvg width={statGlyph} height={statGlyph} />}
        />
      </Pressable>
    </>
  );

  return (
    <View style={[styles.root, { backgroundColor: C.screenBg }]}>
      <View style={[styles.stickyHeaderWrap, { width: screenW }]} pointerEvents="box-none">
        <View
          style={{
            width: screenW,
            height: headerBlockH,
            position: 'relative',
            backgroundColor: 'transparent',
          }}
        >
          <View
            style={[
              styles.headerGradient,
              { height: headerGradH, width: screenW, zIndex: 0, backgroundColor: C.headerGreen },
            ]}
          />
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 0,
              right: 0,
              width: headerBgClipW,
              height: headerGradH,
              zIndex: 1,
              overflow: 'hidden',
              backgroundColor: 'transparent',
            }}
          >
            <Image
              source={HEADER_BG}
              style={{ position: 'absolute', top: 0, right: 0, width: screenW, height: headerGradH }}
              resizeMode="cover"
              accessibilityIgnoresInvertColors
            />
            <LinearGradient
              pointerEvents="none"
              colors={[C.headerGreen, 'rgba(8, 59, 48, 0.45)', 'rgba(8, 59, 48, 0)']}
              locations={[0, 0.38, 1]}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={StyleSheet.absoluteFillObject}
            />
          </View>

          <View
            style={[
              styles.headerContent,
              {
                height: useBannerHeaderLayout ? undefined : heroBandContentH,
                paddingHorizontal: padXGreeting,
                paddingTop: useBannerHeaderLayout ? heroContentPadTop : heroContentPadTopNoBanner,
                paddingBottom: useBannerHeaderLayout ? 0 : heroContentPadBottomNoBanner,
                justifyContent: useBannerHeaderLayout ? 'flex-start' : 'flex-end',
              },
            ]}
            pointerEvents="box-none"
          >
            {isInitialLoading ? (
              <DashboardHeaderGreetingSkeleton
                avatarSize={avatarOuter}
                bellW={bellW}
                bellH={bellH}
                textGap={u(10, sx)}
                hiLineW={u(120, sx)}
                hiLineH={u(18, sx)}
                subLineW={u(190, sx)}
                subLineH={u(16, sx)}
                subLineMarginTop={u(4, sx)}
              />
            ) : (
              <View style={styles.greetingRow}>
                <View
                  style={[
                    styles.avatarRingWrap,
                    {
                      width: avatarOuter,
                      height: avatarOuter,
                      borderRadius: avatarOuter / 2,
                      borderWidth: u(1.2, sx),
                      borderColor: C.accentYellow,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.avatarPhotoClip,
                      {
                        width: avatarPhotoD,
                        height: avatarPhotoD,
                        borderRadius: avatarPhotoD / 2,
                      },
                    ]}
                  >
                    <DiceBearAvatarCircle
                      seed={userName || userInitial || 'User'}
                      size={avatarPhotoD}
                    />
                  </View>
                </View>

                <View style={[styles.greetingTextCol, { marginLeft: u(10, sx), flex: 1 }]}>
                  <Text style={[styles.hiLine, { fontSize: u(18, sx), lineHeight: u(23, sx) }]} {...androidNoFontPadding}>
                    {greetingHi}
                  </Text>
                  <Text
                    style={[styles.subHi, { fontSize: u(16, sx), lineHeight: u(23, sx), marginTop: u(4, sx) }]}
                    {...androidNoFontPadding}
                  >
                    {greetingSub}
                  </Text>
                </View>

                <Pressable
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel={
                    unreadNotificationCount > 0 ? 'Notifications, unread' : 'Notifications'
                  }
                  style={{ marginLeft: u(6, sx) }}
                  onPress={onPressNotifications}
                >
                  <FigmaNotificationBellGraphic
                    width={bellW}
                    height={bellH}
                    showUnreadDot={unreadNotificationCount > 0}
                  />
                </Pressable>
              </View>
            )}

            <View
              style={[
                useBannerHeaderLayout ? styles.bannerWrap : styles.heroStatWrap,
                {
                  marginTop: useBannerHeaderLayout ? bannerAfterGreeting : bannerAfterGreetingNoBanner,
                  marginBottom: useBannerHeaderLayout ? bannerBeforePager : 0,
                  width: useBannerHeaderLayout ? bannerW : screenW,
                  alignSelf: 'center',
                  paddingHorizontal: useBannerHeaderLayout ? 0 : statRowPadX,
                },
              ]}
            >
              {useBannerHeaderLayout ? (
                isInitialLoading ? (
                  <DashboardHeaderBannerSkeleton
                    width={bannerW}
                    height={bannerH}
                    borderRadius={u(15, sx)}
                  />
                ) : (
                  <>
                    <ScrollView
                      ref={bannerScrollRef}
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      pagingEnabled={false}
                      snapToInterval={bannerSnap}
                      snapToAlignment="start"
                      decelerationRate="fast"
                      contentContainerStyle={{ paddingHorizontal: 0, paddingBottom: u(15, sx) }}
                      style={{ overflow: 'visible', marginBottom: -u(15, sx) }}
                      onScroll={onBannerScroll}
                      scrollEventThrottle={16}
                    >
                      {adBanners.map((b) => {
                        const uri = b.imageUrl.startsWith('http') ? b.imageUrl : b.imageUrl;
                        const inner = (
                          <View style={{ width: bannerW, height: bannerH, position: 'relative' }}>
                            <LinearGradient
                              colors={['#ffffff', '#ffc50b']}
                              start={{ x: 0, y: 0 }}
                              end={{ x: 1, y: 1 }}
                              pointerEvents="none"
                              style={{
                                position: 'absolute',
                                width: u(345, sx),
                                height: u(165, sx),
                                borderRadius: u(15, sx),
                                opacity: 0.2,
                                bottom: -u(10, sx),
                                alignSelf: 'center',
                                zIndex: 0,
                                elevation: 0,
                              }}
                            />
                            <Image
                              source={{ uri }}
                              style={{ width: bannerW, height: bannerH, borderRadius: u(15, sx) }}
                              resizeMode="cover"
                            />
                          </View>
                        );
                        return (
                          <View key={b.id} style={{ width: bannerSnap, paddingRight: u(16, sx) }}>
                            {b.link ? (
                              <TouchableOpacity
                                activeOpacity={0.9}
                                onPress={() => Linking.openURL(b.link!).catch(() => undefined)}
                              >
                                {inner}
                              </TouchableOpacity>
                            ) : (
                              inner
                            )}
                          </View>
                        );
                      })}
                    </ScrollView>
                  </>
                )
              ) : isInitialLoading ? (
                <DashboardStatRowSkeleton
                  cardW={statCardW}
                  cardH={statCardH}
                  iconSize={statGlyph}
                  padX={statPadX}
                  padTop={statPadTop}
                  padBottom={statPadBottom}
                  valueToLabel={statValueToLabel}
                  gap={statGap}
                  borderRadius={u(10, sx)}
                />
              ) : (
                <View style={[styles.statRow, { gap: statGap, width: bannerW, alignSelf: 'center' }]}>{kpiStatRow}</View>
              )}
            </View>
          </View>

          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: 0,
              top: headerGradH,
              width: screenW,
              height: Math.max(0, curveTop + curveH - headerGradH) + heroPadBelowCurve,
              backgroundColor: 'transparent',
              zIndex: 1,
            }}
          />

          <Image
            source={BODY_CURVE}
            style={{
              position: 'absolute',
              left: 0,
              top: curveTop,
              width: screenW,
              height: curveH,
              zIndex: 3,
            }}
            resizeMode="stretch"
            accessibilityIgnoresInvertColors
          />

          {useBannerHeaderLayout ? (
            isInitialLoading ? (
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  left: 0,
                  top: pagerTop,
                  width: screenW,
                  height: pagerH,
                  zIndex: 12,
                  ...(Platform.OS === 'android' ? { elevation: 12 } : {}),
                }}
              >
                <DashboardHeaderPagerSkeleton
                  barW={pagerBarW}
                  dotH={pagerH}
                  gap={pagerGap}
                  borderRadius={u(100, sx)}
                />
              </View>
            ) : (
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  left: 0,
                  top: pagerTop,
                  width: screenW,
                  height: pagerH,
                  zIndex: 12,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  ...(Platform.OS === 'android' ? { elevation: 12 } : {}),
                }}
              >
                {Array.from({ length: pagerCount }).map((_, i) => (
                  <View
                    key={i}
                    style={[
                      i === bannerIndex ? styles.pagerBar : styles.pagerDot,
                      {
                        width: i === bannerIndex ? pagerBarW : pagerH,
                        height: pagerH,
                        borderRadius: u(100, sx),
                        marginLeft: i === 0 ? 0 : pagerGap,
                      },
                    ]}
                  />
                ))}
              </View>
            )
          ) : null}
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: u(48, sx) + navInset, minHeight: bodyGradH }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#04c129']} tintColor="#04c129" progressBackgroundColor="#FFFFFF" />
        }
      >
        <View style={styles.bodyDecorAnchor} pointerEvents="none">
          <Image
            source={BODY_GRAD}
            style={{ width: screenW, height: bodyGradH }}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
        </View>

        <View style={{ zIndex: 1 }}>
          {useBannerHeaderLayout ? (
            isInitialLoading ? (
              <DashboardStatRowSkeleton
                cardW={statCardW}
                cardH={statCardH}
                iconSize={statGlyph}
                padX={statPadX}
                padTop={statPadTop}
                padBottom={statPadBottom}
                valueToLabel={statValueToLabel}
                gap={statGap}
                borderRadius={u(10, sx)}
                padHorizontal={statRowPadX}
                marginTop={u(4, sx)}
              />
            ) : (
              <View style={[styles.statRow, { paddingHorizontal: statRowPadX, marginTop: u(4, sx), gap: statGap }]}>
                {kpiStatRow}
              </View>
            )
          ) : null}

          <View
            style={[
              styles.newProductsHeader,
              { marginTop: useBannerHeaderLayout ? u(14, sx) : u(4, sx), paddingHorizontal: productListPadX },
            ]}
          >
            <View style={styles.newTitleRow}>
              <Text
                style={[styles.newProductsTitle, { fontSize: u(18, sx), lineHeight: u(33, sx) }]}
                {...androidNoFontPadding}
              >
                New Products
              </Text>
              <View style={[styles.newPill, { marginLeft: u(8, sx), height: u(20, sx), paddingHorizontal: u(10, sx) }]}>
                <Text style={[styles.newPillText, { fontSize: u(12, sx), letterSpacing: u(0.24, sx) }]}>New</Text>
              </View>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="View all new products" onPress={onPressViewAllNew}>
              <Text style={[styles.viewAll, { fontSize: u(14, sx), lineHeight: u(33, sx) }]}>View All</Text>
            </Pressable>
          </View>

          {isInitialLoading ? (
            <DashboardNewProductsRowSkeleton
              cardW={productCardW}
              cardH={productCardH}
              imageWellH={imageWellH}
              gap={productGap}
              padX={productListPadX}
              borderRadius={u(10, sx)}
            />
          ) : newProducts.length === 0 ? (
            <View style={{ paddingHorizontal: productListPadX, marginTop: u(12, sx) }}>
              <Text style={{ color: C.bodyMuted, fontSize: u(14, sx) }}>No new products available</Text>
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingLeft: productListPadX, paddingRight: productListPadX }}
              style={{ marginTop: u(8, sx) }}
              snapToInterval={productsSnap}
              snapToAlignment="start"
              decelerationRate="fast"
            >
              {newProducts.map((product, idx) => (
                <View key={product._id || `${product.name}-${idx}`} style={{ marginRight: idx === newProducts.length - 1 ? 0 : productGap }}>
                  <FigmaProductCard
                    sx={sx}
                    product={product}
                    cardW={productCardW}
                    cardH={productCardH}
                    imageWellW={imageWellW}
                    imageWellH={imageWellH}
                    thumbSize={thumbSize}
                    cartIconW={cartIconW}
                    cartIconH={cartIconH}
                    boxIconW={boxIconW}
                    boxIconH={boxIconH}
                    onPress={() => onPressProduct(product)}
                    onAddToInventory={() => onAddToInventory(product)}
                    onAddToCart={() => onAddToCart(product)}
                    disabled={isAddingProduct}
                  />
                </View>
              ))}
            </ScrollView>
          )}

          <View style={[styles.newProductsHeader, { marginTop: u(18, sx), paddingHorizontal: productListPadX }]}>
            <Text
              style={[styles.newProductsTitle, { fontSize: u(18, sx), lineHeight: u(33, sx) }]}
              {...androidNoFontPadding}
            >
              Inventory
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="View all inventory"
              onPress={onPressViewAllInventory}
            >
              <Text style={[styles.viewAll, { fontSize: u(14, sx), lineHeight: u(33, sx) }]}>View All</Text>
            </Pressable>
          </View>

          {isInitialLoading ? (
            <DashboardInventoryListSkeleton padX={productListPadX} count={3} />
          ) : topInventoryProducts.length === 0 ? (
            <View style={{ paddingHorizontal: productListPadX, marginTop: u(12, sx), marginBottom: u(24, sx) }}>
              <Text style={{ color: C.bodyMuted, fontSize: u(14, sx) }}>No products in inventory yet</Text>
            </View>
          ) : (
            <View style={{ paddingHorizontal: productListPadX, marginTop: u(8, sx), marginBottom: u(24, sx) }}>
              {topInventoryProducts.map((product) => (
                <InventoryListProductCard
                  key={product.id}
                  product={product}
                  sx={sx}
                  disabled={isAddingProduct}
                  onPressCard={() => onPressInventoryProduct(product)}
                  onMinus5={() => onInventoryMinus5(product)}
                  onPlus5={() => onInventoryPlus5(product)}
                  onQuickAdd={() => onInventoryQuickAdd(product)}
                  onAddToCart={() => onInventoryAddToCart(product)}
                />
              ))}
            </View>
          )}
        </View>

      </ScrollView>
    </View>
  );
}

function StatTile({
  sx,
  w,
  h,
  iconSize,
  padX,
  padTop,
  valueToLabel,
  padBottom,
  borderColor,
  gradientColors,
  icon,
  value,
  label,
}: {
  sx: number;
  w: number;
  h: number;
  iconSize: number;
  padX: number;
  padTop: number;
  valueToLabel: number;
  padBottom: number;
  borderColor: string;
  gradientColors: [string, string];
  icon: React.ReactNode;
  value: string;
  label: string;
}) {
  // Dynamically scale base font size for large strings
  const stringValue = String(value ?? "");
  const baseFontSize = stringValue.length > 15
    ? u(11, sx)
    : stringValue.length > 10
      ? u(13, sx)
      : stringValue.length > 7
        ? u(15, sx)
        : u(18, sx);
  const baseLineHeight = baseFontSize * 1.28;

  return (
    <View style={[{ width: w, height: h, borderColor, borderRadius: u(10, sx), borderWidth: 1, overflow: 'hidden' }, tileCardShadow()]}>
      <LinearGradient colors={gradientColors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFillObject} />
      <View style={{ flex: 1, paddingLeft: padX, paddingRight: padX, paddingTop: padTop, paddingBottom: padBottom }}>
        <View style={{ width: iconSize, height: iconSize, alignItems: 'flex-start', justifyContent: 'center' }}>{icon}</View>
        <View style={{ marginTop: 'auto' }}>
          <Text
            style={[styles.statValue, { fontSize: baseFontSize, lineHeight: baseLineHeight }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.5}
            {...androidNoFontPadding}
          >
            {value}
          </Text>
          <Text
            style={[
              styles.statLabel,
              {
                width: '100%',
                fontSize: u(12, sx),
                lineHeight: u(16, sx),
                marginTop: valueToLabel,
              },
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.78}
            {...androidNoFontPadding}
          >
            {label}
          </Text>
        </View>
      </View>
    </View>
  );
}

export const FigmaProductCard = memo(function FigmaProductCard({
  sx,
  product,
  cardW,
  cardH,
  imageWellW,
  imageWellH,
  thumbSize,
  cartIconW,
  cartIconH,
  boxIconW,
  boxIconH,
  onPress,
  onAddToInventory,
  onAddToCart,
  disabled,
}: {
  sx: number;
  product: IProduct;
  cardW: number;
  cardH: number;
  imageWellW: number;
  imageWellH: number;
  thumbSize: number;
  cartIconW: number;
  cartIconH: number;
  boxIconW: number;
  boxIconH: number;
  onPress: () => void;
  onAddToInventory: () => void;
  onAddToCart: () => void;
  disabled: boolean;
}) {
  const imageUri = product.images && Array.isArray(product.images) && product.images.length > 0 ? product.images[0] : null;
  const cat = (product.category || 'Uncategorized').replace(/_/g, ' ');
  const displayName = formatCatalogProductName(product);
  const variantSuffix = product.sizeOrVariant
    ? ` • ${Array.isArray(product.sizeOrVariant) ? product.sizeOrVariant.join(', ') : product.sizeOrVariant}`
    : '';
  const isNew = product.tags && product.tags.includes('new');

  return (
    <View style={[{ width: cardW, height: cardH, borderRadius: u(10, sx), borderWidth: 1, borderColor: C.cardBorder, backgroundColor: '#fff', overflow: 'hidden' }, tileCardShadow()]}>
      {isNew ? (
        <View
          style={{
            position: 'absolute',
            top: u(8, sx),
            right: u(8, sx),
            zIndex: 2,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 3,
            backgroundColor: '#10B981',
            paddingHorizontal: 7,
            paddingVertical: 3,
            borderRadius: 8,
          }}
        >
          <Feather name="star" size={9} color="#FFFFFF" />
          <Text style={{ color: '#fff', fontSize: 8, fontFamily: 'Parkinsans_700Bold', fontWeight: '700', letterSpacing: 0.5 }}>NEW</Text>
        </View>
      ) : null}
      <View style={{ alignSelf: 'center', marginTop: u(10, sx), position: 'relative' }}>
        <TouchableOpacity activeOpacity={0.92} onPress={onPress} accessibilityRole="button">
          <View
            style={[
              imageUri ? styles.imageWellPhoto : styles.imageWellNoPhoto,
              {
                width: imageWellW,
                height: imageWellH,
                borderRadius: u(12, sx),
              },
            ]}
          >
            {imageUri ? (
              <Image source={{ uri: imageUri }} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
            ) : (
              <>
                <LinearGradient
                  colors={['#ffffff', '#e3f8e6']}
                  style={StyleSheet.absoluteFillObject}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                />
                <View style={[StyleSheet.absoluteFillObject, { justifyContent: 'center', alignItems: 'center' }]} pointerEvents="none">
                  <Feather name="box" size={thumbSize * 0.3} color={C.linkGreen} />
                </View>
              </>
            )}
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={onAddToCart}
          disabled={disabled}
          style={{ position: 'absolute', right: u(5, sx), top: u(4, sx), width: u(32, sx), height: u(32, sx), justifyContent: 'center', alignItems: 'center' }}
          hitSlop={8}
          accessibilityLabel="Add to cart"
        >
          <ProductCartSvg width={cartIconW} height={cartIconH} />
        </TouchableOpacity>
      </View>
      <View style={{ marginTop: u(10, sx), paddingHorizontal: u(10, sx), paddingBottom: u(14, sx) }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <TouchableOpacity onPress={onPress} activeOpacity={0.85} style={{ flex: 1, minWidth: 0, marginRight: u(4, sx), height: u(36, sx) }}>
            <Text
              style={[styles.productTitle, { fontSize: u(12, sx), lineHeight: u(18, sx) }]}
              numberOfLines={2}
              {...androidNoFontPadding}
            >
              {displayName}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={onAddToInventory}
            disabled={disabled}
            hitSlop={8}
            accessibilityLabel="Add to inventory"
            style={{ flexShrink: 0 }}
          >
            <ProductAddSvg width={boxIconW} height={boxIconH} />
          </TouchableOpacity>
        </View>
        <Text
          style={[styles.productCategory, { fontSize: u(12, sx), lineHeight: u(18, sx), marginTop: u(4, sx) }]}
          numberOfLines={1}
          {...androidNoFontPadding}
        >
          {cat}
          {variantSuffix}
        </Text>
      </View>
    </View>
  );
});

export type MarginFigmaProps = {
  onBack: () => void;
  formatUsd: (n: number) => string;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  potentialProfit: string;
  avgMarginPct: string;
  costTotal: string;
  sellingTotal: string;
  totalSku: string;
  totalUnits: string;
};

export function MarginProfitFigmaScreen(p: MarginFigmaProps) {
  const { width: screenW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;

  const contentW = u(385, sx);
  const contentInsetX = (screenW - contentW) / 2;
  const bodyGradH = screenW * (1040 / 428);
  const glanceCardH = u(74.659, sx);
  const iconBox = u(45, sx);
  const countsTileW = u(185, sx);
  const countsTileH = u(85, sx);
  const countsGap = contentW - 2 * countsTileW;
  const stockBannerH = u(70, sx);

  return (
    <View style={[mStyles.root, { backgroundColor: C.screenBg }]}>
      <AppScreenHeader
        title="Margin & Profit"
        subtitle="Based on your inventory and store prices"
        onBack={p.onBack}
        extraBandHeightPt={FIGMA_MARGIN_HEADER_EXTRA_BAND_PT}
        bottomPadPt={FIGMA_MARGIN_HEADER_BOTTOM_GAP_PT}
        headerBgSource={HEADER_BG}
        backChevronSource={BACK_CHEVRON}
      />

      <ScrollView
        style={mStyles.scroll}
        contentContainerStyle={{ paddingBottom: u(28, sx) + u(24, sx) + bottomNavContentInset(sx, insets.bottom) }}
        showsVerticalScrollIndicator={false}
      >
        <View style={[mStyles.decorAnchor, { height: bodyGradH }]} pointerEvents="none">
          <Image source={BODY_GRAD} style={{ width: screenW, height: bodyGradH }} resizeMode="cover" accessibilityIgnoresInvertColors />
        </View>

        <View style={{ paddingHorizontal: contentInsetX, paddingTop: u(20, sx), zIndex: 1 }}>
          {p.isLoading ? (
            <View style={{ paddingVertical: u(40, sx), alignItems: 'center' }}>
              <ActivityIndicator size="large" color={C.linkGreen} />
              <Text style={{ color: C.bodyMuted, fontSize: u(15, sx), marginTop: u(14, sx) }}>Crunching your margin summary…</Text>
            </View>
          ) : p.isError ? (
            <View style={{ paddingVertical: u(24, sx) }}>
              <Text style={{ color: '#b91c1c', fontSize: u(15, sx), textAlign: 'center' }}>
                Could not load margin data. Pull to refresh on the dashboard or try again.
              </Text>
              <Pressable onPress={p.onRetry} style={{ marginTop: u(16, sx), alignSelf: 'center', backgroundColor: C.headerGreen, paddingHorizontal: u(24, sx), paddingVertical: u(12, sx), borderRadius: u(12, sx) }}>
                <Text style={{ color: '#fff', fontWeight: '700' }}>Retry</Text>
              </Pressable>
            </View>
          ) : (
            <>
              <Text style={[mStyles.sectionTitle, { fontSize: u(20, sx), lineHeight: u(33, sx), marginBottom: u(12, sx) }]} {...androidNoFontPadding}>
                At a Glance
              </Text>

              <View style={[mStyles.glanceCard, { width: contentW, minHeight: glanceCardH, borderRadius: u(10, sx), borderColor: 'rgba(4, 193, 41, 0.2)', paddingHorizontal: u(15, sx), paddingVertical: u(14, sx) }, cardShadowStrong()]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: u(8, sx) }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, minWidth: u(220, sx) }}>
                    <PotentialProfitIcon width={iconBox} height={iconBox} />
                    <View style={{ marginLeft: u(12, sx), flex: 1 }}>
                      <Text style={[mStyles.labelUpperGreen, { fontSize: u(14, sx), lineHeight: u(18, sx) }]}>Potential Profit</Text>
                      <Text style={[mStyles.captionDark, { fontSize: u(12, sx), lineHeight: u(20, sx), marginTop: u(4, sx), color: C.primaryText }]}>
                        Selling total minus cost total
                      </Text>
                    </View>
                  </View>
                  <View style={{ flexGrow: 1, alignItems: 'flex-end', justifyContent: 'center', minWidth: u(100, sx) }}>
                    <Text
                      style={[mStyles.valueRight, { fontSize: u(16, sx), lineHeight: u(18, sx), textAlign: 'right' }]}
                      adjustsFontSizeToFit
                      minimumFontScale={0.5}
                      numberOfLines={2}
                    >
                      {p.potentialProfit}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={[mStyles.glanceCard, { width: contentW, minHeight: glanceCardH, marginTop: u(11, sx), borderRadius: u(10, sx), borderColor: 'rgba(154, 154, 154, 0.2)', paddingHorizontal: u(15, sx), paddingVertical: u(14, sx) }, cardShadowStrong()]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: u(8, sx) }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, minWidth: u(220, sx) }}>
                    <View style={[mStyles.iconWellMuted, { width: iconBox, height: iconBox, borderRadius: u(10, sx), justifyContent: 'center', alignItems: 'center' }]}>
                      <Text style={{ fontSize: u(22, sx), fontWeight: '700', color: C.primaryText }}>%</Text>
                    </View>
                    <View style={{ marginLeft: u(12, sx), flex: 1 }}>
                      <Text style={[mStyles.labelUpperDark, { fontSize: u(14, sx), lineHeight: u(18, sx) }]}>Avg Margin</Text>
                      <Text style={{ fontSize: u(12, sx), lineHeight: u(20, sx), marginTop: u(4, sx), color: '#9f9e9e' }}>Gross margin on selling value</Text>
                    </View>
                  </View>
                  <View style={{ flexGrow: 1, alignItems: 'flex-end', justifyContent: 'center', minWidth: u(100, sx) }}>
                    <Text
                      style={[mStyles.valueRight, { fontSize: u(16, sx), lineHeight: u(18, sx), textAlign: 'right' }]}
                      adjustsFontSizeToFit
                      minimumFontScale={0.5}
                      numberOfLines={2}
                    >
                      {p.avgMarginPct}
                    </Text>
                  </View>
                </View>
              </View>

              <Text style={[mStyles.sectionTitle, { fontSize: u(20, sx), lineHeight: u(33, sx), marginTop: u(26, sx), marginBottom: u(12, sx) }]} {...androidNoFontPadding}>
                Value Snapshot
              </Text>

              <View style={[mStyles.stockCard, { width: contentW, borderRadius: u(10, sx), borderColor: '#ebebeb', overflow: 'hidden' }, cardShadowStrong()]}>
                <View style={[mStyles.stockBanner, { height: stockBannerH, paddingHorizontal: u(16, sx), paddingVertical: u(12, sx) }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <StockValueIcon width={iconBox} height={iconBox} />
                    <View style={{ flex: 1, marginLeft: u(12, sx) }}>
                      <Text style={[mStyles.stockTitle, { fontSize: u(14, sx), lineHeight: u(18, sx) }]}>Stock Value</Text>
                      <Text style={{ fontSize: u(12, sx), lineHeight: u(20, sx), marginTop: u(2, sx), color: '#9f9e9e' }}>Cost vs selling across your catalog</Text>
                    </View>
                  </View>
                </View>
                <View style={{ paddingHorizontal: u(16, sx), paddingTop: u(18, sx), paddingBottom: u(18, sx) }}>
                  <SnapshotRow sx={sx} title="Total value (cost price)" subtitle="Quantity × unit cost" value={p.costTotal} />
                  <View style={[mStyles.hRule, { marginVertical: u(18, sx) }]} />
                  <SnapshotRow sx={sx} title="Total value (selling price)" subtitle="Quantity × selling price" value={p.sellingTotal} />
                </View>
              </View>

              <Text style={[mStyles.sectionTitle, { fontSize: u(20, sx), lineHeight: u(33, sx), marginTop: u(26, sx), marginBottom: u(12, sx) }]} {...androidNoFontPadding}>
                Counts
              </Text>

              <View style={{ flexDirection: 'row', width: contentW, justifyContent: 'space-between', gap: countsGap > 0 ? countsGap : 0 }}>
                <CountsTile
                  sx={sx}
                  width={countsTileW}
                  height={countsTileH}
                  borderColor={C.statBorderInv}
                  gradientColors={['#ffffff', '#e3f8e6']}
                  icon={<TotalSkuIcon width={u(26, sx)} height={u(26, sx)} />}
                  value={p.totalSku}
                  label="Total SKU"
                />
                <CountsTile
                  sx={sx}
                  width={countsTileW}
                  height={countsTileH}
                  borderColor={C.statBorderStock}
                  gradientColors={['#ffffff', '#fff5cd']}
                  iconBorderColor={C.accentYellow}
                  icon={<TotalUnitsIcon width={u(26, sx)} height={u(26, sx)} />}
                  value={p.totalUnits}
                  label="Total Units"
                />
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function SnapshotRow({ sx, title, subtitle, value }: { sx: number; title: string; subtitle: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: u(8, sx) }}>
      <View style={{ flex: 1, minWidth: u(180, sx) }}>
        <Text style={{ fontSize: u(14, sx), lineHeight: u(18, sx), color: C.primaryText, fontWeight: '600' }}>{title}</Text>
        <Text style={{ fontSize: u(12, sx), lineHeight: u(20, sx), marginTop: u(4, sx), color: '#9f9e9e' }}>{subtitle}</Text>
      </View>
      <View style={{ flexGrow: 1, alignItems: 'flex-end', minWidth: u(100, sx) }}>
        <Text
          style={{ fontSize: u(16, sx), lineHeight: u(18, sx), color: C.headerGreen, fontWeight: '700', textAlign: 'right' }}
          adjustsFontSizeToFit
          minimumFontScale={0.5}
          numberOfLines={2}
        >
          {value}
        </Text>
      </View>
    </View>
  );
}

function CountsTile({
  sx,
  width,
  height,
  borderColor,
  gradientColors,
  iconBorderColor = 'rgba(4, 193, 41, 0.15)',
  icon,
  value,
  label,
}: {
  sx: number;
  width: number;
  height: number;
  borderColor: string;
  gradientColors: [string, string];
  iconBorderColor?: string;
  icon: React.ReactNode;
  value: string;
  label: string;
}) {
  const iconOuter = u(50, sx);
  
  // Dynamically scale base font size for large strings
  const stringValue = String(value ?? "");
  const baseFontSize = stringValue.length > 12
    ? u(12, sx)
    : stringValue.length > 7
      ? u(16, sx)
      : u(23, sx);
  const baseLineHeight = baseFontSize * 1.22;

  return (
    <View style={[{ width, height, borderRadius: u(10, sx), borderWidth: 1, borderColor, overflow: 'hidden' }, countsShadow()]}>
      <LinearGradient colors={gradientColors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFillObject} />
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: u(14, sx) }}>
        <View
          style={{
            width: iconOuter,
            height: iconOuter,
            borderRadius: u(10, sx),
            backgroundColor: 'rgba(255,255,255,0.9)',
            borderWidth: 1,
            borderColor: iconBorderColor,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {icon}
        </View>
        <View style={{ marginLeft: u(10, sx), justifyContent: 'center', flex: 1, paddingTop: u(2, sx) }}>
          <Text
            style={{
              fontSize: baseFontSize,
              lineHeight: baseLineHeight,
              color: C.primaryText,
              fontFamily: 'Parkinsans_600SemiBold',
              fontWeight: '600',
            }}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.5}
            {...androidNoFontPadding}
          >
            {value}
          </Text>
          <Text
            style={{
              fontSize: u(14, sx),
              lineHeight: u(20, sx),
              marginTop: u(2, sx),
              color: C.bodyMuted,
              fontFamily: 'Parkinsans_400Regular',
            }}
            {...androidNoFontPadding}
          >
            {label}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  stickyHeaderWrap: { zIndex: 10, elevation: 10 },
  scroll: { flex: 1, backgroundColor: 'transparent' },
  scrollContent: { flexGrow: 1, position: 'relative' },
  bodyDecorAnchor: { position: 'absolute', left: 0, top: 0, right: 0, zIndex: 0 },
  headerGradient: { position: 'absolute', top: 0, left: 0 },
  headerContent: {
    zIndex: 8,
    width: '100%',
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    flexDirection: 'column',
  },
  greetingRow: { flexDirection: 'row', alignItems: 'center' },
  avatarRingWrap: { backgroundColor: 'transparent', overflow: 'hidden', flexShrink: 0, justifyContent: 'center', alignItems: 'center' },
  avatarPhotoClip: { overflow: 'hidden', backgroundColor: 'rgba(8, 59, 48, 0.65)', alignItems: 'center', justifyContent: 'center' },
  greetingTextCol: { justifyContent: 'center' },
  hiLine: { color: '#ffffff', fontFamily: 'Parkinsans_600SemiBold', fontWeight: '600', textTransform: 'capitalize' },
  subHi: { color: 'rgba(255,255,255,0.7)', fontFamily: 'Parkinsans_400Regular', fontWeight: '400', textTransform: 'capitalize' },
  bannerWrap: {
    position: 'relative',
    overflow: 'visible',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.24,
    shadowRadius: 24,
    elevation: 14,
    zIndex: 3,
  },
  /** Figma 424:1070 — KPI trio on green hero when no promo banner. */
  heroStatWrap: {
    position: 'relative',
    overflow: 'visible',
    zIndex: 3,
  },
  bannerBottomShadow: {
    position: 'absolute',
    backgroundColor: 'rgba(126, 184, 160, 0.2)',
    shadowColor: '#74ab96',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
    elevation: 1,
    zIndex: -1,
  },
  pagerBar: { backgroundColor: '#ffffff' },
  pagerDot: { backgroundColor: 'rgba(255,255,255,0.52)' },
  statRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-start', flexWrap: 'nowrap' },
  statValue: { color: C.primaryText, fontFamily: 'Parkinsans_600SemiBold', fontWeight: '600', textTransform: 'capitalize' },
  statLabel: { color: C.bodyMuted, fontFamily: 'Parkinsans_400Regular', fontWeight: '400', textTransform: 'capitalize' },
  newProductsHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  newTitleRow: { flexDirection: 'row', alignItems: 'center' },
  newProductsTitle: { color: '#000000', fontFamily: 'Parkinsans_600SemiBold', fontWeight: '600', textTransform: 'capitalize' },
  newPill: { backgroundColor: C.accentYellow, borderRadius: 100, alignItems: 'center', justifyContent: 'center' },
  newPillText: { color: C.bodyText, fontFamily: 'Parkinsans_500Medium', fontWeight: '500' },
  viewAll: { color: C.linkGreen, fontFamily: 'Parkinsans_600SemiBold', fontWeight: '600', textTransform: 'capitalize' },
  imageWellPhoto: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: C.imageWellBorder, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  imageWellNoPhoto: { overflow: 'hidden', borderWidth: 0 },
  /** Inventory grid tile — category line (Parkinsans_500Medium, body #2a2929). */
  productCategory: {
    color: C.bodyText,
    fontFamily: 'Parkinsans_500Medium',
    textTransform: 'capitalize',
  },
  /** Inventory grid tile — product name (Parkinsans_500Medium, primary #070606). */
  productTitle: {
    color: C.primaryText,
    fontFamily: 'Parkinsans_500Medium',
    textTransform: 'capitalize',
  },
});

const mStyles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flex: 1 },
  decorAnchor: { position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: -1 },
  sectionTitle: { color: '#070606', fontFamily: 'Parkinsans_600SemiBold', fontWeight: '600', textTransform: 'capitalize' },
  glanceCard: { backgroundColor: '#ffffff', borderWidth: 1 },
  iconWellGreen: { backgroundColor: 'rgba(4, 193, 41, 0.06)', borderWidth: 1, borderColor: 'rgba(4, 193, 41, 0.08)', alignItems: 'center', justifyContent: 'center' },
  iconWellMuted: { backgroundColor: 'rgba(255, 255, 255, 0.06)', borderWidth: 1, borderColor: 'rgba(118, 118, 118, 0.08)', alignItems: 'center', justifyContent: 'center' },
  iconWellGreenSoft: { backgroundColor: 'rgba(4, 193, 41, 0.06)', borderWidth: 1, borderColor: 'rgba(4, 193, 41, 0.08)', alignItems: 'center', justifyContent: 'center' },
  labelUpperGreen: { color: C.linkGreen, fontWeight: '700', textTransform: 'uppercase' },
  labelUpperDark: { color: C.primaryText, fontWeight: '700', textTransform: 'uppercase' },
  captionDark: { textTransform: 'capitalize' },
  valueRight: { color: C.headerGreen, fontWeight: '700', textTransform: 'capitalize' },
  stockCard: { backgroundColor: '#ffffff', borderWidth: 1 },
  stockBanner: { backgroundColor: 'rgba(4, 193, 41, 0.05)', justifyContent: 'center' },
  stockTitle: { color: C.primaryText, fontWeight: '600', textTransform: 'capitalize' },
  hRule: { height: StyleSheet.hairlineWidth * 2, backgroundColor: '#ebebeb', width: '100%' },
});
