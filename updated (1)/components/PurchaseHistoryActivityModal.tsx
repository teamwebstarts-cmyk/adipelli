import React, { useEffect, useState } from 'react';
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
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  MODAL_SHEET_EDGE_INSET_PT,
  MODAL_SHEET_INNER_PAD_PT,
  MODAL_SHEET_MAX_WIDTH_PT,
} from '../constants/modalSheetLayout';

/** Figma 101:11949 — Purchase report / Activity over time bottom sheet (nodes ~101:12434–101:12524). */
const FIGMA_W = 428;

const M = {
  overlay: 'rgba(0,0,0,0.35)',
  title: '#070606',
  stats: '#515151',
  body: '#2a2929',
  muted: '#9f9e9e',
  headerGreen: '#083b30',
  cardBorder: '#efefef',
  handle: '#d9d9d9',
  segmentSelectedBg: 'rgba(4,193,41,0.1)',
  graphWell: 'rgba(4,193,41,0.11)',
};

const ASSETS = {
  headerIcon: require('../assets/images/quick-add/quick-add-header-icon.png'),
};

function u(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

function segmentShadow() {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.43,
    shadowRadius: 22.5,
    elevation: 3,
  };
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

type Props = {
  visible: boolean;
  onRequestClose: () => void;
};

export default function PurchaseHistoryActivityModal({ visible, onRequestClose }: Props) {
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

  const [range3, setRange3] = useState(1);
  const [range2, setRange2] = useState(0);

  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onRequestClose();
      return true;
    });
    return () => sub.remove();
  }, [visible, onRequestClose]);

  const seg3 = [
    { key: '7d', label: 'Past 7 days' },
    { key: 'mo', label: 'Month' },
    { key: 'yr', label: 'Year' },
  ] as const;
  const seg2 = [
    { key: '7d', label: 'Past 7 days' },
    { key: 'mo', label: 'Month' },
  ] as const;

  const dateGap = u(8, sx);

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
                    <Text style={[styles.statValue, { fontSize: u(18, sx) }]}>10</Text>
                    <Text
                      style={[styles.statLabel, { fontSize: u(12, sx), marginTop: u(6, sx) }]}
                      numberOfLines={2}
                    >
                      Total Orders
                    </Text>
                  </View>
                  <View style={styles.statRule} />
                  <View style={[styles.statCol, { paddingHorizontal: u(4, sx) }]}>
                    <Text style={[styles.statValue, { fontSize: u(18, sx) }]}>$0.00</Text>
                    <Text
                      style={[styles.statLabel, { fontSize: u(12, sx), marginTop: u(6, sx) }]}
                      numberOfLines={2}
                    >
                      This Month Spend
                    </Text>
                  </View>
                  <View style={styles.statRule} />
                  <View style={[styles.statCol, { paddingHorizontal: u(4, sx) }]}>
                    <Text style={[styles.statValue, { fontSize: u(18, sx) }]}>$0.00</Text>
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
                  styles.segmentCard,
                  {
                    width: contentW,
                    minHeight: u(58.633, sx),
                    borderRadius: u(10, sx),
                    marginTop: u(14, sx),
                    padding: u(8, sx),
                  },
                  cardShadow(),
                ]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'stretch', width: '100%', gap: u(6, sx) }}>
                  {seg3.map((s, i) => (
                    <SegmentChip
                      key={s.key}
                      label={s.label}
                      selected={range3 === i}
                      onPress={() => setRange3(i)}
                      sx={sx}
                      flex
                    />
                  ))}
                </View>
              </View>

              <View
                style={[
                  styles.segmentCard,
                  {
                    width: contentW,
                    minHeight: u(58.633, sx),
                    borderRadius: u(10, sx),
                    marginTop: u(10, sx),
                    padding: u(8, sx),
                  },
                  cardShadow(),
                ]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'stretch', width: '100%', gap: u(8, sx) }}>
                  {seg2.map((s, i) => (
                    <SegmentChip
                      key={s.key}
                      label={s.label}
                      selected={range2 === i}
                      onPress={() => setRange2(i)}
                      sx={sx}
                      flex
                    />
                  ))}
                </View>
              </View>

              <View style={[styles.dateRow, { marginTop: u(14, sx), gap: dateGap, width: contentW }]}>
                <View
                  style={[
                    styles.dateField,
                    {
                      flex: 1,
                      minWidth: 0,
                      minHeight: u(40, sx),
                      borderRadius: u(8, sx),
                      paddingHorizontal: u(10, sx),
                      paddingVertical: u(8, sx),
                    },
                    cardShadow(),
                  ]}
                >
                  <Text style={[styles.dateLbl, { fontSize: u(12, sx) }]}>FROM</Text>
                  <View style={styles.dateValRow}>
                    <Text style={[styles.dateVal, { fontSize: u(12, sx) }]}>01 May 2026</Text>
                    <Ionicons
                      name="calendar-outline"
                      size={Math.round(u(14, sx))}
                      color={M.body}
                      style={{ marginLeft: u(6, sx), flexShrink: 0 }}
                    />
                  </View>
                </View>
                <View
                  style={[
                    styles.dateField,
                    {
                      flex: 1,
                      minWidth: 0,
                      minHeight: u(40, sx),
                      borderRadius: u(8, sx),
                      paddingHorizontal: u(10, sx),
                      paddingVertical: u(8, sx),
                    },
                    cardShadow(),
                  ]}
                >
                  <Text style={[styles.dateLbl, { fontSize: u(12, sx) }]}>TO</Text>
                  <View style={styles.dateValRow}>
                    <Text style={[styles.dateVal, { fontSize: u(12, sx) }]}>01 May 2026</Text>
                    <Ionicons
                      name="calendar-outline"
                      size={Math.round(u(14, sx))}
                      color={M.body}
                      style={{ marginLeft: u(6, sx), flexShrink: 0 }}
                    />
                  </View>
                </View>
              </View>

              <View style={[styles.spentRow, { marginTop: u(12, sx), gap: u(8, sx), width: contentW }]}>
                <SpentBadge sx={sx} />
                <SpentBadge sx={sx} />
              </View>

              <View
                style={[
                  styles.graphWell,
                  {
                    width: contentW,
                    minHeight: u(209.359, sx),
                    borderRadius: u(10, sx),
                    marginTop: u(16, sx),
                    borderColor: M.cardBorder,
                  },
                  cardShadow(),
                ]}
              >
                <Text style={[styles.graphLabel, { fontSize: u(20, sx) }]}>Graph</Text>
              </View>
            </ScrollView>
          </LinearGradient>
        </View>
      </View>
    </Modal>
  );
}

