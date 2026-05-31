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

import ProductFallbackIcon from '../../assets/images/inventory/product-fallback.svg';
import { FigmaPrimaryButtonFill } from '../../components/FigmaPrimaryButtonFill';
import { FigmaSelectedChipSurface } from '../../components/FigmaSelectedChipSurface';
import { AppScreenStatusBar } from '../components/AppScreenHeader';

import { bottomNavContentInset } from '../constants/bottomNav';
import {
  FigmaCartDeleteIcon,
  FigmaNotificationBellGraphic,
  FigmaStatProductsIcon,
  FigmaStatTotalItemsIcon,
} from './shopping-cart/FigmaShoppingCartAssets';
import {
  HEADER_BAND_SCALE,
  HEADER_BACK_MARGIN_LEFT_PT,
  FIGMA_CART_HEADER_BACK_TOP_FROM_BAND_PT,
  FIGMA_CART_HEADER_TITLE_AFTER_BACK_GAP_PT,
  FIGMA_CART_HEADER_SUBTITLE_AFTER_TITLE_GAP_PT,
  FIGMA_CART_HEADER_STATS_AFTER_TITLE_GAP_PT,
  FIGMA_SHOP_CART_HEADER_BAND_PT,
  FIGMA_SHOP_CART_HEADER_BOTTOM_GAP_PT,
} from '../constants/screenHeader';
import HeaderBottomAccentStrip from '../Inventory/HeaderBottomAccentStrip';
import { ShoppingCartEmptyState } from './ShoppingCartEmptyState';
import { formatSafeNumericValue, formatSafeCurrency, PRODUCT_CARD_TITLE_LINES } from '../../utils/productCardText';


/**
 * Figma: Shopping Cart 101:6127 — same chrome patterns as Self Cart / Inventory (428pt).
 */
const FIGMA_HEADER_H = FIGMA_SHOP_CART_HEADER_BAND_PT * HEADER_BAND_SCALE;
const FIGMA_W = 428;

/** Figma 101:6385 — cart line card bottom grid (385pt card) */
const FIGMA_CARD_COL_QTY_W_PT = 117;
const FIGMA_CARD_COL_PRICE_W_PT = 185;
const FIGMA_CARD_COL_DELETE_W_PT = 83;
const FIGMA_CARD_BOTTOM_H_PT = 63.69;

const C = {
  headerGreen: '#083b30',
  primaryText: '#070606',
  bodyText: '#2a2929',
  muted: '#9f9e9e',
  inStock: '#04c129',
  accentYellow: '#ffc508',
  chipBorder: '#e2e2e2',
  cardBorder: '#ebebeb',
  thumbBorder: '#f8f8f8',
  qtyBorder: '#e6e6e6',
  screenBg: '#ffffff',
};

/** Figma 101:6127 — stat card strokes & icon wells */
const STAT_CARD = {
  leftBorder: 'rgba(4,193,41,0.28)',
  rightBorder: 'rgba(255,197,8,0.35)',
  iconWellL: 'rgba(4,193,41,0.15)',
  iconWellR: '#ffc508',
  statText: '#1a2624',
} as const;

const ASSETS = {
  bodyGradientBg: require('../../assets/images/cart/body-gradient-bg.png'),
  headerBgShared: require('../../assets/images/cart/header-bg.png'),
  backChevron: require('../../assets/images/cart/back-chevron-figma.png'),
  productThumb: require('../../assets/images/inventory/product-thumb.png'),
  dotSep: require('../../assets/images/inventory/dot-in-stock.png'),
};

function u(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

/** Same list-card shadow as Inventory / Self Cart */
function cardShadow() {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.62,
    shadowRadius: 45,
    elevation: 6,
  };
}

/** Figma stat tiles: 0 12 21 10 / 0.01 */
function statCardShadow() {
  return {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.01,
    shadowRadius: 10,
    elevation: 2,
  };
}

