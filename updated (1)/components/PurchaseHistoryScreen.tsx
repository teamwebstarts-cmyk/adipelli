import React, { useEffect, useState } from 'react';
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

import { bottomNavContentInset } from '../constants/bottomNav';
import {
  HEADER_BACK_MARGIN_LEFT_PT,
  HEADER_BAND_SCALE,
  FIGMA_CHECKOUT_SUMMARY_HEADER_BAND_PT,
  FIGMA_CHECKOUT_SUMMARY_HEADER_BOTTOM_GAP_PT,
  FIGMA_CHECKOUT_SUMMARY_STAT_CARD_H_PT,
} from '../constants/screenHeader';
import HeaderBottomAccentStrip from './HeaderBottomAccentStrip';
import PurchaseHistoryActivityModal from './PurchaseHistoryActivityModal';
import ReceiptScanScreen from './ReceiptScanScreen';

/** Figma 101:11464 — Purchase History; header matches Checkout Summary 310pt band + mini stats */
const FIGMA_HEADER_H = FIGMA_CHECKOUT_SUMMARY_HEADER_BAND_PT * HEADER_BAND_SCALE;
const FIGMA_W = 428;

const C = {
  headerGreen: '#083b30',
  primaryText: '#070606',
  bodyText: '#2a2929',
  muted: '#7d7b7b',
  muted2: '#9f9e9e',
  inStock: '#04c129',
  cardBorder: '#ebebeb',
  inputBorder: '#dddddd',
  screenBg: '#ffffff',
  forgottenAccent: '#ffc508',
  redWell: '#ffeded',
  redWellBorder: '#ff6c6c',
};

/** Figma 101:11464 — assets from MCP SVG → PNG (see npm run rasterize-purchase-history) */
const ASSETS = {
  bodyGradientBg: require('../assets/images/body-gradient-bg.png'),
  headerBgShared: require('../assets/images/header-bg.png'),
  backChevron: require('../assets/images/back-chevron-figma.png'),
  headerBarcodeScanner: require('../assets/images/purchase-history/header-barcode-scanner.png'),
  headerTrend: require('../assets/images/purchase-history/header-trend-white.png'),
  statTotalPurchase: require('../assets/images/purchase-history/stat-total-purchase.png'),
  statThisMonth: require('../assets/images/purchase-history/stat-this-month.png'),
  statPending: require('../assets/images/purchase-history/stat-pending.png'),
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

function statMiniShadow() {
  return {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.01,
    shadowRadius: 10,
    elevation: 2,
  };
}

type MiniKind = 'total' | 'month' | 'pending';

function PurchaseMiniStat({
  kind,
  value,
  label,
  sx,
  minHeight,
}: {
  kind: MiniKind;
  value: string;
  label: string;
  sx: number;
  minHeight: number;
}) {
  const border =
    kind === 'pending' ? 'rgba(255,197,8,0.35)' : 'rgba(4,193,41,0.28)';
  const grad =
    kind === 'pending'
      ? (['#ffffff', '#fff5cd'] as const)
      : (['#ffffff', '#e3f8e6'] as const);
  const iconBorder = kind === 'pending' ? C.forgottenAccent : C.inStock;
  const iconWell = u(35.697, sx);
  const iconSize = Math.round(u(19, sx));
  const iconInner = (() => {
    switch (kind) {
      case 'total':
        return (
          <Image
            source={ASSETS.statTotalPurchase}
            style={{ width: iconSize, height: iconSize }}
            resizeMode="contain"
            accessibilityIgnoresInvertColors
          />
        );
      case 'month':
        return (
          <Image
            source={ASSETS.statThisMonth}
            style={{ width: iconSize, height: iconSize * (11.2649 / 19.3182) }}
            resizeMode="contain"
            accessibilityIgnoresInvertColors
          />
        );
      default:
        return (
          <Image
            source={ASSETS.statPending}
            style={{ width: iconSize, height: iconSize }}
            resizeMode="contain"
            accessibilityIgnoresInvertColors
          />
        );
    }
  })();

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
          paddingTop: u(13, sx),
          paddingBottom: u(12, sx),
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
              backgroundColor: 'rgba(255,255,255,0.9)',
            },
          ]}
        >
          {iconInner}
        </View>
      </View>
      <Text style={[styles.miniStatValue, { fontSize: u(18, sx), lineHeight: u(23, sx), marginTop: u(12, sx) }]}>{value}</Text>
      <Text style={[styles.miniStatLabel, { fontSize: u(12, sx), lineHeight: u(16, sx), marginTop: u(4, sx) }]} numberOfLines={2}>
        {label}
      </Text>
    </View>
  );
}

