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
import FilterProductsModal from '../Inventory/FilterProductsModal';
import { categoriesMatch } from '../Cart/categoryFilterUtils';
import InventoryFilterIcon from '../../assets/images/inventory/inventry screen filter icons.svg';
import {
  HEADER_BACK_MARGIN_LEFT_PT,
  HEADER_BAND_SCALE,
  FIGMA_SEARCH_FIELD_H_PT,
  FIGMA_INV_HEADER_SEARCH_BOTTOM_GAP_PT,
  FIGMA_CART_HEADER_BACK_TOP_FROM_BAND_PT,
  FIGMA_CART_HEADER_TITLE_AFTER_BACK_GAP_PT,
  FIGMA_CART_HEADER_STATS_AFTER_TITLE_GAP_PT,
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
import { ProductListEmptyState } from './ProductListEmptyState';

const FIGMA_INV_HEADER_IMG_H_PT = 262 * HEADER_BAND_SCALE;
const FIGMA_TILE_ROW_GAP_PT = 9.745;
const GLYPH = { cartIconW: 19.94, cartIconH: 17.31, boxIconW: 21.17, boxIconH: 21.16 } as const;

const ICON_SEARCH = require('../../assets/images/inventory/icon-search.png');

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
  const { width: screenW, height: screenH } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;
  const [searchQuery, setSearchQuery] = useState('');
  const [filterVisible, setFilterVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All');

  const headerInsetX = u(22.03, sx);
  const heroH = u(FIGMA_INV_HEADER_IMG_H_PT, sx);
  const scrollLeadAfterChrome = u(14, sx);

  const headerOverlayBottomPad = u(FIGMA_INV_HEADER_SEARCH_BOTTOM_GAP_PT, sx);
  const backIconH = u(15, sx);
  const searchH = u(FIGMA_SEARCH_FIELD_H_PT, sx);
  const searchW = u(322.094, sx);
  const filterW = u(55, sx);
  const filterLeading = u(7.976, sx);

  const productGap = u(10, sx);
  const cardW = (screenW - 2 * headerInsetX - productGap) / 2;
  const cardH = u(215, sx);
  const imageWellW = cardW - u(16, sx);
  const imageWellH = u(120, sx);
  const thumbSize = Math.min(imageWellW * (110.27247619628906 / 167.38095092773438), imageWellW * 0.95);
  const cartIconW = u(GLYPH.cartIconW, sx);
  const cartIconH = u(GLYPH.cartIconH, sx);
  const boxIconW = u(GLYPH.boxIconW, sx);
  const boxIconH = u(GLYPH.boxIconH, sx);
  const navInset = bottomNavContentInset(sx, insets.bottom);

  const categoryOptions = useMemo(() => {
    const merged = new Set<string>();
    products.forEach((p) => {
      if (p.category) merged.add(p.category);
    });
    return ['All', ...Array.from(merged).sort((a, b) => a.localeCompare(b))];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (!categoriesMatch(p.category, selectedCategory)) return false;
      if (!q) return true;
      const name = (p.name || '').toLowerCase();
      const sku = (p.sku || '').toLowerCase();
      const upc = (p.upc || '').toLowerCase();
      return name.includes(q) || sku.includes(q) || upc.includes(q);
    });
  }, [products, searchQuery, selectedCategory]);

  const filterActive = selectedCategory !== 'All';
  const hasActiveFilters = filterActive || searchQuery.trim().length > 0;

  const headerBlockH = insets.top + heroH;
  const emptyAreaMinH = Math.max(
    u(280, sx),
    screenH - headerBlockH - navInset - u(48, sx) - scrollLeadAfterChrome,
  );

  const pairs = chunkPairs(filteredProducts);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (filterVisible) {
        setFilterVisible(false);
        return true;
      }
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [onBack, filterVisible]);

  return (
    <View style={[styles.root, { backgroundColor: C.screenBg }]}>
      <View style={[styles.stickyHeaderWrap, { width: screenW }]} pointerEvents="box-none">
        <View style={[styles.headerBlock, { height: insets.top + heroH }]}>
          <View style={[styles.headerStatusFill, { height: insets.top, width: screenW }]} />
          <Image
            source={dashboardFigmaImages.headerBg}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: screenW,
              height: insets.top + heroH,
            }}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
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
              <View style={[styles.headerTopRow, { marginTop: u(FIGMA_CART_HEADER_BACK_TOP_FROM_BAND_PT, sx) }]}>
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

              <View style={[styles.titleRow, { marginTop: u(FIGMA_CART_HEADER_TITLE_AFTER_BACK_GAP_PT, sx) }]}>
                <Text
                  style={[styles.heroTitle, { fontSize: u(24, sx), lineHeight: u(33, sx) }]}
                  {...androidNoFontPadding}
                >
                  Product List
                </Text>
              </View>

              <View style={[styles.searchRow, { marginTop: u(FIGMA_CART_HEADER_STATS_AFTER_TITLE_GAP_PT, sx) }]}>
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
                  onPress={() => setFilterVisible(true)}
                  style={{
                    width: filterW,
                    height: filterW,
                    marginLeft: filterLeading,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <InventoryFilterIcon width={filterW} height={filterW} />
                  {filterActive ? (
                    <View
                      style={{
                        position: 'absolute',
                        top: u(6, sx),
                        right: u(6, sx),
                        width: u(8, sx),
                        height: u(8, sx),
                        borderRadius: u(4, sx),
                        backgroundColor: C.accentYellow,
                      }}
                    />
                  ) : null}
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
            paddingTop: scrollLeadAfterChrome,
            paddingBottom: u(48, sx) + navInset,
            backgroundColor: C.screenBg,
            flexGrow: filteredProducts.length === 0 ? 1 : undefined,
          },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {filteredProducts.length === 0 ? (
          <ProductListEmptyState
            sx={sx}
            minHeight={emptyAreaMinH}
            variant={hasActiveFilters ? 'filtered' : 'empty'}
            onClearFilters={
              hasActiveFilters
                ? () => {
                  setSearchQuery('');
                  setSelectedCategory('All');
                }
                : undefined
            }
          />
        ) : (
          pairs.map(({ first: a, second: b }) => (
            <View
              key={a._id || a.name}
              style={[styles.pairRow, { marginBottom: u(FIGMA_TILE_ROW_GAP_PT, sx), gap: productGap }]}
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

      <FilterProductsModal
        visible={filterVisible}
        onRequestClose={() => setFilterVisible(false)}
        categoryOptions={categoryOptions}
        statusOptions={['All']}
        appliedCategory={selectedCategory}
        appliedStatus="All"
        showStatusSection={false}
        onApply={({ category }) => {
          setSelectedCategory(category);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  stickyHeaderWrap: {
    zIndex: 10,
    elevation: 10,
    backgroundColor: 'transparent',
  },
  headerBlock: {
    width: '100%',
    zIndex: 1,
    overflow: 'hidden',
    backgroundColor: C.headerGreen,
  },
  headerStatusFill: { backgroundColor: '#083b30' },
  headerOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 4,
    flexDirection: 'column',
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
  scrollFlex: { flex: 1 },
  scrollContentGrow: { flexGrow: 1 },
  pairRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
});
