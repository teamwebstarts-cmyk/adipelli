import React, { useEffect, useState } from 'react';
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
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import ProductFallbackIcon from '../../assets/images/inventory/product-fallback.svg';
import { AppScreenStatusBar } from '../components/AppScreenHeader';
import { bottomNavContentInset } from '../constants/bottomNav';
import {
  HEADER_BACK_MARGIN_LEFT_PT,
  HEADER_BAND_SCALE,
  FIGMA_CART_HEADER_BACK_TOP_FROM_BAND_PT,
  FIGMA_CART_HEADER_TITLE_AFTER_BACK_GAP_PT,
  FIGMA_CART_HEADER_SUBTITLE_AFTER_TITLE_GAP_PT,
  FIGMA_CART_HEADER_STATS_AFTER_TITLE_GAP_PT,
  FIGMA_SHOP_CART_HEADER_BAND_PT,
  FIGMA_SHOP_CART_HEADER_BOTTOM_GAP_PT,
} from '../constants/screenHeader';
import { FigmaPrimaryButtonFill } from '../../components/FigmaPrimaryButtonFill';
import HeaderBottomAccentStrip from '../Inventory/HeaderBottomAccentStrip';
import { FigmaNotificationBellGraphic } from './shopping-cart/FigmaShoppingCartAssets';
import ShoppingModeCollectedIcon from '../../assets/images/shoppin mode/collected icons.svg';
import ShoppingModeProgressIcon from '../../assets/images/shoppin mode/progress.svg';
import { formatSafeNumericValue, PRODUCT_CARD_TITLE_LINES } from '../../utils/productCardText';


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

