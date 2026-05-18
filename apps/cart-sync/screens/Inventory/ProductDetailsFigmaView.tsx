import React, { useEffect } from 'react';
import {
  BackHandler,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import HeaderBottomAccentStrip from './HeaderBottomAccentStrip';
import {
  ProductDetailFlagIcon,
  ProductDetailInStockIcon,
  ProductDetailLessStockIcon,
  ProductDetailIncreaseStockIcon,
  ProductDetailEditStockIcon,
  FIGMA_PRODUCT_DETAIL_FLAG_H_PT,
  FIGMA_PRODUCT_DETAIL_FLAG_W_PT,
  FIGMA_PRODUCT_DETAIL_STOCK_BTN_ICON_PT,
  FIGMA_PRODUCT_DETAIL_EDIT_STOCK_ICON_PT,
  FIGMA_PRODUCT_DETAIL_IN_STOCK_ICON_PT,
} from './productDetailsSvgAssets';
import { bottomNavContentInset } from '../constants/bottomNav';
import {
  HEADER_BACK_MARGIN_LEFT_PT,
  HEADER_BAND_SCALE,
  FIGMA_RECEIPT_SCAN_HEADER_BAND_PT,
  FIGMA_RECEIPT_SCAN_HEADER_BOTTOM_GAP_PT,
} from '../constants/screenHeader';

/** Figma 335:1120 — Product Details */
const FIGMA_W = 428;
const FIGMA_HEADER_IMG_H_PT = FIGMA_RECEIPT_SCAN_HEADER_BAND_PT * HEADER_BAND_SCALE;
const FIGMA_AFTER_HEADLINE_GAP_TO_SECTION_PT = 58;

const C = {
  screenBg: '#ffffff',
  headerGreen: '#083b30',
  primaryText: '#070606',
  muted: '#9f9e9e',
  linkGreen: '#04c129',
  accentYellow: '#ffc508',
  divider: '#e9e9e9',
  imageCardBorder: '#e9e9e9',
  cardBorder: '#efefef',
  stockWellGreen: 'rgba(4, 193, 41, 0.1)',
  statWellGreen: 'rgba(4, 193, 41, 0.1)',
  statWellBorder: 'rgba(4, 193, 41, 0.2)',
};

const ASSETS = {
  headerBg: require('../../assets/images/cart/header-bg.png'),
  bodyGradientBg: require('../../assets/images/dashboard/body-gradient-bg.png'),
  backChevron: require('../../assets/images/cart/back-chevron-figma.png'),
  productThumb: require('../../assets/images/store-dashboard/product-thumb-twisted-hemp.png'),
};

export type ProductDetailsFigmaPayload = {
  name: string;
  category: string;
  price?: string;
  brand?: string;
  upc?: string;
  imageUri?: string | null;
  imageEmoji?: string;
};

export type ProductDetailFigmaStatus = 'in_stock' | 'low_stock' | 'out_stock';

export type ProductDetailInventoryBlock = {
  stock: number;
  status: ProductDetailFigmaStatus;
  statusLabel: string;
  isLoading?: boolean;
  canEditStock?: boolean;
  onQuickStockDelta: (delta: number) => void;
  onEditStock: () => void;
};

type Props = {
  onBack: () => void;
  onFlag?: () => void;
  product: ProductDetailsFigmaPayload;
  /** Shown under category when no inventory block (catalog-only detail). */
  stockStatus?: string;
  inventory?: ProductDetailInventoryBlock;
  children?: React.ReactNode;
};

function u(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

function cardShadow() {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.43,
    shadowRadius: 45,
    elevation: 5,
  };
}

function FullBleedHairline() {
  const thickness = Math.max(StyleSheet.hairlineWidth * 2, 1);
  return (
    <View
      accessible={false}
      pointerEvents="none"
      style={{
        alignSelf: 'stretch',
        width: '100%',
        height: thickness,
        backgroundColor: C.divider,
      }}
    />
  );
}

function InfoCellsRow({ label, value, sx }: { label: string; value: string; sx: number }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: u(14, sx),
      }}
    >
      <Text
        style={[styles.infoLabel, { fontSize: u(16, sx), lineHeight: u(33, sx), flex: 1, marginRight: u(12, sx) }]}
        {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
      >
        {label}
      </Text>
      <Text
        style={[
          styles.infoValue,
          { fontSize: u(16, sx), lineHeight: u(33, sx), textAlign: 'right', flexShrink: 1 },
        ]}
        {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
      >
        {value}
      </Text>
    </View>
  );
}

