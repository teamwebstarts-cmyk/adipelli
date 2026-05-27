import React, { useEffect, useMemo, useState } from 'react';
import {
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
import { FigmaPrimaryButtonFill } from '../../components/FigmaPrimaryButtonFill';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FigmaSelectedChipSurface } from '../../components/FigmaSelectedChipSurface';

import {
  MODAL_SHEET_EDGE_INSET_PT,
  MODAL_SHEET_INNER_PAD_PT,
  MODAL_SHEET_MAX_WIDTH_PT,
} from '../constants/modalSheetLayout';

/**
 * Figma: Inventory filter sheet — frame 101:8023 (node 101-8023),
 * overlay backdrop 35%, sheet gradient white → #f3fff5, pills + Reset/Apply.
 */

const FIGMA_W = 428;

const F = {
  sheetBgTop: '#ffffff',
  sheetBgBottom: '#f3fff5',
  overlay: 'rgba(0,0,0,0.35)',
  title: '#070606',
  section: '#070606',
  chipBorder: '#e2e2e2',
  handle: '#d9d9d9',
  resetBorder: 'rgba(8,59,48,0.17)',
  resetLabel: '#083b30',
};

const ASSETS = {
};

function u(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

function chipLabelFor(value: string): string {
  if (value === 'All') return 'ALL';
  return value.replace(/_/g, ' ');
}

function estimateChipColumns(chipCount: number, contentW: number, sx: number): number {
  if (chipCount <= 1) return 1;
  // Long labels (e.g. Restaurant, supply) often wrap to ~2 per row on phone widths.
  if (chipCount <= 8) return Math.min(2, chipCount);
  return Math.max(2, Math.floor(contentW / u(96, sx)));
}

/**
 * Few categories → sheet grows with content (no fixed height, no scroll).
 * Many categories → sheet height = half screen, scroll chip area.
 */
function computeFilterSheetLayout(
  categoryCount: number,
  statusCount: number,
  showStatusSection: boolean,
  sx: number,
  screenH: number,
  contentW: number,
  safeBottom: number,
) {
  const chipGap = u(10, sx);
  const chipRowH = u(48, sx) + chipGap;
  const categoryCols = estimateChipColumns(categoryCount, contentW, sx);
  const statusCols = estimateChipColumns(statusCount, contentW, sx);
  const categoryRows = Math.max(1, Math.ceil(categoryCount / categoryCols));
  const statusRows = showStatusSection ? Math.max(1, Math.ceil(statusCount / statusCols)) : 0;

  const headerH = u(10, sx) + u(5, sx) + u(18, sx) + u(33, sx);
  const footerH = u(10, sx) + u(55, sx) + u(12, sx) + u(8, sx) + safeBottom;

  const chipSectionH = (rows: number, hasSectionGap: boolean) =>
    (hasSectionGap ? u(24, sx) : u(20, sx)) +
    u(22, sx) +
    u(12, sx) +
    rows * chipRowH +
    u(16, sx);

  const categoryBlockH = chipSectionH(categoryRows, false);
  const statusBlockH = showStatusSection ? chipSectionH(statusRows, true) : 0;
  const estimatedH = headerH + categoryBlockH + statusBlockH + footerH + u(12, sx);
  const halfScreenH = screenH * 0.5;

  if (estimatedH <= halfScreenH) {
    return { scrollBody: false, scrollSheetH: undefined as number | undefined };
  }

  return { scrollBody: true, scrollSheetH: halfScreenH };
}

export type InventoryFilterApply = { category: string; status: string };

type Props = {
  visible: boolean;
  onRequestClose: () => void;
  /** Category values (e.g. `'All'`, `'Beverages'`) — same strings used by the parent list filter. */
  categoryOptions: string[];
  /** Status values (e.g. `'All'`, `'In Stock'`) — same strings as parent. */
  statusOptions: string[];
  appliedCategory: string;
  appliedStatus: string;
  onApply: (next: InventoryFilterApply) => void;
  /** When false, only category chips are shown (e.g. Self Cart catalog). */
  showStatusSection?: boolean;
};

function Chip({
  label,
  selected,
  onPress,
  sx,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  sx: number;
}) {
  const padH = u(16, sx);
  const padV = u(9, sx);
  const r = u(10, sx);
  const minH = u(40, sx);

  const text = (
    <Text
      style={[
        styles.chipLabel,
        {
          fontSize: u(15, sx),
          lineHeight: u(22, sx),
          color: selected ? '#ffffff' : '#000000',
        },
      ]}
      numberOfLines={1}
      {...(Platform.OS === 'android' && selected ? { includeFontPadding: false } : {})}
    >
      {label}
    </Text>
  );

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      style={({ pressed }) => [{ opacity: pressed ? 0.88 : 1 }]}
    >
      {selected ? (
        <FigmaSelectedChipSurface
          style={{
            borderRadius: r,
            paddingHorizontal: padH,
            paddingVertical: padV,
            minHeight: minH,
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          {text}
        </FigmaSelectedChipSurface>
      ) : (
        <View
          style={{
            borderRadius: r,
            paddingHorizontal: padH,
            paddingVertical: padV,
            minHeight: minH,
            justifyContent: 'center',
            alignItems: 'center',
            backgroundColor: '#ffffff',
            borderWidth: 1,
            borderColor: F.chipBorder,
          }}
        >
          {text}
        </View>
      )}
    </Pressable>
  );
}

export default function FilterProductsModal({
  visible,
  onRequestClose,
  categoryOptions,
  statusOptions,
  appliedCategory,
  appliedStatus,
  onApply,
  showStatusSection = true,
}: Props) {
  const { width: screenW, height: screenH } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;
  const sheetW = Math.min(
    u(MODAL_SHEET_MAX_WIDTH_PT, sx),
    screenW - u(MODAL_SHEET_EDGE_INSET_PT, sx) * 2,
  );
  const insetX = u(MODAL_SHEET_INNER_PAD_PT, sx);
  const contentW = sheetW - insetX * 2;

  const [draftCategory, setDraftCategory] = useState(appliedCategory);
  const [draftStatus, setDraftStatus] = useState(appliedStatus);

  useEffect(() => {
    if (visible) {
      setDraftCategory(appliedCategory);
      setDraftStatus(appliedStatus);
    }
  }, [visible, appliedCategory, appliedStatus]);

  const defaultCategory = categoryOptions[0] ?? 'All';
  const defaultStatus = statusOptions[0] ?? 'All';

  const halfScreenH = screenH * 0.5;

  const { scrollBody, scrollSheetH } = useMemo(
    () =>
      computeFilterSheetLayout(
        categoryOptions.length,
        statusOptions.length,
        showStatusSection,
        sx,
        screenH,
        contentW,
        insets.bottom,
      ),
    [
      categoryOptions.length,
      statusOptions.length,
      showStatusSection,
      sx,
      screenH,
      contentW,
      insets.bottom,
    ],
  );

  const actionGap = u(12, sx);
  const actionBtnW = (contentW - actionGap) / 2;
  const chipsBottomSpace = showStatusSection ? u(14, sx) : u(24, sx);
  const footerTopSpace = showStatusSection ? u(12, sx) : u(18, sx);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onRequestClose}
      statusBarTranslucent
    >
      <View style={styles.modalRoot}>
        <Pressable
          style={styles.backdrop}
          onPress={onRequestClose}
          accessibilityLabel="Dismiss filters"
        />
        <View style={styles.sheetOuter}>
          <LinearGradient
            colors={[F.sheetBgTop, F.sheetBgBottom]}
            locations={[0, 1]}
            style={[
              styles.sheet,
              {
                width: sheetW,
                maxHeight: halfScreenH,
                ...(scrollBody && scrollSheetH != null ? { height: scrollSheetH } : null),
                borderTopLeftRadius: u(20, sx),
                borderTopRightRadius: u(20, sx),
                paddingBottom: insets.bottom + u(32, sx),
              },
            ]}
          >
            <View style={[styles.handleWrap, { marginTop: u(10, sx) }]}>
              <View
                style={[
                  styles.handleBar,
                  { width: u(60, sx), height: u(5, sx), borderRadius: u(100, sx) },
                ]}
              />
            </View>

            <Text
              style={[
                styles.title,
                {
                  fontSize: u(22, sx),
                  lineHeight: u(33, sx),
                  marginTop: u(18, sx),
                  paddingHorizontal: insetX,
                },
              ]}
              {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
            >
              Filter Products
            </Text>

            <ScrollView
              style={scrollBody ? { flexGrow: 1, flexShrink: 1 } : undefined}
              contentContainerStyle={{
                paddingHorizontal: insetX,
                paddingBottom: scrollBody ? u(16, sx) : chipsBottomSpace,
                flexGrow: scrollBody ? 1 : 0,
              }}
              scrollEnabled={scrollBody}
              showsVerticalScrollIndicator={scrollBody}
              bounces={scrollBody}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={[styles.sectionLabel, { fontSize: u(18, sx), marginTop: u(20, sx) }]}>
                Category
              </Text>
              <View
                style={[
                  styles.chipWrap,
                  {
                    marginTop: u(16, sx),
                    rowGap: u(10, sx),
                    columnGap: u(10, sx),
                  },
                ]}
              >
                {categoryOptions.map((opt) => (
                  <Chip
                    key={opt}
                    label={chipLabelFor(opt)}
                    selected={draftCategory === opt}
                    onPress={() => setDraftCategory(opt)}
                    sx={sx}
                  />
                ))}
              </View>

              {showStatusSection ? (
                <>
                  <Text style={[styles.sectionLabel, { fontSize: u(18, sx), marginTop: u(24, sx) }]}>
                    Status
                  </Text>
                  <View
                    style={[
                      styles.chipWrap,
                      {
                        marginTop: u(12, sx),
                        rowGap: u(10, sx),
                        columnGap: u(10, sx),
                      },
                    ]}
                  >
                    {statusOptions.map((opt) => (
                      <Chip
                        key={opt}
                        label={chipLabelFor(opt)}
                        selected={draftStatus === opt}
                        onPress={() => setDraftStatus(opt)}
                        sx={sx}
                      />
                    ))}
                  </View>
                </>
              ) : null}
            </ScrollView>

            <View
              style={{
                flexDirection: 'row',
                width: contentW,
                alignSelf: 'center',
                justifyContent: 'space-between',
                paddingTop: footerTopSpace,
                gap: actionGap,
              }}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Reset filters"
                onPress={() => {
                  setDraftCategory(defaultCategory);
                  if (showStatusSection) {
                    setDraftStatus(defaultStatus);
                  }
                }}
                style={[
                  styles.resetBtn,
                  {
                    width: actionBtnW,
                    height: u(55, sx),
                    borderRadius: u(10, sx),
                    borderColor: F.resetBorder,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.resetBtnLabel,
                    { fontSize: u(16, sx), letterSpacing: u(1, sx) },
                  ]}
                >
                  RESET
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Apply filters"
                onPress={() => {
                  onApply({
                    category: draftCategory,
                    status: showStatusSection ? draftStatus : 'All',
                  });
                  onRequestClose();
                }}
                style={[
                  styles.applyShell,
                  {
                    width: actionBtnW,
                    height: u(55, sx),
                    borderRadius: u(10, sx),
                    overflow: 'hidden',
                  },
                ]}
              >
                <FigmaPrimaryButtonFill style={StyleSheet.absoluteFillObject} />
                <Text
                  style={[
                    styles.applyLabel,
                    { fontSize: u(16, sx), letterSpacing: u(1, sx) },
                  ]}
                >
                  APPLY
                </Text>
              </Pressable>
            </View>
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
    backgroundColor: F.overlay,
  },
  sheetOuter: {
    alignItems: 'center',
    zIndex: 1,
    elevation: 10,
  },
  sheet: {
    overflow: 'hidden',
    alignItems: 'center',
    flexShrink: 1,
  },
  handleWrap: {
    alignItems: 'center',
  },
  handleBar: {
    backgroundColor: F.handle,
  },
  title: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: F.title,
    textAlign: 'center',
    textTransform: 'capitalize',
  },
  sectionLabel: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: F.section,
    textTransform: 'capitalize',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
  },
  chipLabel: {
    fontFamily: 'Parkinsans_400Regular',
  },
  resetBtn: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetBtnLabel: {
    fontFamily: 'Parkinsans_500Medium',
    color: F.resetLabel,
    lineHeight: 23,
  },
  applyShell: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyLabel: {
    fontFamily: 'Parkinsans_500Medium',
    color: '#ffffff',
    lineHeight: 23,
    textTransform: 'uppercase',
  },
});