const DEMO_TXNS: { id: string; title: string; date: string; time: string; items: string; total: string }[] = [
  { id: '1', title: 'Hello World', date: '05 May 2026', time: '5:58 pm', items: '2 Items', total: '$200.00' },
  { id: '2', title: 'Hello World', date: '05 May 2026', time: '5:58 pm', items: '2 Items', total: '$200.00' },
];

type Props = {
  onBack: () => void;
};

export default function PurchaseHistoryScreen({ onBack }: Props) {
  const { width: screenW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;

  const contentW = u(385, sx);
  const insetX = u(22.03, sx);
  const headerImgH = u(FIGMA_HEADER_H, sx);
  const headerBlockH = insets.top + headerImgH;
  const headerOverlayBottomPad = u(FIGMA_CHECKOUT_SUMMARY_HEADER_BOTTOM_GAP_PT, sx);
  const miniStatCardMinH = u(FIGMA_CHECKOUT_SUMMARY_STAT_CARD_H_PT, sx);
  const backIconH = u(15, sx);
  const bodyGradH = screenW * (960 / 428);
  const navInset = bottomNavContentInset(sx, insets.bottom);
  const exportCardPad = u(14, sx);
  const exportIconSize = u(24, sx);
  const [receiptScanOpen, setReceiptScanOpen] = useState(false);
  const [activityModalOpen, setActivityModalOpen] = useState(false);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [onBack]);

  if (receiptScanOpen) {
    return <ReceiptScanScreen onBack={() => setReceiptScanOpen(false)} />;
  }

  return (
    <>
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
              <View style={[styles.headerTopRow, { marginTop: u(8, sx), marginBottom: u(6, sx) }]}>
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

              <View style={[styles.heroTitleRow, { marginTop: u(6, sx) }]}>
                <View style={[styles.heroTextCol, { marginRight: u(12, sx) }]}>
                  <Text
                    style={[styles.heroTitle, { fontSize: u(24, sx), lineHeight: u(33, sx) }]}
                    {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                  >
                    Purchase History
                  </Text>
                  <Text
                    style={[styles.subtitleSingle, { fontSize: u(14, sx), lineHeight: u(25, sx), marginTop: u(4, sx) }]}
                  >
                    Track all your orders
                  </Text>
                </View>
                <View style={[styles.purchaseHeroIconRow, { marginTop: u(4, sx) }]}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Scan receipt"
                    hitSlop={8}
                    style={styles.purchaseHeroIconHit}
                    onPress={() => setReceiptScanOpen(true)}
                  >
                    <Image
                      source={ASSETS.headerBarcodeScanner}
                      style={{ width: u(28, sx), height: u(28, sx) }}
                      resizeMode="contain"
                    />
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Purchase analytics"
                    hitSlop={8}
                    style={[styles.purchaseHeroIconHit, { marginLeft: u(10, sx) }]}
                    onPress={() => setActivityModalOpen(true)}
                  >
                    <Image
                      source={ASSETS.headerTrend}
                      style={{
                        width: u(30, sx),
                        height: u(30 * (11.2649 / 19.3182), sx),
                      }}
                      resizeMode="contain"
                    />
                  </Pressable>
                </View>
              </View>

              <View style={[styles.miniStatsRow, { marginTop: u(16, sx), gap: u(8, sx) }]}>
                <PurchaseMiniStat kind="total" value="200" label="Total Purchase" sx={sx} minHeight={miniStatCardMinH} />
                <PurchaseMiniStat kind="month" value="25" label="This Month" sx={sx} minHeight={miniStatCardMinH} />
                <PurchaseMiniStat kind="pending" value="0" label="Pending" sx={sx} minHeight={miniStatCardMinH} />
              </View>
            </View>
          </View>
        </View>
        <HeaderBottomAccentStrip width={screenW} sx={sx} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: navInset + u(16, sx) }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.decorAnchor, { height: bodyGradH }]} pointerEvents="none">
          <Image
            source={ASSETS.bodyGradientBg}
            style={{ width: screenW, height: bodyGradH }}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
        </View>

        <View style={{ paddingHorizontal: insetX, marginTop: u(18, sx) }}>
          <View
            style={[
              styles.exportCard,
              {
                width: contentW,
                borderRadius: u(10, sx),
                padding: exportCardPad,
                borderColor: C.cardBorder,
              },
              cardShadow(),
            ]}
          >
            <View style={styles.exportTopRow}>
              <View style={[styles.exportIconWell, { width: u(45, sx), height: u(45, sx), borderRadius: u(10, sx) }]}>
                <Ionicons name="clipboard-outline" size={Math.round(exportIconSize)} color={C.inStock} />
              </View>
              <View style={[styles.exportTextCol, { marginLeft: u(12, sx) }]}>
                <Text style={[styles.exportTitle, { fontSize: u(14, sx), lineHeight: u(18, sx) }]}>Export Reports</Text>
                <Text style={[styles.exportSub, { fontSize: u(12, sx), lineHeight: u(20, sx), marginTop: u(4, sx) }]}>
                  Download purchase as PDF
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Download export"
                style={[styles.downloadWell, { width: u(35, sx), height: u(35, sx), borderRadius: u(8, sx) }]}
              >
                <Ionicons name="download-outline" size={Math.round(u(18, sx))} color={C.inStock} />
              </Pressable>
            </View>
            <View
              style={[
                styles.dateRow,
                { marginTop: u(14, sx), gap: u(10, sx), paddingHorizontal: 0, alignSelf: 'stretch' },
              ]}
            >
              <View
                style={[
                  styles.dateField,
                  {
                    flex: 1,
                    minWidth: 0,
                    height: u(55, sx),
                    borderRadius: u(10, sx),
                    borderColor: C.inputBorder,
                  },
                ]}
              >
                <Text style={[styles.dateLabel, { fontSize: u(12, sx) }]}>FROM</Text>
                <View style={styles.dateValueRow}>
                  <Text style={[styles.dateValue, { fontSize: u(12, sx) }]}>05 May 2026</Text>
                  <Ionicons name="calendar-outline" size={Math.round(u(16, sx))} color={C.bodyText} />
                </View>
              </View>
              <View
                style={[
                  styles.dateField,
                  {
                    flex: 1,
                    minWidth: 0,
                    height: u(55, sx),
                    borderRadius: u(10, sx),
                    borderColor: C.inputBorder,
                  },
                ]}
              >
                <Text style={[styles.dateLabel, { fontSize: u(12, sx) }]}>TO</Text>
                <View style={styles.dateValueRow}>
                  <Text style={[styles.dateValue, { fontSize: u(12, sx) }]}>10 May 2026</Text>
                  <Ionicons name="calendar-outline" size={Math.round(u(16, sx))} color={C.bodyText} />
                </View>
              </View>
            </View>
          </View>

          <View style={[styles.sectionHeader, { marginTop: u(22, sx) }]}>
            <Text style={[styles.sectionTitle, { fontSize: u(20, sx), lineHeight: u(33, sx) }]}>Recent Transaction</Text>
            <Text style={[styles.sectionCount, { fontSize: u(14, sx), lineHeight: u(33, sx) }]}>4 purchase</Text>
          </View>

          {DEMO_TXNS.map((txn, idx) => (
            <View
              key={txn.id + idx}
              style={[
                styles.txnCard,
                {
                  width: contentW,
                  marginTop: idx === 0 ? u(12, sx) : u(10, sx),
                  borderRadius: u(10, sx),
                  borderColor: C.cardBorder,
                  paddingHorizontal: u(12, sx),
                  paddingTop: u(12, sx),
                  paddingBottom: u(10, sx),
                },
                cardShadow(),
              ]}
            >
              <View style={styles.txnTopRow}>
                <View style={[styles.txnIconWell, { width: u(45, sx), height: u(45, sx), borderRadius: u(10, sx) }]}>
                  <Ionicons name="clipboard-outline" size={Math.round(u(22, sx))} color={C.inStock} />
                </View>
                <View style={[styles.txnMid, { marginLeft: u(10, sx) }]}>
                  <Text style={[styles.txnTitle, { fontSize: u(14, sx), lineHeight: u(18, sx) }]}>{txn.title}</Text>
                  <View style={[styles.txnMeta, { marginTop: u(6, sx) }]}>
                    <Ionicons name="calendar-outline" size={Math.round(u(12, sx))} color={C.muted2} />
                    <Text style={[styles.txnMetaText, { fontSize: u(12, sx), marginLeft: u(4, sx) }]}>{txn.date}</Text>
                    <Image
                      source={ASSETS.dotSep}
                      style={{ width: u(5, sx), height: u(5, sx), marginHorizontal: u(6, sx) }}
                      resizeMode="contain"
                    />
                    <Ionicons name="time-outline" size={Math.round(u(12, sx))} color={C.muted2} />
                    <Text style={[styles.txnMetaText, { fontSize: u(12, sx), marginLeft: u(4, sx) }]}>{txn.time}</Text>
                  </View>
                </View>
                <View style={styles.txnActions}>
                  <Pressable style={[styles.actionWellDl, { width: u(35, sx), height: u(35, sx), borderRadius: u(8, sx) }]}>
                    <Ionicons name="download-outline" size={Math.round(u(18, sx))} color={C.inStock} />
                  </Pressable>
                  <Pressable style={[styles.actionWellDel, { width: u(35, sx), height: u(35, sx), borderRadius: u(8, sx), marginLeft: u(8, sx) }]}>
                    <Ionicons name="trash-outline" size={Math.round(u(18, sx))} color="#ff6c6c" />
                  </Pressable>
                </View>
              </View>
              <View style={[styles.txnRule, { marginTop: u(10, sx), width: contentW - u(24, sx), alignSelf: 'center' }]} />
              <View style={[styles.txnBottom, { marginTop: u(10, sx) }]}>
                <View style={styles.txnBottomLeft}>
                  <Text style={styles.txnBottomText}>
                    <Text style={[styles.txnBottomMuted, { fontSize: u(12, sx) }]}>Products: </Text>
                    <Text style={[styles.txnBottomBold, { fontSize: u(12, sx) }]}>{txn.items}</Text>
                  </Text>
                  <View style={[styles.txnBottomVsep, { marginHorizontal: u(8, sx) }]} />
                  <Text style={styles.txnBottomText}>
                    <Text style={[styles.txnBottomMuted, { fontSize: u(12, sx) }]}>Total: </Text>
                    <Text style={[styles.txnBottomBold, { fontSize: u(12, sx) }]}>{txn.total}</Text>
                  </Text>
                </View>
                <View style={styles.txnBottomVsep} />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="View details"
                  style={styles.txnDetailsHit}
                >
                  <Text style={[styles.viewDetails, { fontSize: u(12, sx) }]}>View Details &gt;&gt;</Text>
                </Pressable>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
    <PurchaseHistoryActivityModal
      visible={activityModalOpen}
      onRequestClose={() => setActivityModalOpen(false)}
    />
    </>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.screenBg },
  stickyHeaderWrap: { zIndex: 10, elevation: 10, backgroundColor: C.screenBg },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  decorAnchor: { position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: -1 },
  headerBlock: { width: '100%', zIndex: 1, overflow: 'hidden', backgroundColor: C.headerGreen },
  headerImageWell: { overflow: 'hidden', backgroundColor: C.headerGreen },
  headerStatusFill: { backgroundColor: '#083b30' },
  headerOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 2,
    flexDirection: 'column',
    justifyContent: 'flex-end',
  },
  headerInner: { width: '100%' },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  backHit: { paddingVertical: 4, paddingRight: 8 },
  heroTitleRow: { flexDirection: 'row', alignItems: 'flex-start', width: '100%' },
  heroTextCol: { flex: 1, minWidth: 0 },
  purchaseHeroIconRow: { flexDirection: 'row', alignItems: 'center', flexShrink: 0 },
  purchaseHeroIconHit: { padding: 4 },
  heroTitle: { fontFamily: 'Parkinsans_700Bold', color: '#ffffff', textTransform: 'capitalize' },
  subtitleSingle: { fontFamily: 'Inter_400Regular', color: '#ffffff' },
  miniStatsRow: { flexDirection: 'row', alignItems: 'stretch', width: '100%' },
  miniStatCard: { borderWidth: 1 },
  miniStatIconRow: { width: '100%', flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center' },
  miniStatIconWell: { alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  miniStatValue: { fontFamily: 'Parkinsans_600SemiBold', color: C.primaryText },
  miniStatLabel: { fontFamily: 'Parkinsans_400Regular', color: C.muted },
  exportCard: { backgroundColor: '#ffffff', borderWidth: 1 },
  exportTopRow: { flexDirection: 'row', alignItems: 'center' },
  exportIconWell: {
    borderWidth: 1,
    borderColor: 'rgba(4,193,41,0.08)',
    backgroundColor: '#f8f8f8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  exportTextCol: { flex: 1, minWidth: 0 },
  exportTitle: { fontFamily: 'Parkinsans_500Medium', color: C.primaryText, textTransform: 'capitalize' },
  exportSub: { fontFamily: 'Parkinsans_400Regular', color: C.muted2, textTransform: 'capitalize' },
  downloadWell: {
    borderWidth: 1,
    borderColor: 'rgba(4,193,41,0.08)',
    backgroundColor: 'rgba(4,193,41,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateRow: { flexDirection: 'row', alignItems: 'center' },
  dateField: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    justifyContent: 'center',
  },
  dateLabel: {
    fontFamily: 'Parkinsans_400Regular',
    color: C.muted2,
    textAlign: 'left',
    textTransform: 'uppercase',
    alignSelf: 'flex-start',
  },
  dateValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    width: '100%',
  },
  dateValue: {
    fontFamily: 'Parkinsans_500Medium',
    color: C.primaryText,
    textTransform: 'capitalize',
    flex: 1,
    textAlign: 'left',
    marginRight: 6,
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontFamily: 'Parkinsans_600SemiBold', color: C.primaryText, textTransform: 'capitalize' },
  sectionCount: { fontFamily: 'Parkinsans_500Medium', color: C.headerGreen, textTransform: 'capitalize' },
  txnCard: { backgroundColor: '#ffffff', borderWidth: 1 },
  txnTopRow: { flexDirection: 'row', alignItems: 'flex-start' },
  txnIconWell: {
    borderWidth: 1,
    borderColor: 'rgba(4,193,41,0.08)',
    backgroundColor: '#f8f8f8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  txnMid: { flex: 1, minWidth: 0 },
  txnTitle: { fontFamily: 'Parkinsans_500Medium', color: C.primaryText, textTransform: 'capitalize' },
  txnMeta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  txnMetaText: { fontFamily: 'Parkinsans_400Regular', color: C.muted2, textTransform: 'capitalize' },
  txnActions: { flexDirection: 'row', alignItems: 'center' },
  actionWellDl: {
    borderWidth: 1,
    borderColor: 'rgba(4,193,41,0.08)',
    backgroundColor: 'rgba(4,193,41,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionWellDel: {
    borderWidth: 1,
    borderColor: C.redWellBorder,
    backgroundColor: C.redWell,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txnRule: { height: StyleSheet.hairlineWidth, backgroundColor: '#ebebeb' },
  txnBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    rowGap: 8,
    columnGap: 8,
  },
  txnBottomLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', minWidth: 0 },
  txnDetailsHit: { flexShrink: 0 },
  txnBottomText: {},
  txnBottomMuted: { fontFamily: 'Parkinsans_400Regular', color: C.muted2, textTransform: 'capitalize' },
  txnBottomBold: { fontFamily: 'Parkinsans_600SemiBold', color: C.primaryText, textTransform: 'capitalize' },
  txnBottomVsep: { width: 1, height: 28, backgroundColor: '#ebebeb', flexShrink: 0 },
  viewDetails: { fontFamily: 'Parkinsans_500Medium', color: C.inStock, textTransform: 'capitalize' },
});
