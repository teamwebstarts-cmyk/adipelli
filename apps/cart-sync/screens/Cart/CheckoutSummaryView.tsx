import React, { useEffect, useMemo, useState } from 'react';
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
  FIGMA_CART_HEADER_STATS_AFTER_TITLE_GAP_PT,
  FIGMA_CART_HEADER_TITLE_AFTER_BACK_GAP_PT,
  FIGMA_CHECKOUT_SUMMARY_HEADER_BAND_PT,
  FIGMA_CHECKOUT_SUMMARY_HEADER_BOTTOM_GAP_PT,
  FIGMA_SHOP_CART_STAT_CARD_H_PT,
} from '../constants/screenHeader';
import HeaderBottomAccentStrip from '../Inventory/HeaderBottomAccentStrip';
import ReorderConfirmModal from './ReorderConfirmModal';
import { FigmaNotificationBellGraphic } from './shopping-cart/FigmaShoppingCartAssets';

import AvailableStatIcon from '../../assets/images/shoppin mode/availabe icons.svg';
import NotAvailableStatIcon from '../../assets/images/shoppin mode/not avaliable.svg';
import ForgottenStatIcon from '../../assets/images/shoppin mode/forgetten icons.svg';
import SaveHistoryIcon from '../../assets/images/shoppin mode/save history.svg';
import ReorderIcon from '../../assets/images/shoppin mode/recorder icosn.svg';

/** Figma 101:6850 — Checkout Summary; 310pt band + 113.164pt mini stat cards */
const FIGMA_HEADER_H = FIGMA_CHECKOUT_SUMMARY_HEADER_BAND_PT * HEADER_BAND_SCALE;
const FIGMA_W = 428;

const C = {
  headerGreen: '#083b30',
  primaryText: '#070606',
  bodyText: '#2a2929',
  muted: '#7d7b7b',
  inStock: '#04c129',
  chipBorder: '#e2e2e2',
  cardBorder: '#f3f3f3',
  thumbBorder: '#f8f8f8',
  screenBg: '#ffffff',
  notAvailRed: '#f51414',
  forgottenAccent: '#ffc508',
  notCollected: '#ff8811',
};

const MINI_STAT = {
  availBorder: 'rgba(4,193,41,0.28)',
  notAvailBorder: 'rgba(251,198,170,0.35)',
  forgottenBorder: 'rgba(255,197,8,0.35)',
} as const;

