import React, { useEffect, useMemo, useState } from 'react';
import {
  BackHandler,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import HeaderBottomAccentStrip from './HeaderBottomAccentStrip';
import { bottomNavContentInset } from '../constants/bottomNav';
import {
  HEADER_BAND_SCALE,
  HEADER_BACK_MARGIN_LEFT_PT,
  FIGMA_SEARCH_FIELD_H_PT,
  FIGMA_INV_HEADER_SEARCH_BOTTOM_GAP_PT,
} from '../constants/screenHeader';

/**
 * Inventory category quick-pick — Figma BakingGoods 101:5737 chrome aligned with Inventory / Product List.
 */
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
  /** Unchecked checkbox rim — light but readable on white cards. */
  checkboxBorder: '#bdbdbd',
  searchPlaceholder: '#9f9e9e',
  /** Mid-line dot between “5LB” and “8 CT” — gray, not body black. */
  dotMeta: '#c5c5c5',
};

const ASSETS = {
  headerBg: require('../assets/images/header-bg.png'),
  backChevron: require('../assets/images/back-chevron-figma.png'),
  iconSearch: require('../assets/images/inventory/icon-search.png'),
  thumb: require('../assets/images/inventory/product-thumb.png'),
  iconHelpComposite: require('../assets/images/inventory/icon-help-composite.png'),
  bell: require('../assets/images/store-dashboard/bell-notification.png'),
  /** Same raster CTA as Quick Stock modal — paired with Cancel outline. */
  ctaBg: require('../assets/images/cta-bg.png'),
  /** Same body wash as Inventory / Product List (scroll region). */
  bodyGradientBg: require('../assets/images/body-gradient-bg.png'),
};

const DEMO_TOTAL_PRODUCTS_LABEL = '2093 products';
const DEMO_TITLE = 'Maratha White Flour SLF RSG';

export type PickLineState = {
  id: string;
  selected: boolean;
  qty: number;
};

function seedLines(): PickLineState[] {
  return [
    { id: 'a', selected: false, qty: 0 },
    { id: 'b', selected: false, qty: 0 },
    { id: 'c', selected: true, qty: 10 },
    { id: 'd', selected: true, qty: 20 },
    { id: 'e', selected: false, qty: 0 },
  ];
}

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

/** Figma title style “BakingGoods” — concatenate words without spaces. */
function heroCategoryTitle(label: string) {
  return label.trim().replace(/\s+/g, '');
}

export type Props = {
  visible: boolean;
  categoryTitle: string;
  onRequestClose: () => void;
  onAddToInventory?: (lines: PickLineState[]) => void;
};

