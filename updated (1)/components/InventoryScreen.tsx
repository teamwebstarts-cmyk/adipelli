import React, { useMemo, useState } from 'react';
import {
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import HeaderBottomAccentStrip from './HeaderBottomAccentStrip';
import QuickAddModal from './QuickAddModal';
import QuickAddCategoryPickModal from './QuickAddCategoryPickModal';
import AddNewProductStep1Screen from './AddNewProductStep1Screen';
import FilterProductsModal, {
  type InventoryCategoryFilter,
  type InventoryStatusFilter,
} from './FilterProductsModal';
import PendingReviewModal from './PendingReviewModal';
import QuickStockUpdateModal from './QuickStockUpdateModal';
import { bottomNavContentInset } from '../constants/bottomNav';
import { HEADER_BAND_SCALE, HEADER_BACK_MARGIN_LEFT_PT, FIGMA_SEARCH_FIELD_H_PT, FIGMA_INV_HEADER_SEARCH_BOTTOM_GAP_PT } from '../constants/screenHeader';

/**
 * Figma: "Inventory" frame 101:2484 — 428pt wide; scale = screenWidth / 428.
 * Header green band height scales with `HEADER_BAND_SCALE`; search field stays full Figma 55pt (see screenHeader).
 */
const FIGMA_INV_HEADER_H = 262 * HEADER_BAND_SCALE;
const FIGMA_INV_HEADER_BOTTOM_PAD = FIGMA_INV_HEADER_SEARCH_BOTTOM_GAP_PT;

const FIGMA_W = 428;
/** Inventory tile/grid cards — frame 101:2945 */
const FIGMA_TILE_W = 190;
const FIGMA_TILE_H = 248.935;
const FIGMA_TILE_COL_GAP = 10.09;
const FIGMA_TILE_ROW_GAP = 9.745;
/** (card width − image well width) / 2 — centers 167×120 image strip */
const FIGMA_TILE_PADDING_X = (FIGMA_TILE_W - 167.381) / 2;

const C = {
  headerGreen: '#083b30',
  accentYellow: '#ffc508',
  primaryText: '#070606',
  bodyText: '#2a2929',
  muted: '#9f9e9e',
  inStock: '#04c129',
  cardBorder: '#f3f3f3',
  thumbBorder: '#f8f8f8',
  actionBorder: '#e6e6e6',
  screenBg: '#ffffff',
};

const ASSETS = {
  bodyGradientBg: require('../assets/images/body-gradient-bg.png'),
  /** Same green→yellow raster as Store Setup / Manage Store (428×193, stretched taller for Inventory). */
  headerBgShared: require('../assets/images/header-bg.png'),
  backChevron: require('../assets/images/back-chevron-figma.png'),
  iconSearch: require('../assets/images/inventory/icon-search.png'),
  iconBarcode: require('../assets/images/inventory/icon-barcode.png'),
  iconFilterTile: require('../assets/images/inventory/icon-filter-tile.png'),
  iconHistory: require('../assets/images/inventory/icon-history.png'),
  /** Filenames vs Figma export: 2×2 grid lives in list-view-active asset; checklist in grid-view asset. */
  iconGrid: require('../assets/images/inventory/icon-list-view-active.png'),
  iconListActive: require('../assets/images/inventory/icon-grid-view.png'),
  productThumb: require('../assets/images/inventory/product-thumb.png'),
  /** List/action row — keep package-style assets where used. */
  iconMinus: require('../assets/images/inventory/icon-minus-red.png'),
  iconPlus: require('../assets/images/inventory/icon-plus-green.png'),
  /** Grid/tile qty strip — real PNGs (figma-mcp “*.png” there are SVG; RN Image needs raster). */
  tileQtyMinus: require('../assets/images/inventory/tile-qty-minus.png'),
  tileQtyPlus: require('../assets/images/inventory/tile-qty-plus.png'),
  lineV: require('../assets/images/inventory/line-vertical.png'),
  dotInStock: require('../assets/images/inventory/dot-in-stock.png'),
  dotLow: require('../assets/images/inventory/dot-low-stock.png'),
  iconCartEnd: require('../assets/images/inventory/icon-cart-end.png'),
  fabBg: require('../assets/images/inventory/fab-bg.png'),
  /** Single raster: circle + ? optically centered (avoid RN overlay drift). Regenerate via `node scripts/build-help-icon-composite.cjs`. */
  iconHelpComposite: require('../assets/images/inventory/icon-help-composite.png'),
};

function u(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

function cardShadow() {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.62,
    shadowRadius: 45,
    elevation: 6,
  };
}

/** Figma tile cards use softer shadow (15/20 blur, opacity 25%). */
function tileCardShadow() {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.25,
    shadowRadius: 45,
    elevation: 4,
  };
}

