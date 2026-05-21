import React from "react";
import { Image, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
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
      <View style={[styles.headerBlock, { height: headerBlockH }]}>
        <View style={[styles.statusFill, { height: insetsTop, width: screenW }]} />
        <View style={[styles.imageWell, { width: screenW, height: headerImgH }]}>
          <Image
            source={CS_FIGMA_ASSETS.headerBg}
            style={{ width: screenW, height: headerImgH }}
            resizeMode="stretch"
            accessibilityIgnoresInvertColors
          />
        </View>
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
  statusFill: {
    backgroundColor: CS_FIGMA.headerGreen,
  },
  imageWell: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    overflow: "hidden",
  },
  overlay: {
    flex: 1,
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