export default function QuickAddCategoryPickModal({
  visible,
  categoryTitle,
  onRequestClose,
  onAddToInventory,
}: Props) {
  const { width: screenW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;

  const [lines, setLines] = useState(seedLines);

  useEffect(() => {
    if (visible) setLines(seedLines());
  }, [visible, categoryTitle]);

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
  const bodyGradH = screenW * (960 / 428);

  const selectedCount = useMemo(() => lines.filter((l) => l.selected).length, [lines]);

  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onRequestClose();
      return true;
    });
    return () => sub.remove();
  }, [visible, onRequestClose]);

  const headlineTitle =
    heroCategoryTitle(categoryTitle) || heroCategoryTitle('BakingGoods');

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
                <View style={[styles.headerTopRow, { width: '100%', justifyContent: 'flex-start' }]}>
                  <Pressable
                    hitSlop={14}
                    accessibilityRole="button"
                    accessibilityLabel="Go back"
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
                  style={[
                    styles.titleChromeRow,
                    { marginTop: u(18, sx), width: '100%', alignItems: 'center', justifyContent: 'space-between' },
                  ]}
                >
                  <View style={[styles.titleIconCluster, { flex: 1, minWidth: 0, marginRight: u(10, sx) }]}>
                    <Text
                      style={[styles.heroTitleText, { fontSize: u(24, sx), lineHeight: u(33, sx), flexShrink: 1 }]}
                      {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                      numberOfLines={1}
                    >
                      {headlineTitle}
                    </Text>
                    <Pressable accessibilityRole="button" accessibilityLabel="Help" hitSlop={10} style={{ marginLeft: u(10, sx), flexShrink: 0 }}>
                      <Image source={ASSETS.iconHelpComposite} style={{ width: u(19, sx), height: u(19, sx) }} resizeMode="contain" />
                    </Pressable>
                  </View>
                  <Pressable accessibilityRole="button" accessibilityLabel="Notifications" style={{ flexShrink: 0, marginRight: u(HEADER_BACK_MARGIN_LEFT_PT, sx) }}>
                    {/* bell-notification asset already includes the yellow indicator — no extra overlay. */}
                    <Image source={ASSETS.bell} style={{ width: u(38, sx), height: u(37, sx) }} resizeMode="contain" />
                  </Pressable>
                </View>

                <Text
                  style={[styles.heroSubtitleText, { marginTop: u(10, sx), fontSize: u(14, sx), lineHeight: u(25, sx) }]}
                  {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                  numberOfLines={1}
                >
                  {selectedCount} selected • {DEMO_TOTAL_PRODUCTS_LABEL}
                </Text>

                <View
                  style={[
                    styles.searchShell,
                    {
                      marginTop: u(18, sx),
                      width: contentW,
                      height: searchH,
                      borderRadius: u(10, sx),
                      paddingLeft: u(14, sx),
                      paddingRight: u(12, sx),
                      borderWidth: 1,
                      borderColor: 'rgba(255,255,255,0.18)',
                      backgroundColor: '#ffffff',
                    },
                  ]}
                >
                  <Image
                    source={ASSETS.iconSearch}
                    style={{ width: u(18, sx), height: u(18, sx), marginRight: u(8, sx) }}
                    resizeMode="contain"
                    accessibilityIgnoresInvertColors
                  />
                  <TextInput
                    editable={false}
                    placeholder="search products in this categories"
                    placeholderTextColor={P.searchPlaceholder}
                    style={[styles.searchInput, { fontSize: u(14, sx), letterSpacing: 0.14, flex: 1 }]}
                    {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                  />
                </View>
              </View>
            </View>
          </View>
          <HeaderBottomAccentStrip width={screenW} sx={sx} />
        </View>

        <ScrollView
          style={{ flex: 1, width: screenW }}
          contentContainerStyle={{
            flexGrow: 1,
            paddingTop: stickyChromeH + u(14, sx),
            paddingBottom: u(132, sx) + navBottom,
            width: screenW,
          }}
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

          <SelectAllBar sx={sx} insetX={insetX} lines={lines} setLines={setLines} />

          <View style={{ paddingHorizontal: insetX, gap: u(12, sx), marginTop: u(12, sx), width: screenW }}>
            {lines.map((row) => (
              <PickRow
                key={row.id}
                sx={sx}
                contentW={contentW}
                title={DEMO_TITLE}
                line={row}
                setLine={(patch) =>
                  setLines((prev) => prev.map((l) => (l.id === row.id ? { ...l, ...patch } : l)))
                }
              />
            ))}
          </View>
        </ScrollView>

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
              alignItems: 'center',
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
              onPress={() => {
                onAddToInventory?.(lines);
                onRequestClose();
              }}
              style={[styles.primaryCtaOuter, { width: footerBtnW, height: u(55, sx), borderRadius: u(10, sx) }]}
            >
              <Image source={ASSETS.ctaBg} style={StyleSheet.absoluteFillObject} resizeMode="stretch" accessibilityIgnoresInvertColors />
              <Text style={[styles.primaryCtaLabel, { fontSize: u(13, sx), letterSpacing: u(0.65, sx) }]} numberOfLines={2} adjustsFontSizeToFit>
                Add to inventory
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function SelectAllBar({
  sx,
  insetX,
  lines,
  setLines,
}: {
  sx: number;
  insetX: number;
  lines: PickLineState[];
  setLines: React.Dispatch<React.SetStateAction<PickLineState[]>>;
}) {
  const allSelected = lines.length > 0 && lines.every((l) => l.selected);
  return (
    <Pressable onPress={() => setLines((prev) => prev.map((r) => ({ ...r, selected: !allSelected })))} accessibilityRole="checkbox" accessibilityState={{ checked: allSelected }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: insetX }}>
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
          {allSelected ? <Ionicons name="checkmark-sharp" size={Math.round(u(14, sx))} color="#ffffff" /> : null}
        </View>
        <Text style={{ marginLeft: u(12, sx), fontSize: u(16, sx), fontFamily: 'Parkinsans_500Medium', color: P.headerGreen }}>
          Select all
        </Text>
      </View>
    </Pressable>
  );
}

function PickRow({
  sx,
  contentW,
  title,
  line,
  setLine,
}: {
  sx: number;
  contentW: number;
  title: string;
  line: PickLineState;
  setLine: (p: Partial<PickLineState>) => void;
}) {
  const bordered = line.selected;
  const rowH = u(90, sx);

  return (
    <View
      style={[
        {
          width: contentW,
          minHeight: rowH,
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
        },
        pickRowShadow(sx),
      ]}
    >
      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: line.selected }} onPress={() => setLine({ selected: !line.selected })}>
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
          {line.selected ? (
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
        }}
      >
        <Image source={ASSETS.thumb} style={{ width: u(47, sx), height: u(47, sx) }} resizeMode="contain" />
      </View>

      <View style={{ flex: 1, marginLeft: u(10, sx), justifyContent: 'center' }}>
        <Text
          style={{ fontFamily: 'Parkinsans_500Medium', fontSize: u(14, sx), lineHeight: u(18, sx), color: P.primaryText, textTransform: 'capitalize' }}
          {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
          numberOfLines={2}
        >
          {title}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: u(10, sx) }}>
          <Text style={{ fontFamily: 'Parkinsans_400Regular', fontSize: u(12, sx), color: P.body }}>5LB</Text>
          <View style={{ paddingHorizontal: u(6, sx), justifyContent: 'center', alignItems: 'center' }}>
            <View style={{ width: u(4, sx), height: u(4, sx), borderRadius: 999, backgroundColor: P.dotMeta }} />
          </View>
          <Text style={{ fontFamily: 'Parkinsans_400Regular', fontSize: u(12, sx), color: P.body }}>8 CT</Text>
        </View>
      </View>

      {/* Flat ± (Ionicons) — neutral black glyphs to match UI. */}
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
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Decrease quantity"
          hitSlop={6}
          onPress={() => line.qty > 0 && setLine({ qty: line.qty - 1 })}
          style={{ flex: 1, height: '100%', justifyContent: 'center', alignItems: 'center' }}
        >
          <Ionicons name="remove" size={Math.round(u(26, sx))} color={P.primaryText} />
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
          {line.qty}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Increase quantity"
          hitSlop={6}
          onPress={() => line.qty < 999 && setLine({ qty: line.qty + 1 })}
          style={{ flex: 1, height: '100%', justifyContent: 'center', alignItems: 'center' }}
        >
          <Ionicons name="add" size={Math.round(u(26, sx))} color={P.primaryText} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  decorAnchor: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: -1,
  },
  headerWrap: { position: 'absolute', left: 0, top: 0, zIndex: 12, elevation: 12, backgroundColor: P.headerGreen },
  statusFill: { backgroundColor: '#083530' },
  headerImgWell: { position: 'absolute', bottom: 0, left: 0, overflow: 'hidden' },
  headerOverlay: { ...StyleSheet.absoluteFillObject, zIndex: 4, justifyContent: 'flex-end' },
  headerInner: { width: '100%' },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
  },
  titleChromeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
  },
  titleIconCluster: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backHit: { paddingVertical: 4 },
  heroTitleText: {
    fontFamily: 'Parkinsans_700Bold',
    color: '#ffffff',
  },
  heroSubtitleText: {
    fontFamily: 'Inter_400Regular',
    color: 'rgba(255,255,255,0.88)',
    width: '100%',
  },
  searchShell: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },
  searchInput: { fontFamily: 'Parkinsans_400Regular', color: P.primaryText, paddingVertical: 0, minHeight: 0 },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: P.screenBg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(0,0,0,0.06)',
    paddingTop: 14,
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
