import React, { useEffect, useMemo, useState } from 'react';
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
import type { IProduct } from '@adipeli/shared-types/src/product';
import HeaderBottomAccentStrip from '../Inventory/HeaderBottomAccentStrip';
import {
  HEADER_BAND_SCALE,
  HEADER_BACK_MARGIN_LEFT_PT,
  FIGMA_SEARCH_FIELD_H_PT,
  FIGMA_INV_HEADER_SEARCH_BOTTOM_GAP_PT,
} from '../constants/screenHeader';
import {
  FIGMA_COLORS as C,
  FIGMA_W,
  androidNoFontPadding,
  bottomNavContentInset,
  u,
} from './dashboardFigmaConstants';
import { dashboardFigmaImages } from '../../components/dashboardFigmaImages';
import { FigmaProductCard } from './DashboardFigmaUI';

const FIGMA_INV_HEADER_IMG_H_PT = 262 * HEADER_BAND_SCALE;
const FIGMA_TILE_ROW_GAP_PT = 9.745;
const GLYPH = { cartIconW: 19.94, cartIconH: 17.31, boxIconW: 21.17, boxIconH: 21.16 } as const;

const ICON_SEARCH = require('../../assets/images/inventory/icon-search.png');
const ICON_FILTER_TILE = require('../../assets/images/inventory/icon-filter-tile.png');

function chunkPairs<T>(arr: T[]): { first: T; second?: T }[] {
  const out: { first: T; second?: T }[] = [];
  for (let i = 0; i < arr.length; i += 2) {
    out.push({ first: arr[i], second: arr[i + 1] });
  }
  return out;
}

export type AllNewProductsFigmaProps = {
  products: IProduct[];
  onBack: () => void;
  onAddToInventory: (product: IProduct) => void;
  onAddToCart: (product: IProduct) => void;
  isAddingProduct: boolean;
  onViewDetails?: (product: IProduct) => void;
};

export function AllNewProductsFigmaScreen({
  products,
  onBack,
  onAddToInventory,
  onAddToCart,
  isAddingProduct,
  onViewDetails,
}: AllNewProductsFigmaProps) {
  const { width: screenW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;
  const [searchQuery, setSearchQuery] = useState('');

  const headerInsetX = u(22.03, sx);
  const heroH = u(FIGMA_INV_HEADER_IMG_H_PT, sx);
  const accentH = u(3, sx);
  const stickyUnderlayH = insets.top + heroH + accentH;
  const scrollLeadAfterChrome = u(14, sx);

  const headerOverlayBottomPad = u(FIGMA_INV_HEADER_SEARCH_BOTTOM_GAP_PT, sx);
  const backIconH = u(15, sx);
  const searchH = u(FIGMA_SEARCH_FIELD_H_PT, sx);
  const searchW = u(322.094, sx);
  const filterW = u(55, sx);
  const filterLeading = u(7.976, sx);

  const colGap = u(10, sx);
  const pairInner = screenW - 2 * headerInsetX;
  const cardW = (pairInner - colGap) / 2;
  const cardH = u(215, sx);
  const imageWellW = cardW * (167.38095092773438 / 190);
  const imageWellH = u(120, sx);
  const thumbSize = Math.min(imageWellW * (110.27247619628906 / 167.38095092773438), imageWellW * 0.95);
  const cartIconW = u(GLYPH.cartIconW, sx);
  const cartIconH = u(GLYPH.cartIconH, sx);
  const boxIconW = u(GLYPH.boxIconW, sx);
  const boxIconH = u(GLYPH.boxIconH, sx);
  const navInset = bottomNavContentInset(sx, insets.bottom);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => {
      const name = (p.name || '').toLowerCase();
      const sku = (p.sku || '').toLowerCase();
      const upc = (p.upc || '').toLowerCase();
      return name.includes(q) || sku.includes(q) || upc.includes(q);
    });
  }, [products, searchQuery]);

  const pairs = chunkPairs(filteredProducts);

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
              source={dashboardFigmaImages.headerBg}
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
                    source={dashboardFigmaImages.backChevronFigma}
                    style={{ height: backIconH, aspectRatio: 23 / 18 }}
                    resizeMode="contain"
                    accessibilityIgnoresInvertColors
                  />
                </Pressable>
              </View>

              <View style={[styles.titleRow, { marginTop: u(18, sx) }]}>
                <Text
                  style={[styles.heroTitle, { fontSize: u(24, sx), lineHeight: u(33, sx) }]}
                  {...androidNoFontPadding}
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
                    source={ICON_SEARCH}
                    style={{ width: u(18, sx), height: u(18, sx), marginRight: u(8, sx) }}
                    resizeMode="contain"
                    accessibilityIgnoresInvertColors
                  />
                  <TextInput
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    placeholder="search products, SKU or UPC..."
                    placeholderTextColor="#9f9e9e"
                    style={[styles.searchInput, { flex: 1, fontSize: u(14, sx), letterSpacing: 0.14 }]}
                    {...androidNoFontPadding}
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
                    source={ICON_FILTER_TILE}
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
            flexGrow: filteredProducts.length === 0 ? 1 : undefined,
          },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {filteredProducts.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Text style={[styles.emptyTitle, { fontSize: u(16, sx), lineHeight: u(24, sx) }]} {...androidNoFontPadding}>
              {searchQuery.trim() ? 'No products match your search' : 'No new products available'}
            </Text>
            <Text style={[styles.emptySub, { fontSize: u(14, sx), lineHeight: u(20, sx), marginTop: u(8, sx) }]} {...androidNoFontPadding}>
              {searchQuery.trim()
                ? 'Try a different name, SKU, or UPC.'
                : 'Check back later for fresh additions to our catalog.'}
            </Text>
          </View>
        ) : (
          pairs.map(({ first: a, second: b }) => (
            <View
              key={a._id || a.name}
              style={[styles.pairRow, { marginBottom: u(FIGMA_TILE_ROW_GAP_PT, sx), gap: colGap }]}
            >
              <FigmaProductCard
                sx={sx}
                product={a}
                cardW={cardW}
                cardH={cardH}
                imageWellW={imageWellW}
                imageWellH={imageWellH}
                thumbSize={thumbSize}
                cartIconW={cartIconW}
                cartIconH={cartIconH}
                boxIconW={boxIconW}
                boxIconH={boxIconH}
                onPress={() => onViewDetails?.(a)}
                onAddToInventory={() => onAddToInventory(a)}
                onAddToCart={() => onAddToCart(a)}
                disabled={isAddingProduct}
              />
              {b ? (
                <FigmaProductCard
                  sx={sx}
                  product={b}
                  cardW={cardW}
                  cardH={cardH}
                  imageWellW={imageWellW}
                  imageWellH={imageWellH}
                  thumbSize={thumbSize}
                  cartIconW={cartIconW}
                  cartIconH={cartIconH}
                  boxIconW={boxIconW}
                  boxIconH={boxIconH}
                  onPress={() => onViewDetails?.(b)}
                  onAddToInventory={() => onAddToInventory(b)}
                  onAddToCart={() => onAddToCart(b)}
                  disabled={isAddingProduct}
                />
              ) : (
                <View style={{ width: cardW }} />
              )}
            </View>
          ))
        )}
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
  headerInner: { width: '100%' },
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
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: C.primaryText,
    textAlign: 'center',
  },
  emptySub: {
    fontFamily: 'Parkinsans_400Regular',
    color: '#9f9e9e',
    textAlign: 'center',
  },
});
