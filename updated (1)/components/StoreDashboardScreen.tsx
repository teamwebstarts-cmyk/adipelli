import React, { useEffect, useState } from 'react';
import {
  BackHandler,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import NotificationScreen from './NotificationScreen';
import MarginProfitScreen from './MarginProfitScreen';
import ProductListScreen from './ProductListScreen';
import ProductDetailsScreen, { type ProductDetailsPayload } from './ProductDetailsScreen';
import { bottomNavContentInset } from '../constants/bottomNav';

/**
 * Figma: "dashboard" frame 101:9640 — Store overview after Manage Store.
 * Body uses same `body-gradient-bg` wash as Notifications / Profile under scroll content.
 * Assets: assets/images/store-dashboard/ (Figma MCP + bulk-orders banner PNG).
 */
const FIGMA_W = 428;
/** Figma 101:9649 — header band height. */
const FIGMA_HEADER_GRAD_H = 346.784;
/**
 * Figma 101:9973 "Background Color" — curve strip: top aligns ~21.295pt above gradient bottom
 * (frame layout top 35.15% vs header end); height viewBox 54.0919 @ 428 wide.
 */
const FIGMA_CURVE_TOP_BEFORE_HEADER_END = 21.295;
const FIGMA_CURVE_H = 54.0919;
/** Figma 101:9974 — carousel indicators; bar 33×6, dots 6×6, gaps 6; top y. */
const FIGMA_PAGER_TOP = 346.78;
const FIGMA_PAGER_BAR_W = 33;
const FIGMA_PAGER_H = 6;
const FIGMA_PAGER_GAP = 6;

const C = {
  screenBg: '#ffffff',
  headerGreen: '#083b30',
  primaryText: '#070606',
  bodyMuted: '#7d7b7b',
  linkGreen: '#04c129',
  bodyText: '#2a2929',
  accentYellow: '#ffc508',
  statBorderInv: 'rgba(4, 193, 41, 0.28)',
  statBorderStock: 'rgba(255, 197, 8, 0.35)',
  statBorderLow: 'rgba(251, 198, 170, 0.35)',
  cardBorder: '#f3f3f3',
  imageWellBorder: '#f8f8f8',
};

const ASSETS = {
  bulkBanner: require('../assets/images/store-dashboard/bulk-orders-banner.png'),
  avatarPhoto: require('../assets/images/store-dashboard/avatar-ring-inner.png'),
  bell: require('../assets/images/store-dashboard/bell-notification.png'),
  bodyCurve: require('../assets/images/store-dashboard/body-header-curve.png'),
  /** Same body wash as Inventory / Notifications / Profile. */
  bodyGradientBg: require('../assets/images/body-gradient-bg.png'),
  /** Full-width 428×193 asset — clipped to right strip in hero (Inventory / Figma chrome). */
  headerBg: require('../assets/images/header-bg.png'),
  statIconInventory: require('../assets/images/store-dashboard/stat-icon-inventory.png'),
  statIconOutStock: require('../assets/images/store-dashboard/stat-icon-out-stock.png'),
  statIconLowStock: require('../assets/images/store-dashboard/stat-icon-low-stock.png'),
  productThumb: require('../assets/images/store-dashboard/product-thumb-twisted-hemp.png'),
  cartPlusLayer: require('../assets/images/store-dashboard/product-cart-plus-layer.png'),
  cartBadge: require('../assets/images/store-dashboard/product-cart-badge.png'),
  productsDivider: require('../assets/images/store-dashboard/products-divider-line.png'),
};

function u(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}
/**
 * Figma 101:9640 icon frames (pt @ 428 width). Raster exports are 2–5×;
 * layout sizes must match canvas, not pixel dimensions of PNGs.
 */
const ICON_PT = {
  /** Bell export frame 52×51 — keep close; inner glyph reads smaller. */
  bellW: 46,
  bellH: 45,
  /** Figma 50pt outer — full size so the photo reads clearly on the gradient. */
  avatarOuter: 50,
  /** Stat tile glyphs sit in upper band of 110-high card (~25–28pt). */
  statGlyph: 26,
  /** Stat KPI card 101:9708 — padding + icon→value rhythm (pt @ 428). */
  statPadX: 11,
  statPadTop: 14,
  statValueToLabel: 4,
  statPadBottom: 11,
  /** Top-right add control on product image well. */
  cartPlus: 26,
  /** Bottom inventory/cart badge on card. */
  cartBadge: 21,
} as const;

function tileCardShadow() {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.25,
    shadowRadius: 45,
    elevation: 4,
  };
}

