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
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import HeaderBottomAccentStrip from './HeaderBottomAccentStrip';
import {
  ProductDetailFlagIcon,
  ProductDetailInStockIcon,
  FIGMA_PRODUCT_DETAIL_FLAG_H_PT,
  FIGMA_PRODUCT_DETAIL_FLAG_W_PT,
} from './productDetailsSvgAssets';
import { bottomNavContentInset } from '../constants/bottomNav';
import {
  HEADER_BACK_MARGIN_LEFT_PT,
  HEADER_BAND_SCALE,
  FIGMA_RECEIPT_SCAN_HEADER_BAND_PT,
  FIGMA_RECEIPT_SCAN_HEADER_BOTTOM_GAP_PT,
} from '../constants/screenHeader';

const FIGMA_W = 428;
const FIGMA_HEADER_IMG_H_PT = FIGMA_RECEIPT_SCAN_HEADER_BAND_PT * HEADER_BAND_SCALE;
const FIGMA_AFTER_HEADLINE_GAP_TO_SECTION_PT = 58;

const C = {
  screenBg: '#ffffff',
  headerGreen: '#083b30',
  primaryText: '#070606',
  linkGreen: '#04c129',
  divider: '#e9e9e9',
  imageCardBorder: '#e9e9e9',
};

const ASSETS = {
  headerBg: require('../../assets/images/cart/header-bg.png'),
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

type Props = {
  onBack: () => void;
  onFlag?: () => void;
  product: ProductDetailsFigmaPayload;
  /** Inventory status label beside category (e.g. In Stock). */
  stockStatus?: string;
  children?: React.ReactNode;
};

function u(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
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

function InfoCellsRow({
  label,
  value,
  sx,
  insetX,
}: {
  label: string;
  value: string;
  sx: number;
  insetX: number;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: u(14, sx),
        paddingHorizontal: insetX,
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

export default function ProductDetailsFigmaView({ onBack, onFlag, product, stockStatus, children }: Props) {
  const { width: screenW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;

  const insetX = u(22.03, sx);
  const flagW = u(FIGMA_PRODUCT_DETAIL_FLAG_W_PT, sx);
  const flagH = u(FIGMA_PRODUCT_DETAIL_FLAG_H_PT, sx);
  const heroH = u(FIGMA_HEADER_IMG_H_PT, sx);
  const accentH = u(3, sx);
  const headerBlockH = insets.top + heroH;
  const stickyUnderlayH = headerBlockH + accentH;
  const scrollLeadAfterChrome = u(14, sx);
  const headerOverlayBottomPad = u(FIGMA_RECEIPT_SCAN_HEADER_BOTTOM_GAP_PT, sx);
  const contentW = u(385, sx);
  const imageCardH = u(243.1578826904297, sx);
  const backIconH = u(15, sx);
  const navInset = bottomNavContentInset(sx, insets.bottom);

  const category = product.category.replace(/_/g, ' ');
  const price = product.price ?? '$0.00';
  const brand = product.brand || '—';
  const upc = product.upc || '—';
  const normalizedCategoryCopy =
    category.trim().toLowerCase() === 'smoke accesories' ? 'Smoke Accessories' : category;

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
        <View style={[styles.headerBlock, { height: headerBlockH }]}>
          <Image
            source={ASSETS.headerBg}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: screenW,
              height: headerBlockH,
            }}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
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

              <View style={[styles.heroTitleRow, { marginTop: u(6, sx), width: '100%' }]}>
                <Text
                  style={[
                    styles.heroTitle,
                    {
                      flex: 1,
                      marginRight: u(12, sx),
                      fontSize: u(24, sx),
                      lineHeight: u(33, sx),
                    },
                  ]}
                  {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                >
                  Product Details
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
                        marginRight: u(HEADER_BACK_MARGIN_LEFT_PT, sx),
                        minWidth: flagW,
                        minHeight: flagH,
                        justifyContent: 'center',
                        alignItems: 'center',
                      },
                    ]}
                  >
                    <ProductDetailFlagIcon width={flagW} height={flagH} />
                  </Pressable>
                ) : null}
              </View>

              <Text
                style={[
                  styles.heroSubtitle,
                  {
                    marginTop: u(4, sx),
                    fontSize: u(16, sx),
                    lineHeight: u(25, sx),
                    letterSpacing: 0.32,
                    maxWidth: u(320, sx),
                  },
                ]}
                {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
              >
                Scan UPC to search inventory
              </Text>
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
        <View style={{ width: screenW, alignSelf: 'center' }}>
          <View style={{ alignItems: 'center', paddingHorizontal: insetX }}>
            <View
              style={[
                styles.imageCard,
                {
                  width: contentW,
                  height: imageCardH,
                  borderRadius: u(12, sx),
                },
              ]}
            >
              {product.imageUri ? (
                <Image
                  source={{ uri: product.imageUri }}
                  style={{
                    width: Math.min(u(238, sx), contentW * 0.62),
                    height: Math.min(u(238, sx), imageCardH * 0.98),
                    alignSelf: 'center',
                    marginTop: u(4, sx),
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
                    marginTop: u(4, sx),
                  }}
                  resizeMode="contain"
                  accessibilityIgnoresInvertColors
                />
              )}
            </View>
          </View>

          <View style={{ paddingHorizontal: insetX }}>
            <Text
              style={[styles.categoryLabel, { marginTop: u(18, sx), fontSize: u(14, sx), lineHeight: u(20, sx) }]}
              numberOfLines={1}
            >
              {category}
            </Text>

            {stockStatus ? (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  marginTop: u(8, sx),
                }}
              >
                <ProductDetailInStockIcon width={u(10, sx)} height={u(10, sx)} />
                <Text
                  style={[
                    styles.stockStatusLabel,
                    { marginLeft: u(6, sx), fontSize: u(14, sx), lineHeight: u(20, sx) },
                  ]}
                  numberOfLines={1}
                  {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                >
                  {stockStatus}
                </Text>
              </View>
            ) : null}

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
              <Text
                style={[styles.price, { fontSize: u(20, sx), lineHeight: u(33, sx) }]}
                numberOfLines={1}
              >
                {price}
              </Text>
            </View>
          </View>

          <View style={{ marginTop: u(FIGMA_AFTER_HEADLINE_GAP_TO_SECTION_PT, sx) }}>
            <FullBleedHairline />
          </View>

          <View style={{ marginTop: u(24, sx), paddingHorizontal: insetX }}>
            <Text style={[styles.sectionTitle, { fontSize: u(18, sx), lineHeight: u(28, sx) }]}>
              Product Information
            </Text>
          </View>

          <View style={{ marginTop: u(18, sx) }}>
            <InfoCellsRow label="Brand" value={brand} sx={sx} insetX={insetX} />
            <FullBleedHairline />
            <InfoCellsRow label="Category" value={normalizedCategoryCopy} sx={sx} insetX={insetX} />
            <FullBleedHairline />
            <InfoCellsRow label="UPC" value={upc} sx={sx} insetX={insetX} />
            <FullBleedHairline />
          </View>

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
    backgroundColor: 'transparent',
  },
  headerBlock: {
    width: '100%',
    overflow: 'hidden',
    backgroundColor: C.headerGreen,
  },
  headerOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 4,
    flexDirection: 'column',
    justifyContent: 'flex-end',
  },
  headerInner: {
    width: '100%',
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
  },
  heroTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backHit: {
    paddingVertical: 4,
    paddingRight: 12,
  },
  flagHit: {
    paddingVertical: 4,
    justifyContent: 'center',
    alignItems: 'center',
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
  scroll: { flex: 1 },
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
});
