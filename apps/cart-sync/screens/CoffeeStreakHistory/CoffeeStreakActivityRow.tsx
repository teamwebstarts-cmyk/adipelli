import React from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { CS_FIGMA, csU } from "../CoffeeStreakProgram/coffeeStreakFigmaTheme";
import {
  CsActivityRowFlameIcon,
  CsStatRewardIcon,
} from "../CoffeeStreakProgram/coffeeStreakAssets";
import { ProductDetailShadowCard } from "../Inventory/ProductDetailShadowCard";
import type { CoffeeStreakHistoryTab } from "./coffeeStreakHistoryTypes";

const androidNoFontPadding = Platform.OS === "android" ? { includeFontPadding: false as const } : {};

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

type RowTokens = {
  border: string;
  accent: string;
  avatarGrad: readonly [string, string];
  avatarBorder: string;
  initialsColor: string;
  tagBg: string;
  tagText: string;
  tagBorder: string;
  tagLabel: string;
  trailing: "flame" | "trophy" | null;
};

function tokensForTab(tab: CoffeeStreakHistoryTab, streakDay?: number): RowTokens {
  if (tab === "rewards") {
    return {
      border: CS_FIGMA.rowTagRewardBorder,
      accent: CS_FIGMA.rowAccentYellow,
      avatarGrad: CS_FIGMA.avatarGradReward,
      avatarBorder: CS_FIGMA.rowTagRewardBorder,
      initialsColor: CS_FIGMA.rowTagRewardText,
      tagBg: CS_FIGMA.rowTagRewardBg,
      tagText: CS_FIGMA.rowTagRewardText,
      tagBorder: CS_FIGMA.rowTagRewardBorder,
      tagLabel: "Reward",
      trailing: null,
    };
  }
  if (tab === "scans") {
    return {
      border: CS_FIGMA.rowTagScanBorder,
      accent: CS_FIGMA.rowAccentGreen,
      avatarGrad: CS_FIGMA.avatarGradGreen,
      avatarBorder: CS_FIGMA.rowTagActiveBorder,
      initialsColor: CS_FIGMA.rowTagActiveText,
      tagBg: CS_FIGMA.rowTagScanBg,
      tagText: CS_FIGMA.rowTagScanText,
      tagBorder: CS_FIGMA.rowTagScanBorder,
      tagLabel: "Today",
      trailing: null,
    };
  }
  return {
    border: CS_FIGMA.rowTagActiveBorder,
    accent: CS_FIGMA.rowAccentGreen,
    avatarGrad: CS_FIGMA.avatarGradGreen,
    avatarBorder: CS_FIGMA.rowTagActiveBorder,
    initialsColor: CS_FIGMA.rowTagActiveText,
    tagBg: CS_FIGMA.rowTagActiveBg,
    tagText: CS_FIGMA.rowTagActiveText,
    tagBorder: CS_FIGMA.rowTagActiveBorder,
    tagLabel: streakDay != null ? `Day ${streakDay}` : "Active",
    trailing: "flame",
  };
}

type Props = {
  tab: CoffeeStreakHistoryTab;
  customerName: string;
  streakDay?: number;
  sx: number;
  contentW: number;
  marginTop: number;
  metaLine: string;
  storeName?: string;
};

