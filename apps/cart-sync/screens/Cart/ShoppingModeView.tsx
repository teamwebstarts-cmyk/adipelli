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
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { bottomNavContentInset } from '../constants/bottomNav';
import {
  HEADER_BACK_MARGIN_LEFT_PT,
  HEADER_BAND_SCALE,
  FIGMA_CART_HEADER_BACK_TOP_GAP_PT,
  FIGMA_CART_HEADER_TITLE_AFTER_BACK_GAP_PT,
  FIGMA_SHOP_CART_HEADER_BAND_PT,
  FIGMA_SHOP_CART_HEADER_BOTTOM_GAP_PT,
} from '../constants/screenHeader';
import HeaderBottomAccentStrip from '../Inventory/HeaderBottomAccentStrip';
import { FigmaNotificationBellGraphic } from './shopping-cart/FigmaShoppingCartAssets';
import ShoppingModeCollectedIcon from '../../assets/images/shoppin mode/collected icons.svg';
import ShoppingModeProgressIcon from '../../assets/images/shoppin mode/progress.svg';

/** Figma 101:6493 — Shopping Mode (428pt); header band matches Shopping Cart 285pt */
const FIGMA_HEADER_H = FIGMA_SHOP_CART_HEADER_BAND_PT * HEADER_BAND_SCALE;
const FIGMA_W = 428;

const C = {
  headerGreen: '#083b30',
  primaryText: '#070606',
  bodyText: '#2a2929',
  muted: '#9f9e9e',
  inStock: '#04c129',
  needGreen: '#104b3e',
  chipBorder: '#e2e2e2',
  cardBorder: '#ebebeb',
  thumbBorder: '#f8f8f8',
  qtyBorder: '#e6e6e6',
  screenBg: '#ffffff',
  notAvailRed: '#f51414',
};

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
  ctaBg: require('../../assets/images/cart/cta-bg.png'),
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

function statCardShadow() {
  return {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.01,
    shadowRadius: 10,
    elevation: 2,
  };
}

type AvailBtnStyle = 'outline' | 'filled';
type NotAvailBtnStyle = 'solidRed' | 'outlineMuted';

export type ShoppingModeItem = {
  id: string;
  title: string;
  category: string;
  needUnits: number;
  status: 'available' | 'notAvailable' | 'unset';
  takenQuantity: number;
  price?: number;
  imageUri?: string | null;
};

type Props = {
  onBack: () => void;
  onProceedToCheckout?: () => void;
  checkedItems: number;
  totalLineItems: number;
  collectedItems: number;
  progressPercent: number;
  items: ShoppingModeItem[];
  onSetAvailable: (id: string) => void;
  onSetNotAvailable: (id: string) => void;
  onUpdateTakenQuantity: (id: string, delta: number) => void;
  onPressNotifications?: () => void;
  notificationCount?: number;
};

