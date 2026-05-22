import React from "react";
import { StyleSheet, View } from "react-native";

import {
  AppScreenHeader,
  AppScreenStatusBar,
  useAppScreenHeaderMetrics,
} from "../components/AppScreenHeader";
import { CoffeeStreakMiniStat } from "./CoffeeStreakMiniStat";
import {
  CS_STAT_CARD_GAP_PT,
  CS_STAT_CARD_W_PT,
  csU,
} from "./coffeeStreakFigmaTheme";
import { FIGMA_COFFEE_STREAK_STAT_CARD_H_PT } from "../constants/screenHeader";

/** Re-export for callers that already import this from the Coffee Streak module. */
export { AppScreenStatusBar as CoffeeStreakStatusBar };

/** Gap between subtitle baseline and top of the stat-card row. */
const COFFEE_STREAK_STATS_TOP_GAP_PT = 18;

/** Extra band height (pt) needed to fit the 3-stat row below the locked chrome. */
const COFFEE_STREAK_STATS_BAND_EXTRA_PT =
  COFFEE_STREAK_STATS_TOP_GAP_PT + FIGMA_COFFEE_STREAK_STAT_CARD_H_PT;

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
  /** Kept for backwards compatibility — values now come from `useAppScreenHeaderMetrics`. */
  screenW?: number;
  sx?: number;
  insetX?: number;
  headerBlockH?: number;
  headerImgH?: number;
  insetsTop?: number;
  contentW?: number;
  title?: string;
  subtitle?: string;
  onBack?: () => void;
  /** When set, renders Active / Rewards / Scans Today row below the locked chrome (Figma 101:13435). */
  stats?: CoffeeStreakHeaderStats | null;
};

export function CoffeeStreakFigmaHeader({
  title = "Coffee Streak",
  subtitle = "7-day streak → free drink",
  stats,
  sx: sxFromProps,
  contentW: contentWFromProps,
  onBack,
}: Props) {
  // Stat cards live below the locked chrome — we derive their layout from props OR
  // from a local scale so callers can still rely on the legacy API without changes.
  const sx = sxFromProps;

  const extras = stats ? (
    <View
      style={[
        styles.statsRow,
        sx != null
          ? {
            width: contentWFromProps,
            gap: csU(CS_STAT_CARD_GAP_PT, sx),
          }
          : null,
      ]}
    >
      <CoffeeStreakMiniStat
        kind="active"
        value={stats.active}
        label="Active Streaks"
        sx={sx ?? 1}
        width={sx != null ? csU(CS_STAT_CARD_W_PT, sx) : CS_STAT_CARD_W_PT}
        height={
          sx != null
            ? csU(FIGMA_COFFEE_STREAK_STAT_CARD_H_PT, sx)
            : FIGMA_COFFEE_STREAK_STAT_CARD_H_PT
        }
        onPress={stats.onActive}
        disabled={stats.disabled}
      />
      <CoffeeStreakMiniStat
        kind="rewards"
        value={stats.redeemed}
        label="Rewards"
        sx={sx ?? 1}
        width={sx != null ? csU(CS_STAT_CARD_W_PT, sx) : CS_STAT_CARD_W_PT}
        height={
          sx != null
            ? csU(FIGMA_COFFEE_STREAK_STAT_CARD_H_PT, sx)
            : FIGMA_COFFEE_STREAK_STAT_CARD_H_PT
        }
        onPress={stats.onRewards}
        disabled={stats.disabled}
      />
      <CoffeeStreakMiniStat
        kind="scans"
        value={stats.today}
        label="Scans Today"
        sx={sx ?? 1}
        width={sx != null ? csU(CS_STAT_CARD_W_PT, sx) : CS_STAT_CARD_W_PT}
        height={
          sx != null
            ? csU(FIGMA_COFFEE_STREAK_STAT_CARD_H_PT, sx)
            : FIGMA_COFFEE_STREAK_STAT_CARD_H_PT
        }
        onPress={stats.onScans}
        disabled={stats.disabled}
      />
    </View>
  ) : null;

  return (
    <AppScreenHeader
      title={title}
      subtitle={subtitle}
      onBack={onBack}
      extras={extras}
      extraBandHeightPt={stats ? COFFEE_STREAK_STATS_BAND_EXTRA_PT : 0}
    />
  );
}

/** Backwards-compatible metric hook that mirrors the new shared one. */
export function useCoffeeStreakHeaderMetrics(
  screenW: number,
  insetsTop: number,
  options?: { withStats?: boolean },
) {
  const withStats = options?.withStats ?? false;
  return useAppScreenHeaderMetrics(screenW, insetsTop, {
    extraBandHeightPt: withStats ? COFFEE_STREAK_STATS_BAND_EXTRA_PT : 0,
  });
}

const styles = StyleSheet.create({
  statsRow: {
    flexDirection: "row",
    alignSelf: "center",
    alignItems: "stretch",
  },
});
