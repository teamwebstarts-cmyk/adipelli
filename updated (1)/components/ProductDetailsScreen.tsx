import React, { useEffect } from 'react';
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
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import HeaderBottomAccentStrip from './HeaderBottomAccentStrip';
import { bottomNavContentInset } from '../constants/bottomNav';
import {
  HEADER_BACK_MARGIN_LEFT_PT,
  HEADER_BAND_SCALE,
  FIGMA_RECEIPT_SCAN_HEADER_BAND_PT,
  FIGMA_RECEIPT_SCAN_HEADER_BOTTOM_GAP_PT,
} from '../constants/screenHeader';

/**
 * Figma: "Product Details" frame 101:15173.
 * Green band matches Receipt Scan / Help Center / Notifications (`192 × HEADER_BAND_SCALE` @428).
 */
const FIGMA_W = 428;
const FIGMA_HEADER_IMG_H_PT = FIGMA_RECEIPT_SCAN_HEADER_BAND_PT * HEADER_BAND_SCALE;
/** Roughly 634 − 576.86 pt in Figma — line under title/price to section heading block. */
const FIGMA_AFTER_HEADLINE_GAP_TO_SECTION_PT = 58;
/** Figma 101:15206 “Group” (flag) frame @428-wide canvas — metadata bbox. */
const FIGMA_PRODUCT_DETAILS_FLAG_W_PT = 22.25927734375;
const FIGMA_PRODUCT_DETAILS_FLAG_H_PT = 29.676292419433594;

const C = {
  screenBg: '#ffffff',
  headerGreen: '#083b30',
  primaryText: '#070606',
  linkGreen: '#04c129',
  divider: '#e9e9e9',
  imageCardBorder: '#e9e9e9',
};

const ASSETS = {
  headerBg: require('../assets/images/header-bg.png'),
  backChevron: require('../assets/images/back-chevron-figma.png'),
  productThumb: require('../assets/images/store-dashboard/product-thumb-twisted-hemp.png'),
};

export type ProductDetailsPayload = {
  titleLine1: string;
  titleLine2: string;
  category: string;
  /** Display price, e.g. "$200.00" */
  price?: string;
  brand?: string;
  upc?: string;
};

type Props = {
  onBack: () => void;
  product: ProductDetailsPayload;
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

export default function ProductDetailsScreen({ onBack, product }: Props) {
  const { width: screenW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;

  const insetX = u(22.03, sx);
  /** Ionicons uses a square em-box; height matches Figma frame so the glyph scales like the raster. */
  const flagOutlineSizePx = Math.max(1, Math.round(u(FIGMA_PRODUCT_DETAILS_FLAG_H_PT, sx)));
  const flagHitMinW = u(FIGMA_PRODUCT_DETAILS_FLAG_W_PT, sx);
  const flagHitMinH = u(FIGMA_PRODUCT_DETAILS_FLAG_H_PT, sx);
  const heroH = u(FIGMA_HEADER_IMG_H_PT, sx);
  const accentH = u(3, sx);
  const stickyUnderlayH = insets.top + heroH + accentH;
  const scrollLeadAfterChrome = u(14, sx);
  /** Same subtitle-to-accent gap as Receipt Scan / Help Center. */
  const headerOverlayBottomPad = u(FIGMA_RECEIPT_SCAN_HEADER_BOTTOM_GAP_PT, sx);
  const contentW = u(385, sx);
  const imageCardH = u(243.1578826904297, sx);
  const backIconH = u(15, sx);
  const navInset = bottomNavContentInset(sx, insets.bottom);

  const headline = [product.titleLine1, product.titleLine2].filter(Boolean).join(' ').trim();
  const category = product.category;
  const price = product.price ?? '$200.00';
  const brand = product.brand ?? 'Wild Hemp';
  const upc = product.upc ?? '007689450067';
  const infoCategoryValue = product.category;

  /** Figma typo “Accesories” → correct label when payloads mirror the file. */
  const normalizedCategoryCopy =
    infoCategoryValue.trim().toLowerCase() === 'smoke accesories'
      ? 'Smoke Accessories'
      : infoCategoryValue;

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [onBack]);

  return (
    <View style={[styles.root, { backgroundColor: C.screenBg }]}>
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

              {/* Title + Ionicons flag (same row — flag right, aligned with headline). */}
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
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Flag or save product"
                  hitSlop={14}
                  style={[
                    styles.flagHit,
                    {
                      marginRight: u(HEADER_BACK_MARGIN_LEFT_PT, sx),
                      minWidth: flagHitMinW,
                      minHeight: flagHitMinH,
                      justifyContent: 'center',
                      alignItems: 'center',
                    },
                  ]}
                >
                  <Ionicons name="flag-outline" size={flagOutlineSizePx} color="#ffffff" />
                </Pressable>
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
          </View>
        </View>

        <View style={{ paddingHorizontal: insetX }}>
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
              {headline}
            </Text>
            <Text
              style={[styles.price, { fontSize: u(20, sx), lineHeight: u(33, sx) }]}
              numberOfLines={1}
            >
              {price}
            </Text>
          </View>
        </View>

        {/* Figma imgLine113 at y ~576 — full-bleed rule before “Product Information”. */}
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
        </View>
      </ScrollView>
    </View>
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

const styles = StyleSheet.create({
  root: { flex: 1 },
  stickyHeaderWrap: {
    position: 'absolute',
    left: 0,
    top: 0,
    zIndex: 8,
    backgroundColor: C.headerGreen,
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
