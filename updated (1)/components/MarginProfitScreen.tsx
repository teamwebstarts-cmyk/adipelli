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

import { HEADER_BAND_PT, HEADER_BACK_MARGIN_LEFT_PT } from '../constants/screenHeader';
import { bottomNavContentInset } from '../constants/bottomNav';

/**
 * Figma: Margin & Profit — frame "Dashboard_Margin & Profit" 101:12726.
 */

const FIGMA_W = 428;

const C = {
  headerGreen: '#083b30',
  primaryText: '#070606',
  muted: '#9f9e9e',
  green: '#04c129',
  darkGreen: '#083b30',
  accentYellow: '#ffc508',
  screenBg: '#ffffff',
};

const ASSETS = {
  headerBg: require('../assets/images/header-bg.png'),
  bodyGradientBg: require('../assets/images/body-gradient-bg.png'),
  backChevronFigma: require('../assets/images/back-chevron-figma.png'),
  statIconInventory: require('../assets/images/store-dashboard/stat-icon-inventory.png'),
  statIconOutStock: require('../assets/images/store-dashboard/stat-icon-out-stock.png'),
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

function countsShadow() {
  return {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.08,
    shadowRadius: 21,
    elevation: 3,
  };
}

type Props = {
  onBack: () => void;
};

export default function MarginProfitScreen({ onBack }: Props) {
  const { width: screenW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [onBack]);

  const contentW = u(385, sx);
  const contentInsetX = (screenW - contentW) / 2;
  const HEADER_PX = HEADER_BAND_PT;
  const headerBottom = insets.top + HEADER_PX;
  const bodyGradH = screenW * (1040 / 428);
  const backIconH = u(15, sx);

  const glanceCardH = u(74.659, sx);
  const iconBox = u(45, sx);
  const countsTileW = u(185, sx);
  const countsTileH = u(85, sx);
  const countsGap = contentW - 2 * countsTileW;

  const stockBannerH = u(70, sx);

  return (
    <View style={[styles.root, { backgroundColor: C.screenBg }]}>
      <View style={[styles.stickyHeaderWrap, { width: screenW }]} pointerEvents="box-none">
        <View style={[styles.headerBlock, { height: headerBottom }]}>
          <View style={[styles.headerStatusFill, { height: insets.top, width: screenW }]} />
          <View style={[styles.headerImageWell, { width: screenW, height: HEADER_PX }]}>
            <Image
              source={ASSETS.headerBg}
              style={{ width: screenW, height: HEADER_PX }}
              resizeMode="stretch"
              accessibilityIgnoresInvertColors
            />
          </View>
          <View
            style={[
              styles.headerOverlay,
              {
                paddingTop: insets.top,
                paddingBottom: u(18, sx),
              },
            ]}
            pointerEvents="box-none"
          >
            <View style={[styles.headerInner, { paddingHorizontal: u(21.37939453125, sx) }]}>
              <Pressable
                hitSlop={14}
                accessibilityRole="button"
                accessibilityLabel="Go back"
                onPress={onBack}
                style={[styles.backHit, { marginLeft: u(HEADER_BACK_MARGIN_LEFT_PT, sx) }]}
              >
                <Image
                  source={ASSETS.backChevronFigma}
                  style={{
                    height: backIconH,
                    aspectRatio: 23 / 18,
                  }}
                  resizeMode="contain"
                  accessibilityIgnoresInvertColors
                />
              </Pressable>
              <View style={[styles.headerTitleRow, { marginTop: u(18, sx) }]}>
                <Text
                  style={[
                    styles.heroTitle,
                    {
                      fontSize: u(24, sx),
                      lineHeight: u(33, sx),
                    },
                  ]}
                >
                  Margin & Profit
                </Text>
              </View>
              <Text
                style={[
                  styles.subtitleNeue,
                  {
                    marginTop: u(2, sx),
                    fontSize: u(16, sx),
                    lineHeight: u(25, sx),
                    letterSpacing: 0.32,
                    maxWidth: u(320, sx),
                    color: '#ffffff',
                  },
                ]}
              >
                Based on your inventory and store prices
              </Text>
            </View>
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{
          paddingBottom: u(28, sx) + u(24, sx) + bottomNavContentInset(sx, insets.bottom),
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

        <View style={{ paddingHorizontal: contentInsetX, paddingTop: u(20, sx), zIndex: 1 }}>
          <Text
            style={[styles.sectionTitle, { fontSize: u(20, sx), lineHeight: u(33, sx), marginBottom: u(12, sx) }]}
            {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
          >
            At a Glance
          </Text>

          {/* Potential Profit */}
          <View
            style={[
              styles.glanceCard,
              {
                width: contentW,
                minHeight: glanceCardH,
                borderRadius: u(10, sx),
                borderColor: 'rgba(4, 193, 41, 0.2)',
                paddingHorizontal: u(15, sx),
                paddingVertical: u(14, sx),
              },
              cardShadow(),
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View
                style={[
                  styles.iconWellGreen,
                  {
                    width: iconBox,
                    height: iconBox,
                    borderRadius: u(10, sx),
                  },
                ]}
              >
                <Ionicons name="cash-outline" size={u(26, sx)} color={C.green} />
              </View>
              <View style={{ flex: 1, marginLeft: u(12, sx) }}>
                <Text
                  style={[
                    styles.labelUpperGreen,
                    { fontSize: u(14, sx), lineHeight: u(18, sx) },
                  ]}
                >
                  Potential Profit
                </Text>
                <Text
                  style={[
                    styles.captionDark,
                    { fontSize: u(12, sx), lineHeight: u(20, sx), marginTop: u(4, sx) },
                  ]}
                >
                  Selling total minus cost total
                </Text>
              </View>
              <Text
                style={[styles.valueRight, { fontSize: u(16, sx), lineHeight: u(18, sx) }]}
              >
                $0.00
              </Text>
            </View>
          </View>

          {/* Avg margin */}
          <View
            style={[
              styles.glanceCard,
              {
                width: contentW,
                minHeight: glanceCardH,
                marginTop: u(11, sx),
                borderRadius: u(10, sx),
                borderColor: 'rgba(154, 154, 154, 0.2)',
                paddingHorizontal: u(15, sx),
                paddingVertical: u(14, sx),
              },
              cardShadow(),
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View
                style={[
                  styles.iconWellMuted,
                  {
                    width: iconBox,
                    height: iconBox,
                    borderRadius: u(10, sx),
                  },
                ]}
              >
                <Text style={[styles.percentGlyph, { fontSize: u(22, sx) }]}>%</Text>
              </View>
              <View style={{ flex: 1, marginLeft: u(12, sx) }}>
                <Text
                  style={[
                    styles.labelUpperDark,
                    { fontSize: u(14, sx), lineHeight: u(18, sx) },
                  ]}
                >
                  Avg Margin
                </Text>
                <Text
                  style={{
                    fontFamily: 'Parkinsans_400Regular',
                    fontSize: u(12, sx),
                    lineHeight: u(20, sx),
                    marginTop: u(4, sx),
                    color: C.muted,
                    textTransform: 'capitalize',
                  }}
                >
                  Gross margin on selling value
                </Text>
              </View>
              <Text
                style={[styles.valueRight, { fontSize: u(16, sx), lineHeight: u(18, sx) }]}
              >
                0%
              </Text>
            </View>
          </View>

          {/* Value Snapshot */}
          <Text
            style={[
              styles.sectionTitle,
              {
                fontSize: u(20, sx),
                lineHeight: u(33, sx),
                marginTop: u(26, sx),
                marginBottom: u(12, sx),
              },
            ]}
            {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
          >
            Value Snapshot
          </Text>

          <View
            style={[
              styles.stockCard,
              {
                width: contentW,
                borderRadius: u(10, sx),
                borderColor: '#ebebeb',
                overflow: 'hidden',
              },
              cardShadow(),
            ]}
          >
            <View
              style={[
                styles.stockBanner,
                {
                  height: stockBannerH,
                  paddingHorizontal: u(16, sx),
                  paddingVertical: u(12, sx),
                },
              ]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View
                  style={[
                    styles.iconWellGreenSoft,
                    {
                      width: iconBox,
                      height: iconBox,
                      borderRadius: u(10, sx),
                    },
                  ]}
                >
                  <Ionicons name="stats-chart-outline" size={u(24, sx)} color={C.green} />
                </View>
                <View style={{ flex: 1, marginLeft: u(12, sx) }}>
                  <Text
                    style={[
                      styles.stockTitle,
                      { fontSize: u(14, sx), lineHeight: u(18, sx) },
                    ]}
                  >
                    Stock Value
                  </Text>
                  <Text
                    style={{
                      fontFamily: 'Parkinsans_400Regular',
                      fontSize: u(12, sx),
                      lineHeight: u(20, sx),
                      marginTop: u(2, sx),
                      color: C.muted,
                      textTransform: 'capitalize',
                    }}
                  >
                    Cost vs selling across your catalog
                  </Text>
                </View>
              </View>
            </View>

            <View
              style={{
                paddingHorizontal: u(16, sx),
                paddingTop: u(18, sx),
                paddingBottom: u(18, sx),
              }}
            >
              <SnapshotRow
                sx={sx}
                title="Total value (selling price)"
                subtitle="Quantity × Unit cost"
                value="$0.00"
              />
              <View style={[styles.hRule, { marginVertical: u(18, sx) }]} />
              <SnapshotRow
                sx={sx}
                title="Total value (selling price)"
                subtitle="Quantity × Selling price"
                value="$0.00"
              />
            </View>
          </View>

          {/* Counts */}
          <Text
            style={[
              styles.sectionTitle,
              {
                fontSize: u(20, sx),
                lineHeight: u(33, sx),
                marginTop: u(26, sx),
                marginBottom: u(12, sx),
              },
            ]}
            {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
          >
            Counts
          </Text>

          <View
            style={{
              flexDirection: 'row',
              width: contentW,
              justifyContent: 'space-between',
              gap: countsGap > 0 ? countsGap : 0,
            }}
          >
            <CountsTile
              sx={sx}
              width={countsTileW}
              height={countsTileH}
              borderColor="rgba(4, 193, 41, 0.28)"
              gradientColors={['#ffffff', '#e3f8e6']}
              icon={
                <Image
                  source={ASSETS.statIconInventory}
                  style={{ width: u(26, sx), height: u(26, sx) }}
                  resizeMode="contain"
                />
              }
              value="2099"
              label="Total SKU"
            />
            <CountsTile
              sx={sx}
              width={countsTileW}
              height={countsTileH}
              borderColor="rgba(255, 197, 8, 0.35)"
              gradientColors={['#ffffff', '#fff5cd']}
              iconBorderColor={C.accentYellow}
              icon={
                <Image
                  source={ASSETS.statIconOutStock}
                  style={{ width: u(26, sx), height: u(26, sx) }}
                  resizeMode="contain"
                />
              }
              value="2515"
              label="Total Units"
            />
          </View>

          <View style={[styles.homeBarWrap, { marginTop: u(28, sx) }]}>
            <View style={[styles.homeBar, { width: u(148, sx), height: u(6, sx), borderRadius: u(100, sx) }]} />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function SnapshotRow({
  sx,
  title,
  subtitle,
  value,
}: {
  sx: number;
  title: string;
  subtitle: string;
  value: string;
}) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <View style={{ flex: 1, paddingRight: u(8, sx) }}>
        <Text
          style={{
            fontFamily: 'Parkinsans_500Medium',
            fontSize: u(14, sx),
            lineHeight: u(18, sx),
            color: C.primaryText,
          }}
        >
          {title}
        </Text>
        <Text
          style={{
            fontFamily: 'Parkinsans_400Regular',
            fontSize: u(12, sx),
            lineHeight: u(20, sx),
            marginTop: u(4, sx),
            color: C.muted,
            textTransform: 'capitalize',
          }}
        >
          {subtitle}
        </Text>
      </View>
      <Text
        style={{
          fontFamily: 'Parkinsans_600SemiBold',
          fontSize: u(16, sx),
          lineHeight: u(18, sx),
          color: C.darkGreen,
          textTransform: 'capitalize',
        }}
      >
        {value}
      </Text>
    </View>
  );
}

function CountsTile({
  sx,
  width,
  height,
  borderColor,
  gradientColors,
  iconBorderColor = 'rgba(4, 193, 41, 0.15)',
  icon,
  value,
  label,
}: {
  sx: number;
  width: number;
  height: number;
  borderColor: string;
  gradientColors: [string, string];
  iconBorderColor?: string;
  icon: React.ReactNode;
  value: string;
  label: string;
}) {
  const iconOuter = u(50, sx);
  return (
    <View
      style={[
        {
          width,
          height,
          borderRadius: u(10, sx),
          borderWidth: 1,
          borderColor,
          overflow: 'hidden',
        },
        countsShadow(),
      ]}
    >
      <LinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />
      <View
        style={{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: u(14, sx),
        }}
      >
        <View
          style={{
            width: iconOuter,
            height: iconOuter,
            borderRadius: u(10, sx),
            backgroundColor: 'rgba(255,255,255,0.9)',
            borderWidth: 1,
            borderColor: iconBorderColor,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {icon}
        </View>
        <View style={{ marginLeft: u(10, sx), justifyContent: 'center', flex: 1 }}>
          <Text
            style={{
              fontFamily: 'Parkinsans_600SemiBold',
              fontSize: u(23, sx),
              lineHeight: u(23, sx),
              color: '#1a2624',
            }}
          >
            {value}
          </Text>
          <Text
            style={{
              fontFamily: 'Parkinsans_400Regular',
              fontSize: u(14, sx),
              lineHeight: u(23, sx),
              marginTop: u(4, sx),
              color: '#1a2624',
              textTransform: 'capitalize',
            }}
          >
            {label}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  stickyHeaderWrap: {
    zIndex: 10,
    elevation: 10,
    backgroundColor: C.screenBg,
  },
  scroll: { flex: 1 },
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
    justifyContent: 'flex-end',
  },
  headerInner: {
    width: '100%',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    width: '100%',
  },
  backHit: {
    alignSelf: 'flex-start',
    paddingVertical: 2,
    paddingRight: 12,
  },
  heroTitle: {
    fontFamily: 'Parkinsans_700Bold',
    color: '#ffffff',
    textTransform: 'capitalize',
  },
  subtitleNeue: {
    fontFamily: 'Inter_400Regular',
  },
  sectionTitle: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: '#070606',
    textTransform: 'capitalize',
  },
  glanceCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
  },
  iconWellGreen: {
    backgroundColor: 'rgba(4, 193, 41, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(4, 193, 41, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWellMuted: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(118, 118, 118, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWellGreenSoft: {
    backgroundColor: 'rgba(4, 193, 41, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(4, 193, 41, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  percentGlyph: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: C.primaryText,
  },
  labelUpperGreen: {
    fontFamily: 'Parkinsans_500Medium',
    color: C.green,
    textTransform: 'uppercase',
  },
  labelUpperDark: {
    fontFamily: 'Parkinsans_500Medium',
    color: C.primaryText,
    textTransform: 'uppercase',
  },
  captionDark: {
    fontFamily: 'Parkinsans_400Regular',
    color: C.primaryText,
    textTransform: 'capitalize',
  },
  valueRight: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: C.darkGreen,
    textTransform: 'capitalize',
  },
  stockCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
  },
  stockBanner: {
    backgroundColor: 'rgba(4, 193, 41, 0.05)',
    justifyContent: 'center',
  },
  stockTitle: {
    fontFamily: 'Parkinsans_500Medium',
    color: C.primaryText,
    textTransform: 'capitalize',
  },
  hRule: {
    height: StyleSheet.hairlineWidth * 2,
    backgroundColor: '#ebebeb',
    width: '100%',
  },
  homeBarWrap: {
    alignItems: 'center',
    width: '100%',
  },
  homeBar: {
    backgroundColor: '#ffffff',
    opacity: 0.95,
  },
});
