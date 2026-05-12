import React, { useEffect } from 'react';
import {
  BackHandler,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IPurchase } from '@adipeli/shared-types/src/purchase';

import {
  MODAL_SHEET_EDGE_INSET_PT,
  MODAL_SHEET_INNER_PAD_PT,
  MODAL_SHEET_MAX_WIDTH_PT,
} from '../constants/modalSheetLayout';
import { PurchaseHistoryChart } from './PurchaseHistoryChart';

/** Figma 101:11949 — Purchase report / Activity over time bottom sheet */
const FIGMA_W = 428;

const M = {
  overlay: 'rgba(0,0,0,0.35)',
  title: '#070606',
  stats: '#515151',
  body: '#2a2929',
  headerGreen: '#083b30',
  cardBorder: '#efefef',
  handle: '#d9d9d9',
  graphWell: 'rgba(4,193,41,0.11)',
};

const ASSETS = {
  headerIcon: require('../../assets/images/quick-add/quick-add-header-icon.png'),
};

function u(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

function cardShadow() {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.43,
    shadowRadius: 45,
    elevation: 4,
  };
}

export type PurchaseHistoryActivityModalProps = {
  visible: boolean;
  onRequestClose: () => void;
  purchases: IPurchase[];
  totalOrders: number;
  thisMonthSpendLabel: string;
  thisYearSpendLabel: string;
};

