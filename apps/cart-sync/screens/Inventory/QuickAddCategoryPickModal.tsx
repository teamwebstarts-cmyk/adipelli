import React, { useEffect } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  FlatList,
  Image,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Package, Search } from 'lucide-react-native';

import { IProduct } from '@adipeli/shared-types/src/product';
import HeaderBottomAccentStrip from './HeaderBottomAccentStrip';
import { bottomNavContentInset } from '../constants/bottomNav';
import {
  HEADER_BAND_SCALE,
  HEADER_BACK_MARGIN_LEFT_PT,
  FIGMA_SEARCH_FIELD_H_PT,
  FIGMA_INV_HEADER_SEARCH_BOTTOM_GAP_PT,
} from '../constants/screenHeader';

/** Figma category product pick — frame 101:5737 (BakingGoods chrome). */

const FIGMA_W = 428;
const FIGMA_INV_HEADER_IMG_H_PT = 262 * HEADER_BAND_SCALE;

const P = {
  screenBg: '#ffffff',
  headerGreen: '#083b30',
  primaryText: '#070606',
  body: '#2a2929',
  muted: '#9f9e9e',
  inStock: '#04c129',
  cardShadow: '#e9e9e9',
  cardBorderMuted: '#ebebeb',
  thumbBorder: '#f8f8f8',
  qtyBorder: '#e6e6e6',
  checkboxBorder: '#bdbdbd',
  dotMeta: '#c5c5c5',
};

const ASSETS = {
  headerBg: require('../../assets/images/dashboard/header-bg.png'),
  backChevron: require('../../assets/images/dashboard/back-chevron-figma.png'),
  iconSearch: require('../../assets/images/inventory/icon-search.png'),
  productThumb: require('../../assets/images/inventory/product-thumb.png'),
  iconHelpComposite: require('../../assets/images/inventory/icon-help-composite.png'),
  ctaBg: require('../../assets/images/cta-bg.png'),
  bodyGradientBg: require('../../assets/images/dashboard/body-gradient-bg.png'),
};

