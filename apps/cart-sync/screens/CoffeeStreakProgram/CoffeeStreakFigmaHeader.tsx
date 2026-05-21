import React, { useCallback } from "react";
import { Image, Platform, Pressable, StatusBar, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import HeaderBottomAccentStrip from "../Inventory/HeaderBottomAccentStrip";
import {
  FIGMA_COFFEE_STREAK_HEADER_BAND_PT,
  FIGMA_COFFEE_STREAK_HEADER_BOTTOM_GAP_PT,
  FIGMA_COFFEE_STREAK_STAT_CARD_H_PT,
  FIGMA_CART_HEADER_STATS_AFTER_TITLE_GAP_PT,
  FIGMA_RECEIPT_SCAN_HEADER_BAND_PT,
  FIGMA_RECEIPT_SCAN_HEADER_BOTTOM_GAP_PT,
  HEADER_BACK_MARGIN_LEFT_PT,
  HEADER_BAND_SCALE,
} from "../constants/screenHeader";
import { CoffeeStreakMiniStat } from "./CoffeeStreakMiniStat";
import {
  CS_FIGMA,
  CS_FIGMA_ASSETS,
  CS_FIGMA_W,
  CS_STAT_CARD_GAP_PT,
  CS_STAT_CARD_W_PT,
  csU,
} from "./coffeeStreakFigmaTheme";

/** Translucent status bar — header `statusFill` paints the safe area green (matches Program / cart screens). */
export function CoffeeStreakStatusBar() {
  useFocusEffect(
    useCallback(() => {
      StatusBar.setBarStyle("light-content");
      if (Platform.OS === "android") {
        StatusBar.setTranslucent(true);
        StatusBar.setBackgroundColor("transparent");
      }
    }, [])
  );

  return (
    <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
  );
}

export type CoffeeStreakHeaderStats = {
  active: number;
  redeemed: number;
  today: number;
  onActive: () => void;
  onRewards: () => void;
  onScans: () => void;
  disabled?: boolean;
};

type Props = {
  screenW: number;
  sx: number;
  insetX: number;
  headerBlockH: number;
  headerImgH: number;
  insetsTop: number;
  contentW: number;
  title?: string;
  subtitle?: string;
  /** When set, renders Active / Rewards / Scans Today row below subtitle (Figma 101:13435). */
  stats?: CoffeeStreakHeaderStats | null;
};

export function CoffeeStreakFigmaHeader({
  screenW,
  sx,
  insetX,
  headerBlockH,
  headerImgH,
  insetsTop,
  contentW,
  title = "Coffee Streak",
  subtitle = "7-day streak → free drink",
  stats,
}: Props) {
  const navigation = useNavigation();
  const statCardW = csU(CS_STAT_CARD_W_PT, sx);
  const statCardH = csU(
    stats ? FIGMA_COFFEE_STREAK_STAT_CARD_H_PT : 0,
    sx
  );
  const statGap = csU(CS_STAT_CARD_GAP_PT, sx);
  const overlayBottomPad = stats
    ? csU(FIGMA_COFFEE_STREAK_HEADER_BOTTOM_GAP_PT, sx)
    : csU(FIGMA_RECEIPT_SCAN_HEADER_BOTTOM_GAP_PT, sx);

  return (
    <View style={[styles.wrap, { width: screenW }]} pointerEvents="box-none">
      <View style={[styles.headerBlock, { height: headerBlockH, width: screenW }]}>
        <Image
          source={CS_FIGMA_ASSETS.headerBg}
          style={[styles.headerBgImage, { width: screenW, height: headerBlockH }]}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
        />
        <LinearGradient
          pointerEvents="none"
          colors={["rgba(8,59,48,0.22)", "rgba(8,59,48,0)"]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={[
            styles.headerGradientV,
            {
              top: insetsTop,
              height: Math.max(0, headerBlockH - insetsTop * 0.3),
            },
          ]}
        />
        <LinearGradient
          pointerEvents="none"
          colors={[
            "rgba(8,59,48,0)",
            "rgba(255,197,8,0.12)",
            "rgba(255,197,8,0.28)",
          ]}
          locations={[0.45, 0.78, 1]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.headerGradientRight}
        />
        <View
          style={[
            styles.overlay,
            {
              paddingTop: insetsTop,
              paddingBottom: overlayBottomPad,
            },
          ]}
          pointerEvents="box-none"
        >
          <View style={[styles.inner, { paddingHorizontal: insetX }]}>
            <View style={[styles.topRow, { marginTop: csU(8, sx), marginBottom: csU(6, sx) }]}>
              <Pressable
                hitSlop={14}
                onPress={() => navigation.goBack()}
                accessibilityRole="button"
                accessibilityLabel="Go back"
                style={[styles.backHit, { marginLeft: csU(HEADER_BACK_MARGIN_LEFT_PT, sx) }]}
              >
                <Image
                  source={CS_FIGMA_ASSETS.backChevron}
                  style={{ height: csU(15, sx), aspectRatio: 23 / 18 }}
                  resizeMode="contain"
                  accessibilityIgnoresInvertColors
                />
              </Pressable>
            </View>
            <Text
              style={[
                styles.title,
                { fontSize: csU(24, sx), lineHeight: csU(33, sx), marginTop: csU(6, sx) },
              ]}
              {...(Platform.OS === "android" ? { includeFontPadding: false } : {})}
            >
              {title}
            </Text>
            <Text
              style={[
                styles.subtitle,
                {
                  marginTop: csU(4, sx),
                  fontSize: csU(16, sx),
                  lineHeight: csU(25, sx),
                  letterSpacing: 0.32,
                  maxWidth: csU(320, sx),
                },
              ]}
              {...(Platform.OS === "android" ? { includeFontPadding: false } : {})}
            >
              {subtitle}
            </Text>

            {stats ? (
              <View
                style={[
                  styles.statsRow,
                  {
                    width: contentW,
                    marginTop: csU(FIGMA_CART_HEADER_STATS_AFTER_TITLE_GAP_PT, sx),
                    gap: statGap,
                  },
                ]}
              >
                <CoffeeStreakMiniStat
                  kind="active"
                  value={stats.active}
                  label="Active Streaks"
                  sx={sx}
                  width={statCardW}
                  height={statCardH}
                  onPress={stats.onActive}
                  disabled={stats.disabled}
                />
                <CoffeeStreakMiniStat
                  kind="rewards"
                  value={stats.redeemed}
                  label="Rewards"
                  sx={sx}
                  width={statCardW}
                  height={statCardH}
                  onPress={stats.onRewards}
                  disabled={stats.disabled}
                />
                <CoffeeStreakMiniStat
                  kind="scans"
                  value={stats.today}
                  label="Scans Today"
                  sx={sx}
                  width={statCardW}
                  height={statCardH}
                  onPress={stats.onScans}
                  disabled={stats.disabled}
                />
              </View>
            ) : null}
          </View>
        </View>
      </View>
      <HeaderBottomAccentStrip width={screenW} sx={sx} />
    </View>
  );
}

export function useCoffeeStreakHeaderMetrics(
  screenW: number,
  insetsTop: number,
  options?: { withStats?: boolean }
) {
  const withStats = options?.withStats ?? false;
  const sx = screenW / CS_FIGMA_W;
  const bandPt = withStats
    ? FIGMA_COFFEE_STREAK_HEADER_BAND_PT * HEADER_BAND_SCALE
    : FIGMA_RECEIPT_SCAN_HEADER_BAND_PT * HEADER_BAND_SCALE;
  const headerImgH = csU(bandPt, sx);
  const headerBlockH = insetsTop + headerImgH;
  const accentH = csU(3, sx);
  const insetX = csU(21.5, sx);
  const contentW = csU(385, sx);
  const stickyHeaderH = headerBlockH + accentH;
  return { sx, headerImgH, headerBlockH, stickyHeaderH, insetX, contentW };
}

const styles = StyleSheet.create({
  wrap: {
    zIndex: 10,
    elevation: 10,
    backgroundColor: CS_FIGMA.screenBg,
  },
  headerBlock: {
    width: "100%",
    overflow: "hidden",
    backgroundColor: CS_FIGMA.headerGreen,
  },
  headerBgImage: {
    position: "absolute",
    top: 0,
    left: 0,
    zIndex: 0,
  },
  headerGradientV: {
    position: "absolute",
    left: 0,
    right: 0,
    zIndex: 1,
  },
  headerGradientRight: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 2,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 3,
    justifyContent: "flex-end",
  },
  inner: {
    width: "100%",
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  backHit: {
    alignSelf: "flex-start",
    paddingVertical: 2,
    paddingRight: 12,
  },
  title: {
    fontFamily: "Parkinsans_700Bold",
    color: "#FFFFFF",
    textTransform: "capitalize",
  },
  subtitle: {
    fontFamily: "Inter_400Regular",
    color: "#FFFFFF",
  },
  statsRow: {
    flexDirection: "row",
    alignSelf: "center",
    alignItems: "stretch",
  },
});
