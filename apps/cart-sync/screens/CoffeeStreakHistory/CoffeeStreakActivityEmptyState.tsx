import React from "react";
import { View, Text, StyleSheet, Platform, Pressable } from "react-native";
import { FigmaPrimaryButtonFill } from "../../components/FigmaPrimaryButtonFill";
import {
  CsBottomScanIcon,
  CsEmptyActiveIcon,
  CsEmptyRewardsIcon,
  CsEmptyScansIcon,
} from "../CoffeeStreakProgram/coffeeStreakAssets";
import {
  CS_FIGMA,
  CS_EMPTY_REWARDS_CTA_W_PT,
  csSharedStyles as shared,
  csU,
} from "../CoffeeStreakProgram/coffeeStreakFigmaTheme";
import type { CoffeeStreakHistoryTab } from "./coffeeStreakHistoryTypes";

const androidNoFontPadding = Platform.OS === "android" ? { includeFontPadding: false as const } : {};

type EmptyCopy = {
  title: string;
  subtitle: string;
  Icon: React.ComponentType<{ width?: number; height?: number }>;
  showScanCta: boolean;
  figmaNode: string;
};

const COPY: Record<CoffeeStreakHistoryTab, EmptyCopy> = {
  active: {
    title: "No Active Streaks Found",
    subtitle: "Customers building a streak in Find will appear here.",
    Icon: CsEmptyActiveIcon,
    showScanCta: false,
    figmaNode: "101:13556",
  },
  rewards: {
    title: "No Rewards yet",
    subtitle: "Scan a customer's reward barcode when they claim a free drink.",
    Icon: CsEmptyRewardsIcon,
    showScanCta: true,
    figmaNode: "101:13093",
  },
  scans: {
    title: "No Scans Found",
    subtitle: "Today's valid receipt scans from Find show up here.",
    Icon: CsEmptyScansIcon,
    showScanCta: false,
    figmaNode: "101:13153",
  },
};

/** Figma 101:13556 · 101:13093 · 101:13153 — Activity empty states (75×75 halo icons). */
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
  const scanCtaW = csU(CS_EMPTY_REWARDS_CTA_W_PT, sx);
  const iconSize = csU(75, sx);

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
      <Icon width={iconSize} height={iconSize} />

      <Text
        style={[
          styles.title,
          {
            fontSize: csU(20, sx),
            lineHeight: csU(28, sx),
            marginTop: csU(20, sx),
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
              width: scanCtaW,
              borderRadius: csU(10, sx),
              height: csU(55, sx),
              opacity: pressed ? 0.92 : 1,
            },
          ]}
        >
          <FigmaPrimaryButtonFill fromLeft style={StyleSheet.absoluteFillObject} />
          <View style={[styles.ctaContent, { gap: csU(8, sx), paddingHorizontal: csU(4, sx) }]}>
            <CsBottomScanIcon width={csU(20, sx)} height={csU(19, sx)} />
            <Text style={[shared.ctaLabel, { fontSize: csU(16, sx), letterSpacing: csU(1, sx) }]}>
              Scan reward
            </Text>
          </View>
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
  title: {
    fontFamily: "Parkinsans_600SemiBold",
    color: CS_FIGMA.primaryText,
    textAlign: "center",
    textTransform: "capitalize",
  },
  subtitle: {
    fontFamily: "Parkinsans_400Regular",
    color: CS_FIGMA.hint,
    textAlign: "center",
  },
  ctaWrap: {
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  ctaContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
});