function StatTile({
  sx,
  width,
  height,
  label,
  value,
  iconName,
}: {
  sx: number;
  width: number;
  height: number;
  label: string;
  value: string;
  iconName: React.ComponentProps<typeof Ionicons>['name'];
}) {
  return (
    <View
      style={[
        styles.statTile,
        {
          width,
          height,
          borderRadius: u(10, sx),
          paddingHorizontal: u(12, sx),
          paddingVertical: u(12, sx),
        },
        cardShadow(),
      ]}
    >
      <View
        style={[
          styles.statIconWell,
          {
            width: u(45, sx),
            height: u(45, sx),
            borderRadius: u(10, sx),
          },
        ]}
      >
        <Ionicons name={iconName} size={u(24, sx)} color={C.linkGreen} />
      </View>
      <View style={{ flex: 1, marginLeft: u(10, sx), justifyContent: 'center' }}>
        <Text style={[styles.statLabel, { fontSize: u(12, sx), lineHeight: u(18, sx) }]}>{label}</Text>
        <Text
          style={[styles.statValue, { fontSize: u(18, sx), lineHeight: u(28, sx), marginTop: u(2, sx) }]}
          numberOfLines={1}
        >
          {value}
        </Text>
      </View>
    </View>
  );
}

function StockManagementCard({
  sx,
  contentW,
  stock,
  statusLabel,
  disabled,
  onQuickStockDelta,
  onEditStock,
}: {
  sx: number;
  contentW: number;
  stock: number;
  statusLabel: string;
  disabled?: boolean;
  onQuickStockDelta: (delta: number) => void;
  onEditStock: () => void;
}) {
  const stockCardH = u(192.011, sx);
  const stockWellH = u(121.562, sx);
  const stockWellW = u(365, sx);
  const stockIconSize = u(FIGMA_PRODUCT_DETAIL_IN_STOCK_ICON_PT, sx);
  const stockBtnW = u(90, sx);
  const stockBtnMidW = u(162, sx);
  const stockBtnH = u(35, sx);
  const stockBtnIcon = u(FIGMA_PRODUCT_DETAIL_STOCK_BTN_ICON_PT, sx);
  const editStockIcon = u(FIGMA_PRODUCT_DETAIL_EDIT_STOCK_ICON_PT, sx);

  return (
    <View
      style={[
        styles.stockCard,
        {
          width: contentW,
          minHeight: stockCardH,
          borderRadius: u(10, sx),
          paddingBottom: u(14, sx),
          marginTop: u(12, sx),
        },
        cardShadow(),
      ]}
    >
      <View
        style={[
          styles.stockWell,
          {
            width: stockWellW,
            height: stockWellH,
            borderRadius: u(8, sx),
            marginTop: u(11, sx),
            alignSelf: 'center',
          },
        ]}
      >
        <ProductDetailInStockIcon width={stockIconSize} height={stockIconSize} />
        <Text
          style={[styles.stockCount, { fontSize: u(30, sx), lineHeight: u(33, sx), marginTop: u(8, sx) }]}
          {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
        >
          {stock}
        </Text>
        <Text
          style={[styles.stockWellLabel, { fontSize: u(16, sx), lineHeight: u(33, sx), marginTop: u(4, sx) }]}
          {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
        >
          {statusLabel}
        </Text>
      </View>

      <View
        style={[
          styles.stockBtnRow,
          {
            marginTop: u(12, sx),
            paddingHorizontal: u(12, sx),
            gap: u(8, sx),
          },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Decrease stock by 5"
          disabled={disabled}
          onPress={() => onQuickStockDelta(-5)}
          style={[
            styles.stockBtn,
            { width: stockBtnW, height: stockBtnH, borderRadius: u(6, sx), opacity: disabled ? 0.5 : 1 },
          ]}
        >
          <ProductDetailLessStockIcon width={stockBtnIcon} height={stockBtnIcon} />
          <Text style={[styles.stockBtnText, { fontSize: u(12, sx), marginLeft: u(4, sx) }]}>-5</Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Edit stock quantity"
          disabled={disabled}
          onPress={onEditStock}
          style={[
            styles.stockBtn,
            {
              width: stockBtnMidW,
              height: stockBtnH,
              borderRadius: u(6, sx),
              opacity: disabled ? 0.5 : 1,
            },
          ]}
        >
          <ProductDetailEditStockIcon width={editStockIcon} height={editStockIcon} />
          <Text style={[styles.stockBtnText, { fontSize: u(12, sx), marginLeft: u(6, sx) }]}>Edit Stock</Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Increase stock by 5"
          disabled={disabled}
          onPress={() => onQuickStockDelta(5)}
          style={[
            styles.stockBtn,
            { width: stockBtnW, height: stockBtnH, borderRadius: u(6, sx), opacity: disabled ? 0.5 : 1 },
          ]}
        >
          <ProductDetailIncreaseStockIcon width={stockBtnIcon} height={stockBtnIcon} />
          <Text style={[styles.stockBtnText, { fontSize: u(12, sx), marginLeft: u(4, sx) }]}>+5</Text>
        </Pressable>
      </View>
    </View>
  );
}

export default function ProductDetailsFigmaView({
  onBack,
  onFlag,
  product,
  stockStatus,
  inventory,
  children,
}: Props) {
  const { width: screenW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;

  const insetX = u(22.03, sx);
  const contentW = u(385, sx);
  const contentInsetX = (screenW - contentW) / 2;
  const flagW = u(FIGMA_PRODUCT_DETAIL_FLAG_W_PT, sx);
  const flagH = u(FIGMA_PRODUCT_DETAIL_FLAG_H_PT, sx);
  const heroH = u(FIGMA_HEADER_IMG_H_PT, sx);
  const accentH = u(3, sx);
  const stickyUnderlayH = insets.top + heroH + accentH;
  const scrollLeadAfterChrome = u(14, sx);
  const headerOverlayBottomPad = u(FIGMA_RECEIPT_SCAN_HEADER_BOTTOM_GAP_PT, sx);
  const bodyGradH = screenW * (1040 / 428);
  const backIconH = u(15, sx);
  const navInset = bottomNavContentInset(sx, insets.bottom);
  const cardGap = u(16, sx);
  const imageCardH = u(243.1578826904297, sx);

  const category = product.category.replace(/_/g, ' ');
  const price = product.price ?? '$0.00';
  const brand = product.brand || '—';
  const upc = product.upc || '—';
  const normalizedCategoryCopy =
    category.trim().toLowerCase() === 'smoke accesories' ? 'Smoke Accessories' : category;

  const statTileW = (contentW - u(10, sx)) / 2;
  const statTileH = u(85, sx);
  const stockDisabled = Boolean(inventory?.isLoading || !inventory?.canEditStock);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [onBack]);

  return (
    <View style={[styles.root, { backgroundColor: C.screenBg }]}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <View style={[styles.stickyHeaderWrap, { width: screenW }]} pointerEvents="box-none">
        <View style={{ height: insets.top + heroH }}>
          <View style={[styles.headerStatusFill, { height: insets.top, width: screenW }]} />
          <View style={[styles.headerImageWell, { width: screenW, height: heroH }]}>
            <Image
              source={ASSETS.headerBg}
              style={{ width: screenW, height: heroH }}
              resizeMode="stretch"
              accessibilityIgnoresInvertColors
            />
          </View>
          <LinearGradient
            pointerEvents="none"
            colors={['rgba(8,59,48,0.22)', 'rgba(8,59,48,0)']}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: insets.top,
              height: Math.max(0, heroH - insets.top * 0.3),
              zIndex: 1,
            }}
          />

          <View
            pointerEvents="box-none"
            style={[
              styles.headerOverlay,
              {
                paddingTop: insets.top,
                paddingBottom: headerOverlayBottomPad,
              },
            ]}
          >
            <View style={[styles.headerInner, { paddingHorizontal: insetX }]}>
              <View style={[styles.headerTopRow, { marginTop: u(8, sx), marginBottom: u(6, sx) }]}>
                <Pressable
                  hitSlop={14}
                  accessibilityRole="button"
                  accessibilityLabel="Go back"
                  onPress={onBack}
                  style={[styles.backHit, { marginLeft: u(HEADER_BACK_MARGIN_LEFT_PT, sx) }]}
                >
                  <Image
                    source={ASSETS.backChevron}
                    style={{ height: backIconH, aspectRatio: 23 / 18 }}
                    resizeMode="contain"
                    accessibilityIgnoresInvertColors
                  />
                </Pressable>
              </View>

              <Text
                style={[
                  styles.heroTitle,
                  {
                    marginTop: u(6, sx),
                    fontSize: u(24, sx),
                    lineHeight: u(33, sx),
                  },
                ]}
                {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
              >
                Product Details
              </Text>

              <View
                style={[
                  styles.heroSubtitleRow,
                  { marginTop: u(4, sx), minHeight: flagH, paddingRight: u(HEADER_BACK_MARGIN_LEFT_PT, sx) },
                ]}
              >
                <Text
                  style={[
                    styles.heroSubtitle,
                    {
                      flex: 1,
                      marginRight: u(12, sx),
                      fontSize: u(16, sx),
                      lineHeight: u(25, sx),
                      letterSpacing: 0.32,
                    },
                  ]}
                  {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                >
                  Scan UPC to search inventory
                </Text>
                {onFlag ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Report issue"
                    hitSlop={14}
                    onPress={onFlag}
                    style={[
                      styles.flagHit,
                      {
                        minWidth: flagW,
                        minHeight: flagH,
                        justifyContent: 'flex-end',
                        alignItems: 'flex-end',
                      },
                    ]}
                  >
                    <ProductDetailFlagIcon width={flagW} height={flagH} />
                  </Pressable>
                ) : null}
              </View>
            </View>
          </View>
        </View>

        <HeaderBottomAccentStrip width={screenW} sx={sx} />
      </View>

      <ScrollView
        style={[styles.scroll, { width: screenW }]}
        contentContainerStyle={{
          width: screenW,
          flexGrow: 1,
          paddingTop: stickyUnderlayH + scrollLeadAfterChrome,
          paddingBottom: u(40, sx) + navInset,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.decorAnchor, { height: bodyGradH }]} pointerEvents="none">
          <Image
            source={ASSETS.bodyGradientBg}
            style={{ width: screenW, height: bodyGradH }}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
        </View>

        <View style={{ width: screenW, zIndex: 1, paddingHorizontal: contentInsetX }}>
          <View
            style={[
              styles.imageCard,
              {
                width: contentW,
                height: imageCardH,
                borderRadius: u(12, sx),
              },
              cardShadow(),
            ]}
          >
            {product.imageUri ? (
              <Image
                source={{ uri: product.imageUri }}
                style={{
                  width: Math.min(u(238, sx), contentW * 0.62),
                  height: Math.min(u(238, sx), imageCardH * 0.98),
                  alignSelf: 'center',
                }}
                resizeMode="contain"
                accessibilityIgnoresInvertColors
              />
            ) : product.imageEmoji ? (
              <Text style={{ fontSize: u(64, sx) }}>{product.imageEmoji}</Text>
            ) : (
              <Image
                source={ASSETS.productThumb}
                style={{
                  width: Math.min(u(238, sx), contentW * 0.62),
                  height: Math.min(u(238, sx), imageCardH * 0.98),
                  alignSelf: 'center',
                }}
                resizeMode="contain"
                accessibilityIgnoresInvertColors
              />
            )}
          </View>

          <Text
            style={[styles.categoryLabel, { marginTop: u(18, sx), fontSize: u(14, sx), lineHeight: u(20, sx) }]}
            numberOfLines={1}
          >
            {category}
          </Text>

          <View style={[styles.titlePriceRow, { marginTop: u(6, sx) }]}>
            <Text
              style={[
                styles.productHeadline,
                {
                  flex: 1,
                  marginRight: u(12, sx),
                  fontSize: u(20, sx),
                  lineHeight: u(28, sx),
                },
              ]}
              numberOfLines={3}
            >
              {product.name}
            </Text>
            <Text style={[styles.price, { fontSize: u(20, sx), lineHeight: u(33, sx) }]} numberOfLines={1}>
              {price}
            </Text>
          </View>

          <View style={{ marginTop: u(FIGMA_AFTER_HEADLINE_GAP_TO_SECTION_PT, sx) }}>
            <FullBleedHairline />
          </View>

          <Text
            style={[
              styles.sectionTitle,
              { marginTop: u(24, sx), fontSize: u(18, sx), lineHeight: u(28, sx) },
            ]}
          >
            Product Information
          </Text>

          <View style={{ marginTop: u(18, sx) }}>
            <InfoCellsRow label="Brand" value={brand} sx={sx} />
            <FullBleedHairline />
            <InfoCellsRow label="Category" value={normalizedCategoryCopy} sx={sx} />
            <FullBleedHairline />
            <InfoCellsRow label="UPC" value={upc} sx={sx} />
            <FullBleedHairline />
          </View>

          {inventory ? (
            <>
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  width: contentW,
                  marginTop: cardGap,
                }}
              >
                <StatTile
                  sx={sx}
                  width={statTileW}
                  height={statTileH}
                  label="Price"
                  value={price}
                  iconName="pricetag-outline"
                />
                <StatTile
                  sx={sx}
                  width={statTileW}
                  height={statTileH}
                  label="In Stock"
                  value={`${inventory.stock}`}
                  iconName="cube-outline"
                />
              </View>

              <Text
                style={[
                  styles.sectionTitle,
                  { marginTop: cardGap, fontSize: u(18, sx), lineHeight: u(28, sx) },
                ]}
              >
                Stock Management
              </Text>

              <StockManagementCard
                sx={sx}
                contentW={contentW}
                stock={inventory.stock}
                statusLabel={inventory.statusLabel}
                disabled={stockDisabled}
                onQuickStockDelta={inventory.onQuickStockDelta}
                onEditStock={inventory.onEditStock}
              />
            </>
          ) : stockStatus ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: cardGap }}>
              <View
                style={{
                  width: u(7, sx),
                  height: u(7, sx),
                  borderRadius: u(4, sx),
                  backgroundColor: C.linkGreen,
                  marginRight: u(6, sx),
                }}
              />
              <Text style={[styles.stockStatusLabel, { fontSize: u(14, sx), lineHeight: u(20, sx) }]}>
                {stockStatus}
              </Text>
            </View>
          ) : null}

          {children}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  stickyHeaderWrap: {
    position: 'absolute',
    left: 0,
    top: 0,
    zIndex: 10,
    elevation: 10,
    backgroundColor: C.headerGreen,
  },
  scroll: { flex: 1 },
  decorAnchor: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: -1,
  },
  headerStatusFill: { backgroundColor: C.headerGreen },
  headerImageWell: {
    position: 'absolute',
    bottom: 0,
    overflow: 'hidden',
    backgroundColor: C.headerGreen,
  },
  headerOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 4,
    flexDirection: 'column',
    justifyContent: 'flex-end',
  },
  headerInner: { width: '100%' },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
  },
  heroSubtitleRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    width: '100%',
  },
  backHit: {
    paddingVertical: 4,
    paddingRight: 12,
  },
  flagHit: {
    paddingVertical: 0,
    alignSelf: 'flex-end',
  },
  heroTitle: {
    fontFamily: 'Parkinsans_700Bold',
    color: '#ffffff',
    textTransform: 'capitalize',
  },
  heroSubtitle: {
    fontFamily: 'Inter_400Regular',
    color: '#ffffff',
  },
  imageCard: {
    borderWidth: 1,
    borderColor: C.imageCardBorder,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  categoryLabel: {
    fontFamily: 'Parkinsans_500Medium',
    color: C.linkGreen,
    textTransform: 'capitalize',
  },
  stockStatusLabel: {
    fontFamily: 'Parkinsans_400Regular',
    color: C.primaryText,
    textTransform: 'capitalize',
  },
  titlePriceRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  productHeadline: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: C.primaryText,
    textTransform: 'capitalize',
  },
  price: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: C.primaryText,
    textTransform: 'capitalize',
    flexShrink: 0,
  },
  sectionTitle: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: C.primaryText,
    textTransform: 'capitalize',
  },
  infoLabel: {
    fontFamily: 'Parkinsans_400Regular',
    color: C.primaryText,
    textTransform: 'capitalize',
  },
  infoValue: {
    fontFamily: 'Parkinsans_500Medium',
    color: C.primaryText,
    textTransform: 'capitalize',
  },
  statTile: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: C.cardBorder,
    flexDirection: 'row',
    alignItems: 'center',
  },
  statIconWell: {
    backgroundColor: C.statWellGreen,
    borderWidth: 1,
    borderColor: C.statWellBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statLabel: {
    fontFamily: 'Parkinsans_400Regular',
    color: C.muted,
    textTransform: 'capitalize',
  },
  statValue: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: C.primaryText,
    textTransform: 'capitalize',
  },
  stockCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: C.cardBorder,
    alignItems: 'center',
  },
  stockWell: {
    backgroundColor: C.stockWellGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stockCount: {
    fontFamily: 'Parkinsans_700Bold',
    color: C.primaryText,
    textAlign: 'center',
    textTransform: 'capitalize',
  },
  stockWellLabel: {
    fontFamily: 'Parkinsans_400Regular',
    color: C.primaryText,
    textAlign: 'center',
    textTransform: 'capitalize',
  },
  stockBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  stockBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e6e6e6',
  },
  stockBtnText: {
    fontFamily: 'Parkinsans_400Regular',
    color: '#2a2929',
    textTransform: 'capitalize',
  },
});