const ASSETS = {
  bodyGradientBg: require('../../assets/images/cart/body-gradient-bg.png'),
  headerBgShared: require('../../assets/images/cart/header-bg.png'),
  backChevron: require('../../assets/images/cart/back-chevron-figma.png'),
  ctaBg: require('../../assets/images/cart/cta-bg.png'),
  productThumb: require('../../assets/images/inventory/product-thumb.png'),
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

function statMiniShadow() {
  return {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.01,
    shadowRadius: 10,
    elevation: 2,
  };
}

export type CheckoutSummaryLine = {
  id: string;
  title: string;
  category: string;
  unitsLabel?: string;
  imageUri?: string | null;
};

export type CheckoutSummaryListFilter = 'available' | 'not_available' | 'forgotten';

type Props = {
  onBack: () => void;
  availableCount: number;
  notAvailableCount: number;
  forgottenCount: number;
  availableItems: CheckoutSummaryLine[];
  notAvailableItems: CheckoutSummaryLine[];
  forgottenItems: CheckoutSummaryLine[];
  onReorder: () => void;
  onSaveHistory: () => void;
  isSaving?: boolean;
  onPressNotifications?: () => void;
  notificationCount?: number;
};

type MiniStatKind = 'available' | 'not_available' | 'forgotten';

function MiniStatCardIcon({ kind, sx }: { kind: MiniStatKind; sx: number }) {
  const iconWell = u(35.697, sx);
  if (kind === 'forgotten') {
    return <ForgottenStatIcon width={iconWell} height={iconWell} />;
  }
  const glyph = u(18, sx);
  if (kind === 'available') {
    return <AvailableStatIcon width={glyph} height={glyph * (9 / 12)} />;
  }
  return <NotAvailableStatIcon width={glyph} height={glyph} />;
}

function MiniStatCard({
  kind,
  value,
  label,
  sx,
  minHeight,
}: {
  kind: MiniStatKind;
  value: string;
  label: string;
  sx: number;
  minHeight: number;
}) {
  const border =
    kind === 'available'
      ? MINI_STAT.availBorder
      : kind === 'not_available'
        ? MINI_STAT.notAvailBorder
        : MINI_STAT.forgottenBorder;
  const grad =
    kind === 'available'
      ? (['#ffffff', '#e3f8e6'] as const)
      : kind === 'not_available'
        ? (['#ffffff', '#ffdecd'] as const)
        : (['#ffffff', '#fff5cd'] as const);
  const iconBorder = kind === 'available' ? C.inStock : kind === 'not_available' ? C.notAvailRed : C.forgottenAccent;
  const iconBg = 'rgba(255,255,255,0.9)';
  const iconWell = u(32, sx);
  const usesFullArtboard = kind === 'forgotten';

  return (
    <View
      style={[
        styles.miniStatCard,
        {
          flex: 1,
          minWidth: 0,
          minHeight,
          borderRadius: u(10, sx),
          borderColor: border,
          paddingHorizontal: u(10, sx),
          paddingTop: u(10, sx),
          paddingBottom: u(8, sx),
          overflow: 'hidden',
        },
        statMiniShadow(),
      ]}
    >
      <LinearGradient colors={[...grad]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFillObject} />
      <View style={styles.miniStatIconRow}>
        <View
          style={[
            styles.miniStatIconWell,
            {
              width: iconWell,
              height: iconWell,
              borderRadius: u(10, sx),
              borderColor: iconBorder,
              backgroundColor: iconBg,
            },
            usesFullArtboard && styles.miniStatIconWellArtboard,
          ]}
        >
          <MiniStatCardIcon kind={kind} sx={sx} />
        </View>
      </View>
      <Text
        style={[
          styles.miniStatValue,
          {
            fontSize: u(18, sx),
            lineHeight: u(22, sx),
            marginTop: u(8, sx),
          },
        ]}
      >
        {value}
      </Text>
      <Text
        style={[
          styles.miniStatLabel,
          {
            fontSize: u(12, sx),
            lineHeight: u(15, sx),
            marginTop: u(2, sx),
          },
        ]}
        numberOfLines={2}
      >
        {label}
      </Text>
    </View>
  );
}

const FILTER_LABEL: Record<CheckoutSummaryListFilter, string> = {
  available: 'Available',
  not_available: 'Not Available',
  forgotten: 'Forgotten',
};

export default function CheckoutSummaryView({
  onBack,
  availableCount,
  notAvailableCount,
  forgottenCount,
  availableItems,
  notAvailableItems,
  forgottenItems,
  onReorder,
  onSaveHistory,
  isSaving,
  onPressNotifications,
  notificationCount = 0,
}: Props) {
  const { width: screenW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;
  const [reorderModalOpen, setReorderModalOpen] = useState(false);

  useEffect(() => {
    if (!reorderModalOpen) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setReorderModalOpen(false);
      return true;
    });
    return () => sub.remove();
  }, [reorderModalOpen]);
  const [listDropdownOpen, setListDropdownOpen] = useState(false);

  const defaultListFilter = useMemo((): CheckoutSummaryListFilter => {
    if (availableCount > 0) return 'available';
    if (notAvailableCount > 0) return 'not_available';
    return 'forgotten';
  }, [availableCount, notAvailableCount, forgottenCount]);

  const [listFilter, setListFilter] = useState<CheckoutSummaryListFilter>(defaultListFilter);

  useEffect(() => {
    setListFilter(defaultListFilter);
  }, [defaultListFilter]);

  const visibleLines = useMemo(() => {
    if (listFilter === 'available') return availableItems;
    if (listFilter === 'not_available') return notAvailableItems;
    return forgottenItems;
  }, [listFilter, availableItems, notAvailableItems, forgottenItems]);

  const filterOptions = useMemo(
    () =>
      [
        { key: 'available' as const, label: FILTER_LABEL.available, count: availableCount },
        { key: 'not_available' as const, label: FILTER_LABEL.not_available, count: notAvailableCount },
        { key: 'forgotten' as const, label: FILTER_LABEL.forgotten, count: forgottenCount },
      ] as const,
    [availableCount, notAvailableCount, forgottenCount],
  );

  const contentW = u(385, sx);
  const insetX = u(22.03, sx);
  const headerImgH = u(FIGMA_HEADER_H, sx);
  const headerBlockH = insets.top + headerImgH;
  const headerOverlayBottomPad = u(FIGMA_CHECKOUT_SUMMARY_HEADER_BOTTOM_GAP_PT, sx);
  const miniStatCardMinH = u(FIGMA_SHOP_CART_STAT_CARD_H_PT, sx);
  const backIconH = u(15, sx);
  const bodyGradH = screenW * (960 / 428);
  const navInset = bottomNavContentInset(sx, insets.bottom);
  const cardThumbSize = u(46.685, sx);
  const footerReserve = u(120, sx);
  const dualBtnH = u(55, sx);
  const dualBtnGap = u(10, sx);

  const notificationBadgeSize = u(16, sx);
  const notificationBadgeLeft = u(43, sx) - notificationBadgeSize / 2;
  const notificationBadgeTop = u(9, sx) - notificationBadgeSize / 2;
  const notificationBadgeFont = u(8, sx);

  const btnIconSize = u(20, sx);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <View style={[styles.stickyHeaderWrap, { width: screenW }]} pointerEvents="box-none">
        <View style={[styles.headerBlock, { height: headerBlockH, width: screenW }]}>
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
              <View style={styles.headerChromeTop}>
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
                      Checkout Summary
                    </Text>
                    <Text style={[styles.subtitleSingle, { fontSize: u(14, sx), lineHeight: u(25, sx), marginTop: u(4, sx) }]}>
                      Check all your products
                    </Text>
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
              </View>

              <View
                style={[
                  styles.miniStatsRow,
                  { marginTop: u(FIGMA_CART_HEADER_STATS_AFTER_TITLE_GAP_PT, sx), gap: u(8, sx) },
                ]}
              >
                <MiniStatCard kind="available" value={String(availableCount)} label="Available" sx={sx} minHeight={miniStatCardMinH} />
                <MiniStatCard
                  kind="not_available"
                  value={String(notAvailableCount)}
                  label="Not Available"
                  sx={sx}
                  minHeight={miniStatCardMinH}
                />
                <MiniStatCard kind="forgotten" value={String(forgottenCount)} label="Forgotten" sx={sx} minHeight={miniStatCardMinH} />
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
        onScrollBeginDrag={() => setListDropdownOpen(false)}
      >
        <View style={[styles.decorAnchor, { height: bodyGradH }]} pointerEvents="none">
          <Image
            source={ASSETS.bodyGradientBg}
            style={{ width: screenW, height: bodyGradH }}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
        </View>

        <View style={{ paddingHorizontal: insetX, marginTop: u(20, sx) }}>
          <Text style={[styles.sectionTitle, { fontSize: u(20, sx), lineHeight: u(33, sx), marginBottom: u(10, sx) }]}>
            Items
          </Text>

          <View style={{ marginBottom: u(14, sx), zIndex: 20, elevation: 20 }}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: listDropdownOpen }}
              accessibilityLabel={`Filter items, ${FILTER_LABEL[listFilter]}`}
              onPress={() => setListDropdownOpen((o) => !o)}
              style={[
                styles.dropdownTrigger,
                {
                  width: contentW,
                  minHeight: u(48, sx),
                  borderRadius: u(10, sx),
                  paddingVertical: u(12, sx),
                  paddingHorizontal: u(14, sx),
                  borderColor: C.cardBorder,
                },
                cardShadow(),
              ]}
            >
              <Text
                style={[styles.dropdownTriggerLabel, { fontSize: u(14, sx), lineHeight: u(20, sx) }]}
                numberOfLines={1}
              >
                {FILTER_LABEL[listFilter]}
              </Text>
              <Ionicons
                name={listDropdownOpen ? 'chevron-up' : 'chevron-down'}
                size={Math.round(u(22, sx))}
                color={C.bodyText}
              />
            </Pressable>

            {listDropdownOpen ? (
              <View
                style={[
                  styles.dropdownPanel,
                  {
                    width: contentW,
                    marginTop: u(8, sx),
                    borderRadius: u(10, sx),
                    borderColor: C.cardBorder,
                    paddingVertical: u(4, sx),
                  },
                  cardShadow(),
                ]}
              >
                {filterOptions.map((opt, i) => {
                  const selected = listFilter === opt.key;
                  return (
                    <Pressable
                      key={opt.key}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => {
                        setListFilter(opt.key);
                        setListDropdownOpen(false);
                      }}
                      style={[
                        styles.dropdownOption,
                        {
                          paddingVertical: u(12, sx),
                          paddingHorizontal: u(14, sx),
                          backgroundColor: selected ? 'rgba(8,59,48,0.06)' : 'transparent',
                          borderBottomWidth: i < filterOptions.length - 1 ? StyleSheet.hairlineWidth : 0,
                          borderBottomColor: 'rgba(0,0,0,0.06)',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.dropdownOptionLabel,
                          { fontSize: u(14, sx), lineHeight: u(20, sx) },
                          selected && styles.dropdownOptionLabelSelected,
                        ]}
                        numberOfLines={1}
                      >
                        {opt.label}
                      </Text>
                      <Text style={[styles.dropdownOptionCount, { fontSize: u(12, sx), lineHeight: u(18, sx) }]}>
                        {opt.count}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
          </View>

          {visibleLines.length === 0 ? (
            <Text style={[styles.emptyListHint, { fontSize: u(14, sx), lineHeight: u(22, sx), marginBottom: u(12, sx) }]}>
              No items in this category.
            </Text>
          ) : null}

          {visibleLines.map((line, idx) => {
            const pill =
              listFilter === 'available' ? (
                <View style={styles.statusPillAvailable}>
                  <View style={[styles.statusDotAvailable, { width: u(7, sx), height: u(7, sx), borderRadius: u(4, sx) }]} />
                  <Text style={[styles.statusTextAvailable, { fontSize: u(12, sx), lineHeight: u(20, sx), marginLeft: u(8, sx) }]}>
                    Collected
                  </Text>
                </View>
              ) : listFilter === 'not_available' ? (
                <View style={styles.statusPillNotAvail}>
                  <View style={[styles.statusDotNotAvail, { width: u(7, sx), height: u(7, sx), borderRadius: u(4, sx) }]} />
                  <Text style={[styles.statusTextNotAvail, { fontSize: u(12, sx), lineHeight: u(20, sx), marginLeft: u(8, sx) }]}>
                    Not Available
                  </Text>
                </View>
              ) : (
                <View style={styles.statusPill}>
                  <View style={[styles.statusDot, { width: u(7, sx), height: u(7, sx), borderRadius: u(4, sx) }]} />
                  <Text style={[styles.statusText, { fontSize: u(12, sx), lineHeight: u(20, sx), marginLeft: u(8, sx) }]}>
                    Not Collected
                  </Text>
                </View>
              );

            return (
              <View
                key={line.id}
                style={[
                  styles.lineCard,
                  {
                    width: contentW,
                    minHeight: u(81, sx),
                    borderRadius: u(10, sx),
                    marginBottom: idx < visibleLines.length - 1 ? u(10, sx) : 0,
                    borderColor: C.cardBorder,
                    paddingVertical: u(12, sx),
                    paddingHorizontal: u(12, sx),
                  },
                  cardShadow(),
                ]}
              >
                <View style={styles.lineRow}>
                  <View
                    style={[
                      styles.thumbWell,
                      {
                        width: u(60, sx),
                        height: u(60, sx),
                        borderRadius: u(10, sx),
                      },
                    ]}
                  >
                    <Image
                      source={line.imageUri ? { uri: line.imageUri } : ASSETS.productThumb}
                      style={{ width: cardThumbSize, height: cardThumbSize, borderRadius: u(6, sx) }}
                      resizeMode="cover"
                    />
                  </View>
                  <View style={[styles.lineTextCol, { marginLeft: u(12, sx) }]}>
                    <Text
                      style={[styles.lineTitle, { fontSize: u(14, sx), lineHeight: u(20, sx) }]}
                      numberOfLines={2}
                    >
                      {line.title}
                    </Text>
                    <View style={[styles.metaRow, { marginTop: u(8, sx), columnGap: u(12, sx) }]}>
                      <Text style={[styles.lineCategory, { fontSize: u(12, sx), lineHeight: u(20, sx) }]}>
                        {line.category}
                      </Text>
                      {line.unitsLabel ? (
                        <Text style={[styles.lineUnits, { fontSize: u(12, sx), lineHeight: u(20, sx) }]}>
                          {line.unitsLabel}
                        </Text>
                      ) : null}
                      {pill}
                    </View>
                  </View>
                </View>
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
        <View style={[styles.dualRow, { width: contentW, gap: dualBtnGap }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Reorder"
            onPress={() => setReorderModalOpen(true)}
            style={({ pressed }) => [
              styles.reorderBtn,
              {
                flex: 1,
                height: dualBtnH,
                borderRadius: u(10, sx),
                opacity: pressed ? 0.9 : 1,
              },
            ]}
          >
            <ReorderIcon width={btnIconSize} height={btnIconSize} style={{ marginRight: u(8, sx) }} />
            <Text
              style={[
                styles.reorderLabel,
                {
                  letterSpacing: u(1, sx),
                  fontSize: u(16, sx),
                  lineHeight: u(23, sx),
                  color: C.headerGreen,
                },
              ]}
            >
              REORDER
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Save history"
            onPress={onSaveHistory}
            disabled={isSaving}
            style={({ pressed }) => [
              styles.saveHistoryBtn,
              {
                flex: 1,
                minWidth: 0,
                height: dualBtnH,
                borderRadius: u(10, sx),
                overflow: 'hidden',
                opacity: pressed ? 0.92 : 1,
              },
            ]}
          >
            <Image
              source={ASSETS.ctaBg}
              style={StyleSheet.absoluteFillObject}
              resizeMode="stretch"
              accessibilityIgnoresInvertColors
            />
            <SaveHistoryIcon
              width={btnIconSize}
              height={btnIconSize}
              style={{ marginRight: u(8, sx), zIndex: 1 }}
            />
            <Text
              style={[
                styles.saveHistoryLabel,
                {
                  letterSpacing: u(0.5, sx),
                  fontSize: u(14, sx),
                  lineHeight: u(20, sx),
                  color: '#ffffff',
                  zIndex: 1,
                },
              ]}
              numberOfLines={1}
            >
              SAVE HISTORY{isSaving ? '…' : ''}
            </Text>
          </Pressable>
        </View>
      </View>

      <ReorderConfirmModal
        visible={reorderModalOpen}
        onRequestClose={() => setReorderModalOpen(false)}
        onConfirm={onReorder}
      />
    </View>
  );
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
    justifyContent: 'flex-start',
  },
  headerInner: { width: '100%', flex: 1, justifyContent: 'space-between' },
  headerChromeTop: { width: '100%' },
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
  subtitleSingle: { fontFamily: 'Inter_400Regular', color: '#ffffff' },
  miniStatsRow: { flexDirection: 'row', alignItems: 'stretch', width: '100%' },
  miniStatCard: { borderWidth: 1 },
  miniStatIconRow: { width: '100%', flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center' },
  miniStatValue: { fontFamily: 'Parkinsans_600SemiBold', color: C.primaryText },
  miniStatLabel: { fontFamily: 'Parkinsans_400Regular', color: C.muted },
  miniStatIconWell: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  miniStatIconWellArtboard: {
    borderWidth: 0,
    backgroundColor: 'transparent',
  },
  sectionTitle: { fontFamily: 'Parkinsans_600SemiBold', color: C.primaryText },
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: C.screenBg,
    borderWidth: 1,
  },
  dropdownTriggerLabel: { fontFamily: 'Parkinsans_500Medium', color: C.primaryText, flex: 1, marginRight: 8 },
  dropdownPanel: { backgroundColor: C.screenBg, borderWidth: 1, overflow: 'hidden' },
  dropdownOption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dropdownOptionLabel: { fontFamily: 'Parkinsans_400Regular', color: C.bodyText, flex: 1, marginRight: 8 },
  dropdownOptionLabelSelected: { fontFamily: 'Parkinsans_500Medium', color: C.primaryText },
  dropdownOptionCount: { fontFamily: 'Parkinsans_500Medium', color: C.muted, fontVariant: ['tabular-nums'] },
  emptyListHint: { fontFamily: 'Parkinsans_400Regular', color: C.muted },
  lineCard: { backgroundColor: C.screenBg, borderWidth: 1 },
  lineRow: { flexDirection: 'row', alignItems: 'center' },
  thumbWell: {
    borderWidth: 1,
    borderColor: C.thumbBorder,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.screenBg,
  },
  lineTextCol: { flex: 1, minWidth: 0 },
  lineTitle: { fontFamily: 'Parkinsans_500Medium', color: C.primaryText, textTransform: 'capitalize' },
  metaRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  lineCategory: { fontFamily: 'Parkinsans_400Regular', color: C.bodyText, textTransform: 'capitalize' },
  lineUnits: { fontFamily: 'Parkinsans_400Regular', color: C.bodyText, textTransform: 'uppercase' },
  statusPill: { flexDirection: 'row', alignItems: 'center', flexShrink: 0 },
  statusDot: { backgroundColor: C.notCollected },
  statusText: { fontFamily: 'Parkinsans_500Medium', color: C.notCollected },
  statusPillAvailable: { flexDirection: 'row', alignItems: 'center', flexShrink: 0 },
  statusDotAvailable: { backgroundColor: C.inStock },
  statusTextAvailable: { fontFamily: 'Parkinsans_500Medium', color: C.inStock },
  statusPillNotAvail: { flexDirection: 'row', alignItems: 'center', flexShrink: 0 },
  statusDotNotAvail: { backgroundColor: C.notAvailRed },
  statusTextNotAvail: { fontFamily: 'Parkinsans_500Medium', color: C.notAvailRed },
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
  dualRow: { flexDirection: 'row', alignItems: 'center' },
  reorderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(8,59,48,0.17)',
  },
  reorderLabel: { fontFamily: 'Parkinsans_500Medium', textTransform: 'uppercase' },
  saveHistoryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  saveHistoryLabel: { fontFamily: 'Parkinsans_500Medium', textTransform: 'uppercase' },
});