function u(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

function pickRowShadow(sx: number) {
  return {
    shadowColor: P.cardShadow,
    shadowOffset: { width: u(15, sx), height: u(20, sx) },
    shadowOpacity: 0.62,
    shadowRadius: u(45, sx),
    elevation: 6,
  };
}

function heroCategoryTitle(label: string) {
  return label.trim().replace(/\s+/g, '');
}

function formatProductName(product: IProduct): string {
  const brand = product.brand || '';
  const name = product.name || 'Unknown Product';
  return brand ? `${brand} ${name}` : name;
}

function productMetaLine(product: IProduct): string | null {
  const parts: string[] = [];
  if (product.sizeOrVariant) parts.push(String(product.sizeOrVariant));
  if (product.brand && !product.sizeOrVariant) parts.push(String(product.brand));
  return parts.length ? parts.join(' • ') : null;
}

export type Props = {
  visible: boolean;
  categoryTitle: string;
  onRequestClose: () => void;
  products: IProduct[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedProductIds: Set<string>;
  stockInputs: Record<string, string>;
  onStockChange: (productId: string, value: string) => void;
  onToggleSelect: (productId: string) => void;
  onSelectAll: () => void;
  isSelectingAll?: boolean;
  isLoading?: boolean;
  isLoadingMore?: boolean;
  isAdding?: boolean;
  onLoadMore?: () => void;
  onAddToInventory: () => void;
  selectedCount: number;
  totalProductsLabel: string;
  onShowTour?: () => void;
};

export default function QuickAddCategoryPickModal({
  visible,
  categoryTitle,
  onRequestClose,
  products,
  searchQuery,
  onSearchChange,
  selectedProductIds,
  stockInputs,
  onStockChange,
  onToggleSelect,
  onSelectAll,
  isSelectingAll = false,
  isLoading = false,
  isLoadingMore = false,
  isAdding = false,
  onLoadMore,
  onAddToInventory,
  selectedCount,
  totalProductsLabel,
  onShowTour,
}: Props) {
  const { width: screenW, height: screenH } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;

  const insetX = u(22.03, sx);
  const heroH = u(FIGMA_INV_HEADER_IMG_H_PT, sx);
  const accentH = u(3, sx);
  const stickyChromeH = insets.top + heroH + accentH;
  const overlayBottomPad = u(FIGMA_INV_HEADER_SEARCH_BOTTOM_GAP_PT, sx);
  const searchH = u(FIGMA_SEARCH_FIELD_H_PT, sx);
  const contentW = u(385, sx);
  const backIconH = u(15, sx);
  const navBottom = bottomNavContentInset(sx, insets.bottom);
  const btnPairGap = u(14, sx);
  const footerBtnW = (contentW - btnPairGap) / 2;
  const bodyGradH = screenH * 0.55;

  const headlineTitle = heroCategoryTitle(categoryTitle) || categoryTitle;
  const allSelected =
    products.length > 0 && products.every((p) => selectedProductIds.has(String(p._id ?? '')));

  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onRequestClose();
      return true;
    });
    return () => sub.remove();
  }, [visible, onRequestClose]);

  const renderProduct = ({ item: product }: { item: IProduct }) => {
    const productId = String(product._id ?? '');
    const isSelected = selectedProductIds.has(productId);
    const stockValue = stockInputs[productId] || (isSelected ? '1' : '');
    const qty = Math.max(0, parseInt(stockValue || '0', 10) || 0);
    const meta = productMetaLine(product);
    const bordered = isSelected;

    return (
      <View
        style={[
          {
            width: contentW,
            minHeight: u(90, sx),
            borderRadius: u(10, sx),
            borderWidth: bordered ? 2 : 1,
            borderColor: bordered ? P.inStock : P.cardBorderMuted,
            paddingLeft: u(15, sx),
            paddingRight: u(14, sx),
            paddingVertical: u(13, sx),
            flexDirection: 'row',
            alignItems: 'center',
            alignSelf: 'center',
            backgroundColor: '#ffffff',
            marginBottom: u(12, sx),
          },
          pickRowShadow(sx),
        ]}
      >
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: isSelected }}
          onPress={() => onToggleSelect(productId)}
          hitSlop={6}
        >
          <View
            style={{
              width: u(20, sx),
              height: u(20, sx),
              borderRadius: u(4, sx),
              borderWidth: 1.5,
              borderColor: bordered ? P.inStock : P.checkboxBorder,
              backgroundColor: bordered ? P.inStock : '#ffffff',
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            {isSelected ? (
              <Ionicons name="checkmark-sharp" size={Math.round(u(13, sx))} color="#ffffff" />
            ) : null}
          </View>
        </Pressable>

        <View
          style={{
            width: u(60, sx),
            height: u(60, sx),
            marginLeft: u(18, sx),
            borderRadius: u(10, sx),
            borderWidth: 1,
            borderColor: P.thumbBorder,
            backgroundColor: '#ffffff',
            justifyContent: 'center',
            alignItems: 'center',
            overflow: 'hidden',
          }}
        >
          {product.images && Array.isArray(product.images) && product.images[0] ? (
            <Image
              source={{ uri: product.images[0] }}
              style={{ width: u(47, sx), height: u(47, sx), borderRadius: u(8, sx) }}
              resizeMode="contain"
            />
          ) : (
            <Image
              source={ASSETS.productThumb}
              style={{ width: u(47, sx), height: u(47, sx) }}
              resizeMode="contain"
            />
          )}
        </View>

        <View style={{ flex: 1, marginLeft: u(10, sx), justifyContent: 'center', minWidth: 0 }}>
          <Text
            style={{
              fontFamily: 'Parkinsans_500Medium',
              fontSize: u(14, sx),
              lineHeight: u(18, sx),
              color: P.primaryText,
              textTransform: 'capitalize',
            }}
            numberOfLines={2}
            {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
          >
            {formatProductName(product)}
          </Text>
          {meta ? (
            <Text
              style={{
                fontFamily: 'Parkinsans_400Regular',
                fontSize: u(12, sx),
                color: P.body,
                marginTop: u(8, sx),
                textTransform: 'capitalize',
              }}
              numberOfLines={1}
            >
              {meta}
            </Text>
          ) : null}
        </View>

        <View
          style={{
            flexShrink: 0,
            flexDirection: 'row',
            alignItems: 'center',
            borderWidth: 1,
            borderColor: P.qtyBorder,
            borderRadius: u(6, sx),
            width: u(110, sx),
            height: u(35, sx),
            backgroundColor: '#ffffff',
            overflow: 'hidden',
            marginLeft: u(8, sx),
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Decrease quantity"
            hitSlop={6}
            onPress={() => {
              if (qty <= 1) {
                if (isSelected) onToggleSelect(productId);
                else onStockChange(productId, '0');
              } else {
                onStockChange(productId, String(qty - 1));
              }
            }}
            style={{ flex: 1, height: '100%', justifyContent: 'center', alignItems: 'center' }}
          >
            <Ionicons name="remove" size={Math.round(u(22, sx))} color={P.primaryText} />
          </Pressable>
          <Text
            style={{
              minWidth: u(28, sx),
              textAlign: 'center',
              fontFamily: 'Parkinsans_500Medium',
              fontSize: u(13, sx),
              color: P.primaryText,
            }}
          >
            {qty}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Increase quantity"
            hitSlop={6}
            onPress={() => {
              const next = Math.min(999, qty + 1);
              if (!isSelected) {
                onToggleSelect(productId);
                if (next > 1) onStockChange(productId, String(next));
              } else {
                onStockChange(productId, String(next));
              }
            }}
            style={{ flex: 1, height: '100%', justifyContent: 'center', alignItems: 'center' }}
          >
            <Ionicons name="add" size={Math.round(u(22, sx))} color={P.primaryText} />
          </Pressable>
        </View>
      </View>
    );
  };

  const listEmpty = () => {
    if (isLoading) {
      return (
        <View style={{ paddingVertical: u(48, sx), alignItems: 'center' }}>
          <ActivityIndicator size="large" color={P.inStock} />
          <Text
            style={{
              marginTop: u(12, sx),
              fontFamily: 'Parkinsans_400Regular',
              fontSize: u(14, sx),
              color: P.body,
            }}
          >
            Loading products…
          </Text>
        </View>
      );
    }
    if (searchQuery.trim()) {
      return (
        <View style={{ paddingVertical: u(40, sx), alignItems: 'center', paddingHorizontal: insetX }}>
          <Search color={P.muted} size={48} strokeWidth={1.5} />
          <Text
            style={{
              marginTop: u(16, sx),
              fontFamily: 'Parkinsans_600SemiBold',
              fontSize: u(16, sx),
              color: P.primaryText,
              textAlign: 'center',
            }}
          >
            No matches
          </Text>
          <Text
            style={{
              marginTop: u(8, sx),
              fontFamily: 'Parkinsans_400Regular',
              fontSize: u(13, sx),
              color: P.muted,
              textAlign: 'center',
            }}
          >
            Try a different search in this category.
          </Text>
          <Pressable onPress={() => onSearchChange('')} style={{ marginTop: u(16, sx) }}>
            <Text style={{ fontFamily: 'Parkinsans_600SemiBold', fontSize: u(14, sx), color: P.headerGreen }}>
              Clear search
            </Text>
          </Pressable>
        </View>
      );
    }
    return (
      <View style={{ paddingVertical: u(40, sx), alignItems: 'center' }}>
        <Package color={P.muted} size={56} strokeWidth={1.5} />
        <Text
          style={{
            marginTop: u(12, sx),
            fontFamily: 'Parkinsans_600SemiBold',
            fontSize: u(16, sx),
            color: P.primaryText,
          }}
        >
          No products found
        </Text>
        <Text
          style={{
            marginTop: u(6, sx),
            fontFamily: 'Parkinsans_400Regular',
            fontSize: u(13, sx),
            color: P.muted,
            textAlign: 'center',
            paddingHorizontal: insetX,
          }}
        >
          No products available in this category.
        </Text>
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onRequestClose}
      statusBarTranslucent={Platform.OS === 'android'}
    >
      <View style={[styles.root, { backgroundColor: P.screenBg }]}>
        <View style={[styles.headerWrap, { width: screenW }]} pointerEvents="box-none">
          <View style={{ height: insets.top + heroH }}>
            <View style={[styles.statusFill, { height: insets.top, width: screenW }]} />
            <View style={[styles.headerImgWell, { width: screenW, height: heroH }]}>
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
              style={[styles.headerOverlay, { paddingTop: insets.top, paddingBottom: overlayBottomPad }]}
              pointerEvents="box-none"
            >
              <View style={[styles.headerInner, { paddingHorizontal: insetX }]}>
                <View style={[styles.headerTopRow, { width: '100%' }]}>
                  <Pressable
                    hitSlop={14}
                    accessibilityRole="button"
                    accessibilityLabel="Go back to categories"
                    onPress={onRequestClose}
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

                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    marginTop: u(18, sx),
                    width: '100%',
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, minWidth: 0 }}>
                    <Text
                      style={{
                        fontFamily: 'Parkinsans_700Bold',
                        color: '#ffffff',
                        fontSize: u(24, sx),
                        lineHeight: u(33, sx),
                        flexShrink: 1,
                        textTransform: 'capitalize',
                      }}
                      numberOfLines={1}
                      {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                    >
                      {headlineTitle}
                    </Text>
                    {onShowTour ? (
                      <Pressable
                        hitSlop={10}
                        accessibilityRole="button"
                        accessibilityLabel="Show tour guide"
                        onPress={onShowTour}
                        style={{ marginLeft: u(6, sx), flexShrink: 0 }}
                      >
                        <Image
                          source={ASSETS.iconHelpComposite}
                          style={{ width: u(19, sx), height: u(19, sx) }}
                          resizeMode="contain"
                        />
                      </Pressable>
                    ) : null}
                  </View>
                </View>

                <Text
                  style={{
                    fontFamily: 'Parkinsans_400Regular',
                    color: 'rgba(255,255,255,0.88)',
                    marginTop: u(10, sx),
                    fontSize: u(14, sx),
                    lineHeight: u(25, sx),
                  }}
                  numberOfLines={1}
                  {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                >
                  {selectedCount} selected • {totalProductsLabel}
                </Text>

                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    marginTop: u(18, sx),
                    width: contentW,
                    height: searchH,
                    borderRadius: u(10, sx),
                    paddingLeft: u(14, sx),
                    paddingRight: u(12, sx),
                    borderWidth: 1,
                    borderColor: 'rgba(255,255,255,0.18)',
                    backgroundColor: '#ffffff',
                  }}
                >
                  <Image
                    source={ASSETS.iconSearch}
                    style={{ width: u(18, sx), height: u(18, sx), marginRight: u(8, sx) }}
                    resizeMode="contain"
                  />
                  <TextInput
                    placeholder="search products in this categories"
                    placeholderTextColor={P.muted}
                    style={{
                      flex: 1,
                      fontFamily: 'Parkinsans_400Regular',
                      fontSize: u(14, sx),
                      letterSpacing: 0.14,
                      color: P.primaryText,
                      paddingVertical: 0,
                    }}
                    value={searchQuery}
                    onChangeText={onSearchChange}
                    autoCorrect={false}
                    autoCapitalize="none"
                    returnKeyType="search"
                    {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                  />
                  {searchQuery.length > 0 ? (
                    <Pressable onPress={() => onSearchChange('')} hitSlop={8} accessibilityLabel="Clear search">
                      <Ionicons name="close-circle" size={Math.round(u(18, sx))} color={P.muted} />
                    </Pressable>
                  ) : null}
                </View>
              </View>
            </View>
          </View>
          <HeaderBottomAccentStrip width={screenW} sx={sx} />
        </View>

        <View style={[styles.bodyDecor, { height: bodyGradH }]} pointerEvents="none">
          <Image
            source={ASSETS.bodyGradientBg}
            style={{ width: screenW, height: bodyGradH }}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
        </View>

        <FlatList
          data={products}
          keyExtractor={(item, index) => {
            const id = item._id ?? (item as { id?: string }).id;
            return id ? String(id) : `cat-product-${index}`;
          }}
          renderItem={renderProduct}
          ListHeaderComponent={
            products.length > 0 ? (
              <Pressable
                onPress={onSelectAll}
                disabled={isSelectingAll}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: allSelected }}
                style={{ paddingHorizontal: insetX, paddingTop: u(14, sx), paddingBottom: u(4, sx) }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View
                    style={{
                      width: u(20, sx),
                      height: u(20, sx),
                      borderRadius: u(4, sx),
                      borderWidth: 1.5,
                      borderColor: allSelected ? P.inStock : P.checkboxBorder,
                      backgroundColor: allSelected ? P.inStock : '#ffffff',
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}
                  >
                    {isSelectingAll ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : allSelected ? (
                      <Ionicons name="checkmark-sharp" size={Math.round(u(14, sx))} color="#ffffff" />
                    ) : null}
                  </View>
                  <Text
                    style={{
                      marginLeft: u(12, sx),
                      fontSize: u(16, sx),
                      fontFamily: 'Parkinsans_500Medium',
                      color: P.headerGreen,
                      textTransform: 'capitalize',
                    }}
                  >
                    {allSelected ? 'Deselect all' : 'Select all'}
                  </Text>
                </View>
              </Pressable>
            ) : null
          }
          ListEmptyComponent={listEmpty}
          ListFooterComponent={
            isLoadingMore ? (
              <View style={{ paddingVertical: u(16, sx), alignItems: 'center' }}>
                <ActivityIndicator size="small" color={P.inStock} />
              </View>
            ) : (
              <View style={{ height: u(24, sx) }} />
            )
          }
          style={{ flex: 1, width: screenW }}
          contentContainerStyle={{
            flexGrow: 1,
            paddingTop: stickyChromeH + u(8, sx),
            paddingBottom: u(132, sx) + navBottom,
            paddingHorizontal: insetX,
          }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onEndReached={onLoadMore}
          onEndReachedThreshold={0.4}
          ListHeaderComponentStyle={{ width: screenW, marginLeft: -insetX }}
        />

        <View
          style={[
            styles.bottomBar,
            {
              paddingBottom: Math.max(insets.bottom + u(8, sx), u(20, sx)),
              paddingHorizontal: insetX,
            },
          ]}
          pointerEvents="box-none"
        >
          <View
            style={{
              flexDirection: 'row',
              width: contentW,
              alignSelf: 'center',
              justifyContent: 'space-between',
              gap: btnPairGap,
            }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cancel"
              onPress={onRequestClose}
              style={[
                styles.footerOutlineBtn,
                {
                  width: footerBtnW,
                  height: u(55, sx),
                  borderRadius: u(10, sx),
                  borderColor: 'rgba(8,59,48,0.17)',
                },
              ]}
            >
              <Text style={[styles.footerOutlineLabel, { fontSize: u(16, sx), letterSpacing: u(1, sx) }]}>
                Cancel
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Add to inventory"
              onPress={onAddToInventory}
              disabled={selectedCount === 0 || isAdding}
              style={[
                styles.primaryCtaOuter,
                {
                  width: footerBtnW,
                  height: u(55, sx),
                  borderRadius: u(10, sx),
                  opacity: selectedCount === 0 || isAdding ? 0.55 : 1,
                },
              ]}
            >
              <Image
                source={ASSETS.ctaBg}
                style={StyleSheet.absoluteFillObject}
                resizeMode="stretch"
                accessibilityIgnoresInvertColors
              />
              {isAdding ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text
                  style={[styles.primaryCtaLabel, { fontSize: u(13, sx), letterSpacing: u(0.65, sx) }]}
                  numberOfLines={2}
                  adjustsFontSizeToFit
                >
                  Add to inventory
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  bodyDecor: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: -1,
  },
  headerWrap: {
    position: 'absolute',
    left: 0,
    top: 0,
    zIndex: 12,
    elevation: 12,
    backgroundColor: P.headerGreen,
  },
  statusFill: { backgroundColor: '#083530' },
  headerImgWell: { position: 'absolute', bottom: 0, left: 0, overflow: 'hidden' },
  headerOverlay: { ...StyleSheet.absoluteFillObject, zIndex: 4, justifyContent: 'flex-end' },
  headerInner: { width: '100%' },
  headerTopRow: { flexDirection: 'row', alignItems: 'center' },
  backHit: { paddingVertical: 4 },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: P.screenBg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(0,0,0,0.06)',
    paddingTop: 14,
    zIndex: 20,
    elevation: 20,
  },
  footerOutlineBtn: {
    borderWidth: 1,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerOutlineLabel: {
    fontFamily: 'Parkinsans_500Medium',
    color: P.headerGreen,
    textTransform: 'uppercase',
    lineHeight: 23,
  },
  primaryCtaOuter: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryCtaLabel: {
    fontFamily: 'Parkinsans_500Medium',
    color: '#ffffff',
    lineHeight: 23,
    textTransform: 'uppercase',
    textAlign: 'center',
    paddingHorizontal: 4,
  },
});