export default function ShoppingModeView({
  onBack,
  onProceedToCheckout,
  checkedItems,
  totalLineItems,
  collectedItems,
  progressPercent,
  items,
  onSetAvailable,
  onSetNotAvailable,
  onUpdateTakenQuantity,
  onPressNotifications,
  notificationCount = 0,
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
  const statCardW = u(185, sx);
  const statCardH = u(85, sx);
  const statCardPadX = u(14.82, sx);
  const cardInsetX = u(15.26, sx);
  const footerReserve = u(100, sx);
  const btnRowGap = u(10, sx);

  const notificationBadgeSize = u(16, sx);
  const notificationBadgeLeft = u(43, sx) - notificationBadgeSize / 2;
  const notificationBadgeTop = u(9, sx) - notificationBadgeSize / 2;
  const notificationBadgeFont = u(8, sx);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [onBack]);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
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
              <View style={[styles.headerTopRow, { marginTop: u(FIGMA_CART_HEADER_BACK_TOP_GAP_PT, sx) }]}>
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
                    style={[styles.heroTitle, { fontSize: u(24, sx), lineHeight: u(33, sx) }]}
                    {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                  >
                    Shopping Mode
                  </Text>
                  <View style={[styles.subtitleRow, { marginTop: u(4, sx) }]}>
                    <Text style={[styles.subtitleText, { fontSize: u(14, sx), lineHeight: u(25, sx) }]}>
                      {checkedItems}/{totalLineItems} checked
                    </Text>
                    <Image
                      source={ASSETS.dotSep}
                      style={[styles.subtitleDot, { marginHorizontal: u(6, sx) }]}
                      resizeMode="contain"
                    />
                    <Text style={[styles.subtitleText, { fontSize: u(14, sx), lineHeight: u(25, sx) }]}>
                      {collectedItems} collected
                    </Text>
                  </View>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    notificationCount > 0
                      ? `Notifications, ${notificationCount} new`
                      : 'Notifications'
                  }
                  style={[styles.bellHit, { marginTop: u(4, sx) }]}
                  hitSlop={6}
                  onPress={onPressNotifications}
                >
                  <View style={{ width: u(52, sx), height: u(51, sx), position: 'relative' }}>
                    <FigmaNotificationBellGraphic width={u(52, sx)} height={u(51, sx)} />
                    {notificationCount > 0 ? (
                      <View
                        style={[
                          styles.bellBadgeOverlay,
                          {
                            left: notificationBadgeLeft,
                            top: notificationBadgeTop,
                            width: notificationBadgeSize,
                            height: notificationBadgeSize,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.bellBadgeText,
                            {
                              fontSize: notificationBadgeFont,
                              lineHeight: notificationBadgeFont,
                              width: '100%',
                              ...(Platform.OS === 'android' ? { includeFontPadding: false } : {}),
                            },
                          ]}
                        >
                          {notificationCount > 99 ? '99+' : String(notificationCount)}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                </Pressable>
              </View>

              <View style={[styles.statsRow, { marginTop: u(18, sx), gap: u(10, sx) }]}>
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
                        <ShoppingModeCollectedIcon width={u(24, sx)} height={u(24, sx)} />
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
                          {collectedItems}
                        </Text>
                        <Text
                          style={[
                            styles.statLabel,
                            { fontSize: u(13, sx), lineHeight: u(18, sx), color: STAT_CARD.statText },
                          ]}
                        >
                          Collected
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
                        <ShoppingModeProgressIcon width={u(22, sx)} height={u(22, sx)} />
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
                          {Math.round(progressPercent)}%
                        </Text>
                        <Text
                          style={[
                            styles.statLabel,
                            { fontSize: u(13, sx), lineHeight: u(18, sx), color: STAT_CARD.statText },
                          ]}
                        >
                          Progress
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

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: footerReserve + navInset },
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

        <View style={{ paddingHorizontal: insetX, marginTop: u(20.76, sx) }}>
          {items.map((line, idx) => {
            const availBtn: AvailBtnStyle = line.status === 'available' ? 'filled' : 'outline';
            const notAvailBtn: NotAvailBtnStyle = line.status === 'notAvailable' ? 'solidRed' : 'outlineMuted';
            const showQtyRow = line.status === 'available';
            return (
              <View
                key={line.id}
                style={[
                  styles.productCard,
                  {
                    width: contentW,
                    minHeight: showQtyRow ? u(196.1, sx) : u(137.974, sx),
                    borderRadius: u(10, sx),
                    marginBottom: idx < items.length - 1 ? u(10.86, sx) : 0,
                    borderColor: C.cardBorder,
                    paddingTop: u(15, sx),
                    paddingHorizontal: cardInsetX,
                    paddingBottom: u(12, sx),
                  },
                  cardShadow(),
                ]}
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
                    <Image
                      source={line.imageUri ? { uri: line.imageUri } : ASSETS.productThumb}
                      style={{
                        width: u(46.685, sx),
                        height: u(46.685, sx),
                        borderRadius: u(6, sx),
                      }}
                      resizeMode="cover"
                    />
                  </View>
                  <View style={[styles.cardTextCol, { marginLeft: u(10, sx) }]}>
                    <Text style={[styles.cardTitle, { fontSize: u(14, sx), lineHeight: u(20, sx) }]} numberOfLines={2}>
                      {line.title}
                    </Text>
                    <View style={[styles.categoryUnitsRow, { marginTop: u(6, sx), columnGap: u(12, sx) }]}>
                      <Text
                        style={[styles.cardSublabel, { fontSize: u(12, sx), lineHeight: u(20, sx) }]}
                        numberOfLines={1}
                      >
                        {line.category}
                      </Text>
                      <Text style={[styles.needLine, { fontSize: u(12, sx), lineHeight: u(20, sx) }]}>
                        <Text style={styles.needRegular}>Need: </Text>
                        <Text style={styles.needBold}>{line.needUnits} units</Text>
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={[styles.availRow, { marginTop: u(12, sx), gap: btnRowGap }]}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Mark available"
                    onPress={() => onSetAvailable(line.id)}
                    style={({ pressed }) => [
                      styles.availHalf,
                      availStyleDims(availBtn, sx, pressed),
                    ]}
                  >
                    <Ionicons
                      name="checkmark"
                      size={Math.round(u(16, sx))}
                      color={availBtn === 'filled' ? '#ffffff' : C.inStock}
                    />
                    <Text
                      style={[
                        styles.availLabel,
                        {
                          fontSize: u(12, sx),
                          marginLeft: u(6, sx),
                          color: availBtn === 'filled' ? '#ffffff' : C.primaryText,
                        },
                      ]}
                    >
                      Available
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Mark not available"
                    onPress={() => onSetNotAvailable(line.id)}
                    style={({ pressed }) => [
                      styles.availHalf,
                      notAvailStyleDims(notAvailBtn, sx, pressed),
                    ]}
                  >
                    <Ionicons
                      name="close"
                      size={Math.round(u(16, sx))}
                      color={notAvailBtn === 'solidRed' ? '#ffffff' : C.muted}
                    />
                    <Text
                      style={[
                        styles.availLabel,
                        {
                          fontSize: u(12, sx),
                          marginLeft: u(6, sx),
                          color: notAvailBtn === 'solidRed' ? '#ffffff' : C.muted,
                        },
                      ]}
                    >
                      Not Available
                    </Text>
                  </Pressable>
                </View>

                {showQtyRow && (
                  <>
                    <View
                      style={[
                        styles.hRule,
                        {
                          marginTop: u(14, sx),
                          width: contentW,
                          marginLeft: -cardInsetX,
                          alignSelf: 'flex-start',
                        },
                      ]}
                    />
                    <View style={[styles.modeBottomRow, { marginTop: u(12, sx), minHeight: u(36, sx) }]}>
                      <View style={styles.modeBottomHalf}>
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
                            onPress={() => onUpdateTakenQuantity(line.id, -1)}
                          >
                            <Ionicons name="remove" size={Math.round(u(18, sx))} color="#d32f2f" />
                          </Pressable>
                          <Text style={[styles.qtyCenter, { fontSize: u(12, sx) }]}>{line.takenQuantity}</Text>
                          <Pressable
                            style={[styles.qtySide, { minWidth: u(26, sx), height: u(35, sx) }]}
                            accessibilityLabel="Increase quantity"
                            hitSlop={6}
                            onPress={() => onUpdateTakenQuantity(line.id, 1)}
                          >
                            <Ionicons name="add" size={Math.round(u(18, sx))} color={C.inStock} />
                          </Pressable>
                        </View>
                      </View>
                      <View style={styles.modeBottomVsep} />
                      <View style={styles.modeBottomHalf}>
                        <Text style={[styles.modePrice, { fontSize: u(18, sx) }]}>
                          <Text style={styles.modePriceDollar}>$</Text>
                          {((line.price ?? 0) * line.takenQuantity).toFixed(2)}
                        </Text>
                      </View>
                    </View>
                  </>
                )}
              </View>
            );
          })}
        </View>
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            paddingBottom: Math.max(insets.bottom, u(12, sx)) + navInset,
            paddingHorizontal: insetX,
            paddingTop: u(14, sx),
          },
        ]}
        pointerEvents="box-none"
      >
        <View style={{ width: contentW, height: u(55, sx) }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Proceed to checkout"
            onPress={() => onProceedToCheckout?.()}
            style={[
              styles.ctaGradient,
              {
                width: '100%',
                height: '100%',
                borderRadius: u(10, sx),
                overflow: 'hidden',
              },
            ]}
          >
            <Image
              source={ASSETS.ctaBg}
              style={StyleSheet.absoluteFillObject}
              resizeMode="stretch"
              accessibilityIgnoresInvertColors
            />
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
              PROCEED TO CHECKOUT
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function availStyleDims(style: AvailBtnStyle, sx: number, pressed: boolean) {
  const base = { height: u(40, sx), borderRadius: u(10, sx), opacity: pressed ? 0.88 : 1 };
  if (style === 'filled') {
    return {
      ...base,
      backgroundColor: C.inStock,
      borderWidth: 1,
      borderColor: C.inStock,
    };
  }
  return {
    ...base,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: C.inStock,
  };
}

function notAvailStyleDims(style: NotAvailBtnStyle, sx: number, pressed: boolean) {
  const base = { height: u(40, sx), borderRadius: u(10, sx), opacity: pressed ? 0.88 : 1 };
  if (style === 'solidRed') {
    return { ...base, backgroundColor: C.notAvailRed, borderWidth: 0 };
  }
  return {
    ...base,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: C.chipBorder,
  };
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.screenBg },
  stickyHeaderWrap: { zIndex: 10, elevation: 10, backgroundColor: 'transparent' },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  decorAnchor: { position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: -1 },
  headerBlock: { width: '100%', zIndex: 1, overflow: 'hidden', backgroundColor: C.headerGreen },
  headerOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 2,
    flexDirection: 'column',
    justifyContent: 'flex-end',
  },
  headerInner: { width: '100%' },
  headerTopRow: { flexDirection: 'row', alignItems: 'center', width: '100%' },
  backHit: { paddingVertical: 4, paddingRight: 12 },
  bellHit: { position: 'relative', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  bellBadgeOverlay: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    pointerEvents: 'none',
  },
  bellBadgeText: {
    fontFamily: 'Parkinsans_500Medium',
    color: C.primaryText,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  heroTitle: { fontFamily: 'Parkinsans_700Bold', color: '#ffffff' },
  heroTitleRow: { flexDirection: 'row', alignItems: 'flex-start', width: '100%' },
  heroTextCol: { flex: 1, minWidth: 0 },
  subtitleRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  subtitleText: { fontFamily: 'Inter_400Regular', color: '#ffffff' },
  subtitleDot: { width: 4, height: 4 },
  statsRow: { flexDirection: 'row', alignItems: 'stretch', justifyContent: 'space-between' },
  statCard: { borderWidth: 1 },
  statCardFg: { flex: 1 },
  statCardInner: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  statIconTile: { borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  statValue: { fontFamily: 'Parkinsans_600SemiBold' },
  statLabel: { fontFamily: 'Parkinsans_400Regular', textTransform: 'capitalize' },
  productCard: { backgroundColor: C.screenBg, borderWidth: 1 },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start' },
  thumbWrap: {
    borderWidth: 1,
    borderColor: C.thumbBorder,
    backgroundColor: C.screenBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTextCol: { flex: 1 },
  cardTitle: { fontFamily: 'Parkinsans_500Medium', color: C.primaryText, textTransform: 'capitalize' },
  cardSublabel: { fontFamily: 'Parkinsans_400Regular', color: C.bodyText, textTransform: 'capitalize' },
  categoryUnitsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  needLine: { fontFamily: 'Parkinsans_400Regular', color: C.needGreen },
  needRegular: { fontFamily: 'Parkinsans_400Regular', color: C.needGreen },
  needBold: { fontFamily: 'Parkinsans_600SemiBold', color: C.needGreen },
  availRow: { flexDirection: 'row', alignItems: 'center', width: '100%' },
  availHalf: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 0,
  },
  availLabel: { fontFamily: 'Parkinsans_400Regular', textTransform: 'capitalize' },
  hRule: {
    height: StyleSheet.hairlineWidth * 2,
    backgroundColor: C.qtyBorder,
  },
  modeBottomRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    width: '100%',
  },
  modeBottomHalf: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 0,
  },
  modeBottomVsep: {
    width: 1,
    flexShrink: 0,
    alignSelf: 'stretch',
    backgroundColor: C.qtyBorder,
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
  },
  qtyCenter: {
    fontFamily: 'Parkinsans_400Regular',
    color: C.primaryText,
    textAlign: 'center',
  },
  modePrice: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: C.primaryText,
    textAlign: 'center',
    textTransform: 'capitalize',
  },
  modePriceDollar: { fontFamily: 'Parkinsans_600SemiBold' },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: C.screenBg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(0,0,0,0.06)',
    alignItems: 'center',
  },
  ctaGradient: { alignItems: 'center', justifyContent: 'center' },
  ctaLabel: {
    fontFamily: 'Parkinsans_500Medium',
    color: '#ffffff',
    textTransform: 'uppercase',
  },
});