type Props = {
  /** No on-screen back control; used only for Android hardware back → Manage Store. */
  onBack?: () => void;
};

const NEW_PRODUCT_DEMO_CATEGORY = 'Smoke Accessories';

export default function StoreDashboardScreen({ onBack }: Props) {
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [marginProfitOpen, setMarginProfitOpen] = useState(false);
  const [productListOpen, setProductListOpen] = useState(false);
  const [productDetailsSelection, setProductDetailsSelection] =
    useState<ProductDetailsPayload | null>(null);
  const { width: screenW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;

  const headerGradH = u(FIGMA_HEADER_GRAD_H, sx);
  const curveH = screenW * (FIGMA_CURVE_H / FIGMA_W);
  /** Curve strip overlaps header bottom — Figma 101:9973 layout vs 101:9649. */
  const curveTop = headerGradH - u(FIGMA_CURVE_TOP_BEFORE_HEADER_END, sx);
  const padXGreeting = u(18.56, sx);
  const bannerW = u(385, sx);
  /** User banner asset 385×172; Figma card 165 tall — width-driven scale. */
  const bannerH = (bannerW * 172) / 385;
  const statCardW = u(120, sx);
  const statCardH = u(110, sx);
  const statGap = u(12.5, sx);
  const statRowPadX = u(21.5, sx);
  const productListPadX = u(12, sx);
  const productGap = u(10, sx);
  /** Figma 210+210+gap overflows 428 — fit pair to device width like Inventory tiles. */
  const productPairInnerW = screenW - 2 * productListPadX;
  const productCardW = (productPairInnerW - productGap) / 2;
  const productCardH = u(215, sx);
  const imageWellW = productCardW - u(16, sx);
  const imageWellH = u(120, sx);
  /** Figma thumb ~117 in 190 well — slight scale-down so pack art doesn’t dominate. */
  const thumbSize = imageWellW * (117.487 / 190) * 0.9;
  const bellW = u(ICON_PT.bellW, sx);
  const bellH = u(ICON_PT.bellH, sx);
  const avatarOuter = u(ICON_PT.avatarOuter, sx);
  /** Figma 44.192 photo / 50 outer — derive stroke so ring stays proportional at any outer size. */
  const avatarPhotoD = (avatarOuter * 44.192) / 50;
  const avatarRingStroke = (avatarOuter - avatarPhotoD) / 2;
  const statGlyph = u(ICON_PT.statGlyph, sx);
  const statPadX = u(ICON_PT.statPadX, sx);
  const statPadTop = u(ICON_PT.statPadTop, sx);
  const statValueToLabel = u(ICON_PT.statValueToLabel, sx);
  const statPadBottom = u(ICON_PT.statPadBottom, sx);
  const cartPlus = u(ICON_PT.cartPlus, sx);
  const cartBadge = u(ICON_PT.cartBadge, sx);
  const pagerH = u(FIGMA_PAGER_H, sx);
  const pagerGap = u(FIGMA_PAGER_GAP, sx);
  const pagerBarW = u(FIGMA_PAGER_BAR_W, sx);
  /** Align with Notification / Profile / Manage Store scroll wash. */
  const bodyGradH = screenW * (1040 / 428);
  /** Figma 101:9974 — absolute y from frame top (428-wide canvas). */
  const pagerTop = u(FIGMA_PAGER_TOP, sx);
  /** Push greeting + banner lower in the hero; tighter bottom → sit nearer pager (Figma rhythm). */
  const heroContentPadTop = insets.top + u(12, sx) + u(32, sx);
  const bannerAfterGreeting = u(16, sx);
  const bannerBeforePager = u(12, sx);
  /** Scroll continuation after wave — keep small so stat row sits near the curve. */
  const heroPadBelowCurve = u(10, sx);
  /** Right strip only — header-bg.png is 428×193; artwork sits on the right of the canvas. */
  const headerBgClipW = u(230, sx);

  useEffect(() => {
    if (!onBack || notificationsOpen || marginProfitOpen || productListOpen || productDetailsSelection) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [onBack, notificationsOpen, marginProfitOpen, productListOpen, productDetailsSelection]);

  const navInset = bottomNavContentInset(sx, insets.bottom);

  return (
    <View style={[styles.root, { backgroundColor: C.screenBg }]}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: u(48, sx) + navInset },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Shared body gradient wash (Inventory-style), behind hero + body. */}
        <View style={[styles.decorAnchor, { height: bodyGradH }]} pointerEvents="none">
          <Image
            source={ASSETS.bodyGradientBg}
            style={{ width: screenW, height: bodyGradH }}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
        </View>

        {/* Hero — solid header chrome + curve (hero opaque layers sit above gradient). */}
        <View style={{ width: screenW, overflow: 'visible' }}>
          <View
            style={{
              width: screenW,
              height: curveTop + curveH + heroPadBelowCurve,
              position: 'relative',
              backgroundColor: 'transparent',
            }}
          >
            <View
              style={[
                styles.headerGradient,
                {
                  height: headerGradH,
                  width: screenW,
                  zIndex: 0,
                  backgroundColor: C.headerGreen,
                },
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
                source={ASSETS.headerBg}
                style={{
                  position: 'absolute',
                  top: 0,
                  right: 0,
                  width: screenW,
                  height: headerGradH,
                }}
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
              style={[styles.headerContent, { paddingTop: heroContentPadTop, paddingHorizontal: padXGreeting }]}
              pointerEvents="box-none"
            >
              <View style={styles.greetingRow}>
                <View
                  style={[
                    styles.avatarRingWrap,
                    {
                      width: avatarOuter,
                      height: avatarOuter,
                      borderRadius: avatarOuter / 2,
                      padding: avatarRingStroke,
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
                    <Image
                      source={ASSETS.avatarPhoto}
                      style={{ width: '100%', height: '100%' }}
                      resizeMode="contain"
                      accessibilityIgnoresInvertColors
                    />
                  </View>
                </View>

                <View style={[styles.greetingTextCol, { marginLeft: u(10, sx), flex: 1 }]}>
                  <Text
                    style={[styles.hiLine, { fontSize: u(18, sx), lineHeight: u(23, sx) }]}
                    {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                  >
                    Hi John! 👋
                  </Text>
                  <Text
                    style={[styles.subHi, { fontSize: u(16, sx), lineHeight: u(23, sx), marginTop: u(4, sx) }]}
                    {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                  >
                    Here’s your store overview
                  </Text>
                </View>

                <Pressable
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel="Notifications"
                  style={{ marginLeft: u(6, sx) }}
                  onPress={() => setNotificationsOpen(true)}
                >
                  <Image
                    source={ASSETS.bell}
                    style={{ width: bellW, height: bellH }}
                    resizeMode="contain"
                    accessibilityIgnoresInvertColors
                  />
                </Pressable>
              </View>

              <View
                style={[
                  styles.bannerWrap,
                  { marginTop: bannerAfterGreeting, marginBottom: bannerBeforePager, width: bannerW, alignSelf: 'center' },
                ]}
              >
                <Image
                  source={ASSETS.bulkBanner}
                  style={{ width: bannerW, height: bannerH, borderRadius: u(15, sx) }}
                  resizeMode="cover"
                  accessibilityIgnoresInvertColors
                />
              </View>
            </View>

            {/* Body white directly under gradient so curve PNG transparency shows the wave (not green-on-green). */}
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: 0,
                top: headerGradH,
                width: screenW,
                height: Math.max(0, curveTop + curveH - headerGradH) + heroPadBelowCurve,
                backgroundColor: C.screenBg,
                zIndex: 1,
              }}
            />

            <Image
              source={ASSETS.bodyCurve}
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
              <View style={[styles.pagerBar, { width: pagerBarW, height: pagerH, borderRadius: u(100, sx) }]} />
              <View
                style={[
                  styles.pagerDot,
                  { width: pagerH, height: pagerH, borderRadius: u(100, sx), marginLeft: pagerGap },
                ]}
              />
              <View
                style={[
                  styles.pagerDot,
                  { width: pagerH, height: pagerH, borderRadius: u(100, sx), marginLeft: pagerGap },
                ]}
              />
            </View>
          </View>
        </View>

        {/* Stat tiles — 101:9707–101:9729 */}
        <View
          style={[
            styles.statRow,
            { paddingHorizontal: statRowPadX, marginTop: u(4, sx), gap: statGap },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Total inventory margin and profit"
            onPress={() => setMarginProfitOpen(true)}
          >
            <StatCard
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
              icon={ASSETS.statIconInventory}
              value="$25.00"
              label="Total Inventory"
            />
          </Pressable>
          <StatCard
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
            icon={ASSETS.statIconOutStock}
            value="200"
            label="Out of Stock"
          />
          <StatCard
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
            icon={ASSETS.statIconLowStock}
            value="2563"
            label="Low Stock"
          />
        </View>

        {/* New Products header — 101:9966–101:9971 */}
        <View style={[styles.newProductsHeader, { marginTop: u(14, sx), paddingHorizontal: productListPadX }]}>
          <View style={styles.newTitleRow}>
            <Text
              style={[styles.newProductsTitle, { fontSize: u(18, sx), lineHeight: u(33, sx) }]}
              {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
            >
              New Products
            </Text>
            <View style={[styles.newPill, { marginLeft: u(8, sx), height: u(20, sx), paddingHorizontal: u(10, sx) }]}>
              <Text style={[styles.newPillText, { fontSize: u(12, sx), letterSpacing: u(0.24, sx) }]}>New</Text>
            </View>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="View all new products"
            onPress={() => setProductListOpen(true)}
          >
            <Text style={[styles.viewAll, { fontSize: u(14, sx), lineHeight: u(33, sx) }]}>View All</Text>
          </Pressable>
        </View>

        {/* Product pair + vertical rule — 101:9730–101:9766 */}
        <View
          style={[
            styles.productRow,
            { marginTop: u(8, sx), paddingHorizontal: productListPadX },
          ]}
        >
          <ProductCard
            sx={sx}
            cardW={productCardW}
            cardH={productCardH}
            imageWellW={imageWellW}
            imageWellH={imageWellH}
            thumbSize={thumbSize}
            cartPlusSize={cartPlus}
            cartBadgeSize={cartBadge}
            titleLine1="Twisted Hemp Wrap"
            titleLine2="4/99 Blue Rasp"
            onPress={() =>
              setProductDetailsSelection({
                titleLine1: 'Twisted Hemp Wrap',
                titleLine2: '4/99 Blue Rasp',
                category: NEW_PRODUCT_DEMO_CATEGORY,
              })
            }
          />
          <View
            style={{
              width: productGap,
              alignSelf: 'stretch',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            pointerEvents="none"
          >
            <Image
              source={ASSETS.productsDivider}
              style={{
                width: u(47.88, sx),
                height: u(2, sx),
                transform: [{ rotate: '90deg' }],
              }}
              resizeMode="stretch"
            />
          </View>
          <ProductCard
            sx={sx}
            cardW={productCardW}
            cardH={productCardH}
            imageWellW={imageWellW}
            imageWellH={imageWellH}
            thumbSize={thumbSize}
            cartPlusSize={cartPlus}
            cartBadgeSize={cartBadge}
            titleLine1="Twisted Hemp Wrap"
            titleLine2="4/99 Cali/Dream"
            onPress={() =>
              setProductDetailsSelection({
                titleLine1: 'Twisted Hemp Wrap',
                titleLine2: '4/99 Cali/Dream',
                category: NEW_PRODUCT_DEMO_CATEGORY,
              })
            }
          />
        </View>
      </ScrollView>
      {notificationsOpen && (
        <View
          style={[StyleSheet.absoluteFillObject, { zIndex: 50, ...(Platform.OS === 'android' ? { elevation: 50 } : {}) }]}
          pointerEvents="auto"
        >
          <NotificationScreen onBack={() => setNotificationsOpen(false)} />
        </View>
      )}
      {!notificationsOpen && !productListOpen && productDetailsSelection === null && marginProfitOpen && (
        <View
          style={[StyleSheet.absoluteFillObject, { zIndex: 50, ...(Platform.OS === 'android' ? { elevation: 50 } : {}) }]}
          pointerEvents="auto"
        >
          <MarginProfitScreen onBack={() => setMarginProfitOpen(false)} />
        </View>
      )}
      {productListOpen && (
        <View
          style={[StyleSheet.absoluteFillObject, { zIndex: 55, ...(Platform.OS === 'android' ? { elevation: 55 } : {}) }]}
          pointerEvents="auto"
        >
          <ProductListScreen
            onBack={() => setProductListOpen(false)}
            onProductPress={(product) => setProductDetailsSelection(product)}
          />
        </View>
      )}
      {productDetailsSelection != null && (
        <View
          style={[StyleSheet.absoluteFillObject, { zIndex: 56, ...(Platform.OS === 'android' ? { elevation: 56 } : {}) }]}
          pointerEvents="auto"
        >
          <ProductDetailsScreen
            product={productDetailsSelection}
            onBack={() => setProductDetailsSelection(null)}
          />
        </View>
      )}
    </View>
  );
}

type StatCardProps = {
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
  icon: number;
  value: string;
  label: string;
};

function StatCard({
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
}: StatCardProps) {
  return (
    <View style={[styles.statCardOuter, { width: w, height: h, borderColor }, tileCardShadow()]}>
      <LinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.statCardFill, { borderRadius: u(10, sx) }]}
      />
      {/* Figma 101:9708 — glyph top-left (~11pt inset); figures sit lower in the 110pt tile. */}
      <View
        style={{
          flex: 1,
          paddingLeft: padX,
          paddingRight: padX,
          paddingTop: padTop,
          paddingBottom: padBottom,
        }}
      >
        <Image
          source={icon}
          style={{ width: iconSize, height: iconSize, alignSelf: 'flex-start' }}
          resizeMode="contain"
        />
        <View style={{ marginTop: 'auto' }}>
          <Text
            style={[styles.statValue, { fontSize: u(18, sx), lineHeight: u(23, sx) }]}
            {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
          >
            {value}
          </Text>
          <Text
            style={[
              styles.statLabel,
              { fontSize: u(12, sx), lineHeight: u(16, sx), marginTop: valueToLabel },
            ]}
            {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
          >
            {label}
          </Text>
        </View>
      </View>
    </View>
  );
}

type ProductCardProps = {
  sx: number;
  cardW: number;
  cardH: number;
  imageWellW: number;
  imageWellH: number;
  thumbSize: number;
  cartPlusSize: number;
  cartBadgeSize: number;
  titleLine1: string;
  titleLine2: string;
  onPress: () => void;
};

function ProductCard({
  sx,
  cardW,
  cardH,
  imageWellW,
  imageWellH,
  thumbSize,
  cartPlusSize,
  cartBadgeSize,
  titleLine1,
  titleLine2,
  onPress,
}: ProductCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Product ${titleLine1} ${titleLine2}`}
      onPress={onPress}
      style={[styles.productCard, { width: cardW, height: cardH, borderRadius: u(10, sx) }, tileCardShadow()]}
    >
      <View
        style={[
          styles.imageWell,
          {
            width: imageWellW,
            height: imageWellH,
            borderRadius: u(12, sx),
            marginTop: u(10, sx),
            alignSelf: 'center',
          },
        ]}
      >
        <Image
          source={ASSETS.productThumb}
          style={{ width: thumbSize, height: thumbSize, alignSelf: 'center', marginTop: u(2, sx) }}
          resizeMode="contain"
        />
        <Image
          source={ASSETS.cartPlusLayer}
          style={{
            position: 'absolute',
            right: u(5, sx),
            top: u(4, sx),
            width: cartPlusSize,
            height: cartPlusSize,
          }}
          resizeMode="contain"
        />
      </View>
      <View style={{ marginTop: u(16, sx), paddingHorizontal: u(10, sx) }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text
            style={[
              styles.productCategory,
              {
                flex: 1,
                fontSize: u(12, sx),
                lineHeight: u(20, sx),
                paddingRight: u(8, sx),
              },
            ]}
          >
            Smoke Accessories
          </Text>
          <Image
            source={ASSETS.cartBadge}
            style={{
              width: cartBadgeSize,
              height: cartBadgeSize,
              flexShrink: 0,
            }}
            resizeMode="contain"
          />
        </View>
        <Text style={[styles.productTitle, { fontSize: u(14, sx), lineHeight: u(20, sx), marginTop: u(2, sx) }]}>
          {titleLine1}
        </Text>
        <Text style={[styles.productTitle, { fontSize: u(14, sx), lineHeight: u(20, sx) }]}>{titleLine2}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  decorAnchor: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: -1,
  },
  headerGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  headerContent: {
    zIndex: 8,
    width: '100%',
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarRingWrap: {
    backgroundColor: C.accentYellow,
    overflow: 'hidden',
    flexShrink: 0,
  },
  avatarPhotoClip: {
    overflow: 'hidden',
    /** Matches hero green so `contain` letterboxing blends on the gradient. */
    backgroundColor: 'rgba(8, 59, 48, 0.65)',
  },
  greetingTextCol: {
    justifyContent: 'center',
  },
  hiLine: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: '#ffffff',
    textTransform: 'capitalize',
  },
  subHi: {
    fontFamily: 'Parkinsans_400Regular',
    color: 'rgba(255,255,255,0.7)',
    textTransform: 'capitalize',
  },
  bannerWrap: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
  },
  pagerBar: {
    backgroundColor: '#ffffff',
  },
  pagerDot: {
    backgroundColor: 'rgba(255,255,255,0.52)',
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-start',
    flexWrap: 'nowrap',
  },
  statCardOuter: {
    borderRadius: 10,
    borderWidth: 1,
    overflow: 'hidden',
    backgroundColor: '#fff',
  },
  statCardFill: {
    ...StyleSheet.absoluteFillObject,
  },
  statValue: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: C.primaryText,
    textTransform: 'capitalize',
  },
  statLabel: {
    fontFamily: 'Parkinsans_400Regular',
    color: C.bodyMuted,
    textTransform: 'capitalize',
  },
  newProductsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  newTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  newProductsTitle: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: '#000000',
    textTransform: 'capitalize',
  },
  newPill: {
    backgroundColor: C.accentYellow,
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  newPillText: {
    fontFamily: 'Inter_400Regular',
    color: C.bodyText,
  },
  viewAll: {
    fontFamily: 'Parkinsans_500Medium',
    color: C.linkGreen,
    textTransform: 'capitalize',
  },
  productRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  productCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: C.cardBorder,
    overflow: 'hidden',
  },
  imageWell: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: C.imageWellBorder,
    alignItems: 'center',
    overflow: 'hidden',
  },
  productCategory: {
    fontFamily: 'Parkinsans_500Medium',
    color: C.linkGreen,
    textTransform: 'capitalize',
  },
  productTitle: {
    fontFamily: 'Parkinsans_500Medium',
    color: C.primaryText,
    textTransform: 'capitalize',
  },
});
