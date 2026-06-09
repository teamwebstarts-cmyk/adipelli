import React, { type ReactNode, useCallback, useEffect, useMemo } from 'react';
import {
  BackHandler,
  FlatList,
  Image,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import ProductFallbackIcon from '../../assets/images/inventory/product-fallback.svg';
import {
  formatProductCardSkuLabel,
  formatProductCardSubtitle,
  PRODUCT_CARD_SKU_LINES,
  PRODUCT_CARD_SUBTITLE_LINES,
  PRODUCT_CARD_TITLE_LINES,
} from '../../utils/productCardText';
import { FIGMA_PRIMARY_BTN_GRADIENT } from '../../constants/figmaPrimaryButtonGradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import HeaderBottomAccentStrip from '../Inventory/HeaderBottomAccentStrip';
import { AppScreenStatusBar } from '../components/AppScreenHeader';
import { bottomNavContentInset } from '../constants/bottomNav';
import { HEADER_BAND_SCALE, HEADER_BACK_MARGIN_LEFT_PT, FIGMA_SEARCH_FIELD_H_PT, FIGMA_INV_HEADER_SEARCH_BOTTOM_GAP_PT, FIGMA_CART_HEADER_TITLE_AFTER_BACK_GAP_PT, FIGMA_CART_HEADER_SUBTITLE_AFTER_TITLE_GAP_PT, FIGMA_CART_HEADER_STATS_AFTER_TITLE_GAP_PT } from '../constants/screenHeader';

import SearchScannerIcon from '../../assets/images/cart/search bar inpurte right side scnner icons ,.svg';
import SelfCartFullViewIcon from '../../assets/images/cart/sleft cardt rite side full view icon.svg';
import SelfCartNormalCardIcon from '../../assets/images/cart/selft cart norml cardt icons right side.svg';

const FIGMA_TILE_W = 190;
const FIGMA_TILE_H_PT = 248.935;
const FIGMA_TILE_COL_GAP_PT = 10.09;
const FIGMA_TILE_ROW_GAP_PT = 9.745;
const FIGMA_TILE_PADDING_X_PT = (FIGMA_TILE_W - 167.381) / 2;

/**
 * Figma: "Self Cart" frame 101:11050 — center-FAB cart list (428pt wide).
 */
const FIGMA_INV_HEADER_H = 262 * HEADER_BAND_SCALE;
const FIGMA_INV_HEADER_BOTTOM_PAD = FIGMA_INV_HEADER_SEARCH_BOTTOM_GAP_PT;

const FIGMA_W = 428;

const C = {
  headerGreen: '#083b30',
  primaryText: '#070606',
  bodyText: '#2a2929',
  muted: '#9f9e9e',
  inStock: '#04c129',
  /** Figma border — card touch / press highlight */
  cardHighlight: '#04C129',
  cardBorder: '#f3f3f3',
  accentYellow: '#ffc508',
  thumbBorder: '#f8f8f8',
  actionBorder: '#e6e6e6',
  screenBg: '#ffffff',
};

const ASSETS = {
  bodyGradientBg: require('../../assets/images/cart/body-gradient-bg.png'),
  headerBgShared: require('../../assets/images/cart/header-bg.png'),
  backChevron: require('../../assets/images/cart/back-chevron-figma.png'),
  iconSearch: require('../../assets/images/cart/icon-search.png'),
  iconFilter: require('../../assets/images/inventory/icon-filter-tile.png'),
  tileQtyMinus: require('../../assets/images/inventory/tile-qty-minus.png'),
  tileQtyPlus: require('../../assets/images/inventory/tile-qty-plus.png'),
  dotInStock: require('../../assets/images/inventory/dot-in-stock.png'),
  dotLow: require('../../assets/images/inventory/dot-low-stock.png'),
  productThumb: require('../../assets/images/inventory/product-thumb.png'),
  dotSep: require('../../assets/images/inventory/dot-in-stock.png'),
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

function tileCardShadow() {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.25,
    shadowRadius: 45,
    elevation: 4,
  };
}

export type SelfCartProductRow = {
  id: string;
  title: string;
  category?: string;
  sizeOrVariant?: string;
  sku?: string;
  imageUri?: string | null;
  quantity: number;
  inCart: boolean;
  stockLabel?: string;
  outOfStock?: boolean;
  lowStock?: boolean;
};

type Props = {
  onBack?: () => void;
  productCountLabel: string;
  searchValue: string;
  onSearchChange: (text: string) => void;
  onClearSearch?: () => void;
  onBarcodePress: () => void;
  onFilterPress?: () => void;
  filterActive?: boolean;
  viewMode: 'list' | 'grid';
  onViewModeChange: (mode: 'list' | 'grid') => void;
  products: SelfCartProductRow[];
  cartBadgeCount: number;
  onOpenCart: () => void;
  onAddToCart: (id: string) => void;
  onUpdateQuantity: (id: string, delta: number) => void;
  refreshing?: boolean;
  onRefresh?: () => void;
  onEndReached?: () => void;
  onScroll?: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  listFooter?: ReactNode;
  listEmpty?: ReactNode;
};

export default function SelfCartView({
  onBack,
  productCountLabel,
  searchValue,
  onSearchChange,
  onClearSearch,
  onBarcodePress,
  onFilterPress,
  filterActive = false,
  viewMode,
  onViewModeChange,
  products,
  cartBadgeCount,
  onOpenCart,
  onAddToCart,
  onUpdateQuantity,
  refreshing = false,
  onRefresh,
  onEndReached,
  onScroll,
  listFooter,
  listEmpty,
}: Props) {
  const { width: screenW, height: screenH } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;

  const contentW = u(385, sx);
  const insetX = u(22.03, sx);
  const headerImgH = u(FIGMA_INV_HEADER_H, sx);
  const headerBlockH = insets.top + headerImgH;
  const headerOverlayBottomPad = u(FIGMA_INV_HEADER_BOTTOM_PAD, sx);
  const searchH = u(FIGMA_SEARCH_FIELD_H_PT, sx);
  const searchW = contentW;
  const backIconH = u(15, sx);
  const bodyGradH = screenW * (960 / 428);
  const navInset = bottomNavContentInset(sx, insets.bottom);
  const tileGap = u(FIGMA_TILE_COL_GAP_PT, sx);
  const tileRowGap = u(FIGMA_TILE_ROW_GAP_PT, sx);
  const gridContentW = screenW - insetX * 2;
  const tileColW = (gridContentW - tileGap) / 2;
  const tilePadX = (tileColW * FIGMA_TILE_PADDING_X_PT) / FIGMA_TILE_W;
  const tileImageWellW = tileColW - 2 * tilePadX;
  const tileImageWellH = u(120, sx);
  const tileImageSize = Math.min(tileImageWellW, tileImageWellH) * 0.72;
  const tilePlaceholderSize = tileImageSize * 0.84;

  const fabSize = u(65.9, sx);
  const fabRadius = fabSize / 2;
  const ringSize = u(54.14, sx);
  const ringRadius = ringSize / 2;

  useEffect(() => {
    if (!onBack) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [onBack]);

  const cardBorderColor = (row: SelfCartProductRow, pressed: boolean) =>
    pressed || row.inCart ? C.cardHighlight : C.cardBorder;

  const gridColumnWrapperStyle = useMemo(
    () => ({
      justifyContent: 'space-between' as const,
      marginBottom: tileRowGap,
    }),
    [tileRowGap],
  );

  const toolbarH = u(14 + 12 + 28, sx);
  const accentStripH = u(3, sx);
  const emptyAreaMinH = Math.max(
    u(280, sx),
    screenH - headerBlockH - accentStripH - toolbarH - navInset - u(16, sx),
  );
  const isListEmpty = products.length === 0 && Boolean(listEmpty);

  const listContentPadding = useMemo(
    () => ({
      paddingHorizontal: insetX,
      paddingTop: u(2, sx),
      paddingBottom: u(120, sx) + navInset,
      ...(isListEmpty ? { flexGrow: 1, justifyContent: 'center' as const } : {}),
    }),
    [insetX, isListEmpty, navInset, sx],
  );

  const handleEndReached = useCallback(() => {
    onEndReached?.();
  }, [onEndReached]);

  const renderListRow = useCallback(
    ({ item: row, index }: { item: SelfCartProductRow; index: number }) => {
      const subtitle = formatProductCardSubtitle({
        category: row.category,
        sizeOrVariant: row.sizeOrVariant,
      });
      const skuLabel = formatProductCardSkuLabel(row.sku);

      return (
      <Pressable
        onPress={() => {
          if (!row.outOfStock) onAddToCart(row.id);
        }}
        style={({ pressed }) => [
          styles.cartCard,
          {
            width: contentW,
            minHeight: u(90, sx),
            borderRadius: u(10, sx),
            marginBottom: index < products.length - 1 ? u(10, sx) : 0,
            paddingVertical: u(14, sx),
            paddingHorizontal: u(14, sx),
            borderColor: cardBorderColor(row, pressed),
          },
          cardShadow(),
        ]}
      >
        <View style={styles.cardRow}>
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
            {row.imageUri ? (
              <Image
                source={{ uri: row.imageUri }}
                style={{
                  width: u(46.685, sx),
                  height: u(46.685, sx),
                  borderRadius: u(6, sx),
                }}
                resizeMode="cover"
              />
            ) : (
              <ProductFallbackIcon width={u(46.685, sx)} height={u(46.685, sx)} />
            )}
          </View>
          <View style={[styles.cardTextCol, { marginLeft: u(10, sx), marginRight: u(8, sx), minWidth: 0, flexShrink: 1 }]}>
            <Text
              style={[styles.productTitle, { fontSize: u(14, sx), lineHeight: u(18, sx) }]}
              numberOfLines={PRODUCT_CARD_TITLE_LINES}
              ellipsizeMode="tail"
            >
              {row.title}
            </Text>
            {subtitle ? (
              <Text
                style={[styles.metaText, { fontSize: u(12, sx), lineHeight: u(16, sx), marginTop: u(4, sx) }]}
                numberOfLines={PRODUCT_CARD_SUBTITLE_LINES}
                ellipsizeMode="tail"
              >
                {subtitle}
              </Text>
            ) : null}
            {skuLabel ? (
              <Text
                style={[styles.metaText, { fontSize: u(11, sx), lineHeight: u(15, sx), marginTop: u(2, sx), color: C.muted }]}
                numberOfLines={PRODUCT_CARD_SKU_LINES}
                ellipsizeMode="tail"
              >
                {skuLabel}
              </Text>
            ) : null}
          </View>
          <View
            style={[
              styles.qtyShell,
              {
                width: u(90, sx),
                height: u(35, sx),
                borderRadius: u(6, sx),
                alignSelf: 'center',
                flexShrink: 0,
              },
            ]}
          >
            <Pressable
              style={[styles.qtySide, { minWidth: u(26, sx), height: u(35, sx) }]}
              accessibilityLabel="Decrease quantity"
              onPress={(e) => {
                e.stopPropagation();
                onUpdateQuantity(row.id, -1);
              }}
            >
              <Ionicons name="remove" size={Math.round(u(18, sx))} color="#d32f2f" />
            </Pressable>
            <Text style={[styles.qtyCenter, { fontSize: u(12, sx) }]}>{row.quantity}</Text>
            <Pressable
              style={[styles.qtySide, { minWidth: u(26, sx), height: u(35, sx) }]}
              accessibilityLabel="Increase quantity"
              onPress={(e) => {
                e.stopPropagation();
                if (row.inCart) onUpdateQuantity(row.id, 1);
                else onAddToCart(row.id);
              }}
            >
              <Ionicons name="add" size={Math.round(u(18, sx))} color={C.inStock} />
            </Pressable>
          </View>
        </View>
      </Pressable>
      );
    },
    [cardBorderColor, contentW, onAddToCart, onUpdateQuantity, products.length, sx],
  );

  const renderGridRow = useCallback(
    ({ item: row }: { item: SelfCartProductRow }) => {
      const statusLabel =
        row.stockLabel ?? (row.outOfStock ? 'Out of Stock' : row.lowStock ? 'Low Stock' : 'In Stock');
      return (
        <Pressable
          onPress={() => {
            if (!row.outOfStock) onAddToCart(row.id);
          }}
          style={({ pressed }) => ({
            width: tileColW,
            borderRadius: u(10, sx),
            borderWidth: 1,
            borderColor: cardBorderColor(row, pressed),
            backgroundColor: '#ffffff',
            overflow: 'hidden',
            minHeight: u(FIGMA_TILE_H_PT, sx),
            ...tileCardShadow(),
          })}
        >
          <View style={{ paddingHorizontal: tilePadX, paddingTop: u(12, sx) }}>
            <View style={{ position: 'relative', alignSelf: 'center' }}>
              <View
                style={{
                  width: tileImageWellW,
                  height: tileImageWellH,
                  borderRadius: u(12, sx),
                  borderWidth: 1,
                  borderColor: C.thumbBorder,
                  backgroundColor: '#ffffff',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {row.imageUri ? (
                  <Image
                    source={{ uri: row.imageUri }}
                    style={{
                      width: tileImageSize,
                      height: tileImageSize,
                      borderRadius: u(8, sx),
                    }}
                    resizeMode="contain"
                    accessibilityIgnoresInvertColors
                  />
                ) : (
                  <ProductFallbackIcon width={tilePlaceholderSize} height={tilePlaceholderSize} />
                )}
              </View>
            </View>
          </View>
          <View style={{ paddingHorizontal: tilePadX, marginTop: u(10, sx) }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              {row.outOfStock ? (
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
                  source={row.lowStock ? ASSETS.dotLow : ASSETS.dotInStock}
                  style={{ width: u(5, sx), height: u(5, sx), marginRight: u(6, sx) }}
                  resizeMode="contain"
                />
              )}
              <Text
                style={{
                  fontFamily: 'Parkinsans_500Medium',
                  fontSize: u(12, sx),
                  lineHeight: u(20, sx),
                  textTransform: 'capitalize',
                  color: row.outOfStock ? C.muted : row.lowStock ? C.accentYellow : C.inStock,
                }}
              >
                {statusLabel}
              </Text>
            </View>
            <View style={{ marginTop: u(10, sx), minWidth: 0 }}>
              <Text
                style={{
                  fontFamily: 'Parkinsans_500Medium',
                  fontSize: u(12, sx),
                  lineHeight: u(18, sx),
                  color: C.primaryText,
                  textTransform: 'capitalize',
                }}
                numberOfLines={PRODUCT_CARD_TITLE_LINES}
                ellipsizeMode="tail"
              >
                {row.title}
              </Text>
              <Text
                style={{
                  fontFamily: 'Parkinsans_500Medium',
                  fontSize: u(12, sx),
                  lineHeight: u(18, sx),
                  color: C.bodyText,
                  textTransform: 'capitalize',
                  marginTop: u(4, sx),
                }}
                numberOfLines={PRODUCT_CARD_SUBTITLE_LINES}
                ellipsizeMode="tail"
              >
                {formatProductCardSubtitle({ category: row.category ?? 'Uncategorized', sizeOrVariant: row.sizeOrVariant })}
              </Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', width: '100%', height: u(44, sx) }}>
            <Pressable
              style={{ flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 40 }}
              onPress={(e) => {
                e.stopPropagation();
                onUpdateQuantity(row.id, -1);
              }}
              accessibilityLabel="Decrease quantity"
            >
              <Image source={ASSETS.tileQtyMinus} style={{ width: u(18, sx), height: u(18, sx) }} resizeMode="contain" />
            </Pressable>
            <View
              style={{
                width: StyleSheet.hairlineWidth,
                height: u(28, sx),
                alignSelf: 'center',
                backgroundColor: C.actionBorder,
              }}
            />
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 40 }}>
              <Text
                style={{
                  fontFamily: 'Parkinsans_400Regular',
                  fontSize: u(12, sx),
                  lineHeight: u(20, sx),
                  color: C.bodyText,
                  textTransform: 'capitalize',
                  textAlign: 'center',
                }}
              >
                {row.quantity} {row.quantity === 1 ? 'item' : 'items'}
              </Text>
            </View>
            <View
              style={{
                width: StyleSheet.hairlineWidth,
                height: u(28, sx),
                alignSelf: 'center',
                backgroundColor: C.actionBorder,
              }}
            />
            <Pressable
              style={{ flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 40 }}
              onPress={(e) => {
                e.stopPropagation();
                if (row.inCart) onUpdateQuantity(row.id, 1);
                else onAddToCart(row.id);
              }}
              disabled={row.outOfStock}
              accessibilityLabel="Increase quantity"
            >
              <Image source={ASSETS.tileQtyPlus} style={{ width: u(18, sx), height: u(18, sx) }} resizeMode="contain" />
            </Pressable>
          </View>
        </Pressable>
      );
    },
    [
      cardBorderColor,
      onAddToCart,
      onUpdateQuantity,
      sx,
      tileColW,
      tileImageSize,
      tilePlaceholderSize,
      tileImageWellH,
      tileImageWellW,
      tilePadX,
    ],
  );

  return (
    <View style={styles.root}>
      <AppScreenStatusBar />

      <View style={[styles.stickyHeaderWrap, { width: screenW }]} pointerEvents="box-none">
        <View style={[styles.headerBlock, { height: headerBlockH }]}>
          <Image
            source={ASSETS.headerBgShared}
            style={{ position: 'absolute', top: 0, left: 0, width: screenW, height: headerBlockH }}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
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
                {onBack ? (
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
                ) : null}
              </View>

              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  width: '100%',
                  marginTop: u(FIGMA_CART_HEADER_TITLE_AFTER_BACK_GAP_PT, sx),
                }}
              >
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
                  Self Cart
                </Text>
              </View>

              <Text
                style={[
                  styles.productCount,
                  {
                    marginTop: u(FIGMA_CART_HEADER_SUBTITLE_AFTER_TITLE_GAP_PT, sx),
                    fontSize: u(14, sx),
                    lineHeight: u(25, sx),
                  },
                ]}
              >
                {productCountLabel}
              </Text>

              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: u(FIGMA_CART_HEADER_STATS_AFTER_TITLE_GAP_PT, sx) }}>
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
                    value={searchValue}
                    onChangeText={onSearchChange}
                    style={[
                      styles.searchInput,
                      {
                        fontSize: u(14, sx),
                        letterSpacing: 0.14,
                        flex: 1,
                      },
                    ]}
                  />
                  {searchValue.length > 0 && onClearSearch ? (
                    <Pressable onPress={onClearSearch} hitSlop={8} accessibilityRole="button" accessibilityLabel="Clear search">
                      <Ionicons name="close" size={Math.round(u(20, sx))} color="#6B7280" />
                    </Pressable>
                  ) : (
                    <Pressable onPress={onBarcodePress} hitSlop={8} accessibilityRole="button" accessibilityLabel="Scan barcode">
                      <SearchScannerIcon width={u(24, sx)} height={u(24, sx)} />
                    </Pressable>
                  )}
                </View>
              </View>
            </View>
          </View>
        </View>
        <HeaderBottomAccentStrip width={screenW} sx={sx} />
      </View>

      <View
        style={[
          styles.stickyToolbar,
          {
            width: screenW,
            paddingHorizontal: insetX,
            paddingTop: u(14, sx),
            paddingBottom: u(12, sx),
          },
        ]}
      >
        {onFilterPress ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Filter products"
            hitSlop={10}
            onPress={onFilterPress}
            style={{
              width: u(28, sx),
              height: u(28, sx),
              borderRadius: u(6, sx),
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Image
              source={ASSETS.iconFilter}
              style={{
                width: u(22, sx),
                height: u(22, sx),
                tintColor: filterActive ? C.inStock : C.muted,
              }}
              resizeMode="contain"
            />
          </Pressable>
        ) : (
          <View style={{ width: u(28, sx) }} />
        )}
        <View style={{ flex: 1 }} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tile grid view"
          hitSlop={6}
          onPress={() => onViewModeChange('grid')}
          style={{
            width: u(28, sx),
            height: u(28, sx),
            borderRadius: u(6, sx),
            marginRight: u(16, sx),
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <SelfCartFullViewIcon
            width={u(18, sx)}
            height={u(18, sx)}
            color={viewMode === 'grid' ? C.inStock : C.muted}
          />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="List view"
          hitSlop={6}
          onPress={() => onViewModeChange('list')}
          style={{
            width: u(28, sx),
            height: u(28, sx),
            borderRadius: u(6, sx),
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <SelfCartNormalCardIcon
            width={u(18, sx)}
            height={u(18, sx)}
            color={viewMode === 'list' ? C.inStock : C.muted}
          />
        </Pressable>
      </View>

      <View style={styles.listArea}>
        <View style={[styles.decorAnchor, { height: bodyGradH }]} pointerEvents="none">
          <Image
            source={ASSETS.bodyGradientBg}
            style={{ width: screenW, height: bodyGradH }}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
        </View>

        <FlatList
          data={products}
          key={viewMode}
          keyExtractor={(item) => item.id}
          numColumns={viewMode === 'grid' && products.length > 0 ? 2 : 1}
          renderItem={viewMode === 'list' ? renderListRow : renderGridRow}
          columnWrapperStyle={viewMode === 'grid' ? gridColumnWrapperStyle : undefined}
          ListEmptyComponent={
            isListEmpty
              ? () => (
                  <View
                    style={{
                      width: '100%',
                      minHeight: emptyAreaMinH,
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}
                  >
                    {listEmpty}
                  </View>
                )
              : null
          }
          ListFooterComponent={listFooter ? <View>{listFooter}</View> : null}
          contentContainerStyle={listContentPadding}
          style={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onScroll={onScroll}
          scrollEventThrottle={16}
          onEndReached={onEndReached ? handleEndReached : undefined}
          onEndReachedThreshold={0.35}
          initialNumToRender={viewMode === 'grid' ? 8 : 12}
          maxToRenderPerBatch={10}
          windowSize={7}
          removeClippedSubviews={Platform.OS === 'android'}
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={[C.headerGreen]}
                tintColor={C.headerGreen}
              />
            ) : undefined
          }
        />
      </View>

      {/* FAB — Figma Self Cart 101:11456: #083B30→#FFC508 gradient, inner rim, white cart (not Inventory +). */}
      {cartBadgeCount > 0 && (
        <View
          style={[styles.fabWrap, { bottom: insets.bottom + u(138, sx), right: u(12, sx) }]}
          pointerEvents="box-none"
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Shopping cart, ${cartBadgeCount} items`}
            onPress={onOpenCart}
            android_ripple={
              Platform.OS === 'android'
                ? { color: 'rgba(255,255,255,0.2)', radius: Math.round(fabRadius) }
                : undefined
            }
          >
            <View style={{ width: fabSize, height: fabSize }}>
              <View
                style={[
                  styles.fabShadowDisk,
                  {
                    width: fabSize,
                    height: fabSize,
                    borderRadius: fabRadius,
                  },
                ]}
              >
                <View
                  style={[
                    styles.fabClipDisk,
                    {
                      width: fabSize,
                      height: fabSize,
                      borderRadius: fabRadius,
                    },
                  ]}
                >
                  <LinearGradient
                    colors={[...FIGMA_PRIMARY_BTN_GRADIENT.colors]}
                    locations={[...FIGMA_PRIMARY_BTN_GRADIENT.locations]}
                    start={FIGMA_PRIMARY_BTN_GRADIENT.start}
                    end={FIGMA_PRIMARY_BTN_GRADIENT.end}
                    style={{
                      width: fabSize,
                      height: fabSize,
                      borderRadius: fabRadius,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <View
                      pointerEvents="none"
                      style={[StyleSheet.absoluteFillObject, styles.fabRingCenter]}
                    >
                      <View
                        style={{
                          width: ringSize,
                          height: ringSize,
                          borderRadius: ringRadius,
                          borderWidth: StyleSheet.hairlineWidth,
                          borderColor: 'rgba(255,255,255,0.2)',
                          backgroundColor: 'transparent',
                        }}
                      />
                    </View>
                    <Ionicons name="cart" size={Math.round(u(28, sx))} color="#ffffff" />
                  </LinearGradient>
                </View>
              </View>
              <View
                style={[
                  styles.fabBadge,
                  {
                    minWidth: u(20.018, sx),
                    height: u(20.018, sx),
                    borderRadius: u(10.009, sx),
                    paddingHorizontal: u(4, sx),
                    top: u(0.6, sx),
                    right: u(1.5, sx),
                  },
                ]}
                pointerEvents="none"
              >
                <Text style={[styles.fabBadgeText, { fontSize: u(10, sx) }]}>{cartBadgeCount}</Text>
              </View>
            </View>
          </Pressable>
        </View>
      )}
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
    backgroundColor: 'transparent',
  },
  stickyToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.screenBg,
  },
  listArea: {
    flex: 1,
    position: 'relative',
  },
  scroll: { flex: 1, backgroundColor: 'transparent' },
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
  heroTitle: {
    fontFamily: 'Parkinsans_700Bold',
    color: '#ffffff',
    textTransform: 'capitalize',
  },
  productCount: {
    fontFamily: 'Inter_400Regular',
    color: '#ffffff',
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
  viewToggleBadge: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  cartCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  thumbWrap: {
    borderWidth: 1,
    borderColor: C.thumbBorder,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTextCol: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
  },
  productTitle: {
    fontFamily: 'Parkinsans_500Medium',
    color: C.primaryText,
    textTransform: 'capitalize',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  metaText: {
    fontFamily: 'Parkinsans_400Regular',
    color: C.bodyText,
    textTransform: 'capitalize',
  },
  metaDot: {
    width: 4.2,
    height: 4.2,
  },
  qtyShell: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: C.actionBorder,
    paddingHorizontal: 4,
  },
  qtySide: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyCenter: {
    fontFamily: 'Parkinsans_400Regular',
    color: C.primaryText,
    textTransform: 'capitalize',
    textAlign: 'center',
  },
  fabWrap: {
    position: 'absolute',
    zIndex: 10,
  },
  fabShadowDisk: {
    backgroundColor: 'transparent',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 10,
  },
  fabClipDisk: {
    overflow: 'hidden',
    backgroundColor: 'transparent',
  },
  fabRingCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabBadge: {
    position: 'absolute',
    backgroundColor: '#e53935',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabBadgeText: {
    fontFamily: 'Parkinsans_500Medium',
    color: '#ffffff',
    fontVariant: ['tabular-nums'],
  },
});