type StockKind = 'in' | 'low' | 'out';

type DemoCategory = Exclude<InventoryCategoryFilter, 'all'>;

const CATEGORY_DISPLAY: Record<DemoCategory, string> = {
  apparel: 'Apparel',
  smoke_assessories: 'Smoke Assessories',
  tobacco_misc: 'Tobacco Misc',
  beverages: 'Beverages',
};

const DEMO_ROWS: { id: string; stock: StockKind; category: DemoCategory }[] = [
  { id: 'a1', stock: 'in', category: 'apparel' },
  { id: 'a2', stock: 'low', category: 'apparel' },
  { id: 'b1', stock: 'in', category: 'beverages' },
  { id: 't1', stock: 'out', category: 'tobacco_misc' },
  { id: 's1', stock: 'low', category: 'smoke_assessories' },
  { id: 'b2', stock: 'in', category: 'beverages' },
];

type Props = {
  onBack: () => void;
};

type InventoryViewMode = 'list' | 'tiles';

/** Single-line hero title list view / first tile title line — product name from Figma. */
const LIST_CARD_TITLE = 'Ghunum Touch Glove TWH 8887';

export default function InventoryScreen({ onBack }: Props) {
  const { width: screenW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;
  const [viewMode, setViewMode] = useState<InventoryViewMode>('list');
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  /** When set, opens Figma BakingGoods picker (101:5737). */
  const [quickAddCategoryTitle, setQuickAddCategoryTitle] = useState<string | null>(null);
  const [addProductOpen, setAddProductOpen] = useState(false);
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [pendingReviewOpen, setPendingReviewOpen] = useState(false);
  const [quickStockOpen, setQuickStockOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<InventoryCategoryFilter>('all');
  const [statusFilter, setStatusFilter] = useState<InventoryStatusFilter>('all');

  const filteredRows = useMemo(
    () =>
      DEMO_ROWS.filter((row) => {
        if (categoryFilter !== 'all' && row.category !== categoryFilter) return false;
        if (statusFilter === 'all') return true;
        if (statusFilter === 'in_stock') return row.stock === 'in';
        if (statusFilter === 'low_stock') return row.stock === 'low';
        if (statusFilter === 'out_stock') return row.stock === 'out';
        return true;
      }),
    [categoryFilter, statusFilter],
  );

  const contentW = u(385, sx);
  const insetX = u(22.03, sx);
  /** Figma Inventory header green section height (matches exported header stretch). */
  const headerImgH = u(FIGMA_INV_HEADER_H, sx);
  const headerBlockH = insets.top + headerImgH;
  const headerOverlayBottomPad = u(FIGMA_INV_HEADER_BOTTOM_PAD, sx);
  const searchH = u(FIGMA_SEARCH_FIELD_H_PT, sx);
  const searchW = u(322.094, sx);
  const filterW = u(55, sx);
  const filterGap = u(7.976, sx);
  const backIconH = u(15, sx);
  const bodyGradH = screenW * (960 / 428);

  const tileGap = u(FIGMA_TILE_COL_GAP, sx);
  const tileRowGap = u(FIGMA_TILE_ROW_GAP, sx);
  const gridContentW = screenW - insetX * 2;
  /** Two columns so pair + gutter matches screen insets (≈190×2+10 at 428). */
  const tileColW = (gridContentW - tileGap) / 2;
  const tilePadX = (tileColW * FIGMA_TILE_PADDING_X) / FIGMA_TILE_W;
  const tileImageWellW = tileColW - 2 * tilePadX;
  const tileImageWellH = u(120, sx);
  const tileImageInset = tileImageWellW * (110.272 / 167.381);
  const tileH = u(FIGMA_TILE_H, sx);
  const navInset = bottomNavContentInset(sx, insets.bottom);

  if (addProductOpen) {
    return <AddNewProductStep1Screen onBack={() => setAddProductOpen(false)} />;
  }

  return (
    <View style={styles.root}>
      <View style={[styles.stickyHeaderWrap, { width: screenW }]} pointerEvents="box-none">
        {/* Header — sticky */}
        <View style={[styles.headerBlock, { height: headerBlockH }]}>
          <View style={[styles.headerStatusFill, { height: insets.top, width: screenW }]} />
          <View style={[styles.headerImageWell, { width: screenW, height: headerImgH }]}>
            <Image
              source={ASSETS.headerBgShared}
              style={{ width: screenW, height: headerImgH }}
              resizeMode="stretch"
              accessibilityIgnoresInvertColors
            />
          </View>
          <View
            style={[
              styles.headerOverlay,
              {
                paddingTop: insets.top,
                paddingBottom: headerOverlayBottomPad,
              },
            ]}
            pointerEvents="box-none"
          >
            <View style={[styles.headerInner, { paddingHorizontal: insetX }]}>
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

              <View style={[styles.headerTitleMainRow, { marginTop: u(18, sx) }]}>
                <View style={styles.titleWithHelp}>
                  <Text
                    style={[
                      styles.heroTitle,
                      {
                        fontSize: u(24, sx),
                        lineHeight: u(33, sx),
                      },
                    ]}
                    {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                  >
                    Inventory
                  </Text>
                  <View
                    style={{
                      marginLeft: u(6, sx),
                      justifyContent: 'center',
                      transform: [{ translateY: u(-1.5, sx) }],
                    }}
                  >
                    <Pressable
                      hitSlop={10}
                      accessibilityRole="button"
                      accessibilityLabel="Inventory help"
                    >
                      <Image
                        source={ASSETS.iconHelpComposite}
                        style={{
                          width: u(19.307, sx),
                          height: u(19.307, sx),
                        }}
                        resizeMode="contain"
                        accessibilityIgnoresInvertColors
                      />
                    </Pressable>
                  </View>
                </View>
                <View style={styles.headerTitleRowSpacer} />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Quick add"
                  style={{ flexShrink: 0 }}
                  onPress={() => setQuickAddOpen(true)}
                >
                  <Text
                    style={[
                      styles.quickAdd,
                      {
                        fontSize: u(16, sx),
                        lineHeight: u(23, sx),
                        textAlign: 'right',
                      },
                    ]}
                    numberOfLines={1}
                  >
                    Quick Add
                  </Text>
                </Pressable>
              </View>

              <Text
                style={[
                  styles.productCount,
                  {
                    marginTop: u(4, sx),
                    fontSize: u(14, sx),
                    lineHeight: u(25, sx),
                  },
                ]}
              >
                2093 products
              </Text>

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
                  />
                  <TextInput
                    placeholder="search products, SKU or UPC..."
                    placeholderTextColor={C.muted}
                    style={[
                      styles.searchInput,
                      {
                        fontSize: u(14, sx),
                        letterSpacing: 0.14,
                        flex: 1,
                      },
                    ]}
                    editable={false}
                  />
                  <Image
                    source={ASSETS.iconBarcode}
                    style={{ width: u(24, sx), height: u(24, sx) }}
                    resizeMode="contain"
                  />
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Filter products"
                  onPress={() => setFilterModalOpen(true)}
                  style={[
                    styles.filterBtn,
                    {
                      width: filterW,
                      height: filterW,
                      borderRadius: u(10, sx),
                      marginLeft: filterGap,
                    },
                  ]}
                >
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
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: u(120, sx) + navInset },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.decorAnchor, { height: bodyGradH }]} pointerEvents="none">
          <Image
            source={ASSETS.bodyGradientBg}
            style={{ width: screenW, height: bodyGradH }}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
        </View>

        {/* Toolbar — tiles vs list (frame 101:2945 rim on active mode) */}
        <View
          style={[
            styles.toolbar,
            {
              paddingHorizontal: insetX,
              paddingTop: u(14, sx),
              paddingBottom: u(12, sx),
            },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Pending review"
            hitSlop={10}
            onPress={() => setPendingReviewOpen(true)}
          >
            <Image
              source={ASSETS.iconHistory}
              style={{ width: u(22, sx), height: u(22, sx) }}
              resizeMode="contain"
            />
          </Pressable>
          <View style={{ flex: 1 }} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tile grid view"
            hitSlop={6}
            onPress={() => setViewMode('tiles')}
            style={[
              styles.viewToggleBadge,
              {
                width: u(28, sx),
                height: u(28, sx),
                borderRadius: u(6, sx),
                borderColor: viewMode === 'tiles' ? C.inStock : 'transparent',
                marginRight: u(16, sx),
              },
            ]}
          >
            <Image
              source={ASSETS.iconGrid}
              style={{ width: u(22, sx), height: u(22, sx) }}
              resizeMode="contain"
            />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="List view"
            hitSlop={6}
            onPress={() => setViewMode('list')}
            style={[
              styles.viewToggleBadge,
              {
                width: u(28, sx),
                height: u(28, sx),
                borderRadius: u(6, sx),
                borderColor: viewMode === 'list' ? C.inStock : 'transparent',
              },
            ]}
          >
            <Image
              source={ASSETS.iconListActive}
              style={{ width: u(18, sx), height: u(18, sx) }}
              resizeMode="contain"
            />
          </Pressable>
        </View>

        {viewMode === 'list' ? (
          <View style={{ paddingHorizontal: insetX, marginTop: u(2, sx) }}>
            {filteredRows.length === 0 ? (
              <Text
                style={{
                  marginTop: u(24, sx),
                  textAlign: 'center',
                  fontFamily: 'Parkinsans_400Regular',
                  fontSize: u(14, sx),
                  color: C.muted,
                }}
              >
                No products match these filters.
              </Text>
            ) : null}
            {filteredRows.map((row, idx) => (
              <View
                key={`inv-list-${row.id}`}
                style={[
                  styles.card,
                  {
                    width: contentW,
                    minHeight: u(140, sx),
                    borderRadius: u(10, sx),
                    marginBottom: idx < filteredRows.length - 1 ? u(10.7, sx) : 0,
                    paddingHorizontal: u(12, sx),
                    paddingTop: u(12, sx),
                    paddingBottom: u(10, sx),
                  },
                  cardShadow(),
                ]}
              >
                <View style={styles.cardTopRow}>
                  <View
                    style={[
                      styles.thumbWrap,
                      {
                        width: u(60, sx),
                        height: u(60, sx),
                        borderRadius: u(10, sx),
                      },
                    ]}
                  >
                    <Image
                      source={ASSETS.productThumb}
                      style={[
                        styles.thumbImg,
                        {
                          width: u(46.685, sx),
                          height: u(46.685, sx),
                          borderRadius: u(6, sx),
                        },
                      ]}
                      resizeMode="cover"
                    />
                  </View>
                  <View style={{ flex: 1, marginLeft: u(10, sx), justifyContent: 'center' }}>
                    <Text
                      style={[
                        styles.productTitle,
                        {
                          fontSize: u(14, sx),
                          lineHeight: u(20, sx),
                        },
                      ]}
                      numberOfLines={2}
                    >
                      {LIST_CARD_TITLE}
                    </Text>
                    <View style={[styles.categoryStockRow, { marginTop: u(4, sx) }]}>
                      <Text
                        style={[
                          styles.category,
                          {
                            fontSize: u(12, sx),
                            lineHeight: u(20, sx),
                          },
                        ]}
                      >
                        {CATEGORY_DISPLAY[row.category]}
                      </Text>
                      <View style={[styles.stockRow, { marginLeft: u(6, sx) }]}>
                        {row.stock === 'out' ? (
                          <View
                            style={{
                              width: u(7.084, sx),
                              height: u(7.084, sx),
                              borderRadius: u(4, sx),
                              backgroundColor: C.muted,
                              marginRight: u(6, sx),
                            }}
                          />
                        ) : (
                          <Image
                            source={row.stock === 'low' ? ASSETS.dotLow : ASSETS.dotInStock}
                            style={{
                              width: u(7.084, sx),
                              height: u(7.084, sx),
                              marginRight: u(6, sx),
                            }}
                            resizeMode="contain"
                          />
                        )}
                        <Text
                          style={[
                            styles.stockLabel,
                            {
                              fontSize: u(12, sx),
                              lineHeight: u(20, sx),
                              color:
                                row.stock === 'out'
                                  ? C.muted
                                  : row.stock === 'low'
                                    ? C.accentYellow
                                    : C.inStock,
                            },
                          ]}
                        >
                          {row.stock === 'low'
                            ? 'Low Stock'
                            : row.stock === 'out'
                              ? 'Out of Stock'
                              : 'In Stock'}
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>

                <View style={[styles.cardDivider, { marginTop: u(10, sx) }]} />

                <View style={[styles.actionRow, { marginTop: u(8, sx), height: u(36, sx) }]}>
                  <Pressable
                    style={[
                      styles.qtyBtn,
                      {
                        width: u(75, sx),
                        height: u(35, sx),
                        borderRadius: u(6, sx),
                      },
                    ]}
                  >
                    <Image
                      source={ASSETS.iconMinus}
                      style={{ width: u(15, sx), height: u(15, sx), marginRight: u(4, sx) }}
                      resizeMode="contain"
                    />
                    <Text style={[styles.qtyBtnText, { fontSize: u(12, sx) }]}>-5</Text>
                  </Pressable>

                  <Text style={[styles.unitsText, { fontSize: u(12, sx), width: u(72, sx) }]}>77 units</Text>

                  <Pressable
                    style={[
                      styles.qtyBtn,
                      {
                        width: u(75, sx),
                        height: u(35, sx),
                        borderRadius: u(6, sx),
                      },
                    ]}
                  >
                    <Image
                      source={ASSETS.iconPlus}
                      style={{ width: u(15, sx), height: u(15, sx), marginRight: u(4, sx) }}
                      resizeMode="contain"
                    />
                    <Text style={[styles.qtyBtnText, { fontSize: u(12, sx) }]}>+5</Text>
                  </Pressable>

                  <View style={styles.actionDivider}>
                    <Image
                      source={ASSETS.lineV}
                      style={{ width: 1, height: u(28, sx) }}
                      resizeMode="stretch"
                    />
                  </View>

                  <Pressable
                    style={styles.iconActionHit}
                    accessibilityLabel="Quick stock update"
                    onPress={() => setQuickStockOpen(true)}
                  >
                    <Image
                      source={ASSETS.iconPlus}
                      style={{ width: u(18, sx), height: u(18, sx) }}
                      resizeMode="contain"
                    />
                  </Pressable>

                  <View style={styles.actionDivider}>
                    <Image
                      source={ASSETS.lineV}
                      style={{ width: 1, height: u(28, sx) }}
                      resizeMode="stretch"
                    />
                  </View>

                  <Pressable style={styles.iconActionHit} accessibilityLabel="Add to cart">
                    <Image
                      source={ASSETS.iconCartEnd}
                      style={{ width: u(30, sx), height: u(30, sx) }}
                      resizeMode="contain"
                    />
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        ) : (
          <View style={[styles.tileGrid, { paddingHorizontal: insetX, marginTop: u(2, sx) }]}>
            {filteredRows.length === 0 ? (
              <View style={{ width: gridContentW, alignItems: 'center', marginTop: u(24, sx) }}>
                <Text
                  style={{
                    fontFamily: 'Parkinsans_400Regular',
                    fontSize: u(14, sx),
                    color: C.muted,
                    textAlign: 'center',
                  }}
                >
                  No products match these filters.
                </Text>
              </View>
            ) : null}
            {filteredRows.map((row, idx) => {
              const col = idx % 2;
              const totalRows = Math.ceil(filteredRows.length / 2);
              const rowIndex = Math.floor(idx / 2);
              const tileMarginBottom =
                rowIndex < totalRows - 1 ? tileRowGap : 0;

              return (
                <View
                  key={`inv-tile-${row.id}`}
                  style={[
                    styles.tileCard,
                    {
                      width: tileColW,
                      borderRadius: u(10, sx),
                      marginRight: col === 0 ? tileGap : 0,
                      marginBottom: tileMarginBottom,
                    },
                    tileCardShadow(),
                  ]}
                >
                  <View style={{ paddingHorizontal: tilePadX, paddingTop: u(12, sx) }}>
                    <View style={styles.tileImageRel}>
                      <View
                        style={[
                          styles.tileImageWell,
                          {
                            width: tileImageWellW,
                            height: tileImageWellH,
                            borderRadius: u(12, sx),
                          },
                        ]}
                      >
                        <Image
                          source={ASSETS.productThumb}
                          style={{
                            width: tileImageInset,
                            height: tileImageInset,
                            borderRadius: u(8, sx),
                          }}
                          resizeMode="cover"
                          accessibilityIgnoresInvertColors
                        />
                      </View>
                      <Pressable
                        style={[styles.tileCartHit, { top: u(6, sx), right: u(6, sx) }]}
                        accessibilityLabel="Add to cart"
                      >
                        <Image
                          source={ASSETS.iconCartEnd}
                          style={{ width: u(22, sx), height: u(22, sx) }}
                          resizeMode="contain"
                        />
                      </Pressable>
                    </View>
                  </View>

                  <View style={{ paddingHorizontal: tilePadX, marginTop: u(10, sx) }}>
                    <View style={[styles.stockRow, { alignItems: 'center' }]}>
                      {row.stock === 'out' ? (
                        <View
                          style={{
                            width: u(5, sx),
                            height: u(5, sx),
                            borderRadius: u(3, sx),
                            backgroundColor: C.muted,
                            marginRight: u(6, sx),
                          }}
                        />
                      ) : (
                        <Image
                          source={row.stock === 'low' ? ASSETS.dotLow : ASSETS.dotInStock}
                          style={{
                            width: u(5, sx),
                            height: u(5, sx),
                            marginRight: u(6, sx),
                          }}
                          resizeMode="contain"
                        />
                      )}
                      <Text
                        style={[
                          styles.tileStockLabel,
                          {
                            fontSize: u(12, sx),
                            lineHeight: u(20, sx),
                            color:
                              row.stock === 'out'
                                ? C.muted
                                : row.stock === 'low'
                                  ? C.accentYellow
                                  : C.inStock,
                          },
                        ]}
                      >
                        {row.stock === 'low'
                          ? 'Low Stock'
                          : row.stock === 'out'
                            ? 'Out of Stock'
                            : 'In Stock'}
                      </Text>
                    </View>

                    <View style={{ marginTop: u(10, sx) }}>
                      <Text
                        style={[
                          styles.tileTitleLine,
                          {
                            fontSize: u(12, sx),
                            lineHeight: u(18, sx),
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {LIST_CARD_TITLE}
                      </Text>
                      <Text
                        style={[
                          styles.tileTitleLine,
                          {
                            fontSize: u(12, sx),
                            lineHeight: u(18, sx),
                            color: C.bodyText,
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {CATEGORY_DISPLAY[row.category]}
                      </Text>
                    </View>
                  </View>

                  <View
                    style={[
                      styles.tileDividerH,
                      {
                        marginTop: u(12, sx),
                      },
                    ]}
                  />

                  <View style={[styles.tileQtyStrip, { height: u(44, sx) }]}>
                    <Pressable style={styles.tileQtyCell} accessibilityLabel="Decrease quantity">
                      <Image
                        source={ASSETS.tileQtyMinus}
                        style={{ width: u(18, sx), height: u(18, sx) }}
                        resizeMode="contain"
                      />
                    </Pressable>
                    <View style={[styles.tileQtyVRule, { height: u(28, sx) }]} />
                    <View style={styles.tileQtyCell}>
                      <Text
                        style={[
                          styles.tileUnitsTxt,
                          { fontSize: u(12, sx), lineHeight: u(20, sx) },
                        ]}
                      >
                        77 units
                      </Text>
                    </View>
                    <View style={[styles.tileQtyVRule, { height: u(28, sx) }]} />
                    <Pressable style={styles.tileQtyCell} accessibilityLabel="Increase quantity">
                      <Image
                        source={ASSETS.tileQtyPlus}
                        style={{ width: u(18, sx), height: u(18, sx) }}
                        resizeMode="contain"
                      />
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* FAB — Figma 101:2930 */}
      <View
        style={[
          styles.fabWrap,
          {
            bottom: u(8, sx) + navInset,
            right: u(35, sx),
          },
        ]}
        pointerEvents="box-none"
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add product"
          onPress={() => setAddProductOpen(true)}
        >
          <Image
            source={ASSETS.fabBg}
            style={{ width: u(65.9, sx), height: u(65.9, sx) }}
            resizeMode="contain"
          />
        </Pressable>
      </View>

      <QuickAddModal
        visible={quickAddOpen}
        onRequestClose={() => setQuickAddOpen(false)}
        onPickCategory={(title) => {
          setQuickAddOpen(false);
          setQuickAddCategoryTitle(title);
        }}
      />
      <QuickAddCategoryPickModal
        visible={quickAddCategoryTitle != null}
        categoryTitle={quickAddCategoryTitle ?? ''}
        onRequestClose={() => setQuickAddCategoryTitle(null)}
      />
      <FilterProductsModal
        visible={filterModalOpen}
        onRequestClose={() => setFilterModalOpen(false)}
        appliedCategory={categoryFilter}
        appliedStatus={statusFilter}
        onApply={({ category, status }) => {
          setCategoryFilter(category);
          setStatusFilter(status);
        }}
      />
      <PendingReviewModal visible={pendingReviewOpen} onRequestClose={() => setPendingReviewOpen(false)} />
      <QuickStockUpdateModal
        visible={quickStockOpen}
        onRequestClose={() => setQuickStockOpen(false)}
        productTitle={LIST_CARD_TITLE}
        currentStock={200}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: C.screenBg,
  },
  stickyHeaderWrap: {
    zIndex: 10,
    elevation: 10,
    backgroundColor: C.screenBg,
  },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  decorAnchor: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: -1,
  },
  headerBlock: {
    width: '100%',
    zIndex: 1,
    overflow: 'hidden',
    backgroundColor: C.headerGreen,
  },
  headerImageWell: {
    overflow: 'hidden',
    backgroundColor: C.headerGreen,
  },
  headerStatusFill: {
    backgroundColor: '#083b30',
  },
  headerOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 2,
    flexDirection: 'column',
    /** Same rhythm as StoreSetupScreen / ManageStoreSetupCompleteScreen — block sits on bottom pad. */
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
  backHit: {
    paddingVertical: 4,
    paddingRight: 12,
  },
  quickAdd: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: C.accentYellow,
    textDecorationLine: 'underline',
    textTransform: 'capitalize',
  },
  /** Inventory + help on the left, Quick Add on the right — same idea as Store Setup title row + step nav */
  headerTitleMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  titleWithHelp: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  headerTitleRowSpacer: {
    flex: 1,
    minWidth: 10,
  },
  heroTitle: {
    fontFamily: 'Parkinsans_700Bold',
    color: '#ffffff',
    textTransform: 'capitalize',
  },
  productCount: {
    fontFamily: 'Inter_400Regular',
    color: '#ffffff',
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
  },
  filterBtn: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.13)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardDivider: {
    height: StyleSheet.hairlineWidth * 2,
    backgroundColor: C.actionBorder,
    width: '100%',
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.screenBg,
  },
  viewToggleBadge: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  tileGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    width: '100%',
  },
  tileCard: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: C.cardBorder,
    backgroundColor: '#ffffff',
  },
  tileImageRel: {
    position: 'relative',
    alignSelf: 'center',
  },
  tileImageWell: {
    borderWidth: 1,
    borderColor: C.thumbBorder,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileCartHit: {
    position: 'absolute',
    zIndex: 2,
    padding: 2,
  },
  tileStockLabel: {
    fontFamily: 'Parkinsans_500Medium',
    textTransform: 'capitalize',
  },
  tileTitleLine: {
    fontFamily: 'Parkinsans_500Medium',
    color: C.primaryText,
    textTransform: 'capitalize',
  },
  tileDividerH: {
    height: StyleSheet.hairlineWidth * 2,
    backgroundColor: C.actionBorder,
    width: '100%',
    alignSelf: 'stretch',
  },
  tileQtyStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  tileQtyCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 40,
  },
  tileQtyVRule: {
    width: StyleSheet.hairlineWidth,
    alignSelf: 'center',
    backgroundColor: C.actionBorder,
  },
  tileUnitsTxt: {
    fontFamily: 'Parkinsans_400Regular',
    color: C.bodyText,
    textTransform: 'capitalize',
    textAlign: 'center',
  },
  card: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: C.cardBorder,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  thumbWrap: {
    borderWidth: 1,
    borderColor: C.thumbBorder,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbImg: { overflow: 'hidden' },
  productTitle: {
    fontFamily: 'Parkinsans_500Medium',
    color: C.primaryText,
    textTransform: 'capitalize',
  },
  category: {
    fontFamily: 'Parkinsans_400Regular',
    color: C.bodyText,
    textTransform: 'capitalize',
  },
  categoryStockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  stockRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stockLabel: {
    fontFamily: 'Parkinsans_400Regular',
    textTransform: 'capitalize',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  qtyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: C.actionBorder,
  },
  qtyBtnText: {
    fontFamily: 'Parkinsans_400Regular',
    color: C.bodyText,
    textTransform: 'capitalize',
  },
  unitsText: {
    fontFamily: 'Parkinsans_400Regular',
    color: C.bodyText,
    textAlign: 'center',
    textTransform: 'capitalize',
  },
  actionDivider: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  iconActionHit: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 36,
    minHeight: 36,
  },
  fabWrap: {
    position: 'absolute',
    zIndex: 10,
  },
});
