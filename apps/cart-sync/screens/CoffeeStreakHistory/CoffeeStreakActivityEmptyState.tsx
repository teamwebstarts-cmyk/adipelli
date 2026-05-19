import React from "react";
import { View, Text, StyleSheet, Platform, Pressable } from "react-native";
import { Flame, Trophy, TrendingUp, type LucideIcon } from "lucide-react-native";
import { FigmaPrimaryButtonFill } from "../../components/FigmaPrimaryButtonFill";
import {
  CS_FIGMA,
  csSharedStyles as shared,
  csU,
} from "../CoffeeStreakProgram/coffeeStreakFigmaTheme";
import type { CoffeeStreakHistoryTab } from "./coffeeStreakHistoryTypes";

const androidNoFontPadding = Platform.OS === "android" ? { includeFontPadding: false as const } : {};

type EmptyCopy = {
  title: string;
  subtitle: string;
  Icon: LucideIcon;
  showScanCta: boolean;
};

const COPY: Record<CoffeeStreakHistoryTab, EmptyCopy> = {
  active: {
    title: "No active streaks found",
    subtitle: "Customers building a streak in Find will appear here.",
    Icon: Flame,
    showScanCta: false,
  },
  rewards: {
    title: "No rewards found",
    subtitle: "Scan a customer's reward barcode when they claim a free drink.",
    Icon: Trophy,
    showScanCta: true,
  },
  scans: {
    title: "No scans found",
    subtitle: "Today's valid receipt scans from find show up here.",
    Icon: TrendingUp,
    showScanCta: false,
  },
};

function ActivityEmptyIcon({ sx, Icon }: { sx: number; Icon: LucideIcon }) {
  const halo = csU(88, sx);
  const disc = csU(64, sx);

  return (
    <View
      style={[
        styles.iconHalo,
        {
          width: halo,
          height: halo,
          borderRadius: halo / 2,
          marginBottom: csU(20, sx),
        },
      ]}
    >
      <View
        style={{
          width: disc,
          height: disc,
          borderRadius: disc / 2,
          backgroundColor: CS_FIGMA.emptyIconDisc,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon size={csU(30, sx)} color="#FFFFFF" strokeWidth={2} />
      </View>
    </View>
  );
}

/** Figma 101:13043 (active) · 101:13093 (rewards) · 101:13153 (scans) */
export function CoffeeStreakActivityEmptyState({
  variant,
  sx,
  minHeight,
  maxWidth,
  onScanReward,
}: {
  variant: CoffeeStreakHistoryTab;
  sx: number;
  minHeight?: number;
  maxWidth?: number;
  onScanReward?: () => void;
}) {
  const copy = COPY[variant];
  const { Icon } = copy;
  const contentMaxW = maxWidth ?? csU(340, sx);

  return (
    <View
      style={[
        styles.root,
        {
          minHeight,
          paddingHorizontal: csU(24, sx),
        },
      ]}
    >
      <ActivityEmptyIcon sx={sx} Icon={Icon} />

      <Text
        style={[
          styles.title,
          {
            fontSize: csU(20, sx),
            lineHeight: csU(28, sx),
            marginBottom: csU(10, sx),
            maxWidth: contentMaxW,
          },
        ]}
        {...androidNoFontPadding}
      >
        {copy.title}
      </Text>

      <Text
        style={[
          styles.subtitle,
          {
            fontSize: csU(14, sx),
            lineHeight: csU(20, sx),
            maxWidth: contentMaxW,
            marginBottom: copy.showScanCta ? csU(24, sx) : 0,
          },
        ]}
        {...androidNoFontPadding}
      >
        {copy.subtitle}
      </Text>

      {copy.showScanCta && onScanReward ? (
        <Pressable
          onPress={onScanReward}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.ctaWrap,
            {
              width: contentMaxW,
              borderRadius: csU(10, sx),
              minHeight: csU(55, sx),
              opacity: pressed ? 0.92 : 1,
            },
          ]}
        >
          <FigmaPrimaryButtonFill style={StyleSheet.absoluteFillObject} />
          <Text style={[shared.ctaLabel, { fontSize: csU(16, sx) }]}>Scan reward</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    width: "100%",
  },
  iconHalo: {
    backgroundColor: CS_FIGMA.emptyIconHalo,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontFamily: "Parkinsans_600SemiBold",
    color: CS_FIGMA.primaryText,
    textAlign: "center",
  },
  subtitle: {
    fontFamily: "Parkinsans_400Regular",
    color: CS_FIGMA.primaryText,
    textAlign: "center",
  },
  ctaWrap: {
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
});