type CartLineItem = {
  id: string;
  title: string;
  category: string;
  quantity: number;
  price?: number;
  imageUri?: string | null;
};

/** Same chip treatment as `FilterProductsModal` — gradient direction, border, typography */
function CartCategoryChip({
  label,
  selected,
  onPress,
  sx,
  minWPt,
  labelTransform,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  sx: number;
  minWPt: number;
  labelTransform: 'uppercase' | 'capitalize';
}) {
  const padH = u(16, sx);
  const padV = u(9, sx);
  const r = u(10, sx);
  const minH = u(40, sx);
  const minW = u(minWPt, sx);

  const text = (
    <Text
      style={[
        styles.chipLabel,
        {
          fontSize: u(15, sx),
          lineHeight: u(22, sx),
          color: selected ? '#ffffff' : '#000000',
          textTransform: labelTransform,
        },
      ]}
      numberOfLines={1}
      {...(Platform.OS === 'android' && selected ? { includeFontPadding: false } : {})}
    >
      {label}
    </Text>
  );

  const box = {
    borderRadius: r,
    paddingHorizontal: padH,
    paddingVertical: padV,
    minHeight: minH,
    minWidth: minW,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  };

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      style={({ pressed }) => [{ opacity: pressed ? 0.88 : 1 }]}
    >
      {selected ? (
        <FigmaSelectedChipSurface style={box}>{text}</FigmaSelectedChipSurface>
      ) : (
        <View
          style={{
            ...box,
            backgroundColor: '#ffffff',
            borderWidth: 1,
            borderColor: C.chipBorder,
          }}
        >
          {text}
        </View>
      )}
    </Pressable>
  );
}

type Props = {
  onBack: () => void;
  onStartShopping?: () => void;
  totalProducts: number;
  totalItems: number;
  totalAmount?: number;
  categories: string[];
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  items: CartLineItem[];
  onUpdateQuantity: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  refreshControl?: React.ReactElement<import('react-native').RefreshControlProps>;
  onPressNotifications?: () => void;
  notificationCount?: number;
  onBrowseCatalog?: () => void;
};

