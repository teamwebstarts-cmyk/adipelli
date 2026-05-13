import React, { useEffect } from 'react';
import {
  BackHandler,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import HeaderBottomAccentStrip from './HeaderBottomAccentStrip';
import type { ProductDetailsPayload } from './ProductDetailsScreen';
import { bottomNavContentInset } from '../constants/bottomNav';
import {
  HEADER_BAND_SCALE,
  HEADER_BACK_MARGIN_LEFT_PT,
  FIGMA_SEARCH_FIELD_H_PT,
  FIGMA_INV_HEADER_SEARCH_BOTTOM_GAP_PT,
} from '../constants/screenHeader';

/**
 * Same green-band height rhythm as InventoryScreen (`262 * HEADER_BAND_SCALE` @428).
 */
const FIGMA_INV_HEADER_IMG_H_PT = 262 * HEADER_BAND_SCALE;

/**
 * Figma product list frame 101:15460 — header chrome matches Inventory (101:2484).
 */
const FIGMA_W = 428;
/** Same vertical gutter between tile rows as Inventory grid. */
const FIGMA_TILE_ROW_GAP_PT = 9.745;

const C = {
  screenBg: '#ffffff',
  headerGreen: '#083b30',
  primaryText: '#070606',
  linkGreen: '#04c129',
  muted: '#9f9e9e',
  cardBorder: '#f3f3f3',
  imageWellBorder: '#f8f8f8',
};

const ASSETS = {
  headerBg: require('../assets/images/header-bg.png'),
  backChevron: require('../assets/images/back-chevron-figma.png'),
  iconSearch: require('../assets/images/inventory/icon-search.png'),
  iconFilterTile: require('../assets/images/inventory/icon-filter-tile.png'),
  productThumb: require('../assets/images/store-dashboard/product-thumb-twisted-hemp.png'),
  cartPlusLayer: require('../assets/images/store-dashboard/product-cart-plus-layer.png'),
  cartBadge: require('../assets/images/store-dashboard/product-cart-badge.png'),
};

/** Same glyphs as StoreDashboard ICON_PT. */
const GLYPH = { cartPlus: 26, cartBadge: 21 } as const;

function u(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

function tileCardShadow() {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.25,
    shadowRadius: 45,
    elevation: 4,
  };
}

function chunkPairs<T>(arr: T[]): { first: T; second?: T }[] {
  const out: { first: T; second?: T }[] = [];
  for (let i = 0; i < arr.length; i += 2) {
    out.push({ first: arr[i], second: arr[i + 1] });
  }
  return out;
}

type Props = {
  onBack: () => void;
  /** Opens parent Product Details overlay (Figma 101:15173). */
  onProductPress?: (product: ProductDetailsPayload) => void;
};

type Row = { key: string; line1: string; line2: string; category: string };

const DEMO_ROWS: Row[] = Array.from({ length: 9 }, (_, i) => ({
  key: String(i),
  line1: 'Twisted Hemp Wrap',
  line2: '4/99 Blue Rasp',
  category: 'Smoke Accessories',
}));

export default function ProductListScreen({ onBack, onProductPress }: Props) {
  const { width: screenW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;

  /** Matches InventoryScreen `insetX` — shared horizontal rhythm for chrome + scroll. */
  const headerInsetX = u(22.03, sx);
  const heroH = u(FIGMA_INV_HEADER_IMG_H_PT, sx);
  const accentH = u(3, sx);
  const stickyUnderlayH = insets.top + heroH + accentH;
  /** Same inset under sticky chrome → body as Inventory toolbar (`paddingTop: u(14)`). */
  const scrollLeadAfterChrome = u(14, sx);

  const headerOverlayBottomPad = u(FIGMA_INV_HEADER_SEARCH_BOTTOM_GAP_PT, sx);
  const backIconH = u(15, sx);
  const searchH = u(FIGMA_SEARCH_FIELD_H_PT, sx);
  const searchW = u(322.094, sx);
  const filterW = u(55, sx);
  /** Same inter-field gap as Inventory search → filter (`7.976` pt @428). */
  const filterLeading = u(7.976, sx);

  /** New Products row parity: ~10 pt gutter (StoreDashboard `productGap`). */
  const colGap = u(10, sx);
  const pairInner = screenW - 2 * headerInsetX;
  const cardW = (pairInner - colGap) / 2;
  const cardH = u(215, sx);
  const imageWellW = cardW * (167.38095092773438 / 190);
  const imageWellH = u(120, sx);
  const thumbSize = Math.min(imageWellW * (110.27247619628906 / 167.38095092773438), imageWellW * 0.95);
  const cartPlus = u(GLYPH.cartPlus, sx);
  const cartBadge = u(GLYPH.cartBadge, sx);

  const navInset = bottomNavContentInset(sx, insets.bottom);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [onBack]);

  const pairs = chunkPairs(DEMO_ROWS);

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
            <View style={[styles.headerInner, { paddingHorizontal: headerInsetX }]}>
              <View style={styles.headerTopRow}>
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

              <View style={[styles.titleRow, { marginTop: u(18, sx) }]}>
                <Text
                  style={[styles.heroTitle, { fontSize: u(24, sx), lineHeight: u(33, sx) }]}
                  {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                >
                  Product List
                </Text>
              </View>

              <View style={[styles.searchRow, { marginTop: u(18, sx) }]}>
                <View
                  style={[
                    styles.searchShell,
                    {
                      width: searchW,
                      height: searchH,
                      borderRadius: u(10, sx),
                      paddingLeft: u(14, sx),
                      paddingRight: u(12, sx),
                    },
                  ]}
                >
                  <Image
                    source={ASSETS.iconSearch}
                    style={{ width: u(18, sx), height: u(18, sx), marginRight: u(8, sx) }}
                    resizeMode="contain"
                    accessibilityIgnoresInvertColors
                  />
                  <TextInput
                    placeholder="search products, SKU or UPC..."
                    placeholderTextColor={C.muted}
                    style={[
                      styles.searchInput,
                      { flex: 1, fontSize: u(14, sx), letterSpacing: 0.14 },
                    ]}
                    {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                  />
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Filter products"
                  style={[
                    styles.filterOuter,
                    {
                      width: filterW,
                      height: filterW,
                      borderRadius: u(10, sx),
                      marginLeft: filterLeading,
                      overflow: 'hidden',
                    },
                  ]}
                >
                  <LinearGradient
                    colors={['#083b30', '#ffc508']}
                    locations={[0.2112, 1]}
                    start={{ x: 0.08, y: 0 }}
                    end={{ x: 0.95, y: 0.95 }}
                    style={[StyleSheet.absoluteFillObject, { borderRadius: u(10, sx) }]}
                  />
                  <Image
                    source={ASSETS.iconFilterTile}
                    style={{ width: u(26, sx), height: u(26, sx) }}
                    resizeMode="contain"
                    accessibilityIgnoresInvertColors
                  />
                </Pressable>
              </View>
            </View>
          </View>
        </View>

        <HeaderBottomAccentStrip width={screenW} sx={sx} />
      </View>

      <ScrollView
        style={styles.scrollFlex}
        contentContainerStyle={[
          styles.scrollContentGrow,
          {
            paddingHorizontal: headerInsetX,
            paddingTop: stickyUnderlayH + scrollLeadAfterChrome,
            paddingBottom: u(48, sx) + navInset,
            backgroundColor: C.screenBg,
          },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {pairs.map(({ first: a, second: b }) => (
          <View
            key={a.key}
            style={[styles.pairRow, { marginBottom: u(FIGMA_TILE_ROW_GAP_PT, sx), gap: colGap }]}
          >
            <ProductGridCard
              sx={sx}
              cardW={cardW}
              cardH={cardH}
              imageWellW={imageWellW}
              imageWellH={imageWellH}
              thumbSize={thumbSize}
              cartPlus={cartPlus}
              cartBadge={cartBadge}
              line1={a.line1}
              line2={a.line2}
              category={a.category}
              onPress={
                onProductPress
                  ? () =>
                      onProductPress({
                        titleLine1: a.line1,
                        titleLine2: a.line2,
                        category: a.category,
                      })
                  : undefined
              }
            />
            {b ? (
              <ProductGridCard
                sx={sx}
                cardW={cardW}
                cardH={cardH}
                imageWellW={imageWellW}
                imageWellH={imageWellH}
                thumbSize={thumbSize}
                cartPlus={cartPlus}
                cartBadge={cartBadge}
                line1={b.line1}
                line2={b.line2}
                category={b.category}
                onPress={
                  onProductPress
                    ? () =>
                        onProductPress({
                          titleLine1: b.line1,
                          titleLine2: b.line2,
                          category: b.category,
                        })
                    : undefined
                }
              />
            ) : (
              <View style={{ width: cardW }} />
            )}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

function ProductGridCard({
  sx,
  cardW,
  cardH,
  imageWellW,
  imageWellH,
  thumbSize,
  cartPlus,
  cartBadge,
  line1,
  line2,
  category,
  onPress,
}: {
  sx: number;
  cardW: number;
  cardH: number;
  imageWellW: number;
  imageWellH: number;
  thumbSize: number;
  cartPlus: number;
  cartBadge: number;
  line1: string;
  line2: string;
  category: string;
  onPress?: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.productCard,
        tileCardShadow(),
        { width: cardW, height: cardH, borderRadius: u(10, sx) },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${line1}, ${line2}`}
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
          style={{
            width: thumbSize,
            height: thumbSize,
            alignSelf: 'center',
            marginTop: u(2, sx),
          }}
          resizeMode="contain"
          accessibilityIgnoresInvertColors
        />
        <Image
          source={ASSETS.cartPlusLayer}
          style={{
            position: 'absolute',
            right: u(5, sx),
            top: u(4, sx),
            width: cartPlus,
            height: cartPlus,
          }}
          resizeMode="contain"
        />
      </View>

      {/* StoreDashboardScreen ProductCard text stack — margins + typography aligned */}
      <View style={{ marginTop: u(16, sx), paddingHorizontal: u(10, sx) }}>
        <View style={styles.categoryRow}>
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
            numberOfLines={1}
          >
            {category}
          </Text>
          <Image
            source={ASSETS.cartBadge}
            style={{ width: cartBadge, height: cartBadge, flexShrink: 0 }}
            resizeMode="contain"
            accessibilityIgnoresInvertColors
          />
        </View>
        <Text style={[styles.productTitle, { fontSize: u(14, sx), lineHeight: u(20, sx), marginTop: u(2, sx) }]}>
          {line1}
        </Text>
        <Text style={[styles.productTitle, { fontSize: u(14, sx), lineHeight: u(20, sx) }]}>
          {line2}
        </Text>
      </View>
    </Pressable>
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
    /** Same rhythm as Inventory / Manage Store — chrome block hugs bottom pad above accent. */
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
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  backHit: {
    paddingVertical: 4,
    paddingRight: 12,
  },
  heroTitle: {
    fontFamily: 'Parkinsans_700Bold',
    color: '#ffffff',
    textTransform: 'capitalize',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchShell: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  searchInput: {
    fontFamily: 'Parkinsans_400Regular',
    color: C.primaryText,
    paddingVertical: 0,
    minWidth: 0,
  },
  filterOuter: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.13)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollFlex: { flex: 1 },
  scrollContentGrow: { flexGrow: 1 },
  pairRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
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
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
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