function SegmentChip({
  label,
  selected,
  onPress,
  sx,
  flex,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  sx: number;
  flex?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={({ pressed }) => {
        const base = {
          flex: flex ? 1 : undefined,
          minWidth: 0,
          height: u(43, sx),
          borderRadius: u(8, sx),
          alignItems: 'center' as const,
          justifyContent: 'center' as const,
          backgroundColor: selected ? M.segmentSelectedBg : 'transparent',
          opacity: pressed ? 0.85 : 1,
        };
        return selected ? base : { ...base, ...segmentShadow() };
      }}
    >
      <Text
        style={[
          selected ? styles.segTextSel : styles.segTextIdle,
          { fontSize: u(12, sx), lineHeight: u(20, sx) },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function SpentBadge({ sx }: { sx: number }) {
  return (
    <View
      style={[
        styles.spentBadge,
        {
          flex: 1,
          minWidth: 0,
          minHeight: u(30, sx),
          borderRadius: u(5, sx),
          paddingHorizontal: u(10, sx),
          paddingVertical: u(4, sx),
        },
        cardShadow(),
      ]}
    >
      <View style={[styles.spentBadgeInner, { gap: u(6, sx) }]}>
        <Text style={{ fontSize: u(14, sx), fontFamily: 'Parkinsans_600SemiBold', color: M.headerGreen }}>
          $0.00
        </Text>
        <Text style={{ fontSize: u(12, sx), fontFamily: 'Parkinsans_400Regular', color: M.body }}>Spent</Text>
        <View style={styles.dot} />
        <Text style={{ fontSize: u(12, sx), fontFamily: 'Parkinsans_400Regular', color: M.body }}>8 Days</Text>
      </View>
    </View>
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
  segmentCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: M.cardBorder,
  },
  segTextSel: {
    fontFamily: 'Parkinsans_500Medium',
    color: M.headerGreen,
    textTransform: 'capitalize',
  },
  segTextIdle: {
    fontFamily: 'Parkinsans_400Regular',
    color: M.muted,
    textTransform: 'capitalize',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  dateField: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: M.cardBorder,
    justifyContent: 'center',
  },
  dateLbl: {
    fontFamily: 'Parkinsans_500Medium',
    color: M.muted,
    textTransform: 'uppercase',
    marginBottom: 2,
    textAlign: 'left',
    alignSelf: 'stretch',
  },
  dateValRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateVal: {
    fontFamily: 'Parkinsans_500Medium',
    color: M.headerGreen,
    textTransform: 'capitalize',
    flex: 1,
    minWidth: 0,
    textAlign: 'left',
  },
  spentRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  spentBadge: {
    backgroundColor: M.segmentSelectedBg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  spentBadgeInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'nowrap',
    maxWidth: '100%',
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: M.body,
  },
  graphWell: {
    backgroundColor: M.graphWell,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  graphLabel: {
    fontFamily: 'Parkinsans_400Regular',
    color: M.title,
    textTransform: 'capitalize',
  },
});
