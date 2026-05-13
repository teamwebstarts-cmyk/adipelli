import React, { useState } from 'react';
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
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import CheckoutSummaryScreen from './CheckoutSummaryScreen';
import HeaderBottomAccentStrip from './HeaderBottomAccentStrip';
import PendingReviewModal from './PendingReviewModal';
import ShoppingCartScreen from './ShoppingCartScreen';
import ShoppingModeScreen from './ShoppingModeScreen';
import { bottomNavContentInset } from '../constants/bottomNav';
import { HEADER_BAND_SCALE, HEADER_BACK_MARGIN_LEFT_PT, FIGMA_SEARCH_FIELD_H_PT, FIGMA_INV_HEADER_SEARCH_BOTTOM_GAP_PT } from '../constants/screenHeader';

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
  cardBorder: '#ebebeb',
  thumbBorder: '#f8f8f8',
  actionBorder: '#e6e6e6',
  screenBg: '#ffffff',
};

const ASSETS = {
  bodyGradientBg: require('../assets/images/body-gradient-bg.png'),
  headerBgShared: require('../assets/images/header-bg.png'),
  backChevron: require('../assets/images/back-chevron-figma.png'),
  iconSearch: require('../assets/images/inventory/icon-search.png'),
  iconBarcode: require('../assets/images/inventory/icon-barcode.png'),
  iconHistory: require('../assets/images/inventory/icon-history.png'),
  iconGrid: require('../assets/images/inventory/icon-list-view-active.png'),
  iconListActive: require('../assets/images/inventory/icon-grid-view.png'),
  productThumb: require('../assets/images/inventory/product-thumb.png'),
  dotSep: require('../assets/images/inventory/dot-in-stock.png'),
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

const PRODUCT_TITLE = 'Maratha White Flour SLF RSG';

type CartRow = {
  id: string;
  highlight: boolean;
  pack: string;
  units: string;
  sku: string;
  qty: string;
};

const DEMO_CART: CartRow[] = [
  { id: '1', highlight: true, pack: '5LB', units: '2 CT', sku: '2556966', qty: '10' },
  { id: '2', highlight: false, pack: '5LB', units: '2 CT', sku: '2556966', qty: '10' },
  { id: '3', highlight: false, pack: '5LB', units: '2 CT', sku: '2556966', qty: '10' },
  { id: '4', highlight: true, pack: '5LB', units: '2 CT', sku: '2556966', qty: '10' },
  { id: '5', highlight: false, pack: '—', units: '8 CT', sku: '', qty: '0' },
  { id: '6', highlight: false, pack: '5LB', units: '2 CT', sku: '2556966', qty: '10' },
];

type Props = {
  onBack: () => void;
};

type ViewMode = 'list' | 'tiles';

export default function SelfCartScreen({ onBack }: Props) {
  const { width: screenW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [pendingReviewOpen, setPendingReviewOpen] = useState(false);
  const [shoppingCartOpen, setShoppingCartOpen] = useState(false);
  const [shoppingModeOpen, setShoppingModeOpen] = useState(false);
  const [checkoutSummaryOpen, setCheckoutSummaryOpen] = useState(false);

  const contentW = u(385, sx);
  const insetX = u(22.03, sx);
  const headerImgH = u(FIGMA_INV_HEADER_H, sx);
  const headerBlockH = insets.top + headerImgH;
  const headerOverlayBottomPad = u(FIGMA_INV_HEADER_BOTTOM_PAD, sx);
  const searchH = u(FIGMA_SEARCH_FIELD_H_PT, sx);
  const backIconH = u(15, sx);
  const bodyGradH = screenW * (960 / 428);
  const navInset = bottomNavContentInset(sx, insets.bottom);

  const fabSize = u(65.9, sx);
  const fabRadius = fabSize / 2;
  const ringSize = u(54.14, sx);
  const ringRadius = ringSize / 2;

  if (checkoutSummaryOpen) {
    return (
      <CheckoutSummaryScreen
        onBack={() => {
          setCheckoutSummaryOpen(false);
          setShoppingModeOpen(true);
        }}
      />
    );
  }

  if (shoppingModeOpen) {
    return (
      <ShoppingModeScreen
        onBack={() => {
          setShoppingModeOpen(false);
          setShoppingCartOpen(true);
        }}
        onProceedToCheckout={() => {
          setShoppingModeOpen(false);
          setCheckoutSummaryOpen(true);
        }}
      />
    );
  }

  if (shoppingCartOpen) {
    return (
      <ShoppingCartScreen
        onBack={() => setShoppingCartOpen(false)}
        onStartShopping={() => {
          setShoppingCartOpen(false);
          setShoppingModeOpen(true);
        }}
      />
    );
  }

  return (
    <View style={styles.root}>
      <View style={[styles.stickyHeaderWrap, { width: screenW }]} pointerEvents="box-none">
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

              <Text
                style={[
                  styles.heroTitle,
                  {
                    marginTop: u(18, sx),
                    fontSize: u(24, sx),
                    lineHeight: u(33, sx),
                  },
                ]}
                {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
              >
                Self Cart
              </Text>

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
                6200 products
              </Text>

              <View style={{ marginTop: u(18, sx) }}>
                <View
                  style={[
                    styles.searchShell,
                    {
                      width: contentW,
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
            accessibilityLabel="History"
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
            accessibilityLabel="Grid view"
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
            {DEMO_CART.map((row, idx) => (
              <View
                key={row.id}
                style={[
                  styles.cartCard,
                  {
                    width: contentW,
                    minHeight: u(90, sx),
                    borderRadius: u(10, sx),
                    marginBottom: idx < DEMO_CART.length - 1 ? u(10, sx) : 0,
                    paddingVertical: u(14, sx),
                    paddingHorizontal: u(14, sx),
                    borderColor: row.highlight ? C.inStock : C.cardBorder,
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
                    <Image
                      source={ASSETS.productThumb}
                      style={{
                        width: u(46.685, sx),
                        height: u(46.685, sx),
                        borderRadius: u(6, sx),
                      }}
                      resizeMode="cover"
                    />
                  </View>
                  <View style={[styles.cardTextCol, { marginLeft: u(10, sx), marginRight: u(8, sx) }]}>
                    <Text
                      style={[
                        styles.productTitle,
                        { fontSize: u(14, sx), lineHeight: u(18, sx) },
                      ]}
                      numberOfLines={2}
                    >
                      {PRODUCT_TITLE}
                    </Text>
                    <View style={[styles.metaRow, { marginTop: u(6, sx) }]}>
                      {row.pack === '—' ? (
                        <>
                          <Text style={[styles.metaText, { fontSize: u(12, sx) }]}>Bakery</Text>
                          <Image
                            source={ASSETS.dotSep}
                            style={[styles.metaDot, { marginHorizontal: u(6, sx) }]}
                            resizeMode="contain"
                          />
                          <Text style={[styles.metaText, { fontSize: u(12, sx) }]}>{row.units}</Text>
                        </>
                      ) : (
                        <>
                          <Text style={[styles.metaText, { fontSize: u(12, sx) }]}>{row.pack}</Text>
                          <Image
                            source={ASSETS.dotSep}
                            style={[styles.metaDot, { marginHorizontal: u(6, sx) }]}
                            resizeMode="contain"
                          />
                          <Text style={[styles.metaText, { fontSize: u(12, sx) }]}>{row.units}</Text>
                          <Image
                            source={ASSETS.dotSep}
                            style={[styles.metaDot, { marginHorizontal: u(6, sx) }]}
                            resizeMode="contain"
                          />
                          <Text style={[styles.metaText, { fontSize: u(12, sx) }]}>
                            SKU: {row.sku}
                          </Text>
                        </>
                      )}
                    </View>
                  </View>
                  <View
                    style={[
                      styles.qtyShell,
                      {
                        width: u(90, sx),
                        height: u(35, sx),
                        borderRadius: u(6, sx),
                      },
                    ]}
                  >
                    <Pressable
                      style={[styles.qtySide, { minWidth: u(26, sx), height: u(35, sx) }]}
                      accessibilityLabel="Decrease quantity"
                    >
                      <Ionicons name="remove" size={Math.round(u(18, sx))} color="#d32f2f" />
                    </Pressable>
                    <Text style={[styles.qtyCenter, { fontSize: u(12, sx) }]}>{row.qty}</Text>
                    <Pressable
                      style={[styles.qtySide, { minWidth: u(26, sx), height: u(35, sx) }]}
                      accessibilityLabel="Increase quantity"
                    >
                      <Ionicons name="add" size={Math.round(u(18, sx))} color={C.inStock} />
                    </Pressable>
                  </View>
                </View>
              </View>
            ))}
          </View>
        ) : (
          <View style={{ paddingHorizontal: insetX, paddingTop: u(8, sx) }}>
            <Text
              style={{
                fontFamily: 'Parkinsans_400Regular',
                fontSize: u(14, sx),
                color: C.muted,
                textAlign: 'center',
              }}
            >
              Grid view uses the same products as list; switch to list for full layout.
            </Text>
          </View>
        )}
      </ScrollView>

      {/* FAB — Figma Self Cart 101:11456: #083B30→#FFC508 gradient, inner rim, white cart (not Inventory +). */}
      <View
        style={[styles.fabWrap, { bottom: u(8, sx) + navInset, right: u(35, sx) }]}
        pointerEvents="box-none"
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Shopping cart, 3 items"
          onPress={() => setShoppingCartOpen(true)}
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
                  colors={['#083b30', '#ffc508']}
                  locations={[0, 1]}
                  start={{ x: 0.5, y: 0 }}
                  end={{ x: 1, y: 1 }}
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
              <Text style={[styles.fabBadgeText, { fontSize: u(10, sx) }]}>3</Text>
            </View>
          </View>
        </Pressable>
      </View>

      <PendingReviewModal visible={pendingReviewOpen} onRequestClose={() => setPendingReviewOpen(false)} />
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