/** Figma 606:874 · 606:969 · 607:1056 — activity list row */
export function CoffeeStreakActivityRow({
  tab,
  customerName,
  streakDay,
  sx,
  contentW,
  marginTop,
  metaLine,
  storeName,
}: Props) {
  const t = tokensForTab(tab, streakDay);
  const initials = initialsFromName(customerName || "?");
  const avatar = csU(48, sx);
  const radius = csU(10, sx);
  const pad = csU(12, sx);

  return (
    <ProductDetailShadowCard
      shadow="soft"
      sx={sx}
      style={{ width: contentW, marginTop }}
      surfaceStyle={[
        styles.cardSurface,
        {
          borderRadius: radius,
          borderColor: t.border,
          minHeight: csU(88, sx),
        },
      ]}
    >
      <View style={[styles.rowInner, { padding: pad }]}>
        <View
          style={[
            styles.avatarRing,
            {
              width: avatar,
              height: avatar,
              borderRadius: csU(12, sx),
              borderColor: t.avatarBorder,
              marginRight: csU(12, sx),
            },
          ]}
        >
          <LinearGradient
            colors={[...t.avatarGrad]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[StyleSheet.absoluteFillObject, { borderRadius: csU(11, sx) }]}
          />
          <Text
            style={[
              styles.initials,
              { fontSize: csU(16, sx), color: t.initialsColor },
            ]}
            {...androidNoFontPadding}
          >
            {initials}
          </Text>
        </View>

        <View style={styles.body}>
          <View style={styles.titleRow}>
            <Text
              style={[styles.name, { fontSize: csU(14, sx), lineHeight: csU(18, sx) }]}
              numberOfLines={1}
              {...androidNoFontPadding}
            >
              {customerName}
            </Text>
            <View
              style={[
                styles.tag,
                {
                  backgroundColor: t.tagBg,
                  borderColor: t.tagBorder,
                  paddingHorizontal: csU(8, sx),
                  paddingVertical: csU(4, sx),
                  borderRadius: csU(6, sx),
                  marginLeft: csU(8, sx),
                },
              ]}
            >
              {tab === "rewards" ? (
                <CsStatRewardIcon
                  width={csU(10, sx)}
                  height={csU(10, sx)}
                  style={{ marginRight: csU(4, sx) }}
                />
              ) : null}
              <Text
                style={[
                  styles.tagText,
                  { fontSize: csU(10, sx), color: t.tagText },
                ]}
                {...androidNoFontPadding}
              >
                {t.tagLabel.toUpperCase()}
              </Text>
            </View>
          </View>
          <Text
            style={[styles.meta, { fontSize: csU(12, sx), lineHeight: csU(17, sx), marginTop: csU(6, sx) }]}
            numberOfLines={2}
            {...androidNoFontPadding}
          >
            {metaLine}
          </Text>
          {storeName ? (
            <Text
              style={[styles.store, { fontSize: csU(11, sx), marginTop: csU(4, sx) }]}
              numberOfLines={1}
              {...androidNoFontPadding}
            >
              {storeName}
            </Text>
          ) : null}
        </View>

        {t.trailing === "flame" ? (
          <CsActivityRowFlameIcon
            width={csU(16, sx)}
            height={csU(20, sx)}
            style={{ marginLeft: csU(8, sx) }}
          />
        ) : t.trailing === "trophy" ? (
          <CsStatRewardIcon
            width={csU(18, sx)}
            height={csU(18, sx)}
            style={{ marginLeft: csU(8, sx) }}
          />
        ) : null}
      </View>

      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          right: 0,
          top: csU(14, sx),
          bottom: csU(14, sx),
          width: csU(3, sx),
          backgroundColor: t.accent,
          borderTopRightRadius: radius,
          borderBottomRightRadius: radius,
        }}
      />
    </ProductDetailShadowCard>
  );
}

const styles = StyleSheet.create({
  cardSurface: {
    alignSelf: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    overflow: "hidden",
    position: "relative",
  },
  rowInner: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatarRing: {
    overflow: "hidden",
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  initials: {
    fontFamily: "Parkinsans_600SemiBold",
    zIndex: 1,
  },
  body: {
    flex: 1,
    minWidth: 0,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  name: {
    flex: 1,
    fontFamily: "Parkinsans_600SemiBold",
    color: CS_FIGMA.primaryText,
    textTransform: "capitalize",
  },
  tag: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    flexShrink: 0,
  },
  tagText: {
    fontFamily: "Parkinsans_600SemiBold",
    letterSpacing: 0.4,
  },
  meta: {
    fontFamily: "Parkinsans_400Regular",
    color: CS_FIGMA.hint,
    textTransform: "capitalize",
  },
  store: {
    fontFamily: "Parkinsans_400Regular",
    color: CS_FIGMA.muted,
  },
});