type ShoppingModeStatus = 'available' | 'notAvailable' | 'unset';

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
  onUpdateTakenQuantity: (id: string, delta: number, isAbsolute?: boolean) => void;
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
  const footerPadTop = u(14, sx);
  const footerCtaH = u(55, sx);
  const footerHeight = footerPadTop + footerCtaH + navInset;
  const btnRowGap = u(10, sx);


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
      <Image
        source={ASSETS.bodyGradientBg}
        style={StyleSheet.absoluteFillObject}
        resizeMode="cover"
        accessibilityIgnoresInvertColors
      />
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
                  style={({ pressed }) => [
                    styles.backHit,
                    { marginLeft: u(HEADER_BACK_MARGIN_LEFT_PT, sx), opacity: pressed ? 0.7 : 1 },
                  ]}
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
                  <View style={[styles.subtitleRow, { marginTop: u(FIGMA_CART_HEADER_SUBTITLE_AFTER_TITLE_GAP_PT, sx) }]}>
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
                    notificationCount > 0 ? 'Notifications, unread' : 'Notifications'
                  }
                  style={({ pressed }) => [
                    styles.bellHit,
                    { marginTop: u(4, sx), opacity: pressed ? 0.7 : 1 },
                  ]}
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
        contentContainerStyle={{
          paddingBottom: footerHeight + u(8, sx),
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >

        <View style={{ paddingHorizontal: insetX, marginTop: u(20.76, sx) }}>
          {items.map((line, idx) => {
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
                    <Text style={[styles.cardTitle, { fontSize: u(14, sx), lineHeight: u(20, sx) }]} numberOfLines={PRODUCT_CARD_TITLE_LINES} ellipsizeMode="tail">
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
                      availStyleDims(line.status, sx, pressed),
                    ]}
                  >
                    <Ionicons
                      name="checkmark"
                      size={Math.round(u(16, sx))}
                      color={line.status === 'available' ? '#0b671d' : '#9f9e9e'}
                    />
                    <Text
                      style={[
                        styles.availLabel,
                        {
                          fontSize: u(12, sx),
                          marginLeft: u(6, sx),
                          color: line.status === 'available' ? '#0b671d' : '#9f9e9e',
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
                      notAvailStyleDims(line.status, sx, pressed),
                    ]}
                  >
                    <Ionicons
                      name="close"
                      size={Math.round(u(16, sx))}
                      color={line.status === 'notAvailable' ? '#f51414' : '#9f9e9e'}
                    />
                    <Text
                      style={[
                        styles.availLabel,
                        {
                          fontSize: u(12, sx),
                          marginLeft: u(6, sx),
                          color: line.status === 'notAvailable' ? '#f51414' : '#9f9e9e',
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
                        <QuantityStepper
                          sx={sx}
                          itemId={line.id}
                          takenQuantity={line.takenQuantity}
                          onUpdateTakenQuantity={onUpdateTakenQuantity}
                        />
                      </View>
                      <View style={styles.modeBottomVsep} />
                      <View style={styles.modeBottomHalf}>
                        <Text style={[styles.modePrice, { fontSize: u(18, sx) }]} numberOfLines={1} ellipsizeMode="tail">
                          <Text style={styles.modePriceDollar}>$</Text>
                          {formatSafeNumericValue((line.price ?? 0) * line.takenQuantity)}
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
            paddingBottom: navInset,
            paddingHorizontal: insetX,
            paddingTop: footerPadTop,
          },
        ]}
        pointerEvents="box-none"
      >
        <View style={{ width: contentW, height: footerCtaH }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Proceed to checkout"
            onPress={() => onProceedToCheckout?.()}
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
              PROCEED TO CHECKOUT
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

type QuantityStepperProps = {
  sx: number;
  itemId: string;
  takenQuantity: number;
  onUpdateTakenQuantity: (id: string, val: number, isAbsolute?: boolean) => void;
};

function QuantityStepper({ sx, itemId, takenQuantity, onUpdateTakenQuantity }: QuantityStepperProps) {
  const [localVal, setLocalVal] = useState<string>(String(takenQuantity));

  useEffect(() => {
    setLocalVal(String(takenQuantity));
  }, [takenQuantity]);

  const handleChangeText = (text: string) => {
    const cleaned = text.replace(/[^0-9]/g, '');
    setLocalVal(cleaned);
  };

  const handleBlur = () => {
    const val = parseInt(localVal, 10);
    if (isNaN(val) || val < 0) {
      setLocalVal(String(takenQuantity));
    } else {
      onUpdateTakenQuantity(itemId, val, true);
    }
  };

  const shellW = u(90, sx);
  const shellH = u(35, sx);
  const sideW = u(28, sx);
  const shellPadH = u(2, sx);
  const iconSize = Math.min(Math.round(u(18, sx)), 20);

  return (
    <View
      style={[
        styles.qtyShell,
        {
          width: shellW,
          maxWidth: '100%',
          height: shellH,
          borderRadius: u(6, sx),
          paddingHorizontal: shellPadH,
        },
      ]}
    >
      <Pressable
        style={({ pressed }) => [
          styles.qtySide,
          { width: sideW, height: shellH, opacity: pressed ? 0.5 : 1 },
        ]}
        accessibilityLabel="Decrease quantity"
        hitSlop={6}
        onPress={() => onUpdateTakenQuantity(itemId, -1)}
      >
        <Ionicons name="remove" size={iconSize} color="#d32f2f" />
      </Pressable>
      <TextInput
        style={[
          styles.qtyCenterInput,
          {
            fontSize: u(12, sx),
            lineHeight: u(16, sx),
            height: shellH,
          },
        ]}
        value={localVal}
        onChangeText={handleChangeText}
        onBlur={handleBlur}
        onSubmitEditing={handleBlur}
        keyboardType="numeric"
        returnKeyType="done"
        selectTextOnFocus
      />
      <Pressable
        style={({ pressed }) => [
          styles.qtySide,
          { width: sideW, height: shellH, opacity: pressed ? 0.5 : 1 },
        ]}
        accessibilityLabel="Increase quantity"
        hitSlop={6}
        onPress={() => onUpdateTakenQuantity(itemId, 1)}
      >
        <Ionicons name="add" size={iconSize} color={C.inStock} />
      </Pressable>
    </View>
  );
}

function availStyleDims(status: 'available' | 'notAvailable' | 'unset', sx: number, pressed: boolean) {
  const base = { height: u(40, sx), borderRadius: u(10, sx), opacity: pressed ? 0.7 : 1 };
  if (status === 'available') {
    return {
      ...base,
      backgroundColor: 'rgba(4, 193, 41, 0.08)',
      borderWidth: 1,
      borderColor: '#04c129',
    };
  }
  return {
    ...base,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e2e2',
  };
}

function notAvailStyleDims(status: 'available' | 'notAvailable' | 'unset', sx: number, pressed: boolean) {
  const base = { height: u(40, sx), borderRadius: u(10, sx), opacity: pressed ? 0.7 : 1 };
  if (status === 'notAvailable') {
    return {
      ...base,
      backgroundColor: 'rgba(245, 20, 20, 0.08)',
      borderWidth: 1,
      borderColor: '#f51414',
    };
  }
  return {
    ...base,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e2e2',
  };
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.screenBg },
  stickyHeaderWrap: { zIndex: 10, elevation: 10, backgroundColor: 'transparent' },
  scroll: { flex: 1, backgroundColor: 'transparent' },
  decorAnchor: { position: 'absolute', left: 0, right: 0, top: 0, zIndex: -1 },
  headerBlock: { width: '100%', zIndex: 1, overflow: 'hidden', backgroundColor: C.headerGreen },
  headerOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 2,
    flexDirection: 'column',
  },
  headerInner: { width: '100%' },
  headerTopRow: { flexDirection: 'row', alignItems: 'center', width: '100%' },
  backHit: { paddingVertical: 4, paddingRight: 12 },
  bellHit: { position: 'relative', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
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
    backgroundColor: C.screenBg,
    borderWidth: 1,
    borderColor: C.qtyBorder,
    overflow: 'hidden',
  },
  qtySide: {
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  qtyCenter: {
    fontFamily: 'Parkinsans_400Regular',
    color: C.primaryText,
    textAlign: 'center',
  },
  qtyCenterInput: {
    fontFamily: 'Parkinsans_400Regular',
    color: C.primaryText,
    textAlign: 'center',
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 0,
    paddingVertical: 0,
    ...(Platform.OS === 'android' ? { includeFontPadding: false, textAlignVertical: 'center' as const } : {}),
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