export default function ShoppingCartView({
  onBack,
  onStartShopping,
  totalProducts,
  totalItems,
  totalAmount,
  categories,
  selectedCategory,
  onSelectCategory,
  items,
  onUpdateQuantity,
  onRemoveItem,
  refreshControl,
  onPressNotifications,
  notificationCount = 0,
  onBrowseCatalog,
}: Props) {
  const { width: screenW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;

  const contentW = u(385, sx);
  const insetX = u(22.03, sx);
  const headerImgH = u(FIGMA_HEADER_H, sx);
  const headerBlockH = insets.top + headerImgH;
  const headerOverlayBottomPad = u(FIGMA_SHOP_CART_HEADER_BOTTOM_GAP_PT, sx);
  const backIconH = u(15, sx);
  const bodyGradH = screenW * (960 / 428);
  const navInset = bottomNavContentInset(sx, insets.bottom);
  /** Figma: cards 185×85, gap implied by 428−22×2−185×2 */
  const statCardW = u(185, sx);
  const statCardH = u(85, sx);
  const statCardPadX = u(14.82, sx);
  const cardInsetX = u(15.26, sx);
  const footerPadTop = u(14, sx);
  const footerTotalRowH = u(33, sx);
  const footerCtaGap = u(14, sx);
  const footerCtaH = u(55, sx);
  const footerHeight = footerPadTop + footerTotalRowH + footerCtaGap + footerCtaH + navInset;
  const cardBottomH = u(FIGMA_CARD_BOTTOM_H_PT, sx);
  const cardColQtyW = u(FIGMA_CARD_COL_QTY_W_PT, sx);
  const cardColPriceW = u(FIGMA_CARD_COL_PRICE_W_PT, sx);
  const cardColDeleteW = u(FIGMA_CARD_COL_DELETE_W_PT, sx);
  const cartDeleteIconSize = Math.round(u(22, sx));
  const isEmpty = items.length === 0;
  /** Figma notification SVG viewBox 52×51 — badge circle cx=43 cy=9 r=8 */

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [onBack]);

  return (
    <View style={styles.root}>
      <AppScreenStatusBar />
      <View style={[styles.stickyHeaderWrap, { width: screenW }]} pointerEvents="box-none">
        <View style={[styles.headerBlock, { height: headerBlockH }]}>
          <Image
            source={ASSETS.headerBgShared}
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
              <View style={[styles.headerTopRow, { marginTop: u(FIGMA_CART_HEADER_BACK_TOP_FROM_BAND_PT, sx) }]}>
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

              <View style={[styles.heroTitleRow, { marginTop: u(FIGMA_CART_HEADER_TITLE_AFTER_BACK_GAP_PT, sx) }]}>
                <View style={[styles.heroTextCol, { marginRight: u(12, sx) }]}>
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
                    Shopping Cart
                  </Text>
                  <View style={[styles.subtitleRow, { marginTop: u(FIGMA_CART_HEADER_SUBTITLE_AFTER_TITLE_GAP_PT, sx) }]}>
                    <Text style={[styles.subtitleText, { fontSize: u(14, sx), lineHeight: u(25, sx) }]}>
                      {totalProducts} product{totalProducts !== 1 ? 's' : ''}
                    </Text>
                    <Image
                      source={ASSETS.dotSep}
                      style={[styles.subtitleDot, { marginHorizontal: u(6, sx) }]}
                      resizeMode="contain"
                    />
                    <Text style={[styles.subtitleText, { fontSize: u(14, sx), lineHeight: u(25, sx) }]}>
                      {totalItems} item{totalItems !== 1 ? 's' : ''}
                    </Text>
                  </View>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    notificationCount > 0 ? 'Notifications, unread' : 'Notifications'
                  }
                  style={[styles.bellHit, { marginTop: u(4, sx) }]}
                  hitSlop={6}
                  onPress={onPressNotifications}
                >
                  <FigmaNotificationBellGraphic
                    width={u(52, sx)}
                    height={u(51, sx)}
                    showUnreadDot={notificationCount > 0}
                  />
                </Pressable>
              </View>

              <View style={[styles.statsRow, { marginTop: u(FIGMA_CART_HEADER_STATS_AFTER_TITLE_GAP_PT, sx), gap: u(10, sx) }]}>
                <View
                  style={[
                    styles.statCard,
                    {
                      width: statCardW,
                      minHeight: statCardH,
                      borderRadius: u(10, sx),
                      paddingHorizontal: statCardPadX,
                      paddingVertical: u(10, sx),
                      borderColor: STAT_CARD.leftBorder,
                      overflow: 'hidden',
                    },
                    statCardShadow(),
                  ]}
                >
                  <LinearGradient
                    colors={['#ffffff', '#e3f8e6']}
                    locations={[0, 1]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFillObject}
                  />
                  <View style={styles.statCardFg}>
                    <View style={styles.statCardInner}>
                      <View
                        style={[
                          styles.statIconTile,
                          {
                            width: u(40, sx),
                            height: u(40, sx),
                            borderRadius: u(10, sx),
                            marginRight: u(8, sx),
                            backgroundColor: 'rgba(255,255,255,0.9)',
                            borderColor: STAT_CARD.iconWellL,
                          },
                        ]}
                      >
                        <FigmaStatTotalItemsIcon size={Math.round(u(24, sx))} />
                      </View>
                      <View style={{ flex: 1, justifyContent: 'center' }}>
                        <Text
                          style={[
                            styles.statValue,
                            {
                              fontSize: u(20, sx),
                              lineHeight: u(26, sx),
                              marginBottom: u(2, sx),
                              color: STAT_CARD.statText,
                            },
                          ]}
                        >
                          {totalItems}
                        </Text>
                        <Text
                          style={[
                            styles.statLabel,
                            { fontSize: u(13, sx), lineHeight: u(18, sx), color: STAT_CARD.statText },
                          ]}
                        >
                          Total Items
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>
                <View
                  style={[
                    styles.statCard,
                    {
                      width: statCardW,
                      minHeight: statCardH,
                      borderRadius: u(10, sx),
                      paddingHorizontal: statCardPadX,
                      paddingVertical: u(10, sx),
                      borderColor: STAT_CARD.rightBorder,
                      overflow: 'hidden',
                    },
                    statCardShadow(),
                  ]}
                >
                  <LinearGradient
                    colors={['#ffffff', '#fff5cd']}
                    locations={[0, 1]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFillObject}
                  />
                  <View style={styles.statCardFg}>
                    <View style={styles.statCardInner}>
                      <View
                        style={[
                          styles.statIconTile,
                          {
                            width: u(40, sx),
                            height: u(40, sx),
                            borderRadius: u(10, sx),
                            marginRight: u(8, sx),
                            backgroundColor: 'rgba(255,255,255,0.9)',
                            borderColor: STAT_CARD.iconWellR,
                          },
                        ]}
                      >
                        <FigmaStatProductsIcon size={Math.round(u(24, sx))} />
                      </View>
                      <View style={{ flex: 1, justifyContent: 'center' }}>
                        <Text
                          style={[
                            styles.statValue,
                            {
                              fontSize: u(20, sx),
                              lineHeight: u(26, sx),
                              marginBottom: u(2, sx),
                              color: STAT_CARD.statText,
                            },
                          ]}
                        >
                          {totalProducts}
                        </Text>
                        <Text
                          style={[
                            styles.statLabel,
                            { fontSize: u(13, sx), lineHeight: u(18, sx), color: STAT_CARD.statText },
                          ]}
                        >
                          Products
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>
              </View>
            </View>
          </View>
        </View>
        <HeaderBottomAccentStrip width={screenW} sx={sx} />
      </View>

      {isEmpty ? (
        <View style={styles.emptyBody}>
          <Image
            source={ASSETS.bodyGradientBg}
            style={StyleSheet.absoluteFillObject}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
          <View
            style={[
              styles.emptyBodyCenter,
              { paddingBottom: navInset + u(16, sx), paddingHorizontal: insetX },
            ]}
          >
            <ShoppingCartEmptyState sx={sx} onBrowseCatalog={onBrowseCatalog ?? onBack} />
          </View>
        </View>
      ) : (
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{
          paddingBottom: footerHeight + u(8, sx),
          minHeight: bodyGradH,
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={refreshControl}
      >
        <View style={[styles.decorAnchor, { minHeight: bodyGradH }]} pointerEvents="none">
          <Image
            source={ASSETS.bodyGradientBg}
            style={{ width: screenW, minHeight: bodyGradH, height: bodyGradH }}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
        </View>

        <>
            <ScrollView
              horizontal
              nestedScrollEnabled
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              style={[styles.chipScroll, { marginTop: u(20.76, sx) }]}
              contentContainerStyle={[
                styles.chipScrollContent,
                { paddingHorizontal: insetX, gap: u(10, sx) },
              ]}
            >
              {categories.map((cat) => (
                <CartCategoryChip
                  key={cat}
                  label={cat === 'All' ? 'ALL' : cat.replace(/_/g, ' ')}
                  selected={selectedCategory === cat}
                  onPress={() => onSelectCategory(cat)}
                  sx={sx}
                  minWPt={cat === 'All' ? 62 : 100}
                  labelTransform={cat === 'All' ? 'uppercase' : 'capitalize'}
                />
              ))}
            </ScrollView>

            <View style={{ paddingHorizontal: insetX, marginTop: u(20.27, sx) }}>
              {items.map((line, idx) => (
            <View
              key={line.id}
              style={[
                styles.productCard,
                {
                  width: contentW,
                  minHeight: u(152.205, sx),
                  borderRadius: u(10, sx),
                  marginBottom: idx < items.length - 1 ? u(10.86, sx) : 0,
                  borderColor: C.cardBorder,
                },
                cardShadow(),
              ]}
            >
              <View
                style={{
                  paddingTop: u(15, sx),
                  paddingHorizontal: cardInsetX,
                  paddingBottom: u(14, sx),
                }}
              >
                <View style={styles.cardTop}>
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
                    {line.imageUri ? (
                      <Image
                        source={{ uri: line.imageUri }}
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
                  <View style={[styles.cardTextCol, { marginLeft: u(10, sx) }]}>
                    <Text
                      style={[styles.cardTitle, { fontSize: u(14, sx), lineHeight: u(18, sx) }]}
                      numberOfLines={PRODUCT_CARD_TITLE_LINES}
                      ellipsizeMode="tail"
                    >
                      {line.title}
                    </Text>
                    <Text style={[styles.cardSublabel, { fontSize: u(12, sx), marginTop: u(6, sx) }]}>
                      {line.category}
                    </Text>
                  </View>
                </View>
              </View>
              <View style={styles.hRule} />
              <View style={[styles.cardBottomRow, { height: cardBottomH }]}>
                <View
                  style={[
                    styles.cardBottomCol,
                    {
                      width: cardColQtyW,
                      borderRightWidth: 1,
                      borderRightColor: C.qtyBorder,
                    },
                  ]}
                >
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
                      hitSlop={6}
                      onPress={() => onUpdateQuantity(line.id, -1)}
                    >
                      <Ionicons name="remove" size={Math.round(u(18, sx))} color="#d32f2f" />
                    </Pressable>
                    <Text style={[styles.qtyCenter, { fontSize: u(12, sx) }]}>{line.quantity}</Text>
                    <Pressable
                      style={[styles.qtySide, { minWidth: u(26, sx), height: u(35, sx) }]}
                      accessibilityLabel="Increase quantity"
                      hitSlop={6}
                      onPress={() => onUpdateQuantity(line.id, 1)}
                    >
                      <Ionicons name="add" size={Math.round(u(18, sx))} color={C.inStock} />
                    </Pressable>
                  </View>
                </View>
                <View
                  style={[
                    styles.cardBottomCol,
                    {
                      width: cardColPriceW,
                      borderRightWidth: 1,
                      borderRightColor: C.qtyBorder,
                    },
                  ]}
                >
                  <Text style={[styles.priceText, { fontSize: u(18, sx), lineHeight: u(33, sx) }]} numberOfLines={1} ellipsizeMode="tail">
                    <Text style={styles.priceDollar}>$</Text>
                    {formatSafeNumericValue((line.price ?? 0) * line.quantity)}
                  </Text>
                </View>
                <View style={[styles.cardBottomCol, { width: cardColDeleteW }]}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Remove item"
                    hitSlop={10}
                    onPress={() => onRemoveItem(line.id)}
                  >
                    <FigmaCartDeleteIcon size={cartDeleteIconSize} />
                  </Pressable>
                </View>
              </View>
            </View>
              ))}
            </View>
        </>
      </ScrollView>
      )}

      {!isEmpty ? (
      <View
        style={[
          styles.footer,
          {
            paddingBottom: navInset,
            paddingHorizontal: insetX,
            paddingTop: footerPadTop,
          },
        ]}
        pointerEvents="box-none"
      >
        <View style={styles.totalRow}>
          <Text style={[styles.totalLabel, { fontSize: u(16, sx), letterSpacing: 1 }]}>TOTAL</Text>
          <Text style={[styles.totalAmount, { fontSize: u(18, sx) }]} numberOfLines={1} ellipsizeMode="tail">
            {formatSafeCurrency(totalAmount)}
          </Text>
        </View>
        <View style={{ width: contentW, height: footerCtaH, marginTop: footerCtaGap }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Start shopping"
            onPress={() => onStartShopping?.()}
            style={({ pressed }) => [
              styles.ctaGradient,
              {
                width: '100%',
                height: '100%',
                borderRadius: u(10, sx),
                overflow: 'hidden',
                opacity: pressed ? 0.88 : 1,
              },
            ]}
          >
            <FigmaPrimaryButtonFill style={StyleSheet.absoluteFillObject} />
            <Text
              style={[
                styles.ctaLabel,
                {
                  letterSpacing: u(1, sx),
                  fontSize: u(16, sx),
                  lineHeight: u(23, sx),
                  color: '#ffffff',
                  zIndex: 1,
                },
              ]}
            >
              START SHOPPING
            </Text>
          </Pressable>
        </View>
      </View>
      ) : null}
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
  scroll: { flex: 1, backgroundColor: 'transparent' },
  emptyBody: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: C.screenBg,
  },
  emptyBodyCenter: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  decorAnchor: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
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
  },
  headerInner: {
    width: '100%',
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  backHit: {
    paddingVertical: 4,
    paddingRight: 12,
  },
  bellHit: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  heroTitle: {
    fontFamily: 'Parkinsans_700Bold',
    color: '#ffffff',
  },
  heroTitleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    width: '100%',
  },
  heroTextCol: {
    flex: 1,
    minWidth: 0,
  },
  subtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  subtitleText: {
    fontFamily: 'Inter_400Regular',
    color: '#ffffff',
  },
  subtitleDot: {
    width: 4,
    height: 4,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    justifyContent: 'space-between',
  },
  statCard: {
    borderWidth: 1,
  },
  statCardFg: {
    flex: 1,
  },
  statCardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  statIconTile: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontFamily: 'Parkinsans_600SemiBold',
  },
  statLabel: {
    fontFamily: 'Parkinsans_400Regular',
    textTransform: 'capitalize',
  },
  chipScroll: {
    flexGrow: 0,
  },
  chipScrollContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chipLabel: {
    fontFamily: 'Parkinsans_400Regular',
  },
  productCard: {
    backgroundColor: C.screenBg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  thumbWrap: {
    borderWidth: 1,
    borderColor: C.thumbBorder,
    backgroundColor: C.screenBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTextCol: {
    flex: 1,
  },
  cardTitle: {
    fontFamily: 'Parkinsans_500Medium',
    color: C.primaryText,
    textTransform: 'capitalize',
  },
  cardSublabel: {
    fontFamily: 'Parkinsans_400Regular',
    color: C.bodyText,
    textTransform: 'capitalize',
  },
  hRule: {
    height: 1,
    backgroundColor: C.cardBorder,
  },
  cardBottomRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    width: '100%',
  },
  cardBottomCol: {
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'stretch',
  },
  qtyShell: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: C.screenBg,
    borderWidth: 1,
    borderColor: C.qtyBorder,
    paddingHorizontal: 4,
  },
  qtySide: {
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 28,
    minHeight: 32,
  },
  qtyCenter: {
    fontFamily: 'Parkinsans_400Regular',
    color: C.primaryText,
    textAlign: 'center',
  },
  priceText: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: C.primaryText,
    textTransform: 'capitalize',
    textAlign: 'center',
  },
  priceDollar: {
    fontFamily: 'Parkinsans_600SemiBold',
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: C.screenBg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(0,0,0,0.06)',
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  totalLabel: {
    fontFamily: 'Parkinsans_500Medium',
    color: C.primaryText,
    textTransform: 'uppercase',
  },
  totalAmount: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: C.primaryText,
    textTransform: 'capitalize',
  },
  ctaGradient: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaLabel: {
    fontFamily: 'Parkinsans_500Medium',
    color: '#ffffff',
    textTransform: 'uppercase',
  },
});