export function PurchaseHistoryActivityModal({
  visible,
  onRequestClose,
  purchases,
  totalOrders,
  thisMonthSpendLabel,
  thisYearSpendLabel,
}: PurchaseHistoryActivityModalProps) {
  const { width: screenW, height: screenH } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;

  const sheetW = Math.min(
    u(MODAL_SHEET_MAX_WIDTH_PT, sx),
    screenW - u(MODAL_SHEET_EDGE_INSET_PT, sx) * 2,
  );
  const insetX = u(MODAL_SHEET_INNER_PAD_PT, sx);
  const contentW = sheetW - insetX * 2;
  const sheetH = Math.min(screenH * 0.92, Math.max(screenH * 0.68, u(680, sx)));

  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onRequestClose();
      return true;
    });
    return () => sub.remove();
  }, [visible, onRequestClose]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onRequestClose}
      statusBarTranslucent
    >
      <View style={styles.modalRoot}>
        <Pressable style={styles.backdrop} onPress={onRequestClose} accessibilityLabel="Dismiss" />
        <View style={styles.sheetOuter} pointerEvents="box-none">
          <LinearGradient
            colors={['#ffffff', '#f3fff5']}
            locations={[0, 1]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={[
              styles.sheet,
              {
                width: sheetW,
                height: sheetH,
                borderTopLeftRadius: u(20, sx),
                borderTopRightRadius: u(20, sx),
                paddingBottom: insets.bottom,
                flexDirection: 'column',
              },
            ]}
          >
            <View style={[styles.handleWrap, { marginTop: u(10, sx) }]}>
              <View style={[styles.handleBar, { width: u(60, sx), height: u(5, sx), borderRadius: 100 }]} />
            </View>

            <ScrollView
              style={styles.scroll}
              contentContainerStyle={{
                paddingHorizontal: insetX,
                paddingBottom: u(20, sx),
                alignItems: 'stretch',
              }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View style={[styles.headerRow, { marginTop: u(12, sx) }]}>
                <View
                  style={[
                    styles.iconBadge,
                    {
                      width: u(55, sx),
                      height: u(55, sx),
                      borderRadius: u(13, sx),
                      borderWidth: 1,
                    },
                  ]}
                >
                  <Image
                    source={ASSETS.headerIcon}
                    style={{ width: u(32, sx), height: u(30, sx) }}
                    resizeMode="contain"
                    accessibilityIgnoresInvertColors
                  />
                </View>
                <View style={{ flex: 1, marginLeft: u(12, sx) }}>
                  <Text
                    style={[styles.title, { fontSize: u(18, sx), lineHeight: u(22, sx) }]}
                    {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                  >
                    Purchase History
                  </Text>
                  <Text style={[styles.subtitle, { fontSize: u(14, sx), lineHeight: u(20, sx), marginTop: u(2, sx) }]}>
                    Activity over time
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.statsCard,
                  {
                    width: contentW,
                    minHeight: u(81.238, sx),
                    borderRadius: u(10, sx),
                    marginTop: u(18, sx),
                    paddingVertical: u(14, sx),
                    paddingHorizontal: u(4, sx),
                  },
                  cardShadow(),
                ]}
              >
                <View style={styles.statsThreeRow}>
                  <View style={[styles.statCol, { paddingHorizontal: u(4, sx) }]}>
                    <Text style={[styles.statValue, { fontSize: u(18, sx) }]}>{totalOrders}</Text>
                    <Text
                      style={[styles.statLabel, { fontSize: u(12, sx), marginTop: u(6, sx) }]}
                      numberOfLines={2}
                    >
                      Total Orders
                    </Text>
                  </View>
                  <View style={styles.statRule} />
                  <View style={[styles.statCol, { paddingHorizontal: u(4, sx) }]}>
                    <Text style={[styles.statValue, { fontSize: u(18, sx) }]}>{thisMonthSpendLabel}</Text>
                    <Text
                      style={[styles.statLabel, { fontSize: u(12, sx), marginTop: u(6, sx) }]}
                      numberOfLines={2}
                    >
                      This Month Spend
                    </Text>
                  </View>
                  <View style={styles.statRule} />
                  <View style={[styles.statCol, { paddingHorizontal: u(4, sx) }]}>
                    <Text style={[styles.statValue, { fontSize: u(18, sx) }]}>{thisYearSpendLabel}</Text>
                    <Text
                      style={[styles.statLabel, { fontSize: u(12, sx), marginTop: u(6, sx) }]}
                      numberOfLines={2}
                    >
                      This year spend
                    </Text>
                  </View>
                </View>
              </View>

              <View
                style={[
                  styles.graphWell,
                  {
                    width: contentW,
                    minHeight: u(280, sx),
                    borderRadius: u(10, sx),
                    marginTop: u(16, sx),
                    borderColor: M.cardBorder,
                  },
                  cardShadow(),
                ]}
              >
                <PurchaseHistoryChart purchases={purchases} activitySheet />
              </View>
            </ScrollView>
          </LinearGradient>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: M.overlay,
  },
  sheetOuter: {
    alignItems: 'center',
    zIndex: 1,
    elevation: 10,
  },
  sheet: {
    overflow: 'hidden',
  },
  handleWrap: {
    alignItems: 'center',
  },
  handleBar: {
    backgroundColor: M.handle,
  },
  scroll: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBadge: {
    backgroundColor: 'rgba(4,193,41,0.15)',
    borderColor: 'rgba(4,193,41,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  title: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: M.title,
    textTransform: 'capitalize',
  },
  subtitle: {
    fontFamily: 'Parkinsans_400Regular',
    color: M.stats,
    textTransform: 'capitalize',
  },
  statsCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: M.cardBorder,
  },
  statsThreeRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    width: '100%',
  },
  statCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 0,
  },
  statRule: {
    width: StyleSheet.hairlineWidth,
    backgroundColor: M.cardBorder,
    alignSelf: 'stretch',
  },
  statValue: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: M.title,
    textAlign: 'center',
  },
  statLabel: {
    fontFamily: 'Parkinsans_400Regular',
    color: M.body,
    textAlign: 'center',
    textTransform: 'capitalize',
  },
  graphWell: {
    backgroundColor: M.graphWell,
    borderWidth: 1,
    alignItems: 'stretch',
    justifyContent: 'flex-start',
    paddingHorizontal: 6,
    paddingTop: 8,
    paddingBottom: 12,
  },
});
